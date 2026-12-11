import { NextResponse, type NextRequest } from "next/server";
import { getArtist, isValidTip } from "@davimax/core";
import { billingEnabled } from "@/lib/env";
import { getViewer } from "@/lib/viewer";
import { stripe } from "@/lib/stripe";

/**
 * Tip an artist on Davimaxx Music. 70% goes to the artist in their monthly payout.
 * Only artists who joined Davimaxx (with a creator account) can receive tips.
 */
export async function POST(request: NextRequest) {
  const form = await request.formData();
  const artist = getArtist(String(form.get("artistId") ?? ""));
  const amount = Number(form.get("amountCents"));
  if (!artist || !isValidTip(amount)) return NextResponse.json({ error: "Invalid tip" }, { status: 400 });
  const back = new URL(`/music/artist/${artist.slug}`, request.nextUrl.origin);

  if (!artist.creatorId) return NextResponse.json({ error: "This artist can't receive tips" }, { status: 400 });
  if (!billingEnabled) {
    back.searchParams.set("tipped", String(amount));
    return NextResponse.redirect(back, 303);
  }

  const viewer = await getViewer();
  const metadata = { type: "tip", userId: viewer?.id ?? "", artistId: artist.id, creatorId: artist.creatorId };
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: viewer?.email ?? undefined,
    line_items: [
      { quantity: 1, price_data: { currency: "eur", unit_amount: amount, product_data: { name: `Tip for ${artist.name}` } } },
    ],
    metadata,
    payment_intent_data: { metadata },
    success_url: `${back}?tipped=${amount}`,
    cancel_url: back.toString(),
  });
  return NextResponse.redirect(session.url!, 303);
}
