import "server-only";
import type { ContactTopic } from "@davimax/core/apply";
import { creatorsLive } from "./creators";
import { createSupabaseAdmin } from "./supabase/server";

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
  lang: "en" | "fr";
  handled: boolean;
  createdAt: string;
}

const DEMO: ContactMessage[] = [
  { id: 3, name: "Aminata Diallo", email: "aminata@example.com", topic: "creator", lang: "fr", handled: false, createdAt: "2026-12-06T09:12:00Z",
    message: "Bonjour, je suis réalisatrice à Dakar. Est-ce que je peux être payée en francs CFA sur un compte Wave ou seulement par banque ?" },
  { id: 2, name: "Kwame Mensah", email: "kwame@example.com", topic: "creator", lang: "en", handled: false, createdAt: "2026-12-05T17:40:00Z",
    message: "Hi, I produce Afrobeats in Accra. Do I need a Ghana TIN before applying, or can I send it later?" },
  { id: 1, name: "Claire Martin", email: "claire@example.com", topic: "viewer", lang: "fr", handled: true, createdAt: "2026-12-04T11:05:00Z",
    message: "Je n'arrive pas à activer le contrôle parental sur la télé du salon." },
];

export async function listMessages(): Promise<ContactMessage[]> {
  if (!creatorsLive) return DEMO;
  const { data } = await createSupabaseAdmin().from("contact_messages").select("*").order("created_at", { ascending: false }).limit(200);
  return (data ?? []).map((r) => ({
    id: r.id, name: r.name, email: r.email, topic: r.topic, message: r.message, lang: r.lang === "fr" ? "fr" : "en", handled: r.handled, createdAt: r.created_at,
  }));
}
