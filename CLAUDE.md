# Anchor's Mill - Brand & Marketing Website

## Project Overview

Anchor's Mill is a Georgia-based apparel brand. This site is a brand and marketing site: it shows the collections, explains event/custom-shirt pricing, and collects interest through a "Connect" section. It does not take orders or payments on the main branch.

**Live site:** https://www.anchorsmillclothing.com
**Repo:** `drelle08-ai/anchors-mill` (SSH remote `git@github.com:drelle08-ai/anchors-mill.git`)

**Work in progress elsewhere:** a shopping cart and Stripe checkout are being built on the `stripe-checkout` branch by the other owner. Do not edit that branch, and do not add or change cart, checkout, payment or Stripe code unless both owners have agreed to it.

## Technology Stack

- **Framework:** Next.js 14 (App Router, React 18)
- **Language:** TypeScript
- **Styling:** Tailwind CSS 3
- **Hosting:** Vercel (domain registered through Vercel)
- **Fonts:** Google Fonts, loaded in `app/globals.css`
- **Design portal (legacy):** NextAuth v5 + Prisma/PostgreSQL (see "Design portal" below)

## Pages

| Route | File | What it is |
|-------|------|------------|
| `/` | `app/page.tsx` | Homepage: Hero, Collections, About ("Our story"), Newsletter/Connect (`#contact`), Footer |
| `/collections/tshirts` | `app/collections/[slug]/page.tsx` | T-Shirts collection |
| `/collections/hoodies` | same | Hoodies collection |
| `/collections/sweatshirts` | same | Sweatshirts collection |
| `/collections/babies` | same | Infants & Babies collection |
| `/pricing` | `app/pricing/page.tsx` | Event/custom-shirt pricing, print-location guide and price calculator |
| `/auth/login`, `/auth/error` | `app/auth/...` | Design-portal login, left over from earlier work |
| `/dashboard/...` | `app/dashboard/...` | Design-portal dashboard (behind login) |
| `/shop` | `next.config.js` | Permanently redirects to `/` |

Collection pages are generated from `lib/products.ts` via `generateStaticParams`, so adding a category there creates its page automatically.

## Project Structure

```
anchors-mill-2.0/
├── app/
│   ├── layout.tsx              # Root layout, site metadata, theme color
│   ├── page.tsx                # Homepage
│   ├── globals.css             # Font imports, base type styles, focus + reduced-motion rules
│   ├── collections/[slug]/     # One page per category in lib/products.ts
│   ├── pricing/page.tsx        # Pricing page (own black/rose palette)
│   ├── auth/                   # Design-portal login + error pages
│   ├── dashboard/              # Design-portal dashboard (protected by middleware.ts)
│   ├── api/                    # NextAuth route, design-portal project API, test route
│   └── error.tsx
├── components/
│   ├── Header.tsx              # Sticky nav: Collections, Pricing, Our story, Connect
│   ├── Logo.tsx                # Kaushan Script wordmark (tone="light" for dark backgrounds)
│   ├── Hero.tsx                # Full-height charcoal hero
│   ├── Collections.tsx         # Photo cards for each category, built from lib/products.ts
│   ├── About.tsx               # "Our story" section (#about)
│   ├── Newsletter.tsx          # Newsletter/Connect section (#contact)
│   ├── PriceCalculator.tsx     # Interactive estimate on /pricing
│   ├── Providers.tsx           # NextAuth SessionProvider
│   └── Footer.tsx
├── lib/
│   ├── products.ts             # Categories and products (single source of truth)
│   ├── auth.ts                 # NextAuth config (design portal)
│   └── db.ts                   # Prisma client
├── prisma/                     # Database schema + migrations (design portal)
├── public/products/            # Product photos served by the site
├── middleware.ts               # Protects /dashboard/*
├── tailwind.config.ts          # Colors, fonts, animations
└── next.config.js              # /shop redirect
```

## Design System

**Main site palette** (defined in `tailwind.config.ts`):
- **White** background
- **Charcoal** `#2B2F36` (`charcoal`) for text, dark sections and the footer
- **Cobalt** `#0047AB` (`cobalt`) for accents and eyebrow labels; `cobalt-light` `#7FA6F5` on dark backgrounds; `cobalt-dark` `#003A8C`
- **Mist** `#F2F4F7` (`mist`) for image placeholders

**Pricing page palette:** only black `#161214` and rose `#BE185D`, per the owner's spec. These are set as constants (`INK`, `ROSE`) in `app/pricing/page.tsx` and used in `components/PriceCalculator.tsx`. Don't bring cobalt into the Pricing page.

**Typography:**
- **Headings:** Space Grotesk (`font-display`); `h1`-`h6` use it by default via `globals.css`
- **Body:** Inter (`font-sans`)
- **Wordmark:** Kaushan Script (`font-script`), used only by `Logo.tsx`

**Style notes:**
- Clean, editorial layout: generous whitespace, square corners, thin borders
- Small uppercase labels with wide letter-spacing (`text-[11px] uppercase tracking-[0.22em]`) for nav, buttons and eyebrows
- Outline buttons that fill on hover
- Animations respect `prefers-reduced-motion`; focus states are defined in `globals.css`

## Products & Photos

All collection data lives in `lib/products.ts` in the `CATEGORIES` array. Each category has:
- `slug`: the URL part (`/collections/<slug>`)
- `name`, `blurb` (homepage card), `intro` (collection page)
- `cover`: image for the homepage card
- `products`: list of `{ id, name, image }`

Products have no prices or buy buttons on the collection pages.

**Photos:**
- New photos go in `public/products/` and are referenced as `/products/<file>` (for example `/products/tshirt-blah.webp`). Use `.webp` and descriptive names like `<category>-<design>.webp`.
- Some older images are still loaded from the old Squarespace site (`images.squarespace-cdn.com`, the `SQ` constant). Replace these with local files over time.
- The Sweatshirts and Infants & Babies collections only have sample photos so far.

## Pricing

The Pricing page and calculator use these prices (per piece, front print included):

| Item | Price |
|------|-------|
| T-shirt, quarter front (chest) | $22 |
| T-shirt, full front | $25 |
| Long sleeve | $28 |
| Hoodie | $35 |
| Back print add-on | +$5 |
| Sleeve print add-on | +$2 |

Prices are written in two places that must stay in sync: the cards and print-location list in `app/pricing/page.tsx`, and the `BASE`, `BACK` and `SLEEVE` constants in `components/PriceCalculator.tsx`.

## Open Items

- **"Request a quote" / "Connect" buttons** link to `/#contact`, which is the newsletter section. There is no quote form yet. Ask the owners whether they want a form or an email address before building one.
- **Newsletter form** only shows a "Joined" confirmation; it doesn't send the email anywhere yet.
- **Footer social links** (Instagram, Twitter) point to `#` placeholders.
- **Sweatshirts and babies photos** are samples; real photos are still to come.
- **Design portal** (`/auth/login`, `/dashboard`, Prisma, NextAuth) is left over from earlier work and isn't linked from the site. It needs `DATABASE_URL` and `NEXTAUTH_SECRET` to work.
- **Unused dependency:** `gelato-api` is still in `package.json`, but no code uses it.
- **README.md** is out of date (describes an old rose/gold e-commerce design).

## Working on the Site

### Git workflow
Two owners work on this site in separate chats, so:
1. At the start of each session run `git status`, `git branch` and `git fetch`. If there are uncommitted changes you didn't make, stop and ask; they may be the other owner's work.
2. Switch to an up-to-date `main` (`git switch main && git pull`), then create a new branch for each change, named for what it does (for example `update-hoodie-photos`). Never commit directly to `main`.
3. Make the change, run `npm run build`, and only commit if it passes.
4. Push the branch. Vercel builds a **preview** deploy for every branch other than `main`.
5. **Ask before merging into `main`.** Pushing to `main` triggers a **production** deploy to the live site.
6. Don't delete, rename or force-push branches you didn't create, and don't rewrite git history. If a pull or merge reports a conflict, stop and explain it before resolving it.

### Commands
```bash
npm install      # install dependencies (also runs prisma generate)
npm run dev      # local dev server at http://localhost:3000
npm run build    # production build; must pass before committing
```

## Security

- Never commit secrets. API keys and other secrets live only in `.env.local` (gitignored) or in Vercel environment variables.
- `.gitignore` also blocks SSH/private key files (`id_rsa*`, `id_ed25519*`, `*.key`, `*.pem`, etc.). Keys were committed by accident in the past and removed.
- Don't change Vercel, GitHub or Stripe account settings from code or the CLI; give the owners the steps instead.

## Troubleshooting

**Build fails locally**
```bash
rm -rf node_modules
npm install
npm run build
```

**Port 3000 already in use**
```bash
npm run dev -- -p 3001
```

**Vercel deploy fails:** check the build logs on vercel.com and make sure `npm run build` passes locally.
