# Davimaxx rebuild: summary

Branch `davimax-rebuild` (the original Streamax stays on `main`). Every step was merged through its own pull request.

| Step | What changed | PR |
| --- | --- | --- |
| 1 | Report and plan | (report file) |
| 2 | Streamax renamed to Davimaxx everywhere (Cloudflare worker name `streamax` kept so the live site keeps working) | #11 |
| 3 | Two products on one account: Davimaxx Music (music.davimaxx.com, launches first) and Davimaxx TV (tv.davimaxx.com, rent 48h or buy). Domain routing with an on/off switch per product, access checked on the server, tips, Music Premium, 70/30 earnings ledger, monthly statements and Stripe Connect payouts | #12 |
| 4 | New design: Davigoo type (Cormorant Garamond, Jost, Martian Mono), sand palette from the user's photo 1, frosted glass, Music layout after photo 1, liquid-glass buttons from the user's recording, contrast tested at 4.5:1, `/design` preview | #13 |
| 5 | Rights confirmation and non-exclusive licence at upload, SACEM IPI, French age ratings and parental controls, report button, moderation queue, takedown form, French legal pages, cookie banner, cost list | #14 |
| + | Designs from the user's three extra references (layout only, Davimaxx colours): arc artist hero, bulge volume slider, stacked cards, curved mobile tab bar | #15 |
| Final | Payment tests (70/30 checked for every amount from 1 cent to €1,000), a rounding fix, README with all environment variables, this summary | #16 |

## Bug found by the final tests

The 70/30 split used floating-point maths: for some prices (for example 90 cents) the creator was rounded down one cent too many
(90 × 0.7 = 62.999… in JavaScript). It now uses whole numbers, and a test checks every amount up to €1,000.

## Before launch (needs you)

1. Domain davimaxx.com on Cloudflare, then `music.` and `tv.` pointed at the Worker.
2. Supabase project (free while testing, Pro before launch) and run migrations 0001, 0002, 0003.
3. Stripe account with Connect, the five prices and the webhook. Keys go in Cloudflare, never in the code.
4. Davi Group details for the legal pages, a lawyer's review, a consumer mediator, and a SACEM licence quote.
5. Real uploads: audio to Cloudflare R2, video to Cloudflare Stream with signed links.

Costs: see `docs/costs.md` (about €0 to €5 a month to start).
