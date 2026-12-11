import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { routeRequest } from "@davimax/core";

/**
 * 1. Sends each host to its product: music.davimaxx.com serves /music, tv.davimaxx.com the TV pages.
 *    A product switched off (DAVIMAX_MUSIC_ENABLED / DAVIMAX_TV_ENABLED = "false") shows "coming soon".
 * 2. Refreshes the Supabase session cookie (no-op in demo mode).
 */
export async function proxy(request: NextRequest) {
  const decision = routeRequest(request.headers.get("host"), request.nextUrl.pathname, {
    music: process.env.DAVIMAX_MUSIC_ENABLED !== "false",
    tv: process.env.DAVIMAX_TV_ENABLED !== "false",
  });
  if (decision.type === "redirect") {
    return NextResponse.redirect(new URL(decision.url + request.nextUrl.search), 308);
  }

  const rewriteTo = decision.type === "rewrite" ? new URL(decision.path + request.nextUrl.search, request.url) : null;
  const pass = () => (rewriteTo ? NextResponse.rewrite(rewriteTo, { request }) : NextResponse.next({ request }));
  let response = pass();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = pass();
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  await supabase.auth.getUser();
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|api/stripe/webhook).*)"],
};
