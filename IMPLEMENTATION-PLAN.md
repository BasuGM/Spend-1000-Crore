# Spend ₹10,000 Crore — Six-Phase Implementation Plan

> **Status:** Phase 5 complete & verified (2026-12-29) — all functional requirements complete; awaiting explicit approval to begin Phase 6  
> **Target aesthetic:** Playful editorial × premium illustrated miniature toy shop (`DESIGN-clay.md` + `design/spend.css`)  
> **Target hardware & runtime:** Static Next.js App Router export, TypeScript strict mode, smooth on 8 GB Apple MacBook Air M1

---

## 1. Development Kit Audit & Technical Findings

Every file in the supplied `Spend-10000-Crore-Kit.zip` archive (48 files) was inspected prior to planning.

### 1.1 Workspace & Environment Findings

1. **Kit packaging & workspace layout**: The workspace (`/Users/basavachethan/Documents/Focus/Codex/Spend-1000-Crore`) is currently empty; the development kit resides in the uploaded zip archive. In **Phase 1**, we will unpack the kit verbatim into `kit/` (preserving it intact as the canonical helper library & test harness) and create the Next.js application in a sibling `web/` directory (matching `Architecture.md`). Raw artwork masters will live in a separate `artwork-raw/` directory outside `web/` so they are never bundled or exported.
2. **Node.js version discrepancy**: The kit README and prompt specify **Node.js 24**, whereas the active environment currently has **Node.js v22.21.0** (`nvm` versions present: v16.15.1, v20.10.0, v22.21.0; Homebrew: v19.5.0). Node 22.18+ enables TypeScript type-stripping by default and supports `node:module` `stripTypeScriptTypes` and JSON import attributes (`with { type: "json" }`). In Phase 1, we will first run `npm ci`, `npm test`, and `npm run typecheck` inside `kit/` and report exact Node version compatibility (installing/switching to Node 24 via `nvm` if any check requires it or if you prefer strict Node 24 parity).
3. **Missing artwork assets**: All 74 illustration entries in `artwork/Asset-Manifest.json` (60 products, 5 categories, 8 personalities, 1 hero city) are prompt/metadata specifications only — zero `.png` or `.webp` image assets are supplied in the kit.
4. **Playwright availability**: `kit/package.json` intentionally excludes Playwright (only `@fontsource-variable/inter`, `sharp`, and `typescript`). Playwright + Chromium will be added as a devDependency in `web/` for automated E2E tests and multi-viewport visual QA screenshots.

### 1.2 Supplied Helpers: Direct Reuse vs. Required Extensions

| Kit Resource | Integration Strategy | Notes, Gaps & Required Wrappers |
|---|---|---|
| `data/products.json`, `categories.json`, `sources.json`, `products.ts` | **Copy verbatim** to `web/src/data/` | Authoritative 60 products, 5 categories (`12/14/12/10/12`), integer rupee prices (`START_INR = 100_000_000_000`, `BLOCK_INR = 100_000_000`), and source references. |
| `helpers/game.ts` | **Direct reuse** (unmodified core) | Provides `fresh`, `products`, `milestones`, `amount`, `remaining`, `available`, `order`, `undo`, `crossed`, `hold`, `surprise`, `filterProducts`, `save`, `restore`.<br>**Wrappers needed in `web/src/lib/`:**<br>1. `surpriseWithItem(g)` — `surprise()` returns only the next `Game`, not which product was selected; wrapper diffs baskets to name the bought item even when hidden by filters.<br>2. `storage.ts` — `save()`/`restore()` only store `spend.inr.v1` (`basket`, `peak`). Need key-remapped adapter for completed snapshot `spend.completed.v1` (distinguishing missing session vs intentionally empty finish), separate `spend.sound.v1` preference (default `false`), and a non-destructive `hasSavedSession()` check for the homepage "Resume" CTA.<br>3. `useHoldAction` hook — drives `hold(start, id, sign, elapsedMs)` via `requestAnimationFrame`, pointer capture, single-commit undo on release/cancel/blur/unmount, and synthetic-click suppression. |
| `helpers/report.ts` | **Direct reuse** (unmodified core) | Provides `money`, `rating`, `titles`, `captions`, `report`, `receipt`, `comparisons`, `grid`, `drawGrid`, `tween`.<br>**Integration notes:**<br>1. `titles[0]` uses a typographic curly apostrophe (`"The People’s Billionaire"`, U+2019) — match verbatim against `Asset-Manifest.json`.<br>2. `comparisons(g, lastId)` returns all 59 other items; UI wrapper will filter `> 0` and curate diverse, legible scale benchmarks.<br>3. `money()` does not insert non-breaking spaces; UI will wrap currency figures with `white-space: nowrap` so `₹` never detaches from numbers.<br>4. `drawGrid()` handles exact fractional slices and category highlight dimming; UI adds DPR scaling, pointer-to-cell mapping (`row * 40 + col`), hover/focus highlight ring, subpixel readout, and accessible table. |
| `helpers/display.ts` | **Direct reuse** (unmodified core) | Provides `progressLabel(spent)` (`<0.01%` for ₹15, `>99.99%` for ₹1 left, `100%` strictly at ₹0) and `balanceFeedback(before, after)`. Used everywhere progress or balance changes appear. |
| `helpers/browser.ts` | **Reuse + extended PNG template** | `share(file)` and `cue(ctx, kind, enabled)` integrate directly (wrapped with singleton lazy `AudioContext` manager). `infographic(g)` produces a valid 1200×630 PNG without personality artwork; we will build an enhanced `web/src/lib/infographic.ts` that keeps the exact 1200×630 contract and math while embedding decoded same-origin personality WebP art (when available) and warm Clay cream `#fffaf0` styling, falling back cleanly if art is unavailable. |
| `design/spend.css` & `design/fonts/` | **Direct import + layered extensions** | Provides `@font-face` for Inter Variable (Latin + `U+20B9` ₹ subset), `.spend` layout/color/type primitives, responsive breakpoints (`1150px`, `980px`, `767px`, `359px`), and `prefers-reduced-motion`.<br>**Gap:** Does not style drawers, modals, comparison tabs, mobile bottom basket bar/sheet, milestone toasts, allocation bars, or grid tooltips. Add `web/src/styles/components.css` layered cleanly after `spend.css`. |
| `design/motion.ts` | **Direct reuse** (unmodified core) | Provides exact `durations`, `transition(event, reduced)`, `tapSpring`, and `counter(initial, paint)` with clean retargeting and `cancel()`. |

### 1.3 Inconsistencies & Technical Risks Identified

1. **`DESIGN-clay.md` vs `Component-Specs.md` / `spend.css` overrides**: `DESIGN-clay.md` references licensed `Plain Black`, a 64px top nav, and saturated hot-pink/teal marketing cards. Per `Component-Specs.md` and `Phase-3.md`, game-specific choices override those marketing defaults: self-hosted Inter Variable 500 with tight negative tracking (`-0.035em`), 72px desktop / 60px mobile header, and the five gentle category washes (`#e1f2fc`, `#eee5ff`, `#ffe5dc`, `#fff1cb`, `#ddf5e9`) for repeated cards.
2. **Global button selector specificity in `spend.css`**: `.spend :is(button, input, select)` applies `border`, `padding`, `min-height: 44px`, and `background: var(--paper)` with `(0,2,1)` specificity. Any utility-class styling (such as Tailwind) would lose specificity fights unless scoped properly. **Architectural recommendation:** Use `design/spend.css` + semantic CSS variables and dedicated modular stylesheets (`web/src/styles/`), avoiding heavy Tailwind utility overrides that fight `.spend` selectors while keeping CSS payload tiny for the 8 GB M1 Air.
3. **TypeScript `.ts` extensions & JSON import attributes in Next.js**: `helpers/*.ts` use `import ... from "../data/products.json" with { type: "json" }` and `.ts` relative extensions. In Phase 1, we will verify Next.js compilation with these exact files preserved; if Next.js bundler config requires `turbopack`/`webpack` tweaks (or `resolveExtensions`), we will solve it in `next.config.ts` rather than forking helper logic.
4. **Next.js static export (`output: "export"`) + query parameters**: `/spend?category=<slug>` uses `useSearchParams()`, which MUST be wrapped in `<Suspense>` to avoid static-export prerender failure. We will also enable `trailingSlash: true` and `images: { unoptimized: true }` so `/`, `/spend/`, and `/results/` load directly on any static HTTP server.
5. **Pricing methodology disclaimer**: `data/pricing-methodology.md` flags certain external references (island, aircraft/yacht ranges, jewellery, business setups, hotel, metro, township) to be verified prior to public launch. We will faithfully expose all benchmark, basis, review date, and source URL metadata in product drawers and the methodology drawer, without altering the frozen kit prices (which would invalidate the 20 exact-zero witnesses).
6. **Transparent PNG requirement in `scripts/optimize-images.mjs`**: The kit's image optimizer strictly rejects opaque PNGs (`hasAlpha` required, `!isOpaque` required) and images smaller than target resolution (`800×600`, `1024×768`, `1200×900`, `1600×1200`). AI image generation typically produces opaque backgrounds, so our artwork pipeline includes an explicit background-removal + soft contact-shadow preservation + dimension/margin verification step before running `optimize-images.mjs`.

---

## 2. Recommended Architecture & Shared Components

### 2.1 Directory Layout

```text
Spend-1000-Crore/
├── IMPLEMENTATION-PLAN.md        # Master 6-phase plan (maintained across phases)
├── PROGRESS.md                   # Running log of completed work, QA, assets & decisions
├── kit/                          # Original extracted development kit (untouched source of truth)
├── artwork-raw/                  # Raw transparent PNG masters (outside web/ & export)
│   ├── products/                 # 60 × ≥800×600 transparent PNGs
│   ├── categories/               # 5 × ≥1200×900 transparent PNGs
│   ├── personalities/            # 8 × ≥1024×768 transparent PNGs
│   └── hero/                     # 1 × ≥1600×1200 transparent PNG
└── web/                          # Next.js App Router static-export application
    ├── next.config.ts            # output: "export", trailingSlash: true, images: { unoptimized: true }
    ├── public/images/            # Optimized WebP assets only (generated via optimize-images.mjs)
    ├── src/
    │   ├── app/                  # Strictly 3 routes: page.tsx, spend/page.tsx, results/page.tsx + layout.tsx
    │   ├── data/                 # Copied verbatim from kit/data/ + Asset-Manifest.json
    │   ├── helpers/              # Copied verbatim from kit/helpers/
    │   ├── design/               # Copied verbatim from kit/design/ (spend.css, motion.ts, fonts/)
    │   ├── styles/               # Layered component & responsive styles extending spend.css
    │   ├── store/                # Zustand store (game, completedSnapshot, sound, storageWarning, milestones)
    │   ├── lib/                  # Thin adapters: storage.ts, audio.ts, infographic.ts, comparisons.ts, assets.ts
    │   ├── hooks/                # useHoldAction, useReducedMotion, useFocusTrap, useMeasuredHeader
    │   └── components/           # Shared UI primitives & feature components
    └── tests/                    # Vitest unit/store tests + Playwright E2E & visual QA scripts
```

### 2.2 State & Data Flow Architecture

```mermaid
flowchart LR
  LS["LocalStorage\n(spend.inr.v1 / completed / sound)"] -->|Hydrate once on mount| Store["Zustand Store\n(canonical Game + UI state)"]
  Kit["kit/helpers\n(game.ts, report.ts, display.ts)"] <-->|Pure integer-rupee transitions| Store
  Store -->|Selective subscriptions| Home["/ Homepage\n(Resume check, previews)"]
  Store -->|Per-card qty selector| Shop["/spend Catalogue\n(60 cards, hold hook, filters)"]
  Store -->|Snapshot + grid/report| Wealth["Wealth Sidebar & 40×25 Grid\n(Canvas + Comparisons + Basket)"]
  Store -->|Frozen completed snapshot| Results["/results Report\n(Personality, Receipt, PNG Export)"]
  Store -->|Commit only after hydration| LS
```

### 2.3 Reusable Components Identified

- `SiteHeader` — Sticky 72px/60px header with wordmark, adaptive route controls, overflow collapse before wrapping, and `--head` height measurement.
- `ArtworkFigure` — Manifest-backed 4:3 image renderer with reserved aspect ratio, eager/lazy control, optical centering, and an explicit, art-directed development fallback badge whenever a WebP asset is not yet generated (never silent placeholders).
- `MoneyText` — Tabular-nums, `white-space: nowrap` currency renderer supporting exact vs compact (`short`) formats and accessible `aria-label` amounts.
- `WealthGridCanvas` — Reusable DPR-scaled 40×25 Canvas grid shared between `/spend` and `/results`, with interactive cell pointer/keyboard inspection, category highlight filter, micro-purchase readout, and accessible category breakdown table.
- `QuantityStepper` — 44px `−` / `output` / `+` control powered by `useHoldAction`, accessible product-specific labels, and non-shifting disabled-state explanations.
- `DialogDrawer` / `ConfirmModal` — Accessible right-side drawer (desktop) / bottom sheet (mobile) and modal dialog with focus trap, `Escape` close, backdrop dismiss, and guaranteed focus restoration.
- `MethodologyDrawer` — Renders pricing methodology, basis definitions, and flagged-source transparency notes from `data/pricing-methodology.md`.

---

## 3. Coordinated Artwork Generation Workstream

Artwork is treated as a dedicated parallel workstream synchronized across Phases 1–5 so every phase reaches real visual quality without stalling functional engineering.

1. **Tooling & Style Lock**: Use the built-in `image-generator` (Nano Banana) subagent strictly following `artwork/Art-Direction.md` and the verbatim prompts in `artwork/Product-Prompts.json`, `Category-Prompts.json`, `Personality-Prompts.json`, and `Hero-Prompt.md`.
2. **Stage A — Reference Calibration (Phase 1)**: Generate the **3 mandatory reference assets** first:
   - `cutting-chai` (matte ceramic/glass & warm liquid)
   - `hatchback-car` (painted surfaces & metallic rims)
   - `cricket-stadium` (architectural scale & greenery)
   - Process to transparent PNGs (≥800×600, ≥9% padding, translucent contact shadow inside alpha), inspect side-by-side at **144px** against white, black, and all 5 category washes, and lock the visual baseline before scaling.
3. **Alpha & Optimization Pipeline**:
   - Generate on a clean neutral studio backdrop with soft contact shadow → run deterministic alpha-matting script (removing backdrop while preserving clean anti-aliased edges and soft shadow opacity, checking zero baked checkerboards or opaque corners) → save verified transparent masters to `artwork-raw/<kind>/<id>.png` → run `kit/scripts/optimize-images.mjs artwork-raw web/public` to produce optimized `.webp` files in `web/public/images/` (enforcing `<160 KB` for products and `<450 KB` for hero/scenes).
4. **Controlled Batch Schedule**:
   - **Phase 1**: 3 reference assets (`cutting-chai`, `hatchback-car`, `cricket-stadium`) + `diamond-necklace` & `regional-airport` (for vertical slice).
   - **Phase 2**: Remaining Everyday (10) + Luxury (13) = 23 product assets.
   - **Phase 3**: Real estate (12) + Businesses (10) = 22 product assets.
   - **Phase 4**: Remaining Infrastructure (10) + Hero city (1) + Category scenes (5) = 16 assets.
   - **Phase 5**: Personality scenes (8) = 8 assets → **74 / 74 complete**.
5. **Fallback & Transparency Rule**: Any asset not yet generated in an earlier phase renders via `ArtworkFigure` with its exact reserved 4:3 dimensions, product/scene name, and a clear `"Art pending"` dev indicator; `PROGRESS.md` tracks exact `generated / 74` status at every phase end. If image generation hits rate limits or unavailability for any batch, development proceeds unblocked and missing paths are explicitly documented in `PROGRESS.md`.

---

## 4. Six-Phase Implementation Plan

### Phase 1: Kit Verification, App Foundation, Design System & Playable Vertical Slice

- **Objective**: Establish a rock-solid technical and visual foundation, verify the supplied kit, lock the Clay design tokens and self-hosted Inter Variable typography, and prove end-to-end gameplay mechanics with a polished vertical slice before scaling.
- **Dependencies**: User approval of this plan.
- **Scope & Deliverables**:
  1. Extract `Spend-10000-Crore-Kit.zip` verbatim into `kit/`; run `npm ci`, `npm test`, and `npm run typecheck` inside `kit/` and record exact outputs.
  2. Scaffold `web/` with Next.js App Router, React, TypeScript (`strict: true`), Zustand, Motion (`motion/react`), Vitest, and Playwright; configure static export (`output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`).
  3. Copy `kit/helpers/`, `kit/data/`, `kit/design/`, and `kit/artwork/Asset-Manifest.json` into `web/src/` preserving relative paths and font license; add `web/src/styles/components.css` layered cleanly over `design/spend.css`.
  4. Implement core state & persistence layer:
     - `web/src/store/gameStore.ts` (canonical `Game`, hydration flag, `buy/refund`, `commitHold`, `undo`, `reset`, `surprise`, `finish`, `storageWarning`, `soundEnabled`).
     - `web/src/lib/storage.ts` (safe hydration before any writes, `spend.inr.v1`, `spend.completed.v1`, `spend.sound.v1`, in-memory fallback on storage errors).
  5. Build shared primitives: `SiteHeader`, `MoneyText`, `ArtworkFigure`, `QuantityStepper` (single-click click-safe baseline), and baseline `WealthGridCanvas` (40×25 DPR-scaled rendering via `drawGrid`).
  6. Build the **Vertical Slice** across the 3 route shells:
     - `/` — Preliminary Clay hero with real typography (`Inter 500`, `72px` → `36px`), wordmark, and Start/Resume CTA.
     - `/spend` — Playable slice featuring **Cutting chai (₹15)**, **Diamond necklace (₹90,000)**, and **Regional airport (₹1,405 crore)** alongside live remaining balance (`balanceFeedback` + `progressLabel`), mixed-block 40×25 canvas grid, and Undo.
     - `/results` — Clean placeholder shell verifying static routing.
  7. **Artwork Stage A**: Generate & optimize the 3 reference assets (`cutting-chai`, `hatchback-car`, `cricket-stadium`) plus `diamond-necklace` and `regional-airport` (5/74 assets); inspect transparency at 144px across all 5 category washes.
  8. Initialize `PROGRESS.md`.
- **Acceptance Criteria**:
  - `kit/` passes `npm ci`, `npm test`, and `npm run typecheck`.
  - `web/` builds cleanly with `next build` (static export) and passes `tsc --noEmit` + initial Vitest store tests.
  - Buying 1 Cutting chai shows exact `−₹15` delta, `₹99,99,99,99,985` remaining, `<0.01%` spent; buying 1 Regional airport fills 140½ mint blocks; mixing chai + necklace produces exact mixed-cell slice in cell 0; Undo restores exact prior state.
  - Self-hosted Inter Variable (400/500/600) and `₹` glyph load in Chromium with zero system-font fallback.
  - No horizontal overflow on desktop (`1440×900`, `1280×800`) or mobile (`390×844`, `375×667`).
- **Verification Steps**:
  - Run `kit/` checks (`npm ci && npm test && npm run typecheck`).
  - Run `web/` typecheck, Vitest store/hydration tests, and `npm run build`.
  - Serve static build, capture and visually inspect desktop & mobile Playwright screenshots of `/` and `/spend`, verify computed fonts, fix any visual defects, recapture, and update `PROGRESS.md`.

---

### Phase 2: Complete 60-Product Catalogue, Press-and-Hold Engine, Filtering & Product Info Drawer

- **Objective**: Scale `/spend` to the full 60-product Indian catalogue with tactile press-and-hold purchasing/refunding, composable filters/search/sort, Surprise Me, and transparent pricing-source inspection.
- **Dependencies**: Phase 1 approved and complete.
- **Scope & Deliverables**:
  1. Full 60-item `ProductCatalog` rendered in catalogue order (`12 everyday, 14 luxury, 12 real-estate, 10 businesses, 12 infrastructure`) with `React.memo` cards and per-product Zustand quantity selectors so buying one item never re-renders all 60 illustrations.
  2. Responsive product card layout (`3 cols > 1150px`, `2 cols 360–1150px`, `1 col < 360px`), aligned steppers across every row, reserved title/subtotal heights (tested against longest title `"Mumbai sea-facing apartment"` and `1,000` units), subtle hover lift only on `@media (hover: hover)`, and concise inline/accessible disabled reasons (`At limit`, `Not enough left`).
  3. `useHoldAction` hook implementing `Engine.md` hold physics:
     - Calls `hold(start, id, sign, elapsedMs)` at `t=0` and on `requestAnimationFrame` from the captured start snapshot.
     - Re-renders only when preview quantity changes; supports accelerated refunds; caps at 60s; obeys price-tiered speed limits (100/s, 10/s at ≥₹1 lakh, 2/s at ≥₹1 crore).
     - Cancels cleanly on `pointerup`, `pointercancel`, `blur`, `lostpointercapture`, or unmount; suppresses subsequent synthetic `click`; commits **one** undoable transaction.
     - Keyboard activation (`Enter`/`Space`) triggers single atomic `order()`.
  4. `ShopToolbar`: live search input, 5 category pills + All (`aria-pressed`), price sort (`Default`, `Low to high`, `High to low`), `Affordable only` toggle, and `Surprise me` button (selects from full eligible catalogue and announces purchased item name in an accessible toast even when hidden by filters).
  5. Client-side `?category=<slug>` deep-link parsing wrapped in `<Suspense>` (validating only the 5 known category slugs).
  6. Empty-filter and zero-affordable-matches states offering `Clear filters` and `Finish` actions.
  7. `ProductInfoDrawer`: right-side drawer on desktop / bottom sheet on mobile triggered from each product card (`Details` / info button), showing exact price, unit, playable cap, benchmark description, pricing basis badge, review date, and external publisher link (`rel="noopener noreferrer"`), with full focus trap, `Escape` close, and focus restoration.
  8. **Artwork Stage B**: Generate & optimize remaining Everyday (10) + Luxury (13) product illustrations → 28/74 assets complete.
- **Acceptance Criteria**:
  - All 60 products render with accurate prices, caps, washes, and zero layout shift or horizontal clipping across `320px–1440px`.
  - Holding `+` or `−` accelerates smoothly and produces exactly 1 undo step even when cancelled mid-hold.
  - Composing search + category + sort + affordable-only updates accurately; Surprise Me never violates caps or negative balance and names the item when filtered out.
  - Product info drawer traps focus, closes cleanly with `Escape`, and restores focus to the triggering card button.
- **Verification Steps**:
  - Unit tests for `useHoldAction`, `filterProducts` composition, `surpriseWithItem`, and disabled-state logic.
  - Typecheck + production build.
  - Playwright verification & desktop/mobile screenshot inspection covering default grid, searched/filtered grid, unaffordable/at-cap states, and open product info drawer; fix issues, recapture, update `PROGRESS.md`.

---

### Phase 3: Signature Wealth Visualization, Interactive Basket, Milestones & Audio

- **Objective**: Complete the `/spend` gameplay loop with the signature interactive 1,000-block wealth visualization, animated numerical feedback, purchasing-power comparisons, full editable desktop/mobile basket, milestones, celebrations, and optional sound.
- **Dependencies**: Phase 2 approved and complete.
- **Scope & Deliverables**:
  1. **Animated Balance & Micro-Purchase Feedback**:
     - Integrate `design/motion.ts` `counter()` to interpolate remaining balance over 400ms, retargeting seamlessly on rapid buys/holds and cancelling on unmount (never used for math).
     - Surface `balanceFeedback()` showing exact last debit/refund (`−₹15`, `+₹1,405 crore`) and `progressLabel()` (`<0.01%` through `100%` only at exact zero).
  2. **Interactive 40×25 Wealth Grid (`WealthGridCanvas`)**:
     - DPR-scaled Canvas rendering 1,000 blocks (₹10 crore each) with 350ms smooth animated block fill transitions (retargeted, stopping completely when idle).
     - Pointer hover/tap & keyboard cell inspection mapping coordinates to `row × 40 + col`, displaying block index, exact category slices inside mixed cells, spent rupees, and unused rupees.
     - Numeric magnifier callout for subpixel micro-purchases (e.g., 1 cup of ₹15 chai = `0.000015%` of Block 1) plus an accessible category summary table (never relying on colour alone).
  3. **Dynamic Purchasing Power Comparisons**:
     - Sidebar section powered by `comparisons(game, lastId)` showing curated non-zero theoretical quantities for remaining balance (e.g., "Your remaining balance could still buy…") and last-purchase equivalents ("1 Regional airport equals 93.6 crore cups of cutting chai"), clearly labelled as theoretical without caps.
  4. **Wealth Sidebar (Desktop) & Compact Expandable Bar + Bottom Basket Sheet (Mobile)**:
     - Desktop (`>980px`): Sticky 360px sidebar with animated balance, 40×25 grid, comparisons, basket summary/toggle, and primary Finish CTA.
     - Tablet/Mobile (`≤980px`): Compact sticky balance bar below header with expandable `.expanded` drawer (`data-open` attribute, dismissible via button/Escape with focus restore, no touch-scroll trap) + persistent bottom basket bar above `env(safe-area-inset-bottom)` opening an editable mobile bottom-sheet basket.
     - Editable basket view (accessible on both desktop & mobile): category subtotals + full list of purchased items with working `−`/`+` steppers that allow refunds even while shop filters are active, plus empty-basket guidance.
  5. **Milestones, Celebrations & Controls**:
     - Live notification system wired to `crossed(prev, next)` for all 10 milestones; coalesces rapid hold bursts and displays elevated yet restrained Clay celebrations at **50%**, **90%**, and **100%** (respecting `prefers-reduced-motion`, never blocking refunds or forcing Finish at zero).
     - Header/toolbar Undo, Confirmed Reset modal (`fresh()` persisted), Sound toggle (`AudioContext` singleton via `cue()` for `buy`/`refund`/`major`, persisted in `spend.sound.v1`, default off), and Confirmed Finish modal (displaying exact remaining rupees before freezing `spend.completed.v1` and routing to `/results`).
     - Quiet banner when LocalStorage writes are blocked (session retained in memory).
  6. **Artwork Stage C**: Generate & optimize Real estate (12) + Businesses (10) product illustrations → 50/74 assets complete.
- **Acceptance Criteria**:
  - Rapid purchasing never drops frames, leaks `requestAnimationFrame` loops when idle, or desynchronizes displayed vs exact rupee totals.
  - Clicking/hovering any mixed block accurately lists every category slice and exact rupees; ₹15 chai gives unmistakable visual + textual feedback.
  - Mobile compact wealth panel and bottom-sheet basket never overlap sticky headers or safe-area insets and allow full refunds with filters active.
  - Refunds never re-trigger milestones; Reset and Finish require explicit confirmation; Finish freezes `spend.completed.v1`.
- **Verification Steps**:
  - Unit tests for milestone coalescing, peak preservation on refund, audio cue gating, and completed-snapshot freezing.
  - Typecheck + build.
  - Playwright interaction & screenshot review on desktop (`1440×900`, `1024×768`) and mobile (`390×844`, `360×740`) covering mixed blocks, mobile expanded wealth bar, bottom basket sheet, milestone celebration, and Finish confirmation; fix issues, recapture, update `PROGRESS.md`.

---

### Phase 4: Editorial Homepage (`/`) & Pricing Methodology Experience

- **Objective**: Craft a flagship editorial landing page on `/` that communicates the mind-bending scale of ₹10,000 crore in the first viewport, invites exploration through interactive non-spending previews, and routes seamlessly into `/spend`.
- **Dependencies**: Phase 3 approved and complete.
- **Scope & Deliverables**:
  1. **Minimal Navigation & Hero Band**:
     - Sticky header with original Spend ₹10,000 Crore wordmark, `How it works` anchor/scroll, and primary `Start spending` CTA — plus conditional `Resume (₹X left)` CTA whenever a valid non-empty saved session exists (opening `/` must NEVER clear or overwrite saved progress).
     - 7:5 editorial grid (`1280px` max): `"You have ₹10,000 crore. Can you spend it all?"` (`Inter 500`, `72px` → `36px`, tight tracking, non-breaking `₹10,000 crore`) paired with the 4:3 miniature harbour city illustration (`hero/city.webp`), animated once on entrance (`600ms`, suppressed under reduced motion).
     - Verify primary CTA sits cleanly above the fold at `375×667`.
  2. **Interactive Scale Comparison Panel (4 Keyboard-Operable Tabs)**:
     - Single illustrated Clay panel with `role="tablist"` supporting Left/Right/Home/End arrow keys:
       1. **Currency**: `₹1,00,00,00,00,000` = **20 crore** ₹500 notes (with visual stack/scale context).
       2. **Time**: **1,00,000 days** spending ₹1 lakh every single day (~274 years).
       3. **Income**: **10,000 years** earning ₹1 crore per year.
       4. **Purchasing power**: Interactive catalogue item selector dividing ₹10,000 crore by the chosen item's exact price (`Math.floor(START_INR / price)`), explicitly labelled *"Theoretical quantity without game caps"* — purely preview, never mutating the basket.
  3. **Five Illustrated Category Panels (2 + 3 Desktop Grid)**:
     - `.tiles` 6-column layout (2 wide tiles on top row, 3 tiles on second row; 1-up on mobile) using the five category washes and `categories/*.webp` scenes.
     - Each entire tile is one accessible `<Link href="/spend?category=<id>">` with optically aligned title, item count, and price span independent of illustration height.
  4. **Closing CTA Band & Cream Footer**:
     - Warm `--soft` (`#faf5e8`) closing CTA band featuring a miniature trolley/collage composition built from existing product WebP cutouts (no duplicated objects) + `Start spending` CTA.
     - Minimal warm cream footer (never dark) with `Pricing notes & methodology` drawer trigger, Sound toggle, and Confirmed Reset control (when session active).
  5. **`MethodologyDrawer`**: Accessible slide-over drawer presenting the curated pricing methodology, basis taxonomy (`menu`, `retail`, `listing`, `deal`, `estimate`, `proxy`, `project`), theoretical vs cap explanation, and review-date context from `data/pricing-methodology.md`.
  6. **Artwork Stage D**: Generate & optimize Infrastructure (10 remaining) + Hero miniature city (1) + 5 Category scenes = 16 assets → 66/74 assets complete.
- **Acceptance Criteria**:
  - First viewport on both `1440×900` and `375×667` displays headline, illustration/anchor, and Start/Resume CTA cleanly without vertical clipping or awkward line breaks.
  - Saved sessions trigger conditional Resume CTA and remain untouched on page visit/reload.
  - Comparison tabs work seamlessly by mouse and keyboard arrows; purchasing-power preview never modifies LocalStorage or basket state.
  - Category tiles form exact 2 + 3 geometry on desktop and deep-link to pre-filtered `/spend?category=<slug>`.
- **Verification Steps**:
  - Unit tests for comparison math (`20 crore`, `1,00,000 days`, `10,000 years`, theoretical floor counts) and non-destructive homepage hydration.
  - Typecheck + build.
  - Playwright screenshot review at `1440×900`, `1280×800`, `768×1024`, `390×844`, `375×667`, and `200%` zoom; fix visual issues, recapture, update `PROGRESS.md`.

---

### Phase 5: Personalized Results Report (`/results`), Thermal Receipt & Shareable Infographic

- **Objective**: Complete all remaining product functionality by delivering a memorable, accurate, shareable `/results` report handling every gameplay outcome and edge case.
- **Dependencies**: Phase 4 approved and complete.
- **Scope & Deliverables**:
  1. **Snapshot Hydration & Edge-Case Handling**:
     - Load frozen completed report from `spend.completed.v1` (or in-memory store fallback when LocalStorage is blocked).
     - **Direct visit without completed session**: Clean, helpful editorial card explaining no finished spree exists yet, with a clear `Go to shop` CTA.
     - **Intentional empty finish (`₹0` spent)**: Shows ₹0 spent, ₹10,000 crore remaining, `0%`, `"The Reluctant Billionaire"` rating, no invented personality (`"No purchases yet."`), and `Play again` / `Return to shop` actions.
  2. **Illustrated Personality Reveal & Performance Rating**:
     - Map `report().personality` verbatim (including curly apostrophe `’` in `"The People’s Billionaire"`) to `Asset-Manifest.json` to render the `1024×768` personality clay illustration (`600ms` reveal transition).
     - Display personality title, humorous caption, independent performance rating badge (all 7 ratings), and exact-zero celebratory highlight when `left === 0`.
  3. **Core Metrics & Interactive Wealth Breakdown**:
     - 4 responsive KPI cards (`4 → 2 → 1` columns): Percentage spent (`progressLabel`), Distinct products, Total units, and Exact remaining balance.
     - Reuse `WealthGridCanvas` paired with **5 labelled category allocation bars** showing exact category spend and percentage of the full ₹10,000 crore budget. Selecting/hovering a category highlights its blocks in the grid AND highlights matching items in the breakdown/receipt.
     - Highlights strip: Largest line by value, Most units purchased, and Largest spending category.
  4. **Expandable Thermal-Paper Receipt**:
     - Warm paper `.receipt` card (`540px` max, dashed rules, `ui-monospace` tabular right-aligned amounts, wrapping product names, `450ms` entrance).
     - Displays the **top 5 largest lines** by default with an accessible `Show all N items` / `Show top 5` toggle, while always displaying complete basket totals (`Spent` and `Remaining`).
  5. **PNG Infographic Export, Native Share & Play Again**:
     - `web/src/lib/infographic.ts`: Generates a crisp `1200×630` PNG once per completed snapshot after `document.fonts.ready`, combining the warm Clay cream template, decoded same-origin personality WebP illustration (when available), rating, exact spent/remaining figures, largest purchase, 40×25 wealth grid, and 5 category rows.
     - `Download PNG` button + `Share results` button calling `share(file)` directly from user gesture: handles Web Share API, preserves `AbortError` cancellation without triggering a fallback download, falls back to download when Web Share files are unsupported, revokes object URLs, and offers retry if canvas export fails.
     - `Play again` button clears live basket (`spend.inr.v1`), completed snapshot (`spend.completed.v1`), and undo history, while preserving sound preference, then navigates to `/spend`.
  6. **Artwork Stage E**: Generate & optimize all **8 Personality illustrations** (`personalities/*.webp`) → **74/74 assets complete**; run full audit of all 74 WebP files against `Asset-Manifest.json` sizes & alpha checks.
- **Acceptance Criteria**:
  - All functional requirements from the specification are 100% implemented and verified.
  - All 8 personalities and 7 performance ratings map accurately with matching illustrations and captions.
  - Receipt totals reconcile to the exact rupee with the frozen basket whether collapsed or expanded.
  - Downloaded `spending.png` is `1200×630`, crisp, and matches the basket totals; cancelled native share does not trigger download.
  - Empty finish, exact-zero finish, 1-item finish, 20+-item finish, and direct uncompleted visit all render gracefully.
- **Verification Steps**:
  - Unit tests covering all 8 personalities, 7 ratings, receipt formatting/truncation, empty vs missing snapshot distinction, and Play Again state cleanup.
  - Typecheck + build.
  - Playwright verification & screenshots of `/results` across normal, exact-zero, empty-finish, and direct-visit states on desktop & mobile, plus automated PNG download dimension check; fix issues, recapture, update `PROGRESS.md`.

---

### Phase 6: Comprehensive Visual Refinement, Responsive QA, Accessibility, Performance & Production Readiness

- **Objective**: Exclusively polish, test, optimize, and verify the finished application across every viewport, edge case, accessibility standard, and M1 Air performance metric so it is flagship portfolio and production ready. No new feature scope.
- **Dependencies**: Phase 5 approved and complete.
- **Scope & Deliverables**:
  1. **Full 8-Viewport Visual QA Sweep (`Visual-QA.md`)**:
     - Capture and manually inspect rendered screenshots of `/`, `/spend`, and `/results` at all 8 required viewports: `1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`, `375×667`, `360×740`, and `320×680`.
     - Audit typography, optical alignment, card row baselines, price/stepper alignment, illustration optical scale, whitespace rhythm, clipping, sticky offsets, and color balance across all 60 cards and all 74 illustrations.
  2. **End-to-End Automated Test Suite (Vitest + Playwright)**:
     - Replay all **20 supplied exact-zero solution witnesses** (`kit/tests/solutions/solution-witnesses.json`, kept strictly in test fixtures, never bundled in `web/out/`).
     - Verify all 60 products, buy/refund controls, filters/search/sort/affordable-only, Surprise Me, press-and-hold cancellation, undo/reset, all 10 milestones + 3 major celebrations, all 8 personalities + 7 ratings, fractional ₹15 & ₹1 remaining accuracy, LocalStorage persistence across reloads, corrupted & blocked LocalStorage recovery, empty finish, receipt accuracy, PNG export, and native share cancellation/fallback.
  3. **Accessibility & Motion Hardening**:
     - Verify computed `Inter` 400/500/600 and `₹` rendering at every size.
     - Verify WCAG AA contrast on all 5 category washes and buttons, ≥44px touch targets, visible focus rings, keyboard-only navigation across all 3 routes (including sticky-header scroll margin so focused elements are never hidden behind `.bar`), modal/drawer focus trapping and restoration, `prefers-reduced-motion: reduce`, mute state, non-colour-only wealth grid table, and usability at **200% browser zoom**.
  4. **Performance & Resource Optimization (8 GB M1 Air Target)**:
     - Audit production static export (`web/out/`): verify JS/CSS bundle sizes, eager hero + lazy product images with explicit width/height (zero CLS), DPR-aware canvas performance during rapid buying, zero idle `requestAnimationFrame` loops, and proper cleanup of event listeners, timers, `AudioContext`, and `URL.createObjectURL`.
  5. **Static Export Verification & Final Sign-off**:
     - Run `npm run build` in `web/`, serve `web/out/` on a local static HTTP server, verify direct route loads and hard refreshes on `/`, `/spend/`, `/spend/?category=luxury`, and `/results/` with zero console errors or 404s.
     - Re-run `kit/` checks (`npm test`, `npm run typecheck`) to prove the original kit remains intact.
     - Fix every identified issue, recapture affected screenshots, and publish final `PROGRESS.md` documenting verified tests, asset completeness, and any remaining limitations.
- **Acceptance Criteria**:
  - Zero TypeScript errors, zero failing Vitest/Playwright tests, zero console errors, zero horizontal overflow across all 8 viewports.
  - Every checkbox in `Visual-QA.md` is verified against the exported static build and documented honestly.
  - All 74 artwork assets are verified (or any remaining gaps explicitly reported in `PROGRESS.md`).
  - Static export `web/out/` is ready for immediate deployment.

---

## 5. Summary of Phase Effort Distribution

| Phase | Core Focus | Functional Scope | Artwork Workstream |
|---|---|---|---|
| **Phase 1** | Foundation & Vertical Slice | Kit verification, `web/` setup, Clay CSS/fonts, Zustand store, 3-item playable slice | Stage A: 3 reference assets + 2 slice items (5/74) |
| **Phase 2** | Full Catalogue & Controls | All 60 products, `useHoldAction`, filters/search/sort, Surprise Me, Info Drawer | Stage B: Everyday + Luxury batches (28/74) |
| **Phase 3** | Wealth Grid, Basket & Joy | Interactive 40×25 canvas, animated balance, comparisons, mobile sheet, milestones, audio | Stage C: Real estate + Businesses batches (50/74) |
| **Phase 4** | Homepage & Methodology | `/` Hero, 4 scale comparison tabs, 5 category tiles, trolley CTA, cream footer, methodology drawer | Stage D: Infrastructure + Hero + 5 Categories (66/74) |
| **Phase 5** | Results, Receipt & Share | `/results` personality reveal, allocation bars, thermal receipt, PNG export, native share | Stage E: 8 Personalities (74/74 complete) |
| **Phase 6** | QA, Polish & Readiness | 8-viewport Visual QA, 20 exact-zero E2E tests, a11y, 200% zoom, M1 perf, static export | Final 74-asset visual & file-size audit |

---

## 6. Execution Protocol

- **Current state:** All 6 phases executed and verified (`2026-12-29`). Functional implementation, accessibility, performance, and static export verification are complete (`web/out/`), with `Phase-6-Final-QA.zip` packaged in the project root and `PROGRESS.md` updated.
- **Remaining artwork workstream:** `10 / 74` clay WebP assets verified; `64 / 74` pending external image-generation quota reset (tracked in priority order in `PROGRESS.md`).
