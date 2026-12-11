import { NextResponse, type NextRequest } from "next/server";
import { applicationCountryName, linkLabel, validateApplicationForm, type CreatorApplicationForm } from "@davimax/core/apply";
import { countryInfo } from "@davimax/core/countries";
import { authEnabled } from "@/lib/env";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { getViewer } from "@/lib/viewer";

const str = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").slice(0, max).trim();

/**
 * "Join Davimaxx": an artist or filmmaker from any country applies. The application lands in the
 * admin review queue (/admin/creators) as "New application". Demo mode: nothing is saved.
 */
export async function POST(request: NextRequest) {
  const f = await request.formData().catch(() => null);
  const lang = f?.get("lang") === "fr" ? "fr" : "en";
  const back = (q: string) => NextResponse.redirect(new URL(`/join?${lang === "fr" ? "lang=fr&" : ""}${q}`, request.url), 303);
  if (!f) return back("error=form");
  if (str(f, "website", 200)) return back("sent=1"); // honeypot

  const form: CreatorApplicationForm = {
    kind: str(f, "kind", 20) === "artist" ? "artist" : "filmmaker",
    name: str(f, "name", 100),
    legalName: str(f, "legalName", 140),
    email: str(f, "email", 200).toLowerCase(),
    country: str(f, "country", 4).toUpperCase(),
    countryOther: str(f, "countryOther", 80),
    city: str(f, "city", 100),
    bio: str(f, "bio", 1300),
    genres: str(f, "genres", 200).split(",").map((g) => g.trim()).filter(Boolean).slice(0, 6),
    links: [str(f, "link1", 300), str(f, "link2", 300), str(f, "link3", 300)].filter(Boolean),
    ageConfirmed: f.get("age") === "on",
    rightsConfirmed: f.get("rights") === "on",
    privacyAccepted: f.get("privacy") === "on",
  };
  const errors = validateApplicationForm(form);
  if (errors.length) return back(`kind=${form.kind}&error=${errors.join(",")}`);
  if (!authEnabled) return back(`sent=demo&kind=${form.kind}&country=${form.country}`);

  const viewer = await getViewer();
  const info = countryInfo(form.country);
  const flags = info.route === "manual" ? [`Paid by bank transfer: Stripe can't pay ${applicationCountryName(form)} directly`] : [];
  const { error } = await createSupabaseAdmin().from("creator_applications").insert({
    user_id: viewer?.id ?? null,
    kind: form.kind,
    name: form.name,
    legal_name: form.legalName,
    email: form.email,
    country: applicationCountryName(form),
    country_code: form.country,
    city: form.city,
    bio: form.bio,
    genres: form.genres,
    links: form.links.map((url) => ({ label: linkLabel(url), url })),
    flags,
    lang,
  });
  if (error) return back(error.code === "23505" ? "error=already" : "error=save");
  return back(`sent=1&kind=${form.kind}&country=${form.country}`);
}
