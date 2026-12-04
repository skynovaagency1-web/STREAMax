# Davimax

Davi Group's streaming platform, in two products on one account:

- **Davimax Music** (music.davimax.com): independent artists upload music they own. Listeners stream, follow, build playlists, tip artists and can take **Music Premium**.
- **Davimax TV** (tv.davimax.com): films and series from independent filmmakers. **Rent (48h) or buy** first; subscriptions (Standard, Premium) also exist.

Business rule everywhere: creators get **70%**, Davimax keeps **30%**. Every sale and tip is split when it happens and paid out monthly through Stripe Connect.

## Structure

```
apps/web                      Next.js website (App Router, TypeScript, Tailwind)
  src/app/(tv)                Davimax TV pages (served at / and on tv.davimax.com)
  src/app/music               Davimax Music pages (served at /music and on music.davimax.com)
  src/app/(account)           Shared sign-in and account pages
  src/proxy.ts                Sends each domain to its product; on/off switch per product
packages/core                 Shared logic: catalogues, plans, access rules, 70/30 split, statements
supabase/migrations           Database tables (run in order)
```

### Two products, one site

One deployment serves both domains. `proxy.ts` looks at the host name: `music.davimax.com/x` shows `/music/x`, `tv.davimax.com` shows the TV pages.
Set `DAVIMAX_MUSIC_ENABLED` or `DAVIMAX_TV_ENABLED` to `false` to keep one product on "coming soon" while the other is live.
On a neutral address (localhost, workers.dev) TV is at `/` and Music at `/music`.

### Access is decided on the server

Video and audio addresses are only sent to the browser after the server checks the viewer's plan, rentals and purchases
(`titleAccess`, `trackAccess`). In demo mode the "purchases" live in a cookie so the same checks run.
For real paid content, videos should come from Cloudflare Stream with signed, short-lived links.

Planned: `apps/mobile` (Expo, iOS/Android) and `apps/tv` (Android TV / Fire TV, then Tizen/webOS), both reusing `@davimax/core`.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # 70/30 split, statements, access rules, domain routing
npm run build
```

The MVP runs on demo data. Use the **Plans** page to switch between Free / Standard / Premium and preview ads and paywalls.

## Deploy (Cloudflare Workers)

The web app runs on Cloudflare Workers through the OpenNext adapter.

```bash
cd apps/web
npx wrangler login     # once
npm run preview        # build and run the Worker locally
npm run deploy         # build and deploy to <name>.workers.dev
```

Or connect the repo in **Cloudflare dashboard → Workers & Pages → Create → Import a repository**:
root directory `apps/web`, build command `npx opennextjs-cloudflare build`, deploy command `npx opennextjs-cloudflare deploy`.
Add the variables from `apps/web/.env.example` as **build variables** (the `NEXT_PUBLIC_*` ones are baked in at build time)
and as **secrets** on the Worker (the rest).

## Accounts and payments

Without keys, the site runs in **demo mode** (plan switcher, no sign-in). To switch on real accounts and billing:

1. **Supabase**: create a project, run `supabase/migrations/0001_profiles.sql` in the SQL editor, and copy the URL, anon key and service-role key.
   Under Authentication → URL configuration, set the site URL and add `<site>/auth/callback` as a redirect URL.
   Then run `supabase/migrations/0002_davimax_music_tv.sql` (Music Premium, rentals, tips, earnings, payouts, library).
2. **Stripe**: create products *Standard* and *Premium* (TV), each with a monthly and a yearly recurring price, and *Music Premium* with a monthly price. Copy the five price ids.
   Turn on **Connect** (Express accounts) for creator payouts.
   Turn on the customer portal (Settings → Billing → Customer portal).
3. **Stripe webhook**: add an endpoint at `<site>/api/stripe/webhook` for `checkout.session.completed`,
   `customer.subscription.created|updated|deleted` and `account.updated` (also "events on connected accounts"), and copy its signing secret.
4. **Monthly payouts**: on the 5th of each month, run
   `curl -X POST <site>/api/admin/payouts -H "Authorization: Bearer $ADMIN_SECRET" -d month=YYYY-MM`.
   It builds each creator's statement from the earnings ledger and transfers their 70%. Running it twice pays nobody twice.
5. Put everything in `apps/web/.env.local` (local) or the Cloudflare variables (production).

A viewer's plan is only ever changed by the Stripe webhook, never by the browser.

## Roadmap

- ~~Auth and database (Supabase)~~
- ~~Checkout and recurring billing (Stripe Billing)~~
- ~~Creator payouts (Stripe Connect) with monthly statements~~
- ~~Davimax Music: artists, albums, playlists, follows, tips, Music Premium~~
- ~~TV rent/buy~~
- Real uploads: audio to Cloudflare R2, video to Cloudflare Stream (signed links)
- Rights confirmation, French age ratings, moderation, legal pages
- Davigoo design system
- Real ads via VAST tags (Google IMA SDK) at each break in `adSchedule`
- Mobile and TV apps
