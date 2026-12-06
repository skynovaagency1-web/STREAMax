import { NextResponse, type NextRequest } from "next/server";
import { CONTACT_TOPICS, validateContactForm, type ContactTopic } from "@davimax/core/apply";
import { authEnabled } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

const str = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").slice(0, max);

/** Contact form: saves the message for the team (/admin/messages). Demo mode: nothing is saved. */
export async function POST(request: NextRequest) {
  const f = await request.formData().catch(() => null);
  const lang = f?.get("lang") === "fr" ? "fr" : "en";
  const back = (q: string) => NextResponse.redirect(new URL(`/contact?${lang === "fr" ? "lang=fr&" : ""}${q}`, request.url), 303);
  if (!f) return back("error=form");
  if (str(f, "website", 200)) return back("sent=1"); // honeypot: bots fill every field

  const topic = str(f, "topic", 20) as ContactTopic;
  const form = { name: str(f, "name", 200).trim(), email: str(f, "email", 200).trim(), topic, message: str(f, "message", 6000).trim() };
  const errors = validateContactForm(form);
  if (errors.length) return back(`error=${errors.join(",")}`);
  if (!authEnabled) return back("sent=demo");

  const viewer = await getViewer();
  const { error } = await createSupabaseAdmin().from("contact_messages").insert({
    name: form.name, email: form.email, topic: CONTACT_TOPICS.includes(topic) ? topic : "other", message: form.message, lang, user_id: viewer?.id ?? null,
  });
  return error ? back("error=save") : back("sent=1");
}
