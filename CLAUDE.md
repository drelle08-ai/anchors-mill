# Anchor's Mill - Brand & Marketing Website

## Project Overview

Anchor's Mill is a Georgia-based apparel brand. This site shows the collections, explains event/custom-shirt pricing, collects interest through a "Connect" section, and sells products through a shop with a cart and Stripe Checkout.

**Live site:** https://www.anchorsmillclothing.com
**Repo:** `drelle08-ai/anchors-mill` (SSH remote `git@github.com:drelle08-ai/anchors-mill.git`)

**Shop and payments:** the shop, cart and Stripe checkout were built on the `stripe-checkout` branch by the other owner. Don't change cart, checkout, payment or Stripe code unless both owners have agreed to it. Editing product names, photos, prices and sizes in `lib/products.ts` is fine.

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
| `/collections/tshirts` | `app/collections/[slug]/page.tsx` | T-Shirts in **Custom Apparel** (ideas and past work; "Request a quote", no cart) |
| `/collections/hoodies` | same | Hoodies collection |
| `/collections/sweatshirts` | same | Sweatshirts collection |
| `/collections/babies` | same | Infants & Babies collection |
| `/pricing` | `app/pricing/page.tsx` | Event/custom-shirt pricing, print-location guide and price calculator |
| `/auth/login`, `/auth/error` | `app/auth/...` | Design-portal login, left over from earlier work |
| `/dashboard/...` | `app/dashboard/...` | Design-portal dashboard (behind login) |
| `/shop` | `app/shop/page.tsx` | **Items on hand only**: products listed on the admin page, with stock per size, sold-out sizes and Add to cart |
| `/quote` | `app/quote/page.tsx` | Quote / call-back request form (saved to the database and emailed to the owners) |
| `/admin` | `app/admin/page.tsx` | Owners' private page: Shop stock counts, "Listed in Shop", blank stock and quote requests (password in `ADMIN_PASSWORD`) |
| `/admin/blanks/download` | `app/admin/blanks/download/route.ts` | Owners only: current blank stock as an .xlsx |
| `/cart` | `app/cart/page.tsx` | Cart (saved in the browser), totals and Check out button |
| `/shop/success` | `app/shop/success/page.tsx` | Order confirmation after Stripe Checkout |
| `/api/checkout` | `app/api/checkout/route.ts` | Creates the Stripe Checkout Session (prices come from `lib/products.ts`, never the browser; refuses anything not in stock) |
| `/api/stripe/webhook` | `app/api/stripe/webhook/route.ts` | Receives Stripe order events (signature-verified) and subtracts sold units from stock, once per order |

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
│   ├── Header.tsx              # Sticky nav: Shop, Custom Apparel (the collections section), Pricing, Our story, Cart, Connect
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
└── next.config.js              # Next.js config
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
- `products`: list of `{ id, name, image, price, sizes, personalize? }`
  - `price` is in **cents** (`2500` = $25). Prices were confirmed by the owners in Dec 2026.
  - `sizes` is `'adult'` (S–3XL) or `'baby'` (Newborn–18-24M); the lists are in `SIZES`.
  - `personalize: true` makes the shopper type a name (Personalized Baby Bodysuit).
  - `shopOnly: true` keeps an item out of Custom Apparel and the quote form (stock items only, e.g. the charcoal heavyweight tee). `backImage` adds a back photo shown on hover in the Shop.
- `SHIPPING_FLAT_RATE` (cents) is the flat US shipping charge per order.
- `SIZE_UPCHARGE` adds $2 per piece for 2XL and 3XL. The product page, cart and checkout all add it (on top of any sale price).

Collection pages and `/shop` both show each product with its price and Add to cart (`components/ProductCard.tsx`).

## Shop & Stripe

**Two sections, two jobs:**
- **Shop** (`/shop`) sells only what's printed and on hand. The owners manage it at `/admin` by entering units per size: an item with stock is listed automatically and stays listed (sold out) at 0 until they tick "Hide from Shop". Paid orders subtract automatically; a size at 0 shows "sold out". Stock lives in the database (`ShopListing`, `StockLevel` tables), not in code.
- **Sales:** on `/admin`, typing a lower **Sale price** puts an item on sale (stored as `ShopListing.salePrice`, cents). The Shop shows a Sale badge with the old price crossed out, the cart reads current prices from `/api/prices`, and checkout charges the sale price. Clearing the field ends the sale.
- **Product pages** (`/shop/<id>`, `app/shop/[id]/page.tsx`): Shop cards open a page with front/back photos, color swatches, size picker and optional `description`, `features` and `fit` from `lib/products.ts`. Only items listed in the Shop have a page.
- **Colors:** each color is its own Shop item (own id, photo and stock, from the blank garment + brand + color). `components/ShopGroupCard.tsx` shows one card per design + garment + brand, with a swatch per color (`lib/colorHex.ts` picks swatch colors from the color name). Hovering or tapping a swatch swaps the photo; the card shows "From" the size S price. Grouping lives in `lib/shopGroups.ts`. The shop listing hides sold-out colors and cards (`getShopItems()`). Product pages still include sold-out colors (`getShopItem(id, true)`), so a direct link shows "Sold out"; cart and checkout use in-stock items only.
- **Custom Apparel** (`/collections/...`) shows ideas and past work. No prices or cart there: each design links to `/quote?design=<id>`.
- Products (name, photo, price, sizes) are still defined in `lib/products.ts`; a new product appears on the admin page automatically.
- **Blank stock** (unprinted garments, `/admin#blanks`): stored in the database (`BlankStock`: garment + brand + color + size, matched case-insensitively via `key`; `BlankMovement`: history). Uploading the owners' inventory .xlsx **adds** its counts (new deliveries; the same file twice is refused unless "Upload anyway"). "Printed into a Shop item" moves units from a blank to a Shop item's `StockLevel` (same size, in one transaction, listing it unless it was hidden on purpose); "Used for a custom order" subtracts with a note; per-blank Save corrects counts. Parsing/export: `lib/blanks.ts` (exceljs); actions: `app/admin/blank-actions.ts`; UI: `app/admin/BlankStock.tsx`. Rows with a design other than "Blank" are skipped. Price / Sale price / On website columns are ignored for blanks.


- Cart state: `components/CartProvider.tsx` (React context + `localStorage`); Add to cart UI: `components/AddToCart.tsx`.
- Checkout uses **Stripe Checkout Sessions** (Stripe-hosted page). US shipping address and phone are collected by Stripe; no sales tax is calculated yet.
- Env vars for inventory/admin/quotes (Vercel Production + Preview): `DATABASE_URL` (Neon Postgres, pooled), `ADMIN_PASSWORD` (owners' admin sign-in), `RESEND_API_KEY`, `QUOTE_NOTIFY_EMAIL` (comma-separated owner addresses) and `QUOTE_FROM_EMAIL` (sender on a domain verified in Resend).
- Database changes: add a migration under `prisma/migrations/` and apply it with `prisma migrate deploy` using `DATABASE_URL_UNPOOLED`. **Never** run `prisma migrate dev`/`reset` or use the real database as a shadow database: there is only one database and it holds live stock and requests.
- Stripe env vars (in `.env.local` locally and in Vercel): `STRIPE_SECRET_KEY` (a **restricted** key, `rk_test_...` while testing, with Checkout Sessions: Write) and `STRIPE_WEBHOOK_SECRET` (`whsec_...` from the webhook endpoint). Optional `NEXT_PUBLIC_SITE_URL` overrides the return-URL origin.
- Orders appear in the Stripe Dashboard under Payments. The webhook currently logs paid orders to the Vercel logs; emailing the owners is a next step.
- Test card: `4242 4242 4242 4242`, any future date, any CVC.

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
| Sweatshirt | $30 |
| Hoodie | $35 |
| Back print add-on | +$5 |
| Sleeve print add-on | +$2 per sleeve |

Prices are written in two places that must stay in sync: the cards and print-location list in `app/pricing/page.tsx`, and the `BASE`, `BACK` and `SLEEVE` constants in `components/PriceCalculator.tsx`.

## Open Items

- **"Connect" buttons** link to `/#contact`, the newsletter section. "Request a quote" buttons (Pricing page, Custom Apparel) go to `/quote`.
- **Newsletter form** only shows a "Joined" confirmation; it doesn't send the email anywhere yet.
- **Footer social links** (Instagram, Twitter) point to `#` placeholders.
- **Sweatshirts and babies photos** are samples; real photos are still to come.
- **Design portal** (`/auth/login`, `/dashboard`, Prisma, NextAuth) is left over from earlier work and isn't linked from the site. It needs `DATABASE_URL` and `NEXTAUTH_SECRET` to work.
- **Shop:** live since Dec 2026 with live Stripe keys and webhook. Shipping is a $7 flat rate. No sales tax is collected for now (owners' decision, Dec 2026); revisit later (Stripe Tax needs a registration first).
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
