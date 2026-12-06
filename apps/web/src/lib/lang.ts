/** Public info pages (about, contact, FAQ, creators, join) come in English and French: ?lang=fr. */
export type Lang = "en" | "fr";
export const pickLang = (v: string | string[] | undefined): Lang => (v === "fr" ? "fr" : "en");
/** Pick the text for a language. */
export const tr = (lang: Lang, en: string, fr: string) => (lang === "fr" ? fr : en);
