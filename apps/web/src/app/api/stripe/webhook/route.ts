import { NextResponse, type NextRequest } from "next/server";
import Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { recordPayment, syncSubscription } from "@/lib/billing";
import { createSupabaseAdmin } from "@/lib/supabase/server";

/**
 * Stripe webhook. Subscribe it to:
 * checkout.session.completed, customer.subscription.created,
 * customer.subscription.updated, customer.subscription.deleted, account.updated
 * (account.updated also from connected accounts, for creator payouts).
 */
export async function POST(request: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return NextResponse.json({ error: "Not configured" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(
      await request.text(),
      signature,
      secret,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    );
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Stripe can send the same event twice: handle each one once.
  const admin = createSupabaseAdmin();
  const { error: dup } = await admin.from("stripe_events").insert({ id: event.id, type: event.type });
  if (dup?.code === "23505") return NextResponse.json({ received: true, duplicate: true });

  try {
    await handle(event);
  } catch (err) {
    // Let Stripe retry: forget the event so the retry is processed.
    await admin.from("stripe_events").delete().eq("id", event.id);
    throw err;
  }
  return NextResponse.json({ received: true });
}

async function handle(event: Stripe.Event) {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object;
      if (session.mode === "payment" && session.payment_status === "paid") {
        await recordPayment(session);
      } else if (session.mode === "subscription" && session.subscription) {
        const id = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
        await syncSubscription(await stripe().subscriptions.retrieve(id));
      }
      break;
    }
    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
      await syncSubscription(event.data.object);
      break;
    case "account.updated": {
      // A creator finished (or lost) Stripe Connect onboarding.
      const account = event.data.object;
      await createSupabaseAdmin()
        .from("creators")
        .update({ payouts_enabled: account.payouts_enabled === true })
        .eq("stripe_account_id", account.id);
      break;
    }
  }
}
