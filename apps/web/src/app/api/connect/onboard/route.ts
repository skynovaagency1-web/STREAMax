import { NextResponse } from "next/server";
import { billingEnabled, siteUrl } from "@/lib/env";
import { getViewer } from "@/lib/viewer";
import { stripe } from "@/lib/stripe";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * Creator payouts: open (or continue) Stripe Connect Express onboarding.
 * Stripe collects the creator's identity and bank details; Davimaxx never sees them.
 */
export async function POST() {
  if (!billingEnabled) return NextResponse.redirect(new URL("/studio?payouts=demo", siteUrl), 303);
  const viewer = await getViewer();
  if (!viewer) return NextResponse.redirect(new URL("/login?next=/studio", siteUrl), 303);

  const admin = createSupabaseAdmin();
  const { data: existing } = await admin
    .from("creators")
    .select("id, stripe_account_id")
    .eq("user_id", viewer.id)
    .maybeSingle();

  let accountId = existing?.stripe_account_id as string | undefined;
  if (!accountId) {
    const account = await stripe().accounts.create({
      type: "express",
      country: "FR",
      email: viewer.email ?? undefined,
      capabilities: { transfers: { requested: true } },
      metadata: { userId: viewer.id },
    });
    accountId = account.id;
    if (existing) {
      await admin.from("creators").update({ stripe_account_id: accountId }).eq("id", existing.id);
    } else {
      await admin.from("creators").insert({ user_id: viewer.id, name: viewer.email ?? "Creator", stripe_account_id: accountId });
    }
  }

  const link = await stripe().accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${siteUrl}/studio?payouts=retry`,
    return_url: `${siteUrl}/studio?payouts=done`,
  });
  return NextResponse.redirect(link.url, 303);
}
