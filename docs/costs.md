# Davimaxx running costs

Prices checked on 4 December 2026 on the providers' own pricing pages. Cloudflare and Supabase bill in US dollars, Stripe in euros. Nothing here has been bought: these are the services to sign up for when you are ready.

## What it costs to start: about €0 to €5 a month

| Service | What it does for Davimaxx | Free allowance | When you start paying |
| --- | --- | --- | --- |
| Cloudflare Workers | Runs the website (music.davimaxx.com, tv.davimaxx.com) | 100,000 requests a day | Workers Paid, $5 a month, once traffic grows |
| Cloudflare R2 | Stores music files, covers, posters | 10 GB a month, 1M writes, 10M reads, **no download fees** | $0.015 per GB a month after 10 GB |
| Cloudflare Stream | Encodes and plays films and series (adaptive quality) | none | $5 a month per 1,000 minutes stored + $1 per 1,000 minutes watched |
| Supabase | Accounts, database, row-level security | 500 MB database, 50,000 monthly users, 1 GB files. Paused after 1 week without activity | Pro, $25 a month (needed before launch so the database never pauses) |
| Stripe Payments | Subscriptions, rentals, purchases, tips | no monthly fee | 1.5% + €0.25 per standard EEA card, 2.8% + €0.25 for premium EEA cards, 2.5% + €0.25 for UK cards, 3.15% + €0.25 for international cards (+2% if currency is converted). Subscriptions also use Stripe Billing, about 0.7% of subscription volume |
| Stripe Connect | Pays creators their 70% | included when Stripe sets creator fees | if Davimaxx sets its own pricing: 0.25% of volume, about €2 per active creator a month and about 0.25% + €0.10 per payout (check stripe.com/fr/connect/pricing) |
| Domain davimaxx.com | Both sites | | about €10 to €15 a year at Cloudflare Registrar (at-cost) |

## Example month after launch

200 subscribers, 50 rentals, 2,000 hours of film watched, 300 hours of films stored, 50 GB of music:

| Line | Cost |
| --- | --- |
| Cloudflare Workers Paid | $5 |
| Cloudflare Stream: 18,000 min stored (18 × $5) | $90 |
| Cloudflare Stream: 120,000 min watched (120 × $1) | $120 |
| Cloudflare R2: 40 GB above the free 10 GB | $0.60 |
| Supabase Pro | $25 |
| Stripe card fees on about €1,600 (about 250 payments, standard EEA cards) | about €87 |
| Stripe Billing on about €1,200 of subscriptions | about €8 |
| **Total** | **about $240 + €95** |

Music streaming is much cheaper than video: audio comes from R2, which has no download fees.

## Ways to keep it low

- Launch Davimaxx Music first (R2 only, no Stream bill).
- Put only paid or popular films on Stream; keep public-domain classics on the Internet Archive player.
- Stay on the Supabase free plan while testing, and upgrade to Pro the week before launch.
- Let Stripe set creator account fees (Connect "Stripe handles pricing") so Connect is included.

## Also budget for (not software)

- SACEM: a licence for the music Davimaxx plays (general repertoire), usually a % of music revenue. Ask SACEM for a quote for a streaming service.
- A lawyer to review the legal pages (marked "à compléter" where Davi Group details are missing).
- A consumer mediator (required in France for selling to consumers), usually from about €50 a year.
