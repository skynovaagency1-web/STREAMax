"use client";

import Link from "next/link";
import type { PlayableTrack } from "@/lib/music";
import { useMusic } from "./MusicProvider";
import { usePlan } from "../PlanProvider";
import { Cover } from "./Cover";
import { PlayButton } from "./PlayButton";
import { TrackList } from "./TrackList";

interface ArtistCard {
  id: string;
  slug: string;
  name: string;
  from: string;
  to: string;
  image?: string;
}

export function LibraryView({ tracks, artists }: { tracks: PlayableTrack[]; artists: ArtistCard[] }) {
  const m = useMusic();
  const { mode, signedIn } = usePlan();
  const byId = new Map(tracks.map((t) => [t.id, t]));
  const liked = m.library.liked.map((id) => byId.get(id)).filter(Boolean) as PlayableTrack[];
  const followed = artists.filter((a) => m.library.follows.includes(a.id));

  return (
    <div className="mt-8 space-y-12">
      {mode === "demo" || !signedIn ? (
        <p className="text-sm text-mist">Saved in this browser. {mode === "live" && <Link href="/login?next=/music/library" className="underline">Sign in</Link>} {mode === "live" && "to keep it on every device."}</p>
      ) : null}

      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-bold">Liked songs</h2>
          {liked.length > 0 && <PlayButton tracks={liked} />}
        </div>
        {liked.length ? <div className="mt-3"><TrackList tracks={liked} /></div> : <Empty>Tap the heart on any song to save it here.</Empty>}
      </section>

      <section>
        <h2 className="font-display text-xl font-bold">Your playlists</h2>
        {m.library.playlists.length ? (
          <div className="mt-4 space-y-8">
            {m.library.playlists.map((p) => {
              const list = p.trackIds.map((id) => byId.get(id)).filter(Boolean) as PlayableTrack[];
              return (
                <div key={p.id} className="glass rounded-[2rem] p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="font-display text-lg font-bold">{p.name}</h3>
                    <span className="text-xs text-mist">{list.length} songs</span>
                    <div className="ml-auto flex items-center gap-2">
                      {list.length > 0 && <PlayButton tracks={list} />}
                      <button onClick={() => m.deletePlaylist(p.id)} className="rounded-full px-3 py-2 text-xs text-mist ring-1 ring-white/15 hover:text-white">
                        Delete
                      </button>
                    </div>
                  </div>
                  {list.length > 0 && <div className="mt-3"><TrackList tracks={list} /></div>}
                </div>
              );
            })}
          </div>
        ) : (
          <Empty>Use the + next to any song to start a playlist.</Empty>
        )}
        <button
          onClick={() => m.createPlaylist(`My playlist ${m.library.playlists.length + 1}`)}
          className="mt-4 rounded-full px-4 py-2 text-sm ring-1 ring-white/20 hover:bg-white/10"
        >
          + New playlist
        </button>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold">Artists you follow</h2>
        {followed.length ? (
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {followed.map((a) => (
              <Link key={a.id} href={`/music/artist/${a.slug}`} className="text-center">
                <Cover from={a.from} to={a.to} image={a.image} className="mx-auto aspect-square w-full rounded-full" />
                <p className="mt-2 text-sm font-semibold">{a.name}</p>
              </Link>
            ))}
          </div>
        ) : (
          <Empty>Follow artists to hear about their new releases.</Empty>
        )}
      </section>
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="mt-3 rounded-2xl border border-dashed border-white/10 p-5 text-sm text-mist">{children}</p>;
}
