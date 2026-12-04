import { notFound } from "next/navigation";
import { getTitleBySlug, publicTitle, titleAccess } from "@davimax/core";
import { Player } from "@/components/Player";
import { getEntitlements } from "@/lib/entitlements";

/**
 * The access check runs here, on the server: the video address is only sent to the
 * browser when the viewer's plan or a rental/purchase allows it.
 */
export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ s?: string; e?: string }>;
}) {
  const t = getTitleBySlug((await params).slug);
  if (!t) notFound();
  const { s, e } = await searchParams;
  const season = t.seasons?.find((x) => x.number === Number(s ?? 1));
  const episode = season?.episodes.find((x) => x.number === Number(e ?? 1));

  const access = titleAccess(await getEntitlements(), t);
  const src = access === "locked" ? null : (episode?.streamUrl ?? t.streamUrl);

  return (
    <Player
      title={publicTitle(t)}
      subtitle={episode && season ? `S${season.number} E${episode.number} · ${episode.title}` : undefined}
      src={src}
      unlockedBy={access === "purchase" ? "purchase" : "plan"}
      durationMin={episode?.durationMin}
    />
  );
}
