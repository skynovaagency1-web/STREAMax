/** Listen and watch time reporting, shared by the music player and the TV player. */

export const HEARTBEAT_SEC = 30;
/** Fired on window when a TV video starts, so the music player pauses. */
export const VIDEO_PLAY_EVENT = "davimax:video-play";

export type UsageContentType = "music_track" | "video";

export function sendHeartbeat(contentType: UsageContentType, contentId: string, seconds = HEARTBEAT_SEC) {
  const body = JSON.stringify({ content_type: contentType, content_id: contentId, seconds_consumed: seconds });
  try {
    // keepalive lets the last beat go out while the page closes.
    fetch("/api/usage/heartbeat", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {}
}
