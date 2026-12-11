/**
 * Creator verification: music artists and filmmakers apply, the Davimaxx team checks each
 * item on a list, then verifies (or rejects) the account. Verified creators can publish
 * and get paid. The same rules are used by the admin site and by the creator dashboards.
 */

export type CreatorKind = "artist" | "filmmaker";

export type VerificationStatus = "pending" | "in_review" | "changes_requested" | "verified" | "rejected" | "suspended";

export const STATUS_INFO: Record<VerificationStatus, { label: string; tone: "wait" | "ok" | "warn" | "bad" }> = {
  pending: { label: "New application", tone: "wait" },
  in_review: { label: "In review", tone: "wait" },
  changes_requested: { label: "Changes requested", tone: "warn" },
  verified: { label: "Verified", tone: "ok" },
  rejected: { label: "Rejected", tone: "bad" },
  suspended: { label: "Suspended", tone: "bad" },
};

export const isVerificationStatus = (v: unknown): v is VerificationStatus =>
  typeof v === "string" && v in STATUS_INFO;

export type CheckId =
  | "identity"
  | "profile"
  | "rights"
  | "sample"
  | "payouts"
  | "sacem"
  | "isrc"
  | "chain_of_title"
  | "ratings"
  | "company"
  | "tax"
  | "sanctions";

export interface CheckDefinition {
  id: CheckId;
  label: string;
  /** What the admin looks at / what the creator has to do. */
  help: string;
  /** Required items must be done before the account can be verified. */
  required: boolean;
}

const COMMON: CheckDefinition[] = [
  { id: "identity", label: "Identity checked", help: "Valid ID (passport, ID card or residence permit) matches the legal name. 18 or over, or a parent signs. Stripe also checks it once payouts are on.", required: true },
  { id: "profile", label: "Public profile complete", help: "Name, photo, bio, country and at least one link.", required: true },
  { id: "payouts", label: "Payout account", help: "Stripe Connect set up, bank account (IBAN) in the creator's or their company's name, so the 70% share can be paid.", required: true },
  { id: "sanctions", label: "Sanctions check", help: "Legal name checked against the EU and UN sanctions lists (required for every payment from France).", required: true },
  { id: "tax", label: "Tax details", help: "Local tax number for their country. Outside France: certificate of tax residence so the tax treaty applies.", required: true },
];

// Order on screen: identity, profile, [rights…], sanctions, tax, payouts, [optional…].
export const CHECKS: Record<CreatorKind, CheckDefinition[]> = {
  artist: [
    ...COMMON.slice(0, 2),
    { id: "rights", label: "Rights confirmed", help: "Owns or controls the master recordings and compositions (no samples without clearance).", required: true },
    { id: "sample", label: "First track reviewed", help: "At least one track listened to by the team: quality, no copyright match.", required: true },
    COMMON[4],
    COMMON[3],
    COMMON[2],
    { id: "sacem", label: "SACEM / PRO details", help: "IPI number if the artist is a SACEM (or other PRO) member. Optional.", required: false },
    { id: "isrc", label: "ISRC codes", help: "ISRC on each recording so plays are counted everywhere. Optional, Davimaxx can assign them.", required: false },
  ],
  filmmaker: [
    ...COMMON.slice(0, 2),
    { id: "chain_of_title", label: "Chain of title", help: "Proof the filmmaker owns the film: contracts, music licences, actor releases.", required: true },
    { id: "sample", label: "Screener reviewed", help: "Trailer or screener watched by the team: quality and content.", required: true },
    { id: "ratings", label: "Age ratings set", help: "Every title has a French age rating (TP, -10, -12, -16, -18).", required: true },
    COMMON[4],
    COMMON[3],
    COMMON[2],
    { id: "company", label: "Production company", help: "SIRET / company registration if the films belong to a company. Optional.", required: false },
  ],
};

export interface CreatorDocument {
  name: string;
  kind: "id" | "rights" | "contract" | "media" | "company" | "other";
  uploadedAt: string;
  /** ok = checked, to_check = waiting for the team, rejected = not acceptable. */
  state: "ok" | "to_check" | "rejected";
}

export interface CreatorContentItem {
  title: string;
  kind: "track" | "album" | "film" | "series" | "trailer";
  state: "draft" | "pending" | "approved" | "rejected";
  rating?: string;
}

export interface CreatorNote {
  by: string;
  at: string;
  text: string;
}

export interface CreatorApplication {
  id: string;
  kind: CreatorKind;
  /** Public name (stage name or studio name). */
  name: string;
  legalName: string;
  email: string;
  country: string;
  city: string;
  appliedAt: string;
  status: VerificationStatus;
  genres: string[];
  bio: string;
  links: { label: string; url: string }[];
  /** Check id -> done. Missing = not done. */
  checks: Partial<Record<CheckId, boolean>>;
  documents: CreatorDocument[];
  content: CreatorContentItem[];
  stats: { followers: number; plays30d: number; earnings30dCents: number };
  /** Things the team should look at closely. */
  flags: string[];
  notes: CreatorNote[];
}

export interface ChecklistItem extends CheckDefinition {
  done: boolean;
}

export function checklistFor(app: Pick<CreatorApplication, "kind" | "checks">): ChecklistItem[] {
  return CHECKS[app.kind].map((c) => ({ ...c, done: Boolean(app.checks[c.id]) }));
}

export interface VerificationProgress {
  done: number;
  total: number;
  /** 0-100, counting every item. */
  percent: number;
  /** Required items still open. Empty = the account can be verified. */
  missingRequired: ChecklistItem[];
  canVerify: boolean;
}

export function verificationProgress(app: Pick<CreatorApplication, "kind" | "checks">): VerificationProgress {
  const list = checklistFor(app);
  const done = list.filter((c) => c.done).length;
  const missingRequired = list.filter((c) => c.required && !c.done);
  return {
    done,
    total: list.length,
    percent: list.length ? Math.round((done / list.length) * 100) : 0,
    missingRequired,
    canVerify: missingRequired.length === 0,
  };
}

export type AdminAction = "start_review" | "verify" | "request_changes" | "reject" | "suspend" | "reinstate";

export const ACTION_LABEL: Record<AdminAction, string> = {
  start_review: "Start review",
  verify: "Verify",
  request_changes: "Request changes",
  reject: "Reject",
  suspend: "Suspend",
  reinstate: "Reinstate",
};

const NEXT_STATUS: Record<AdminAction, VerificationStatus> = {
  start_review: "in_review",
  verify: "verified",
  request_changes: "changes_requested",
  reject: "rejected",
  suspend: "suspended",
  reinstate: "verified",
};

/** Which buttons the admin sees for an account in a given status. */
export function actionsFor(status: VerificationStatus): AdminAction[] {
  switch (status) {
    case "pending":
      return ["start_review", "request_changes", "reject"];
    case "in_review":
    case "changes_requested":
      return ["verify", "request_changes", "reject"];
    case "verified":
      return ["suspend"];
    case "suspended":
      return ["reinstate", "reject"];
    case "rejected":
      return ["start_review"];
  }
}

/**
 * Applies an admin action. Returns the new status, or an error when the action is not
 * allowed (wrong status, or required checks still open when verifying).
 */
export function applyAction(
  app: Pick<CreatorApplication, "kind" | "checks" | "status">,
  action: AdminAction,
): { ok: true; status: VerificationStatus } | { ok: false; error: string } {
  if (!actionsFor(app.status).includes(action)) {
    return { ok: false, error: `Can't ${ACTION_LABEL[action].toLowerCase()} an account that is ${STATUS_INFO[app.status].label.toLowerCase()}.` };
  }
  if (action === "verify" || action === "reinstate") {
    const p = verificationProgress(app);
    if (!p.canVerify) return { ok: false, error: `Still to check: ${p.missingRequired.map((c) => c.label).join(", ")}.` };
  }
  return { ok: true, status: NEXT_STATUS[action] };
}

export const isAdminAction = (v: unknown): v is AdminAction => typeof v === "string" && v in ACTION_LABEL;
export const isCheckId = (v: unknown, kind: CreatorKind): v is CheckId => CHECKS[kind].some((c) => c.id === v);

/** Demo applications, used until Supabase is connected. */
export const DEMO_APPLICATIONS: CreatorApplication[] = [
  {
    id: "a-nadia",
    kind: "artist",
    name: "Nadia Kesse",
    legalName: "Nadia Kessé",
    email: "nadia@example.com",
    country: "France",
    city: "Lyon",
    appliedAt: "2026-12-04T08:40:00Z",
    status: "pending",
    genres: ["Soul", "Afro-jazz"],
    bio: "Singer and songwriter from Lyon. Debut EP Nuit Blanche, recorded live with a five-piece band.",
    links: [
      { label: "Instagram", url: "https://instagram.com/" },
      { label: "Bandcamp", url: "https://bandcamp.com/" },
    ],
    checks: { profile: true, rights: true },
    documents: [
      { name: "Carte d'identité.pdf", kind: "id", uploadedAt: "2026-12-04T08:41:00Z", state: "to_check" },
      { name: "Nuit Blanche - master.wav", kind: "media", uploadedAt: "2026-12-04T08:44:00Z", state: "to_check" },
    ],
    content: [
      { title: "Nuit Blanche", kind: "track", state: "pending" },
      { title: "Lumière", kind: "track", state: "draft" },
    ],
    stats: { followers: 0, plays30d: 0, earnings30dCents: 0 },
    flags: [],
    notes: [],
  },
  {
    id: "f-tunde",
    kind: "filmmaker",
    name: "Lagos Lens Studio",
    legalName: "Tunde Adebayo",
    email: "tunde@example.com",
    country: "Nigeria",
    city: "Lagos",
    appliedAt: "2026-12-03T15:20:00Z",
    status: "in_review",
    genres: ["Drama", "Thriller"],
    bio: "Independent studio making Nollywood thrillers. Feature Lagos After Dark premiered at AFRIFF 2025.",
    links: [{ label: "Website", url: "https://example.com/" }],
    checks: { identity: true, profile: true, sample: true },
    documents: [
      { name: "Passport.pdf", kind: "id", uploadedAt: "2026-12-03T15:22:00Z", state: "ok" },
      { name: "Lagos After Dark - distribution agreement.pdf", kind: "rights", uploadedAt: "2026-12-03T15:30:00Z", state: "to_check" },
      { name: "Music licence - soundtrack.pdf", kind: "rights", uploadedAt: "2026-12-03T15:31:00Z", state: "to_check" },
      { name: "Trailer.mp4", kind: "media", uploadedAt: "2026-12-03T15:35:00Z", state: "ok" },
    ],
    content: [
      { title: "Lagos After Dark", kind: "film", state: "pending", rating: "12" },
      { title: "Lagos After Dark (trailer)", kind: "trailer", state: "approved", rating: "TP" },
    ],
    stats: { followers: 0, plays30d: 0, earnings30dCents: 0 },
    flags: ["Viewer report: rating should be -16, not -12"],
    notes: [{ by: "Davimaxx team", at: "2026-12-04T10:00:00Z", text: "Screener OK. Waiting for the soundtrack licence to be checked." }],
  },
  {
    id: "a-ayo",
    kind: "artist",
    name: "Kofi Mensah",
    legalName: "Kofi Mensah",
    email: "kofi@example.com",
    country: "Ghana",
    city: "Accra",
    appliedAt: "2026-11-28T11:05:00Z",
    status: "changes_requested",
    genres: ["Highlife", "Afrobeats"],
    bio: "Highlife guitarist and producer.",
    links: [],
    checks: { identity: true, rights: true },
    documents: [
      { name: "ID card.jpg", kind: "id", uploadedAt: "2026-11-28T11:06:00Z", state: "ok" },
      { name: "Accra Nights.mp3", kind: "media", uploadedAt: "2026-11-28T11:10:00Z", state: "rejected" },
    ],
    content: [{ title: "Accra Nights", kind: "track", state: "rejected" }],
    stats: { followers: 12, plays30d: 0, earnings30dCents: 0 },
    flags: ["Copyright match: sample from a 1978 highlife record, no clearance uploaded"],
    notes: [{ by: "Davimaxx team", at: "2026-11-30T09:15:00Z", text: "Asked for the sample clearance or a version without the sample. Profile needs a photo and a link." }],
  },
  {
    id: "f-lina",
    kind: "filmmaker",
    name: "Lina Okafor",
    legalName: "Lina Okafor",
    email: "lina@example.com",
    country: "France",
    city: "Paris",
    appliedAt: "2026-11-12T10:00:00Z",
    status: "verified",
    genres: ["Documentary"],
    bio: "Documentary maker. Short films about cities and the people who keep them running.",
    links: [{ label: "Vimeo", url: "https://vimeo.com/" }],
    checks: { identity: true, profile: true, chain_of_title: true, sample: true, ratings: true, payouts: true, tax: true, sanctions: true, company: true },
    documents: [
      { name: "Passeport.pdf", kind: "id", uploadedAt: "2026-11-12T10:01:00Z", state: "ok" },
      { name: "Kbis - Okafor Films SAS.pdf", kind: "company", uploadedAt: "2026-11-12T10:02:00Z", state: "ok" },
      { name: "Contrats de cession.pdf", kind: "rights", uploadedAt: "2026-11-12T10:05:00Z", state: "ok" },
    ],
    content: [
      { title: "City of Hands", kind: "film", state: "approved", rating: "TP" },
      { title: "Sunday Jollof", kind: "series", state: "approved", rating: "10" },
    ],
    stats: { followers: 1840, plays30d: 96750, earnings30dCents: 302_400 },
    flags: [],
    notes: [{ by: "Davimaxx team", at: "2026-11-14T16:00:00Z", text: "All documents checked. Verified." }],
  },
  {
    id: "a-chopin",
    kind: "artist",
    name: "Élise Moreau",
    legalName: "Élise Moreau",
    email: "elise@example.com",
    country: "Belgium",
    city: "Brussels",
    appliedAt: "2026-11-02T14:00:00Z",
    status: "verified",
    genres: ["Classical", "Piano"],
    bio: "Pianist. Records Chopin and Satie in a small Brussels studio.",
    links: [{ label: "YouTube", url: "https://youtube.com/" }],
    checks: { identity: true, profile: true, rights: true, sample: true, payouts: true, tax: true, sanctions: true, sacem: true, isrc: true },
    documents: [
      { name: "Carte d'identité.pdf", kind: "id", uploadedAt: "2026-11-02T14:01:00Z", state: "ok" },
      { name: "SABAM membership.pdf", kind: "contract", uploadedAt: "2026-11-02T14:03:00Z", state: "ok" },
    ],
    content: [
      { title: "Nocturnes, Vol. 1", kind: "album", state: "approved" },
      { title: "Gymnopédie No. 1", kind: "track", state: "approved" },
    ],
    stats: { followers: 5210, plays30d: 148_300, earnings30dCents: 184_250 },
    flags: [],
    notes: [],
  },
  {
    id: "f-marco",
    kind: "filmmaker",
    name: "Marco Ruiz",
    legalName: "Marco Ruiz",
    email: "marco@example.com",
    country: "Spain",
    city: "Madrid",
    appliedAt: "2026-10-20T09:00:00Z",
    status: "suspended",
    genres: ["Documentary"],
    bio: "Wildlife documentaries.",
    links: [],
    checks: { identity: true, profile: true, chain_of_title: false, sample: true, ratings: true, payouts: true, tax: true, sanctions: true },
    documents: [{ name: "DNI.pdf", kind: "id", uploadedAt: "2026-10-20T09:01:00Z", state: "ok" }],
    content: [{ title: "Wild Iberia", kind: "film", state: "rejected", rating: "TP" }],
    stats: { followers: 320, plays30d: 0, earnings30dCents: 0 },
    flags: ["Takedown notice from a TV channel claiming the footage"],
    notes: [{ by: "Davimaxx team", at: "2026-12-01T12:00:00Z", text: "Suspended while the takedown notice is checked. Earnings on hold." }],
  },
];

export function getDemoApplication(id: string): CreatorApplication | undefined {
  return DEMO_APPLICATIONS.find((a) => a.id === id);
}

/** Counts for the admin overview. */
export function applicationCounts(apps: CreatorApplication[]) {
  const by = (s: VerificationStatus[]) => apps.filter((a) => s.includes(a.status)).length;
  return {
    toReview: by(["pending", "in_review"]),
    waitingOnCreator: by(["changes_requested"]),
    verified: by(["verified"]),
    blocked: by(["rejected", "suspended"]),
    artists: apps.filter((a) => a.kind === "artist").length,
    filmmakers: apps.filter((a) => a.kind === "filmmaker").length,
    flagged: apps.filter((a) => a.flags.length > 0).length,
  };
}

/* ------------------------------------------------------------------------------------------
 * Verification guide: what Davimaxx needs to prove a creator is who they say, owns what they
 * upload, and can be paid. Used by the admin "Verification" page.
 * ---------------------------------------------------------------------------------------- */

export type ProofGroup = "identity" | "rights" | "content" | "money";

export const PROOF_GROUPS: { id: ProofGroup; label: string; why: string }[] = [
  { id: "identity", label: "Who they are", why: "Stops fake accounts and impersonation. Needed before anyone can be paid." },
  { id: "rights", label: "They own the work", why: "Davimaxx can only stream what the creator has the right to put online." },
  { id: "content", label: "The work is ready", why: "Quality, age ratings and no copyright match before anything goes live." },
  { id: "money", label: "They can be paid", why: "Bank and tax details so the 70% share can be paid legally every month." },
];

export const CHECK_GROUP: Record<CheckId, ProofGroup> = {
  identity: "identity",
  profile: "identity",
  company: "identity",
  sanctions: "identity",
  rights: "rights",
  chain_of_title: "rights",
  sacem: "rights",
  isrc: "rights",
  sample: "content",
  ratings: "content",
  payouts: "money",
  tax: "money",
};

/** What the creator can send for each check. Shown to the team as "accepted proof". */
export const ACCEPTED_PROOF: Record<CheckId, string[]> = {
  identity: [
    "Passport, national ID card or residence permit, valid and readable on both sides",
    "Name matches the legal name on the account and the bank account",
    "18 or over. Under 18: a parent or guardian signs the agreement and sends their ID too",
    "Documents not in French or English: add a sworn translation",
  ],
  sanctions: [
    "Search the legal name on the EU sanctions map (sanctionsmap.eu) and the UN list",
    "Stripe screens again automatically once their payout account is set up",
  ],
  profile: ["Stage or studio name, photo, short bio, country", "At least one public link (Instagram, YouTube, Bandcamp, website)"],
  company: ["Kbis extract under 3 months old (France) or company registration abroad", "Name of the person allowed to sign for the company"],
  rights: [
    "Signed statement that they own or control the masters and the songs",
    "Label or distributor release letter if the music was signed before",
    "Clearance for every sample, and split sheet if co-written",
  ],
  chain_of_title: [
    "Director / producer agreement showing who owns the film",
    "Signed releases from the main actors",
    "Licences for all music used in the film",
    "Distribution letter from any earlier distributor saying the streaming rights are free",
  ],
  sacem: ["SACEM (or other PRO) IPI number", "Optional: lets songwriters collect their author rights"],
  isrc: ["ISRC code for each recording (Davimaxx can assign them if missing)"],
  sample: ["Team listens to or watches at least one full track or screener", "No copyright match, sound and picture quality OK"],
  ratings: ["French age rating on every title: Tous publics, -10, -12, -16 or -18", "Content warnings filled in"],
  payouts: [
    "EU, UK, US, Canada, Switzerland, Norway: Stripe Connect account finished (Stripe checks the ID again)",
    "Other countries: bank details (IBAN or SWIFT/BIC + account number) or Wise account, with a bank letter or statement",
    "The account must be in the creator's or their company's name",
  ],
  tax: [
    "France: numéro fiscal, or SIRET (auto-entrepreneur or company) and VAT number",
    "Other EU country: local tax number, and EU VAT number if registered",
    "Outside the EU: local tax number and a certificate of tax residence (French form 5000)",
    "Each creator's page shows the local name of the tax number for their country",
  ],
};

export interface GroupProgress {
  group: ProofGroup;
  done: number;
  total: number;
  /** Required checks still open in this group. */
  missingRequired: number;
}

/** Progress per proof group for one creator. Groups with no checks for that kind are left out. */
export function groupProgress(app: Pick<CreatorApplication, "kind" | "checks">): GroupProgress[] {
  const list = checklistFor(app);
  return PROOF_GROUPS.map(({ id }) => {
    const items = list.filter((c) => CHECK_GROUP[c.id] === id);
    return {
      group: id,
      done: items.filter((c) => c.done).length,
      total: items.length,
      missingRequired: items.filter((c) => c.required && !c.done).length,
    };
  }).filter((g) => g.total > 0);
}
