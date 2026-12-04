import { RENTAL_HOURS } from "@davimax/core/access";
import { formatPrice } from "@davimax/core/plans";
import type { Title } from "@davimax/core/types";

/** Rent (48h) or buy a title. Posts to the shared payments route; works in demo mode too. */
export function BuyButtons({ title }: { title: Title }) {
  if (!title.ppv) return null;
  const btn = "rounded-2xl px-5 py-3 font-semibold transition";
  return (
    <form action="/api/purchase" method="post" className="flex flex-wrap items-center justify-center gap-3">
      <input type="hidden" name="titleId" value={title.id} />
      <button name="kind" value="rent" className={`${btn} brand-gradient text-ink-950 hover:opacity-90`}>
        Rent {formatPrice(title.ppv.rentCents)} · {RENTAL_HOURS}h
      </button>
      <button name="kind" value="buy" className={`${btn} border border-white/20 hover:bg-white/10`}>
        Buy {formatPrice(title.ppv.buyCents)}
      </button>
    </form>
  );
}
