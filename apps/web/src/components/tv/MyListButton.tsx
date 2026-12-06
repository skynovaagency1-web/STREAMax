"use client";

import { useTvLibrary } from "@/lib/tvLibrary";

/** "My list" and "Like" toggles for a title, saved to the viewer's My TV page. */
export function MyListButton({ titleId }: { titleId: string }) {
  const lib = useTvLibrary();
  const inList = lib.inList(titleId);
  const liked = lib.isLiked(titleId);
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => lib.toggleList(titleId)}
        aria-pressed={inList}
        className="liquid liquid-press inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d={inList ? "M5 12l5 5 9-10" : "M12 5v14M5 12h14"} />
        </svg>
        My list
      </button>
      <button
        onClick={() => lib.toggleLike(titleId)}
        aria-pressed={liked}
        aria-label={liked ? "Remove like" : "Like"}
        className={`liquid liquid-press grid h-11 w-11 place-items-center rounded-full ${liked ? "text-amber" : ""}`}
      >
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8">
          <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
        </svg>
      </button>
    </div>
  );
}
