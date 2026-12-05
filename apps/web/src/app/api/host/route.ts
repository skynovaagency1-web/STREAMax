import { NextResponse } from "next/server";
import { localReply } from "@/lib/host/brain";
import { claudeAvailable, claudeReply } from "@/lib/host/claude";
import type { HostLang, HostTurn } from "@/lib/host/types";

/** Karaoke host replies. Uses Claude when ANTHROPIC_API_KEY is set, the built-in host otherwise. */

const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 20; // 20 messages a minute per visitor
}

export async function POST(req: Request) {
  let body: { messages?: HostTurn[]; lang?: HostLang; forceLang?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "bad request" }, { status: 400 });
  }
  const lang: HostLang = body.lang === "fr" ? "fr" : "en";
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-12)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));
  // The conversation must start and end with the visitor.
  while (history.length && history[0].role !== "user") history.shift();
  const last = history.at(-1);
  if (!last || last.role !== "user" || !last.content.trim()) return NextResponse.json({ error: "empty" }, { status: 400 });

  const ip = req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? "anon";
  if (limited(ip)) {
    return NextResponse.json(
      { reply: lang === "fr" ? "Doucement superstar, je reprends mon souffle ! Réessaie dans une minute." : "Easy, superstar, let me catch my breath! Try again in a minute.", lang, songs: [], links: [], source: "local" },
      { status: 429 },
    );
  }

  if (claudeAvailable()) {
    try {
      return NextResponse.json(await claudeReply(history, lang));
    } catch (e) {
      console.error("Host: Claude failed, using the built-in host", e);
    }
  }
  return NextResponse.json(localReply(last.content, lang, Boolean(body.forceLang)));
}
