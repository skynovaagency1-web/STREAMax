import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { TITLES, getCreator, getPlan, getTitleBySlug, getTrack, publicTitle, ratingAllowed, ratingInfo, soundtrackFor } from "@davimax/core";
import { getEntitlements } from "@/lib/entitlements";
import { toPlayable } from "@/lib/music";
import { FilmSoundtrack } from "@/components/tv/FilmSoundtrack";
import { releasesForFilm } from "@/lib/uploadedMusic";
import { getParental } from "@/lib/parental";
import { ReportButton } from "@/components/ReportButton";
import { KeyArt } from "@/components/KeyArt";
import { AccessBadge, Meta } from "@/components/Badges";
import { PosterRow } from "@/components/PosterRow";
import { Episodes } from "@/components/Episodes";
import { BuyButtons } from "@/components/BuyButtons";
import { MyListButton } from "@/components/tv/MyListButton";

export function generateStaticParams() {
  return TITLES.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const t = getTitleBySlug((await params).slug);
  return t ? { title: t.name, description: t.synopsis } : {};
}

export default async function TitlePage({ params }: { params: Promise<{ slug: string }> }) {
  const t = getTitleBySlug((await params).slug);
  if (!t) notFound();
  const creator = t.source.type === "creator" ? getCreator(t.source.creatorId) : undefined;
  const { limit } = await getParental();
  if (!ratingAllowed(t.rating, limit)) return <ParentalBlock rating={t.rating} />;
  const soundtrack = soundtrackFor(t.slug);
  const music = soundtrack
    ? toPlayable(soundtrack.trackIds.map((id) => getTrack(id)).filter((x): x is NonNullable<typeof x> => Boolean(x)), await getEntitlements())
    : [];
  // Music that Davimaxx artists uploaded for this film (approved), listed first.
  const linked = await releasesForFilm(t.id);
  const scored = linked.some((r) => r.releaseType === "soundtrack");
  const allMusic = [...linked.flatMap((r) => r.tracks), ...music];
  const musicNote = linked.length
    ? `${scored ? "Original score" : "Music"} by ${[...new Set(linked.map((r) => r.artistName))].join(", ")}${soundtrack ? `. ${soundtrack.note}` : "."}`
    : soundtrack?.note ?? "";
  const similar = TITLES.filter((o) => o.id !== t.id && o.genres.some((g) => t.genres.includes(g)) && ratingAllowed(o.rating, limit));

  return (
    <div className="space-y-12">
      <section className="relative">
        <KeyArt title={t} variant="backdrop" className="absolute inset-0 h-[560px] opacity-70" />
        <div className="absolute inset-0 h-[560px] bg-gradient-to-b from-transparent via-ink-950/70 to-ink-950" />
        <div className="relative mx-auto grid max-w-[1400px] gap-8 px-4 pt-16 sm:px-8 md:grid-cols-[260px_1fr] md:pt-24">
          <KeyArt title={t} className="hidden aspect-[2/3] rounded-card shadow-2xl ring-1 ring-white/15 md:block" />
          <div className="max-w-2xl self-end">
            <div className="mb-3 flex items-center gap-2">
              <AccessBadge title={t} />
              {t.source.type === "public-domain" && (
                <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs text-mist">Public domain classic</span>
              )}
              {creator && (
                <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[11px] text-amber">
                  Creator original · @{creator.handle}
                </span>
              )}
            </div>
            <h1 className="font-display text-4xl font-semibold sm:text-5xl">{t.name}</h1>
            <p className="mt-2 text-lg text-white/80 italic">{t.tagline}</p>
            <div className="mt-4"><Meta title={t} /></div>
            <p className="mt-4 text-mist">{t.synopsis}</p>
            {t.director && <p className="mt-2 text-sm text-mist">Directed by <span className="text-white">{t.director}</span></p>}
            {t.source.type === "public-domain" && (
              <p className="mt-1 text-xs text-mist/70">
                Silent film. Video courtesy of the{" "}
                <a
                  href={`https://archive.org/details/${encodeURIComponent(t.source.archiveId)}`}
                  className="underline hover:text-white"
                  target="_blank"
                  rel="noreferrer"
                >
                  Internet Archive
                </a>
                .
              </p>
            )}
            {t.source.type === "creative-commons" && (
              <p className="mt-1 text-xs text-mist/70">
                © {t.source.credit} · {t.source.license} ·{" "}
                <a
                  href={`https://archive.org/details/${encodeURIComponent(t.source.archiveId)}`}
                  className="underline hover:text-white"
                  target="_blank"
                  rel="noreferrer"
                >
                  source
                </a>
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href={`/watch/${t.slug}`}
                className="btn brand-gradient inline-flex items-center gap-2 rounded-2xl px-6 py-3 font-semibold text-on-accent"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
                {t.kind === "series" ? "Play S1 E1" : "Play"}
              </Link>
              <MyListButton titleId={t.id} />
              {t.ppv && <BuyButtons title={publicTitle(t)} />}
              <span className="text-sm text-mist">
                {t.ppv ? `Or included with ${getPlan(t.minPlan).name}` : t.minPlan === "free" ? "Free with ads, or ad-free on any paid plan" : `Included with ${getPlan(t.minPlan).name}`}
              </span>
            </div>
            <div className="mt-4">
              <ReportButton itemType="title" itemId={t.id} />
            </div>
          </div>
        </div>
      </section>

      {t.seasons && <Episodes slug={t.slug} seasons={publicTitle(t).seasons!} />}

      {allMusic.length > 0 && (
        <FilmSoundtrack tracks={allMusic} note={musicNote} heading={scored || soundtrack?.kind === "score" ? "Original score" : "Soundtrack & featured music"} />
      )}

      <PosterRow label="More like this" titles={similar.map(publicTitle)} />
    </div>
  );
}

function ParentalBlock({ rating }: { rating: Parameters<typeof ratingInfo>[0] }) {
  return (
    <div className="mx-auto max-w-lg px-4 pt-24 text-center">
      <p className="label">Parental controls</p>
      <h1 className="font-display mt-2 text-3xl font-semibold">This title is rated {ratingInfo(rating).short}</h1>
      <p className="mt-3 text-mist">It is hidden on this profile. Enter the parental PIN to change the limit.</p>
      <Link href="/account/parental" className="btn brand-gradient mt-6 inline-block rounded-full px-5 py-2.5 text-sm font-semibold">
        Parental controls
      </Link>
    </div>
  );
}
