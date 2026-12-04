import { NextResponse, type NextRequest } from "next/server";
import { getArtist, getTrack } from "@davimax/core";
import { authEnabled } from "@/lib/env";
import { createSupabaseServer } from "@/lib/supabase/server";

/**
 * The signed-in listener's library: followed artists, liked tracks, playlists.
 * Demo mode keeps the library in the browser instead, so this answers 404 there.
 */
export async function GET() {
  const ctx = await context();
  if (!ctx) return NextResponse.json({ error: "Not signed in" }, { status: authEnabled ? 401 : 404 });
  const { supabase, userId } = ctx;
  const [follows, liked, playlists] = await Promise.all([
    supabase.from("follows").select("artist_id").eq("user_id", userId),
    supabase.from("liked_tracks").select("track_id").eq("user_id", userId),
    supabase.from("playlists").select("id, name, track_ids").eq("user_id", userId).order("created_at"),
  ]);
  return NextResponse.json({
    follows: (follows.data ?? []).map((r) => r.artist_id),
    liked: (liked.data ?? []).map((r) => r.track_id),
    playlists: (playlists.data ?? []).map((p) => ({ id: p.id, name: p.name, trackIds: p.track_ids })),
  });
}

type Action =
  | { action: "follow"; artistId: string; on: boolean }
  | { action: "like"; trackId: string; on: boolean }
  | { action: "createPlaylist"; name: string }
  | { action: "addToPlaylist"; playlistId: string; trackId: string }
  | { action: "deletePlaylist"; playlistId: string };

export async function POST(request: NextRequest) {
  const ctx = await context();
  if (!ctx) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const { supabase, userId } = ctx;
  const body = (await request.json().catch(() => null)) as Action | null;
  if (!body) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  switch (body.action) {
    case "follow":
      if (!getArtist(body.artistId)) break;
      if (body.on) await supabase.from("follows").upsert({ user_id: userId, artist_id: body.artistId });
      else await supabase.from("follows").delete().eq("user_id", userId).eq("artist_id", body.artistId);
      return NextResponse.json({ ok: true });
    case "like":
      if (!getTrack(body.trackId)) break;
      if (body.on) await supabase.from("liked_tracks").upsert({ user_id: userId, track_id: body.trackId });
      else await supabase.from("liked_tracks").delete().eq("user_id", userId).eq("track_id", body.trackId);
      return NextResponse.json({ ok: true });
    case "createPlaylist": {
      const name = String(body.name ?? "").trim().slice(0, 80);
      if (!name) break;
      const { data } = await supabase.from("playlists").insert({ user_id: userId, name }).select("id").single();
      return NextResponse.json({ ok: true, id: data?.id });
    }
    case "addToPlaylist": {
      if (!getTrack(body.trackId)) break;
      const { data } = await supabase.from("playlists").select("track_ids").eq("id", body.playlistId).eq("user_id", userId).single();
      if (!data) break;
      const ids: string[] = data.track_ids ?? [];
      if (!ids.includes(body.trackId)) {
        await supabase
          .from("playlists")
          .update({ track_ids: [...ids, body.trackId], updated_at: new Date().toISOString() })
          .eq("id", body.playlistId);
      }
      return NextResponse.json({ ok: true });
    }
    case "deletePlaylist":
      await supabase.from("playlists").delete().eq("id", body.playlistId).eq("user_id", userId);
      return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ error: "Bad request" }, { status: 400 });
}

async function context() {
  if (!authEnabled) return null;
  const supabase = await createSupabaseServer();
  const { data } = await supabase.auth.getUser();
  return data.user ? { supabase, userId: data.user.id } : null;
}
