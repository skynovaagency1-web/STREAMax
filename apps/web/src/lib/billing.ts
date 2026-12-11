import "server-only";
import type Stripe from "stripe";
import { splitRevenue } from "@davimax/core";
import { createSupabaseAdmin } from "./supabase/server";
import { ACTIVE_STATUSES, isMusicPremiumPrice, planForPrice, stripe } from "./stripe";

/** Return the viewer's Stripe customer id, creating the customer on first checkout. */
export async function getOrCreateCustomer(userId: string, email: string | null): Promise<string> {
  const admin = createSupabaseAdmin();
  const { data } = await admin.from("profiles").select("stripe_customer_id").eq("id", userId).single();
  if (data?.stripe_customer_id) return data.stripe_customer_id;

  const customer = await stripe().customers.create({
    email: email ?? undefined,
    metadata: { userId },
  });
  await admin.from("profiles").update({ stripe_customer_id: customer.id }).eq("id", userId);
  return customer.id;
}

/** Copy a subscription's state onto the viewer's profile. The webhook is the only writer of `plan`. */
export async function syncSubscription(sub: Stripe.Subscription): Promise<void> {
  const admin = createSupabaseAdmin();
  const customerId = typeof sub.customer === "string" ? sub.customer : sub.customer.id;
  const item = sub.items.data[0];
  const paidPlan = planForPrice(item?.price.id);
  const active = ACTIVE_STATUSES.has(sub.status);

  // Davimaxx Music Premium and Davimaxx TV plans are separate subscriptions on the same account.
  const update = isMusicPremiumPrice(item?.price.id)
    ? {
        music_premium: active,
        music_subscription_id: sub.status === "canceled" ? null : sub.id,
        music_subscription_status: sub.status,
        updated_at: new Date().toISOString(),
      }
    : {
        plan: active && paidPlan ? paidPlan : "free",
        stripe_subscription_id: sub.status === "canceled" ? null : sub.id,
        subscription_status: sub.status,
        current_period_end: item ? new Date(item.current_period_end * 1000).toISOString() : null,
        updated_at: new Date().toISOString(),
      };

  const userId = sub.metadata?.userId;
  const query = admin.from("profiles").update(update);
  const { error } = userId
    ? await query.eq("id", userId)
    : await query.eq("stripe_customer_id", customerId);
  if (error) throw new Error(`Failed to sync subscription ${sub.id}: ${error.message}`);
}

/** Record a paid rental/purchase or tip, and its 70/30 earnings line for the creator's monthly statement. */
export async function recordPayment(session: Stripe.Checkout.Session): Promise<void> {
  const admin = createSupabaseAdmin();
  const m = session.metadata ?? {};
  const amount = session.amount_total ?? 0;
  const at = new Date(session.created * 1000).toISOString();

  if (m.type === "purchase" && m.userId && m.titleId && (m.kind === "rent" || m.kind === "buy")) {
    const { error } = await admin.from("purchases").upsert(
      { user_id: m.userId, title_id: m.titleId, kind: m.kind, amount_cents: amount, stripe_session_id: session.id, created_at: at },
      { onConflict: "stripe_session_id", ignoreDuplicates: true },
    );
    if (error) throw new Error(`Failed to record purchase ${session.id}: ${error.message}`);
  } else if (m.type === "tip" && m.artistId) {
    const { error } = await admin.from("tips").upsert(
      { user_id: m.userId || null, artist_id: m.artistId, amount_cents: amount, stripe_session_id: session.id, created_at: at },
      { onConflict: "stripe_session_id", ignoreDuplicates: true },
    );
    if (error) throw new Error(`Failed to record tip ${session.id}: ${error.message}`);
  } else {
    return;
  }

  if (m.creatorId && amount > 0) {
    const { creatorCents, platformCents } = splitRevenue(amount);
    const { error } = await admin.from("earnings").upsert(
      {
        creator_id: m.creatorId,
        source: m.type === "tip" ? "tip" : m.kind === "rent" ? "rental" : "purchase",
        gross_cents: amount,
        creator_cents: creatorCents,
        platform_cents: platformCents,
        stripe_ref: session.id,
        created_at: at,
      },
      { onConflict: "stripe_ref", ignoreDuplicates: true },
    );
    if (error) throw new Error(`Failed to record earnings ${session.id}: ${error.message}`);
  }
}
