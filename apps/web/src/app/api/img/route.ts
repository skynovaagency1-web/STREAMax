import { NextResponse } from "next/server";
import { allowedImageHost } from "@/lib/img";

/**
 * Image relay for film and artist artwork hosted on Wikimedia Commons and the Internet Archive.
 * Browsers hotlinking dozens of Commons thumbnails get throttled (broken posters), so the
 * Worker fetches each image once with a proper User-Agent and lets Cloudflare cache it.
 * Only the allow-listed hosts can be fetched, so this is not an open proxy.
 */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("u");
  let target: URL;
  try {
    target = new URL(raw ?? "");
  } catch {
    return new NextResponse("Bad image URL", { status: 400 });
  }
  if (
    target.protocol !== "https:" ||
    !allowedImageHost(target.hostname)
  ) {
    return new NextResponse("Host not allowed", { status: 403 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      headers: {
        "User-Agent":
          "DavimaxImageRelay/1.0 (+https://streamax.skynovaagency.workers.dev)",
        Accept: "image/*,audio/*",
      },
      redirect: "follow",
      // Cloudflare edge cache for the subrequest (ignored outside Workers).
      cf: { cacheEverything: true, cacheTtl: 60 * 60 * 24 * 30 },
    } as RequestInit);
  } catch {
    return new NextResponse("Image unavailable", { status: 502 });
  }

  const type = upstream.headers.get("content-type") ?? "";
  const finalHost = new URL(upstream.url || target.href).hostname;
  if (
    !upstream.ok ||
    !(type.startsWith("image/") || type.startsWith("audio/")) ||
    !allowedImageHost(finalHost)
  ) {
    return new NextResponse("Image unavailable", {
      status: 502,
      headers: { "Cache-Control": "public, max-age=300" },
    });
  }
  return new NextResponse(upstream.body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=2592000, s-maxage=2592000, immutable",
    },
  });
}
