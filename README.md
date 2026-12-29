# Spend ₹10,000 Crore

![Node.js 24](https://img.shields.io/badge/Node.js-24-43853D?logo=nodedotjs&logoColor=white)
![Next.js 15](https://img.shields.io/badge/Next.js-15-111827?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![TypeScript 5](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Zustand 5](https://img.shields.io/badge/Zustand-5-443E38?logoColor=white)
![Motion 12](https://img.shields.io/badge/Motion-12-111827?logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-3-6E9F18?logo=vitest&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-Chromium-2EAD33?logo=playwright&logoColor=white)
[![Next.js CI](https://github.com/BasuGM/Spend-1000-Crore/actions/workflows/nextjs.yml/badge.svg)](https://github.com/BasuGM/Spend-1000-Crore/actions/workflows/nextjs.yml)

**You have ₹10,000 crore. Can you spend it all?** Spend ₹10,000 Crore is a frontend-only interactive wealth visualization game that turns `₹1,00,00,00,00,000` into a tactile miniature toy shop of 60 researched Indian price benchmarks — from a ₹15 cutting chai to a ₹3,900 crore automobile factory.

- **Feel the scale of a lakh crore.** Compare ₹10,000 crore across physical ₹500 banknote stacks, daily spending timelines, career earnings, and real Indian purchasing power before opening the catalogue.
- **Watch every single rupee on a 1,000-block canvas.** Every block represents ₹10 crore across a 40 × 25 grid with exact integer-rupee accounting, mixed-category fractional fills, interactive block inspection, and sub-pixel feedback for a ₹15 cup of chai.
- **Finish anytime for a shareable spending yearbook.** Lock in your basket to reveal one of eight expenditure-driven spending personalities, an independent seven-tier performance rating, an itemized thermal-paper receipt, and a downloadable `1200 × 630` PNG infographic.

**Live site:** [basugm.github.io/Spend-1000-Crore](https://basugm.github.io/Spend-1000-Crore/)

![Spend ₹10,000 Crore homepage hero with editorial typography and miniature clay Indian diorama](docs/images/hero.jpg)

**Home.** The editorial landing page introduces the ₹10,000 crore premise with a warm Clay canvas, self-hosted Inter Variable typography with native `₹` (`U+20B9`) glyph support, conditional session resume, and a miniature diorama spanning ₹15 to ₹1,405 crore.

---

## Screens

![Interactive wealth scale comparison panel showing 20 crore ₹500 notes stacked 22 km high](docs/images/comparisons.jpg)

**Scale Comparisons.** Switch between Currency, Time, Income, and Purchasing Power to translate `₹1,00,00,00,00,000` into 20 crore ₹500 notes (~22 km tall at 0.11 mm per note), 274 years at ₹10 lakh per day, and familiar Indian milestones — without touching your active shopping basket.

![Desktop shopping catalogue showing 60 products, search and category filters, and sticky 1,000-block wealth visualization sidebar](docs/images/shop-desktop.jpg)

**Shopping Experience (Desktop).** Browse 60 Indian benchmarks across five colour-coded aisles — Everyday (sky blue), Luxury (lavender), Real estate (coral), Businesses (ochre), and Infrastructure (mint). Hold `+` or `−` for accelerated purchasing (recorded as a single undoable transaction), inspect per-block category splits on the 40 × 25 Canvas wealth grid, or open any card's source drawer.

<p align="center">
  <img src="docs/images/shop-mobile.jpg" alt="Mobile shopping experience at 390x844 showing compact header, collapsible balance bar, category pills, and above-the-fold product controls" width="360" />
</p>

**Shopping Experience (Mobile).** Tailored for 320px–390px screens with a compact balance header, expandable wealth grid drawer, consolidated sort-and-filter bottom sheet, fixed basket bar, and `>=44px` touch targets so the first product's purchase controls remain reachable without scrolling at `390 × 844`.

![Personalized spending report showing The Business Tycoon reveal, side-habit observation, and exact-rupee ledger](docs/images/results.jpg)

**Personalized Spending Report.** Finishing locks a snapshot into `spend.completed.v1`, revealing one of eight personalities, humorous side-habit observations, an exact-rupee ledger, interactive category bars, and an expandable thermal-paper receipt with torn edges.

![Exported 1200x630 PNG spending report infographic with 1,000-block wealth grid and category bars](docs/images/infographic.png)

**Downloadable Infographic (`1200 × 630` PNG).** Rendered client-side on an offscreen HTML5 2D Canvas with the golden Clay Rupee mark, personality badge, exact financial summary, 1,000-block grid, and category breakdown, supporting Web Share API with clean download fallback.

---

## Technology Stack

| Area | Technologies | Purpose |
| --- | --- | --- |
| Application & Routing | **Next.js 15 (App Router)**, **React 19**, **Node.js 24** | Three static-exported routes (`/`, `/spend/`, `/results/`) with zero backend or runtime API calls |
| Language & Styling | **TypeScript 5 (strict)**, **CSS Custom Properties**, **Inter Variable (`woff2`)** | Strict typechecking, warm Clay visual tokens (`design/spend.css` + layered component CSS), tabular numerals, and `U+20B9` rupee subset |
| State & Persistence | **Zustand 5**, **Browser LocalStorage** | Selective store subscriptions for 60-item responsiveness, dual-key live/completed persistence (`spend.inr.v1`, `spend.completed.v1`), and corrupted/blocked storage recovery |
| Graphics & Export | **HTML5 Canvas 2D API**, **SVG** | Interactive 40 × 25 fractional wealth grid with mixed-category cells, hover/keyboard inspection, and client-side `1200 × 630` PNG infographic synthesis |
| Motion & Audio | **Motion 12**, **Web Audio API** | Retargetable balance interpolation, purposeful reduced-motion-aware transitions, and zero-asset synthesized click/milestone chimes |
| Testing & Delivery | **Vitest 3**, **Playwright (Chromium)**, **GitHub Actions**, **GitHub Pages** | Kit schema/math verification, 28 unit/integration tests (including all 20 exact-zero solutions), dual-`basePath` static-export E2E tests, and automated Pages deployment |

---

## Architecture & Flowcharts

### 1. Repository & Static Delivery Architecture

The project keeps the original specification and math helpers (`kit/`) strictly separated from the production Next.js application (`web/`) and raw artwork masters (`artwork-raw/`). Only the compiled static bundle (`web/out/`) ships to GitHub Pages.

```mermaid
flowchart LR
  subgraph KIT["kit/ (Preserved Reference & Dataset)"]
    DATA["products.json · categories.json\nsources.json · Asset-Manifest.json"]
    HELPERS["game.ts · report.ts\ndisplay.ts · browser.ts"]
    DESIGN["spend.css · motion.ts\nInter Variable woff2"]
    WITNESS["20 Exact-Zero Witnesses\n& Schema Checks"]
  end

  subgraph WEB["web/ (Next.js 15 App Router)"]
    STORE["Zustand Store\n(Integer-Rupee Engine)"]
    ROUTES["3 Static Routes\n/ · /spend/ · /results/"]
    VIZ["Canvas 2D Engine\n(1,000-Block Grid & PNG Export)"]
    AUDIO["Web Audio Synthesizer\n& LocalStorage Adapter"]
    ASSETS["public/images/*.webp\npublic/assets/spend-mark.svg"]
  end

  subgraph DEPLOY["CI & Static Hosting"]
    CI["GitHub Actions CI\n(Kit + Vitest + Dual basePath E2E)"]
    EXPORT["web/out/\n(100% Static HTML/JS/CSS/WebP)"]
    PAGES["GitHub Pages\n/Spend-1000-Crore/"]
  end

  DATA --> STORE
  HELPERS --> STORE
  DESIGN --> ROUTES
  STORE --> ROUTES
  ROUTES --> VIZ
  ROUTES --> AUDIO
  ASSETS --> ROUTES
  WITNESS -. verified by .-> CI
  WEB --> EXPORT
  EXPORT --> CI
  EXPORT --> PAGES
```

### 2. Gameplay, Persistence & Wealth-Grid Data Flow

All monetary math operates strictly on whole integer rupees (`START_INR = 100_000_000_000`, `BLOCK_INR = 100_000_000`). Continuous press-and-hold purchases commit as one undoable history entry and never mutate completed snapshots.

```mermaid
flowchart TD
  INPUT["Tap + / −, Press-and-Hold,\nSurprise Me, Undo, or Reset"] --> GUARD{"Affordable &\nWithin maxQuantity?"}
  GUARD -- "No" --> FEEDBACK["Inline limit reason\n(No state mutation)"]
  GUARD -- "Yes" --> ENGINE["Pure Integer-Rupee Reducer\n(basket, history, peak)"]

  ENGINE --> STORAGE["LocalStorage\nspend.inr.v1\n(Safe fallback if blocked)"]
  ENGINE --> BALANCE["Retargeted Balance Counter\n(400ms easing · instant in reduced motion)"]
  ENGINE --> GRID["40 × 25 Fractional Canvas Grid\n(Multi-category segments per ₹10 cr block)"]
  ENGINE --> MILESTONE{"New Milestone\nCrossed (peak > prev)?"}

  MILESTONE -- "Yes (10 tiers; 50%/90%/100% major)" --> TOAST["Milestone Banner\n+ Optional Web Audio Chime"]
  ENGINE --> FINISH["Finish & Confirm Dialog"]
  FINISH --> SNAPSHOT["Lock Completed Snapshot\nspend.completed.v1"]
  SNAPSHOT --> RESULTS["/results/ Yearbook,\nThermal Receipt & PNG Export"]
```

### 3. Expenditure-First Personality Classification

Personalities are evaluated on meaningful rupee expenditure rather than raw unit count, while humorous high-volume low-cost habits (such as 250 cups of cutting chai) surface as dedicated side observations. Performance ratings (7 tiers from *Barely Made a Dent* to *Perfectly Broke*) remain independent.

```mermaid
flowchart TD
  START["Completed Basket"] --> EMPTY{"Total Spent == ₹0?"}
  EMPTY -- "Yes" --> NONE["No personality assigned\n(Untouched fortune state)"]
  EMPTY -- "No" --> COLL{"Distinct Products >= 20?"}
  COLL -- "Yes" --> P_COLL["The Collector"]
  COLL -- "No" --> MINI{"Distinct <= 3 AND\nSpent >= 75%?"}
  MINI -- "Yes" --> P_MINI["The Minimalist"]
  MINI -- "No" --> BAL{"All 5 Categories\n10%–35% of Spent?"}
  BAL -- "Yes" --> P_BAL["The Balanced Billionaire"]
  BAL -- "No" --> DOM["Dominant Category\nby Exact Rupee Expenditure"]

  DOM --> C0["Everyday → The People's Billionaire"]
  DOM --> C1["Luxury → The Luxury Addict"]
  DOM --> C2["Real estate → The Property Mogul"]
  DOM --> C3["Businesses → The Business Tycoon"]
  DOM --> C4["Infrastructure → The Nation Builder"]
```

---

## Quick Start

Use **Node.js 24** (specified in [`.nvmrc`](.nvmrc)) and **Python 3** (for local static-export preview).

```sh
cd web
npm ci
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) for development.

### Production static export & local preview

Build the static bundle to `web/out/` and serve it locally:

```sh
cd web
npm run build
npm run serve
```

Open [http://127.0.0.1:8080/](http://127.0.0.1:8080/).

To preview the exact GitHub Pages project-path build (`/Spend-1000-Crore`):

```sh
cd web
NEXT_PUBLIC_BASE_PATH=/Spend-1000-Crore npm run build
NEXT_PUBLIC_BASE_PATH=/Spend-1000-Crore npm run serve
```

Open [http://127.0.0.1:8080/Spend-1000-Crore/](http://127.0.0.1:8080/Spend-1000-Crore/). Set `SPEND_PORT` to use a different local port.

---

## Verification

### 1. Development kit checks (`kit/`)

```sh
cd kit
npm ci
node scripts/check.mjs
npm test
npm run typecheck
```

### 2. Web application checks (`web/`)

```sh
cd web
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

`npm test` runs 28 Vitest unit and integration tests covering integer-rupee math, hold-as-single-undo, filtering, storage recovery, personality classification, and all 20 mathematically valid exact-zero solutions. `npm run test:e2e` serves `web/out/` locally in Chromium with external requests blocked, verifying zero broken assets, zero horizontal overflow, updated brand icon & favicon resolution, and end-to-end gameplay through `/results/`.

---

## Data, Pricing & Artwork

- **Catalogue & Pricing Methodology**: All 60 products across five categories use researched, rounded Indian rupee benchmarks documented with source citations in [`kit/data/sources.json`](kit/data/sources.json) and [`kit/data/pricing-methodology.md`](kit/data/pricing-methodology.md), and are inspectable directly inside each item's info drawer and the homepage methodology drawer.
- **Design System**: Built on the warm cream Clay palette (`#FFFAF0`), near-black editorial typography (`#0A0A0A`), self-hosted Inter Variable fonts (`U+20B9` rupee subset included), and five pastel category surfaces defined in [`kit/DESIGN-clay.md`](kit/DESIGN-clay.md).
- **Artwork Inventory**: 10 of 74 miniature clay WebP illustrations (including the three style-reference benchmarks — Cutting chai, Hatchback car, and Cricket stadium — plus Masala dosa, Chicken biryani, Monthly groceries, Running shoes, Bicycle, Diamond necklace, and Regional airport) are generated, alpha-extracted, optimized, and integrated. The remaining 64 illustrations (homepage harbour city, 5 category scenes, 8 personalities, and 50 product items) are tracked transparently in [`PROGRESS.md`](PROGRESS.md) and render polished Clay-matched visual compositions until generation resumes.

---

## GitHub Actions & Pages

- **[Next.js CI](.github/workflows/nextjs.yml)** runs on pushes and pull requests to `main`. It validates the preserved `kit/` checks, runs `web/` TypeScript and Vitest suites, builds `web/out/`, and runs Chromium E2E verification across a matrix of both the **origin root** (`""`) and the **Pages project path** (`/Spend-1000-Crore`).
- **[Deploy Spend ₹10,000 Crore to Pages](.github/workflows/pages.yml)** runs on pushes to `main` (and manual `workflow_dispatch`), builds `web/out/` using GitHub Pages' configured `base_path`, and publishes directly to the `github-pages` environment via `actions/deploy-pages`.
