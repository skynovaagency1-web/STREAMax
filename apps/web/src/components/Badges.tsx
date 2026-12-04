import type { Title } from "@davimax/core";
import { ratingInfo, type AgeRating } from "@davimax/core/compliance";

export function AccessBadge({ title }: { title: Title }) {
  if (title.minPlan === "free")
    return <span className="rounded-md bg-sand-200 px-1.5 py-0.5 font-mono text-[10px] font-medium text-sand-900">FREE</span>;
  if (title.minPlan === "premium")
    return <span className="rounded-md bg-amber/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber">PREMIUM</span>;
  return null;
}

export function Meta({ title }: { title: Title }) {
  const length =
    title.kind === "movie"
      ? `${Math.floor((title.durationMin ?? 0) / 60)}h ${(title.durationMin ?? 0) % 60}m`
      : `${title.seasons?.length ?? 0} season${(title.seasons?.length ?? 0) === 1 ? "" : "s"}`;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mist">
      <span>{title.year}</span>
      <RatingBadge rating={title.rating} />
      <span>{length}</span>
      <span>{title.genres.join(" · ")}</span>
    </div>
  );
}

/** French age rating mark: a round badge with -10, -12, -16, -18, or TP for Tous publics. */
export function RatingBadge({ rating }: { rating: AgeRating }) {
  const r = ratingInfo(rating);
  return (
    <span
      title={r.label}
      aria-label={r.label}
      className={`inline-grid h-6 min-w-6 place-items-center rounded-full px-1 font-mono text-[10px] font-medium ${
        rating === "TP" ? "border border-white/30" : "bg-[#f4ebe1] text-[#221b17]"
      }`}
    >
      {r.short}
    </span>
  );
}
