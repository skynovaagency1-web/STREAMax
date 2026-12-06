"use client";

import { useEffect, useState } from "react";
import { takeDraft } from "@/lib/draftStore";
import Link from "next/link";
import { AGE_RATINGS, FILM_SYNC_DEFAULT_BPS, FILM_SYNC_MAX_BPS, FILM_SYNC_MIN_BPS, validateUpload, type AgeRating, type UploadDeclaration } from "@davimax/core/compliance";

/**
 * Upload form. The declaration (rights, non-exclusive licence, age rating, SACEM) is
 * checked here and again on the server (/api/uploads), then the upload waits in the
 * moderation queue. The media file goes to Cloudflare Stream / R2 in the next step.
 */
export function UploadForm({
  defaultKind = "track", wizard = false, soundtracks = [], films = [],
}: {
  defaultKind?: "film" | "episode" | "track";
  /** Inside the Creator Studio "New release" wizard: no outer card, format already chosen. */
  wizard?: boolean;
  /** Davimax Music releases a film can attach as its soundtrack. */
  soundtracks?: string[];
  /** The creator's Davimax films a score can be linked to. */
  films?: string[];
} = {}) {
  const [releaseType, setReleaseType] = useState<"single" | "ep" | "album">("single");
  const [files, setFiles] = useState<File[]>([]);
  const [pricing, setPricing] = useState("free");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [kind, setKind] = useState<"film" | "episode" | "track">(defaultKind);
  const [title, setTitle] = useState("");
  const [rating, setRating] = useState<AgeRating | "">("");
  const [rights, setRights] = useState(false);
  const [licence, setLicence] = useState(false);
  const [sacem, setSacem] = useState(false);
  const [ipi, setIpi] = useState("");
  const [iswc, setIswc] = useState("");
  const [sync, setSync] = useState(false);
  const [syncBps, setSyncBps] = useState(FILM_SYNC_DEFAULT_BPS);
  const [errors, setErrors] = useState<string[]>([]);
  const music = kind === "track";
  const [fromBooth, setFromBooth] = useState(false);

  // A take sent from the karaoke booth (/music/karaoke) arrives through IndexedDB.
  useEffect(() => {
    if (new URLSearchParams(location.search).get("draft") !== "karaoke") return;
    takeDraft("karaoke")
      .then((d) => {
        if (!d) return;
        setFile(new File([d.blob], d.name, { type: d.blob.type }));
        setKind("track");
        setTitle(d.title);
        setFromBooth(true);
      })
      .catch(() => {});
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return;
    // Release details (year, credits, pricing, ISRC, tags…) travel with the declaration.
    const meta: Record<string, string> = {};
    new FormData(e.currentTarget as HTMLFormElement).forEach((v, k) => {
      if (k.startsWith("meta.") && typeof v === "string" && v.trim()) meta[k.slice(5)] = v.trim().slice(0, 300);
    });
    if (music && files.length > 1) meta.tracklist = files.map((f) => f.name).join(" | ").slice(0, 2000);
    const declaration: UploadDeclaration = {
      kind,
      title,
      rightsConfirmed: rights,
      licenceAccepted: licence,
      rating: rating || undefined,
      sacem: music ? { member: sacem, ipi, iswc } : undefined,
      filmSync: music && sync ? { allowed: true, composerBps: syncBps } : undefined,
      meta: Object.keys(meta).length ? meta : undefined,
    };
    const local = validateUpload(declaration);
    setErrors(local);
    if (local.length) return;
    const res = await fetch("/api/uploads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(declaration) }).catch(() => null);
    if (!res?.ok) {
      const body = await res?.json().catch(() => null);
      setErrors(body?.errors ?? ["Could not submit. Please try again."]);
      return;
    }
    setProgress(0);
    const id = setInterval(() => {
      setProgress((p) => {
        const next = (p ?? 0) + 8;
        if (next >= 100) {
          clearInterval(id);
          setDone(true);
          return 100;
        }
        return next;
      });
    }, 150);
  }

  const field = "mt-1 w-full rounded-xl border border-white/10 bg-black/25 px-3 py-2.5 placeholder:text-mist/60 outline-none focus:border-violet";

  return (
    <section className={wizard ? "" : "glass rounded-card p-6"}>
      {!wizard && <h2 className="font-display text-lg font-semibold">{defaultKind === "track" ? "Upload new music" : "Upload a new title"}</h2>}
      {done ? (
        <div className="mt-6 rounded-2xl glass p-5 text-white">
          <p className="font-semibold">Submitted for review</p>
          <p className="mt-1 text-sm">It is in the moderation queue. We check every upload for rights, rating and quality, and reply within 48 hours.</p>
          <button onClick={() => { setDone(false); setFile(null); setFiles([]); setProgress(null); setTitle(""); setRights(false); setLicence(false); }} className="mt-4 text-sm underline">
            Upload another
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-5 space-y-4 text-sm">
          {fromBooth && (
            <p className="rounded-2xl bg-white/5 px-4 py-3 text-xs text-mist">
              Your take from the karaoke booth is attached. Only publish it if the backing track is free to use or yours, and the lyrics are your own.
            </p>
          )}
          <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-white/15 p-6 text-center transition hover:border-violet">
            <input
              type="file"
              multiple={music && releaseType !== "single"}
              accept={music ? "audio/wav,audio/flac,audio/mpeg,audio/*" : "video/mp4,video/quicktime,video/x-matroska,video/*"}
              className="sr-only"
              onChange={(e) => { const list = Array.from(e.target.files ?? []); setFiles(list); setFile(list[0] ?? null); }}
            />
            <p className="font-semibold">
              {files.length > 1 ? `${files.length} tracks chosen` : file ? file.name : music ? (releaseType === "single" ? "Drop your track or click to choose" : "Drop all the tracks of your release") : "Drop your video or click to choose"}
            </p>
            <p className="mt-1 text-xs text-mist">{music ? "WAV, FLAC or MP3. Goes to Davimax Music." : "MP4, MOV or MKV, 1080p or 4K. Goes to Davimax TV."}</p>
          </label>
          {music && files.length > 1 && (
            <ol className="rounded-2xl bg-white/5 px-4 py-3 text-xs text-mist">
              {files.map((f, k) => <li key={f.name + k}>{String(k + 1).padStart(2, "0")} · {f.name}</li>)}
            </ol>
          )}
          {music ? (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                Release type
                <select name="meta.releaseType" className={field} value={releaseType} onChange={(e) => setReleaseType(e.target.value as typeof releaseType)}>
                  <option value="single">Single</option>
                  <option value="ep">EP</option>
                  <option value="album">Album</option>
                </select>
              </label>
              <label className="block">
                Artist / composer
                <input name="meta.artist" className={field} placeholder="Name shown on Davimax" />
              </label>
              <label className="block">
                ISRC <span className="text-mist">(optional)</span>
                <input name="meta.isrc" className={field} placeholder="FR-XXX-26-00001" />
              </label>
              <label className="block">
                Genre / mood tags
                <input name="meta.tags" className={field} placeholder="Piano, cinematic, calm" />
              </label>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                Release year
                <input name="meta.year" inputMode="numeric" maxLength={4} className={field} placeholder="2026" />
              </label>
              <label className="block">
                Genre
                <input name="meta.genre" className={field} placeholder="Drama, documentary…" />
              </label>
              <label className="block">
                Director
                <input name="meta.director" className={field} placeholder="Who directed it" />
              </label>
              <label className="block">
                Cast <span className="text-mist">(optional)</span>
                <input name="meta.cast" className={field} placeholder="Main actors" />
              </label>
              <label className="col-span-2 block">
                Subtitles <span className="text-mist">(.srt or .vtt, optional)</span>
                <input type="file" multiple accept=".srt,.vtt" className="mt-1 block w-full text-xs" />
              </label>
            </div>
          )}
          <label className="block">
            Title
            <input required value={title} onChange={(e) => setTitle(e.target.value)} className={field} placeholder={music ? "My first single" : "My first feature"} />
          </label>
          <label className="block">
            {music ? "Description" : "Synopsis"}
            <textarea required rows={3} className={field} placeholder={music ? "Credits, lyrics, story behind the song" : "What's it about?"} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              Type
              <select className={field} value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); setFile(null); }}>
                <option value="track">Music track</option>
                <option value="film">Film</option>
                <option value="episode">Series episode</option>
              </select>
            </label>
            <label className="block">
              Availability
              {music ? (
                <select name="meta.pricing" className={field} value={pricing} onChange={(e) => setPricing(e.target.value)}>
                  <option value="free">Streaming: free with ads</option>
                  <option value="premium">Streaming: Music Premium only</option>
                  <option value="purchase">Streaming + purchase (download)</option>
                </select>
              ) : (
                <select name="meta.pricing" className={field} value={pricing} onChange={(e) => setPricing(e.target.value)}>
                  <option value="free">Free with ads</option>
                  <option value="ppv">Rent or buy</option>
                  <option value="standard">Subscribers only</option>
                </select>
              )}
            </label>
          </div>
          {pricing === "ppv" && !music && (
            <div className="grid grid-cols-2 gap-3">
              <label className="block">Rent price (48h, €)<input name="meta.rentPrice" inputMode="decimal" className={field} defaultValue="2.99" /></label>
              <label className="block">Buy price (€)<input name="meta.buyPrice" inputMode="decimal" className={field} defaultValue="7.99" /></label>
            </div>
          )}
          {pricing === "purchase" && music && (
            <label className="block">Download price (€)<input name="meta.buyPrice" inputMode="decimal" className={field} defaultValue={releaseType === "single" ? "1.29" : "7.99"} /></label>
          )}
          {!music && (
            <label className="block">
              Soundtrack <span className="text-mist">(optional: attach a Davimax Music release)</span>
              <select name="meta.soundtrack" className={field} defaultValue="">
                <option value="">None</option>
                {soundtracks.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
          )}
          {music && films.length > 0 && (
            <label className="block">
              Official score of <span className="text-mist">(optional: one of your Davimax films)</span>
              <select name="meta.scoreOf" className={field} defaultValue="">
                <option value="">Not a film score</option>
                {films.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </label>
          )}
          <label className="block">
            Age rating {music && <span className="text-mist">(optional for music)</span>}
            <select required={!music} className={field} value={rating} onChange={(e) => setRating(e.target.value as AgeRating | "")}>
              <option value="">{music ? "Tous publics (default)" : "Choose a rating"}</option>
              {AGE_RATINGS.map((r) => (
                <option key={r.id} value={r.id}>{r.short === "TP" ? r.label : `${r.short} · ${r.label}`}</option>
              ))}
            </select>
          </label>

          {music && (
            <fieldset className="space-y-3 rounded-2xl border border-white/10 p-4">
              <legend className="label px-1">SACEM</legend>
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={sacem} onChange={(e) => setSacem(e.target.checked)} />
                <span>I am a SACEM member (or another collecting society) for this work.</span>
              </label>
              {sacem && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    IPI number
                    <input required inputMode="numeric" value={ipi} onChange={(e) => setIpi(e.target.value)} className={field} placeholder="9 to 11 digits" />
                  </label>
                  <label className="block">
                    ISWC <span className="text-mist">(optional)</span>
                    <input value={iswc} onChange={(e) => setIswc(e.target.value)} className={field} placeholder="T-123.456.789-0" />
                  </label>
                </div>
              )}
              <p className="text-xs text-mist">Davimax declares plays of SACEM works so authors are paid their rights. This is separate from your 70% share.</p>
            </fieldset>
          )}

          {music && (
            <fieldset className="space-y-3 rounded-2xl border border-white/10 p-4">
              <legend className="label px-1">Available for Davimax film sync</legend>
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={sync} onChange={(e) => setSync(e.target.checked)} />
                <span>Let independent filmmakers on Davimax use this track in their films.</span>
              </label>
              {sync && (
                <label className="block">
                  Your share when a film uses it: <strong>{syncBps / 100}%</strong> of the film&apos;s creator 70%
                  <input
                    type="range" min={FILM_SYNC_MIN_BPS} max={FILM_SYNC_MAX_BPS} step={500} value={syncBps}
                    onChange={(e) => setSyncBps(Number(e.target.value))}
                    className="mt-2 w-full accent-[#cdb69e]"
                  />
                  <span className="mt-1 block text-xs text-mist">
                    Example: a film earns €100. The creators get €70: you get €{((70 * syncBps) / 10000).toFixed(2)}, the filmmaker €{(70 - (70 * syncBps) / 10000).toFixed(2)}. Paid monthly.
                  </span>
                </label>
              )}
              <p className="text-xs text-mist">Only Davimax films. You keep your rights and can switch it off for new films at any time.</p>
            </fieldset>
          )}

          <fieldset className="space-y-2">
            <legend className="sr-only">Rights and licence</legend>
            <label className="flex items-start gap-2">
              <input required type="checkbox" className="mt-1" checked={rights} onChange={(e) => setRights(e.target.checked)} />
              <span>
                I confirm I own or control all rights in this upload ({music ? "recording, composition, lyrics, artwork" : "images, music, script, performers"}) and that it breaks no law.
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input required type="checkbox" className="mt-1" checked={licence} onChange={(e) => setLicence(e.target.checked)} />
              <span>
                I give Davimax a non-exclusive, worldwide licence to host, stream and sell it, with 70% of revenue to me and 30% to Davimax. I keep my rights and can remove it at any time.{" "}
                <Link href="/legal/terms#createurs" className="underline">Read the creator terms</Link>
              </span>
            </label>
          </fieldset>

          {errors.length > 0 && (
            <ul role="alert" className="list-disc space-y-1 rounded-2xl bg-white/10 px-8 py-3">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          )}
          {progress !== null && (
            <div className="h-2 overflow-hidden rounded-full bg-white/10">
              <div className="btn brand-gradient h-full transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
          <button
            disabled={!file || progress !== null}
            className="btn brand-gradient w-full rounded-2xl px-5 py-3 font-semibold text-on-accent disabled:opacity-40"
          >
            {progress !== null ? `Uploading… ${progress}%` : "Upload and submit"}
          </button>
        </form>
      )}
    </section>
  );
}
