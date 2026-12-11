import type { Metadata } from "next";
import { AGE_RATINGS, ratingInfo } from "@davimax/core";
import { getParental } from "@/lib/parental";

export const metadata: Metadata = { title: "Parental controls" };

const MESSAGES: Record<string, string> = {
  saved: "Saved.",
  wrongpin: "That PIN is not right.",
  badpin: "The PIN must be 4 digits.",
  badlimit: "Choose a rating.",
};

/** Parental controls: hide films and series above a French age rating, protected by a 4-digit PIN. */
export default async function ParentalPage({ searchParams }: { searchParams: Promise<{ parental?: string }> }) {
  const { limit, pinHash } = await getParental();
  const { parental } = await searchParams;
  const field = "mt-1 w-full rounded-xl border border-white/10 bg-ink-950 px-3 py-2.5 outline-none focus:border-amber";

  return (
    <div className="mx-auto max-w-xl space-y-6 px-4 pt-12">
      <div>
        <p className="label">Davimaxx TV</p>
        <h1 className="font-display mt-1 text-4xl font-semibold">Parental controls</h1>
        <p className="mt-2 text-mist">
          Hide films and series above an age rating on this {pinHash || limit ? "profile" : "device or account"}. Titles above the limit
          disappear from rows and search, and cannot be played without the PIN.
        </p>
      </div>
      {parental && MESSAGES[parental] && (
        <p role="status" className="rounded-2xl bg-white/10 px-4 py-3">{MESSAGES[parental]}</p>
      )}
      <p className="rounded-2xl border border-white/10 px-4 py-3 text-sm">
        Now: <strong>{limit ? `up to ${ratingInfo(limit).short} (${ratingInfo(limit).label})` : "off, every rating is shown"}</strong>
      </p>
      <form action="/api/parental" method="post" className="rounded-card space-y-4 border border-white/10 bg-ink-900 p-6 text-sm">
        <label className="block">
          Highest rating allowed
          <select name="limit" defaultValue={limit ?? "12"} className={field}>
            {AGE_RATINGS.map((r) => (
              <option key={r.id} value={r.id}>{r.short === "TP" ? r.label : `${r.short} · ${r.note}`}</option>
            ))}
            <option value="off">No limit (turn off)</option>
          </select>
        </label>
        <label className="block">
          {pinHash ? "Your parental PIN" : "Choose a 4-digit PIN"}
          <input name="pin" required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} autoComplete="off" type="password" className={field} />
        </label>
        <button className="btn brand-gradient rounded-xl px-5 py-2.5 font-semibold">Save</button>
      </form>
      <p className="text-xs text-mist">
        Ratings follow the French signalétique: Tous publics, -10, -12, -16, -18. Davimaxx Music tracks are Tous publics unless the artist sets a rating.
      </p>
    </div>
  );
}
