import { NextResponse, type NextRequest } from "next/server";
import { buildStatement, type EarningEntry } from "@davimax/core";
import { stripe } from "@/lib/stripe";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * Monthly creator payouts. Run once a month (e.g. on the 5th) with:
 *   curl -X POST <site>/api/admin/payouts -H "Authorization: Bearer $ADMIN_SECRET" -d month=2026-12
 * For each creator with Stripe Connect set up, it builds the month's statement from the earnings
 * ledger and transfers their 70%. Safe to run twice: each creator is paid once per month.
 */
export async function POST(request: NextRequest) {
  const secret = process.env.ADMIN_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Not allowed" }, { status: 401 });
  }
  const form = await request.formData().catch(() => null);
  const month = String(form?.get("month") ?? previousMonth());
  if (!/^\d{4}-\d{2}$/.test(month)) return NextResponse.json({ error: "month must be YYYY-MM" }, { status: 400 });

  const admin = createSupabaseAdmin();
  const start = `${month}-01T00:00:00Z`;
  const end = nextMonthStart(month);
  const { data: rows, error } = await admin
    .from("earnings")
    .select("creator_id, source, gross_cents, created_at")
    .gte("created_at", start)
    .lt("created_at", end);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const ledger: EarningEntry[] = (rows ?? []).map((r) => ({
    creatorId: r.creator_id,
    source: r.source,
    grossCents: r.gross_cents,
    at: r.created_at,
  }));
  const creatorIds = [...new Set(ledger.map((e) => e.creatorId))];
  const { data: creators } = await admin
    .from("creators")
    .select("id, stripe_account_id, payouts_enabled")
    .in("id", creatorIds.length ? creatorIds : ["-"]);

  const results = [];
  for (const id of creatorIds) {
    const statement = buildStatement(id, month, ledger);
    const creator = creators?.find((c) => c.id === id);
    const ready = creator?.stripe_account_id && creator.payouts_enabled && statement.payoutCents > 0;
    let transferId: string | null = null;
    if (ready) {
      const transfer = await stripe().transfers.create(
        { amount: statement.payoutCents, currency: "eur", destination: creator.stripe_account_id, transfer_group: `payout-${month}` },
        { idempotencyKey: `payout-${id}-${month}` },
      );
      transferId = transfer.id;
    }
    await admin.from("payouts").upsert(
      { creator_id: id, month, payout_cents: statement.payoutCents, platform_cents: statement.platformCents, statement, stripe_transfer_id: transferId, status: transferId ? "paid" : "held" },
      { onConflict: "creator_id,month" },
    );
    results.push({ creatorId: id, payoutCents: statement.payoutCents, status: transferId ? "paid" : "held" });
  }
  return NextResponse.json({ month, results });
}

function previousMonth(): string {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 1);
  return d.toISOString().slice(0, 7);
}

function nextMonthStart(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 1)).toISOString();
}
