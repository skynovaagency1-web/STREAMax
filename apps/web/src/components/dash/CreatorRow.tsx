import Link from "next/link";
import { verificationProgress, type CreatorApplication } from "@davimax/core/creators";
import { Pill, StatusPill, fmtDate } from "./ui";

export function CreatorAvatar({ app, size = "h-11 w-11" }: { app: Pick<CreatorApplication, "name" | "kind">; size?: string }) {
  const initials = app.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("");
  return (
    <span
      aria-hidden
      className={`font-display grid shrink-0 place-items-center rounded-full text-lg font-semibold text-on-accent ${size}`}
      style={{ background: app.kind === "artist" ? "linear-gradient(135deg,#e3d3c1,#9a8875)" : "linear-gradient(135deg,#cdb69e,#534133)" }}
    >
      {initials}
    </span>
  );
}

/** One creator in a list: who, what, where they are in the checklist, and status. */
export function CreatorRow({ app }: { app: CreatorApplication }) {
  const p = verificationProgress(app);
  return (
    <li>
      <Link href={`/admin/creators/${app.id}`} className="flex flex-wrap items-center gap-4 rounded-2xl px-3 py-3 transition hover:bg-white/5">
        <CreatorAvatar app={app} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{app.name}</p>
          <p className="truncate text-xs text-mist">
            {app.kind === "artist" ? "Music artist" : "Filmmaker"} · {app.genres.join(", ")} · {app.city}, {app.country}
          </p>
        </div>
        <div className="hidden w-36 sm:block">
          <div className="mb-1 flex justify-between font-mono text-[10px] text-mist"><span>Checks</span><span>{p.done}/{p.total}</span></div>
          <div className="h-1 rounded-full bg-white/10"><div className="h-full rounded-full bg-amber" style={{ width: `${p.percent}%` }} /></div>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          {app.flags.length > 0 && <Pill tone="warn">{app.flags.length} flag{app.flags.length > 1 ? "s" : ""}</Pill>}
          <StatusPill status={app.status} />
          <span className="ml-auto font-mono text-[11px] text-mist sm:ml-2">{fmtDate(app.appliedAt)}</span>
        </div>
      </Link>
    </li>
  );
}
