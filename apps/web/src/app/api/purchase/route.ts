import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { getTitleById } from "@davimax/core";
import { authEnabled, billingEnabled } from "@/lib/env";
import { getViewer } from "@/lib/viewer";
import { getOrCreateCustomer } from "@/lib/billing";
import { stripe } from "@/lib/stripe";
import { creatorOfTitle } from "@/lib/payments";
import { DEMO_COOKIE, parseDemo, serializeDemo } from "@/lib/demo";

/**
 * Rent (48h) or buy a Davimaxx TV title.
 * Live: one-off Stripe Checkout payment. The webhook records the purchase and the creator's 70%.
 * Demo: the purchase is stored in the demo cookie so the flow can be tried without paying.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const title = getTitleById(String(form.get("titleId") ?? ""));
  const kind = form.get("kind");
  if (!title?.ppv || (kind !== "rent" && kind !== "buy")) {
    return NextResponse.json({ error: "This title can't be rented or bought" }, { status: 400 });
  }
  // Come back to the same site the viewer is on (tv.davimaxx.com, preview URL, localhost).
  const siteUrl = request.nextUrl.origin;
  const watchUrl = new URL(`/watch/${title.slug}`, siteUrl);

  if (!authEnabled) {
    const store = await cookies();
    const e = parseDemo(store.get(DEMO_COOKIE)?.value);
    e.purchases = [...e.purchases, { titleId: title.id, kind, at: new Date().toISOString() }];
    const res = NextResponse.redirect(watchUrl, 303);
    res.cookies.set(DEMO_COOKIE, serializeDemo(e), { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    return res;
  }
  if (!billingEnabled) return NextResponse.redirect(new URL(`/title/${title.slug}`, siteUrl), 303);

  const viewer = await getViewer();
  if (!viewer) return NextResponse.redirect(new URL(`/login?mode=signup&next=/title/${title.slug}`, siteUrl), 303);

  const amount = kind === "rent" ? title.ppv.rentCents : title.ppv.buyCents;
  const metadata = { type: "purchase", userId: viewer.id, titleId: title.id, kind, creatorId: creatorOfTitle(title) ?? "" };
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer: await getOrCreateCustomer(viewer.id, viewer.email),
    client_reference_id: viewer.id,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "eur",
          unit_amount: amount,
          product_data: { name: `${title.name} · ${kind === "rent" ? "48-hour rental" : "Buy"}` },
        },
      },
    ],
    metadata,
    payment_intent_data: { metadata },
    success_url: watchUrl.toString(),
    cancel_url: new URL(`/title/${title.slug}`, siteUrl).toString(),
  });
  return NextResponse.redirect(session.url!, 303);
}
