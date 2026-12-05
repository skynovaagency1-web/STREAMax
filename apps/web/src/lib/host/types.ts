export type HostLang = "en" | "fr";

/** A song the host can offer. Only real, playable catalogue tracks: the host never invents songs. */
export interface HostSong {
  id: string;
  title: string;
  artist: string;
  genres: string[];
  moods: string[];
  durationSec: number;
  premium: boolean;
}

export interface HostLink {
  href: string;
  label: string;
}

export interface HostReply {
  reply: string;
  lang: HostLang;
  songs: HostSong[];
  links: HostLink[];
  /** "claude" when the AI answered, "local" for the built-in host. */
  source: "claude" | "local";
}

export interface HostTurn {
  role: "user" | "assistant";
  content: string;
}
