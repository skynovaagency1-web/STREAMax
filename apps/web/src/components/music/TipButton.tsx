import { TIP_AMOUNTS, formatPrice, type Artist } from "@davimax/core";

/** Tip an artist. 70% goes to them in their monthly payout. */
export function TipButton({ artist, tipped }: { artist: Artist; tipped?: number }) {
  if (tipped) {
    return <p className="rounded-full bg-emerald-400/10 px-4 py-2 text-sm text-emerald-200">Thank you! {formatPrice(tipped)} sent to {artist.name}.</p>;
  }
  if (!artist.creatorId) {
    return (
      <p className="text-xs text-mist" title="Public-domain recordings have no living artist to pay.">
        Tips open for artists who upload to Davimax.
      </p>
    );
  }
  return (
    <form action="/api/tip" method="post" className="flex items-center gap-2">
      <input type="hidden" name="artistId" value={artist.id} />
      <span className="text-sm text-mist">Tip</span>
      {TIP_AMOUNTS.map((a) => (
        <button key={a} name="amountCents" value={a} className="rounded-full px-3 py-2 text-sm ring-1 ring-white/20 hover:bg-white/10">
          {formatPrice(a)}
        </button>
      ))}
    </form>
  );
}
