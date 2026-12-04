export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** True when Supabase keys are set. Otherwise the app runs in demo mode. */
export const authEnabled = Boolean(supabaseUrl && supabaseAnonKey);

/** True when accounts and Stripe are both configured, so real checkout is possible. */
export const billingEnabled = authEnabled && Boolean(process.env.STRIPE_SECRET_KEY);

/** Each product can go live on its own. Both are on unless switched off with "false". */
export const productEnabled = {
  music: process.env.DAVIMAX_MUSIC_ENABLED !== "false",
  tv: process.env.DAVIMAX_TV_ENABLED !== "false",
};

/** Public addresses of each product, used for the Music/TV switch. Empty = same site (/music and /). */
export const musicUrl = process.env.NEXT_PUBLIC_MUSIC_URL ?? "";
export const tvUrl = process.env.NEXT_PUBLIC_TV_URL ?? "";
