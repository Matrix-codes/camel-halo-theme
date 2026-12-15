# Camel Halo Theme — Shopify Online Store 2.0

Production-ready Shopify Online Store 2.0 theme for **Camel** stainless steel flasks, featuring **Dark Luxury & Light Mode**, an editorial **GSAP `SplitText`** hero reveal, a **241-frame scroll-driven disassembly sequence**, a **scroll word-fill manifesto**, **159-bottle catalog**, **Halo Plus finish switcher**, **24-hour thermal retention proof**, **customer reviews**, and full **Shopify Theme Editor** customizability.

## Hosting on Shopify via GitHub

Shopify connects directly to this repository because all Shopify theme directories (`assets/`, `config/`, `layout/`, `locales/`, `sections/`, `snippets/`, `templates/`) sit at the repository root and pre-built assets (including `assets/camel-hero-splittext.js`) are committed in `assets/`.

1. Open your **Shopify Admin → Online Store → Themes**.
2. Click **Add theme → Connect from GitHub**.
3. Log in to GitHub and select **`Matrix-codes/camel-halo-theme`** and the **`main`** branch.
4. Click **Customize** to open the Shopify Theme Editor.

*(Alternatively, run `npm run build` locally and upload `dist/camel-theme.zip` under **Add theme → Upload zip file**.)*

## Editing Everything in Shopify Theme Editor

- **Theme Settings** (`config/settings_schema.json`):
  - **Colors**: switch `Default Color Mode` (`Dark Luxury` or `Light Editorial`), customize background, card, border, ink, muted, and accent colors. Users can also toggle Dark / Light live in the header.
  - **Typography**: edit `Headings Font`, `Body Font`, and font scales (`Manrope` + `Instrument Serif` + `Inter`).
  - **Layout & Radii**: adjust container width, spacing scale, and button/card/block radii.
  - **WhatsApp Concierge**: enable/disable floating button, set phone number, label, and prefilled message.
- **Sections** (all editable via `{% schema %}`):
  - `camel-header.liquid` — wordmark, navigation menu or links, cart label
  - `camel-hero.liquid` — eyebrow, heading (`SplitText`), subtext, primary & secondary CTAs, background video/poster, 241-frame scroll sequence or 6-layer PNG/WebP stack, and 6 layer callout blocks
  - `camel-manifesto.liquid` — metadata bar, scroll word-fill statement, subline
  - `camel-shop-by-use.liquid` — 5 use-case cards (`Gym`, `Office`, `Travel`, `School`, `Car`) linked to Shopify collections
  - `camel-bottle-catalog.liquid` — bind a Shopify collection (or use the bundled 159-bottle lineup), search & category filters
  - `camel-color-switcher.liquid` — 4 editable finish swatches, bottle images, and ambient section colors
  - `camel-hot-proof.liquid` — `0 hr` / `12 hr` / `24 hr` thermal retention timeline
  - `camel-reviews.liquid` — rating summary and customer review blocks
  - `camel-footer.liquid` — newsletter signup, navigation columns, and store policy links
- **Storefront Templates**: `index.json`, `product.json`, `collection.json`, `cart.json`, `page.json`, `search.json`, and `404.json`.

## Local Development

```bash
npm install
npm run dev      # Local Liquid preview at http://localhost:3000
npm run build    # Bundle React/GSAP island, validate all Liquid/JSON schemas, build dist/camel-theme.zip
```
