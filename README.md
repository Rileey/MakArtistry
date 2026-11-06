# Mak Artistry — Web

A recreation of the MAK Artistry website with a working e-commerce customizable product system.

## Stack

- **Next.js 16** (App Router) + React 19 + TypeScript
- **Tailwind CSS 4** with the original brand tokens (cream `#fff8f0`, charcoal `#222121`, mauve `#a5668b`)
- **Chillax + Synonym** variable fonts (the original site's typefaces)
- **Framer Motion** for dropdowns, reveals, the cart drawer, modal, and the Get Inspired slideshow
- **Embla Carousel** for shop category rows
- **Prisma + Supabase Postgres** for the catalogue, blog, site content, orders, quotes and staff accounts
- **Supabase Storage** for media and private customer files
- **Zod** validation on all API routes; prices are always recomputed server-side

## Getting started

```bash
npm install
cp .env.example .env   # then fill in the values
npx prisma migrate deploy
npm run db:seed
npm run storage:setup
npm run dev
```

Open http://localhost:3000.

## Key pages

| Route | Description |
| --- | --- |
| `/` | Homepage — hero, products, 4 steps, values, testimonials, FAQ preview, partners |
| `/shop` | Editorial category rows with tab filters + Custom Order band + Digital Design |
| `/shop/gift-box` | Simple product (size, quantity, customize toggle) |
| `/shop/party-games-set` | Complex configurator (card design, swatches, min-3 game selection, custom illustration modal, dynamic pricing) |
| `/shop/event-logo` | Service wizard (quote request, no cart) |
| `/custom-order` | Get a Quote form + Exclusive Options |
| `/contact` | Stylized map + radio-subject contact form |
| `/get-inspired` | Layered blurred slideshow with client identity strip |
| `/checkout` | Checkout without payment yet — creates real `Order` rows in Postgres |

## Architecture notes

- Product configurators are **schema-driven** (`src/lib/data/products.ts` defines fields,
  visibility rules and pricing rules; `src/lib/pricing.ts` evaluates them). Adding a new
  configurable product requires no new components.
- The cart lives in `localStorage` (`CartContext`); checkout posts the raw configuration and the
  server recomputes every line price before persisting.
- Catalogue and content images live in the Supabase `media` bucket. `public/images` holds only the design images the code uses directly, and `public/fonts` holds the fonts.
