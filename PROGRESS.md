# Spend ₹10,000 Crore — Development Progress

## Current Status

- **Completed:** Phases 1–6 + **Artwork Batch 1 (28 assets)** + **Final Artwork Batch 2 Integration (36 assets)**
- **All 6 Implementation Phases:** Functional implementation, visual polish, accessibility, performance, CI/Pages workflows, and static export verification are complete.
- **Artwork Progress:** **`74 / 74` (100% COMPLETE)** final transparent clay WebP illustrations verified on disk and decoded in Chromium (`0` temporary placeholders remaining):
  - **Products:** `60 / 60` (`Everyday 12/12`, `Luxury 14/14`, `Real estate 12/12`, `Businesses 10/10`, `Infrastructure 12/12`)
  - **Category Scenes:** `5 / 5` (`everyday`, `luxury`, `real-estate`, `businesses`, `infrastructure`)
  - **Personality Scenes:** `8 / 8` (`people`, `luxury-addict`, `mogul`, `tycoon`, `builder`, `collector`, `minimalist`, `balanced`)
  - **Homepage Hero:** `1 / 1` (`hero/city.webp`)

---

## Final Artwork Integration — Batch 2 Summary (Completed 2026-12-30)

### 1. Extraction, Resolution Handling & Reusable Pipeline Upgrades
- Extracted all `36` external Gemini PNG masters (`11` at `2336 × 1752`, `25` at `1152 × 864`, all 4:3) verbatim from `spend-10000-crore-artwork-batch-2.zip` into `artwork-raw/gemini/batch-2/` (gitignored; strictly outside `web/` and `web/out/`). Added `Final-Artwork-Visual-QA.zip` and `spend-10000-crore-artwork-batch-2.zip` to `.gitignore`.
- Upgraded `web/scripts/artwork-pipeline.py`, `web/scripts/contact-sheets.py`, and `web/scripts/optimize-batch.mjs`:
  - **Single-pass master sizing**: Capped intermediate masters to `max(manifest_dim, min(src_dim, round(manifest_dim * scale)))` and skipped redundant sharp resize when dimensions already match, guaranteeing **0% upscaling** on all `1152 × 864` products (`→ 800 × 600`) and personalities (`→ 1024 × 768`).
  - **Honest reporting of native-vs-target upscaling (6 scenes)**: To satisfy the `Asset-Manifest.json` dimension contract without artificial sharpening, the 6 `1152 × 864` editorial scenes underwent a single clean Lanczos pass: `hero/city.webp` (`1152 × 864 → 1600 × 1200`, `1.39×`) and the 5 category scenes `categories/{everyday,luxury,real-estate,businesses,infrastructure}.webp` (`1152 × 864 → 1200 × 900`, `1.04×`). Visual inspection at DPR 1 and DPR 2 confirmed crisp perceived sharpness with zero ringing or halo artifacts.
  - **Resolution-adaptive matting**: Scaled pixel-area thresholds quadratically (`(w / 2336)²`) and linear defringe/sampling distances proportionally (`w / 2336`), moved selective enclosed-hole removal before smooth contact-shadow BFS so newly cleared arches/spokes/key-rings inherit soft shadows, and added `preserve_framing: true` for `minimalist.webp` to honor its intentional negative space.
  - **8-Asset Pilot Validation**: Validated `city`, `infrastructure`, `everyday`, `balanced`, `collector`, `people`, `metro-line`, and `solar-power-plant` across 6 surfaces (Original, Pure White, Warm Cream, Assigned Wash, Dark Charcoal, Checkerboard), plus surgical dark-charcoal refinements on `mogul` (golden key ring openings), `businesses`, `luxury`, and `real-estate`.

### 2. Application Integration, Placeholder Removal & Visual Polish
- Updated `web/src/lib/assets.ts` to register all `74 / 74` manifest paths.
- Removed obsolete temporary artwork infrastructure completely:
  - Deleted `web/src/components/PendingArtwork.tsx`.
  - Removed all temporary SVG/collage fallback branches from `ArtworkFigure.tsx`, `HeroCityArt.tsx`, `CategoryTiles.tsx`, `PersonalityIllustration.tsx`, and `infographic.ts` (preserving genuine runtime `onError` fallbacks and the empty-basket `spent === 0` untouched-vault graphic).
  - Removed ~296 lines of dead temporary CSS from `web/src/styles/components.css`.
- **Homepage Hero (`6.5fr 5.5fr` vs `6fr 6fr` comparison)**:
  - Removed card border and `--soft` container background from `.hero-city-stage` so the transparent harbour city sits natively on the `#FFFAF0` cream canvas.
  - Visually compared `6.5fr 5.5fr` against `6fr 6fr` at `1440 × 900` (DPR 1 & DPR 2) and `1280 × 800`: selected **`6.5fr 5.5fr`** (preserving a clean 3-line headline lockup without the orphaned `"all?"` line triggered by `6fr 6fr`) and refined `h1` fluid sizing (`clamp(36px, 5.15vw, 72px)`, `max-width: 17ch`) so `1280 × 800` also holds a crisp 3-line lockup (`206px` H1 height). Primary CTA remains comfortably above the fold at `375 × 667` (`351px` bottom).
- **Category Tiles & Footer Branding**:
  - Harmonized Row 1 (`16:10`) and Row 2 (`4:3`) category scene heights and added `min-height: 2.9em` on desktop `.tile-tagline` so all 3 Row 2 card headings and dividers align on a single horizontal baseline.
  - Aligned the homepage footer brand emblem in `web/src/app/page.tsx` with the golden Clay Rupee coin emblem from `SiteHeader.tsx`.
- **Results & 1200 × 630 Infographics**:
  - Wired all 8 real `1024 × 768` personality WebPs into `/results/` and `web/src/lib/infographic.ts` (`156 × 117` 4:3 card frame); verified `The Minimalist` preserves generous negative space and all 8 exported PNG cards read crisply at social preview scale.

### 3. Verification, Byte-Identity, Bundle Footprint & Performance
- **Existing 38 WebPs Byte-Identity**: `shasum -a 256 -c` verified **38 / 38 pre-existing production WebPs remain byte-identical**.
- **74 / 74 Asset & Transparency Audit**:
  - `74 / 74` WebPs verified at exact `Asset-Manifest.json` dimensions, `alphaMin = 0`, `alphaMax = 255`, 4 transparent corners, **`0` budget exceptions**:
    - `60` products (`800 × 600`): `17.6 KB – 76.6 KB` (`<= 160 KB` budget; Batch 2 products `40.0 – 66.1 KB`)
    - `5` categories (`1200 × 900`): `75.6 – 130.2 KB` (`<= 450 KB` budget)
    - `8` personalities (`1024 × 768`): `53.2 – 109.1 KB` (`<= 450 KB` budget)
    - `1` hero (`1600 × 1200`): `162.1 KB` (`<= 450 KB` budget)
  - Total WebP footprint across all 74 assets: **`4,155.6 KB`** (up from `1,742.1 KB` for 38 WebPs; `+2,413.5 KB` for 36 new illustrations).
- **Before / After Static Export (`web/out/`) & First Load JS**:
  - Before Batch 2: `71` files, `3,242.1 KB` total (`38` WebPs, `1,742.1 KB`); First Load JS: `/` `174 kB`, `/results` `177 kB`, `/spend` `185 kB`.
  - After Batch 2: **`107` files, `5,595 KB` total** (`74` WebPs, `4,155.6 KB`; `0` leaked raw PNGs or test files); First Load JS **reduced** after placeholder removal: **`/` `171 kB` (`-3 kB`), `/results` `173 kB` (`-4 kB`), `/spend` `183 kB` (`-2 kB`)**.
- **Measured Performance (Chromium 1440 × 900 DPR 2, local static export)**:
  - `/` (Home): LCP `240–820 ms`, CLS `0.0021`, initial transfer `1,626.9 KB`, `0` idle rAF.
  - `/spend/` (Shop): LCP `60–68 ms`, CLS `0.0194`, initial transfer `2,057.1 KB`, **`27 / 60` WebPs downloaded initially** (`33 / 60` below-the-fold products deferred via `loading="lazy"`), `0` idle rAF, `723 ms` for 20 rapid purchases.
  - `/results/` (Report): LCP `112–744 ms`, CLS `0.0132`, initial transfer `935.5 KB` (`1` personality WebP = `72.7 KB`), `0` idle rAF.
- **Automated Suites (Node `v24.24.0`)**:
  - `kit/`: `check.mjs`, `7 / 7` tests, `art.mjs`, `tsc --noEmit` — **ALL PASSED**.
  - `web/`: `tsc --noEmit` (`0` errors), `vitest run` (`28 / 28`, enforcing `74 / 74` manifest-to-disk sync & `PendingArtwork.tsx` removal) — **ALL PASSED**.
  - Dual `basePath` static exports (`""` and `/Spend-1000-Crore`) + `static-export.e2e.mjs` (`107` files, `0` 404s, `0` broken images) — **BOTH PASSED**.
  - `phase6-qa.mjs`: `24 / 24` route×viewport checks (`1440×900` down to `320×680`), `3 / 3` 200% zoom, keyboard nav, focus restoration, reduced motion, touch targets, `0` console errors — **ALL PASSED**.
  - `final-artwork-qa.mjs`: Live Chromium decode of **`60 / 60` products**, **`5 / 5` categories**, **`8 / 8` personalities**, and **`1 / 1` hero** (`0` broken, `0` `data-placeholder`), plus all **8 / 8** `1200 × 630` personality PNG infographic exports verified (`137–156 KB` each) — **ALL PASSED**.
- **Remaining Limitations (Documented Honestly)**:
  1. Six editorial scenes (`hero/city.webp` and 5 `categories/*.webp`) originated at `1152 × 864` and were single-pass Lanczos resampled to satisfy the `1600 × 1200` / `1200 × 900` manifest dimensions (verified sharp on DPR 1 and DPR 2).
  2. Chromium's built-in `loading="lazy"` viewport margin (~1250–2500px on fast local connections) prefetches below-the-fold homepage category tiles on tall desktop screens even though all 9 below-the-fold `<img>` tags carry `loading="lazy"`; on `/spend/`, lazy loading defers 33 of 60 product WebPs on initial load.
  3. On `320 × 680` ultra-narrow phones (single-column stacked card), the first product `+` button sits slightly below the fixed bottom bar (`644px` vs `614px`), whereas `360 × 740`, `375 × 667`, and `390 × 844` all show the first product's `+` / `−` controls completely above the fold without scrolling.
  4. As noted in `kit/data/pricing-methodology.md`, dynamic retail/real-estate/aviation price benchmarks represent fixed snapshot gameplay prices and should be re-verified if exact real-time market parity is desired later.
- **Independent QA Archive**: Packaged `Final-Artwork-Visual-QA.zip` in the project root containing all 17 required visual evidence sets, contact sheets, before/after strips, all 8 personality renders & 8 exported PNG infographics, complete 74-asset inventory JSON, and written verification summary.

---

## Artwork Batch 1 Summary (Completed 2026-12-29)

### 1. Extraction, Mapping & Reusable Pipeline
- Extracted all `31` external Gemini PNG masters (`2336 × 1752`) from `spend-10000-crore-generated-clay-images.zip` into `artwork-raw/gemini/` unmodified; added the large source archive, `artwork-raw/gemini/`, and `Artwork-Batch-*-QA.zip` to `.gitignore`.
- Built reusable, manifest-driven tooling for current and future batches:
  - `web/scripts/artwork-pipeline.py` — corner-calibrated studio backdrop removal, gradient-barrier smooth contact shadow absorption (with optional `shadow_exclude_boxes`), per-asset selective enclosed-hole clearing (`remove_holes` + `hole_box`), foreground pinhole repair, multi-ring edge color decontamination, and baseline-matched optical framing (`1200 × 900` transparent masters for products; manifest-scaled for categories/personalities/hero).
  - `web/scripts/artwork-batch-config.json` — declarative filename alias mapping (`luxury-wristwatch.png` → `rolex-watch`, `harley-davidson-motorcycle.png` → `harley-davidson`), selected alternative paths, and per-asset overrides.
  - `web/scripts/contact-sheets.py` — reusable grid and multi-backdrop QA strip generator (`category`, `white`, `charcoal`, and before-and-after strips).
  - `web/scripts/optimize-batch.mjs` — enhanced with `--skip-existing` and optional per-asset WebP quality overrides.

### 2. Five-Asset Pilot Validation & Iterative Matting Refinements
- Validated first on the 5 high-risk pilot assets (`scooter`, `private-jet`, `harley-davidson`, `bengaluru-3bhk`, `private-island`) across category washes, `#FFFFFF`, and `#1C1C1E` dark charcoal.
- Refined gradient-barrier shadow absorption (`shadow_lum`, `shadow_warm_max`, `shadow_exclude_boxes` for `private-jet`'s far-left silver wing) and selective interior hole removal (`luxury-speedboat` canopy posts, `designer-handbag` handle + coiled strap loop, `harley-davidson` wheel spokes, `private-island` palm fronds, `scooter` rear grab-rail), eliminating white shadow shelves and halos on dark charcoal.

### 3. Alternative Property Selections (Unused Versions Preserved in `artwork-raw/gemini/real-estate/`)
- **Farmhouse → Selected `farmhouse.png` (v1)** (unused: `farmhouse-v2.png`): Tighter architectural massing with foreground turquoise pool, stronger L-shaped terracotta roof silhouette, and better readability at `240 × 180` card thumbnail size.
- **Heritage mansion → Selected `heritage-mansion.png` (v1)** (unused: `heritage-mansion-v2.png`): Warmer Indian colonial bungalow palette, stronger terracotta-vs-cream figure-ground contrast, iconic banyan tree, and more compact isometric proportions.
- **Apartment building → Selected `apartment-building-v2.png` (v2)** (unused: `apartment-building.png`): Richer sculptural clay forms, cohesive rounded foliage matching Farmhouse and Heritage mansion, cleaner rooftop without fragile wire clotheslines, and clear stilt-parking Indian apartment identity at card scale.

### 4. Verification, Byte-Identity & Production Bundle Impact
- **Existing 10 WebPs Byte-Identity**: `shasum -a 256 -c` verified **10 / 10 existing production WebPs remain byte-identical**.
- **Transparency & Size Budget Audit (38 / 38 WebPs)**:
  - Every WebP verified at exact `800 × 600` (4:3), `alphaMin = 0`, `alphaMax = 255`, all 4 perimeter corners transparent (`alpha = 0`).
  - **28 new WebPs**: `17.6 KB` (`refrigerator.webp`) to `76.6 KB` (`goa-beach-villa.webp`) at full `q=86, alphaQuality=100` — **0 budget exceptions** (`<= 160 KB` target met on all 38 files).
  - **Total WebP footprint**: `443.0 KB` (10 existing) → **`1,742.1 KB`** (38 total; `+1,299.1 KB` for 28 new illustrations, avg `46.4 KB` each).
- **Before / After Static Export (`web/out/`)**:
  - Before Batch 1: `43` files, `1,968.0 KB` total (`10` WebPs, `443.0 KB`).
  - After Batch 1: **`71` files, `3,242.1 KB` total** (`38` WebPs, `1,742.1 KB`; `0` raw PNG masters or alternative variants leaked into `web/out/`).
  - First Load JS unchanged (`/` `174 kB`, `/results` `177 kB`, `/spend` `185 kB`).
- **Automated Tests & Live UI QA**:
  - `kit/`: `check.mjs`, `7 / 7` tests, `tsc --noEmit` — **PASSED**.
  - `web/`: `tsc --noEmit` (`0` errors), `vitest run` (`28 / 28`, including dynamic disk-to-registry sync + explicit 38-asset Batch 1 check), `static-export.e2e.mjs` on BOTH `/Spend-1000-Crore` and `/` (`71` files, `0` 404s, `0` broken images), `phase6-qa.mjs` (`24 / 24` viewports, `3 / 3` 200% zoom, `0` console errors, `0` idle rAF) — **ALL PASSED**.
  - Live browser decode check: **38 / 38 product `<img>` elements** decoded at `800 × 600` (`0` broken) across Desktop (`1440 × 900`), Tablet (`768 × 1024`), and Mobile (`390 × 844`).
- **Remaining Pending Artwork (`36 / 74`)**:
  1. **Homepage harbour city (`0 / 1`)**: `/images/hero/city.webp`
  2. **Category scenes (`0 / 5`)**: `everyday`, `luxury`, `real-estate`, `businesses`, `infrastructure`
  3. **Personality illustrations (`0 / 8`)**: `people`, `luxury-addict`, `mogul`, `tycoon`, `builder`, `collector`, `minimalist`, `balanced`
  4. **Remaining 22 product illustrations**: `2` Real estate (`five-star-hotel-property`, `residential-township`), `10` Businesses, `10` Infrastructure.
- **QA Archive**: Created `Artwork-Batch-1-QA.zip` in the project root with all 38-asset contact sheets (category, white, dark charcoal), alternative comparison sheet, 8-asset before/after strip, 9 live desktop/tablet/mobile UI screenshots, audit JSON, summary report, and updated `PROGRESS.md`.

---

## Phase 6 Summary (Completed 2026-12-29)

### 1. Independent Visual Audit Corrections Resolved
- **P0 — Personality Classification (`web/src/helpers/report.ts`, `PersonalityReveal.tsx`, `web/tests/phase5-results.test.ts`)**:
  - Replaced the unit-count override (`everyday >= 100 && everyday >= units * 0.9`) with an **expenditure-first classification hierarchy** while preserving `The Collector` (`distinct >= 20`), `The Minimalist` (`distinct <= 3 && spent >= 75%`), `The Balanced Billionaire` (all 5 categories `10%–35%` of spent), and dominant expenditure across all 5 categories (`Everyday` → *The People’s Billionaire*, `Luxury` → *The Luxury Addict*, `Real estate` → *The Property Mogul*, `Businesses` → *The Business Tycoon*, `Infrastructure` → *The Nation Builder*).
  - Added `observations: string[]` to `report()` to surface humorous inexpensive/secondary habits (e.g., `"Side habit: 250 cups of cutting chai (₹3,750) — enough to keep the neighbourhood tapri busy all week."`) without overriding dominant expenditure.
  - Added regression test for the exact independent-review basket (`₹3,900 cr` Businesses, `₹2,966 cr` Real estate, `₹1,855 cr` Infrastructure, `₹700 cr` Luxury, `₹80,03,750` Everyday via `250` chais + `10` hatchbacks): classifies as **The Business Tycoon** (`Big Spender` rating independent of personality) with the 250-chai side observation. Verified all 8 personalities remain attainable under actual catalogue `maxQuantity` limits.
- **P0 — Mobile Shopping Experience (`SiteHeader.tsx`, `ShopToolbar.tsx`, `spend/page.tsx`, `components.css`)**:
  - Removed duplicate `Finish`, `Undo`, and `Reset` actions from the `/spend/` header (retaining persistent bottom `Basket | Undo | Finish` + sheet `Reset` on mobile, and sticky Wealth Sidebar controls on desktop).
  - Compacted the collapsed mobile `.wealth` strip (`62px` tall) and simplified the mobile `"Shop the fortune"` intro (`21px` heading, subtitle hidden on mobile).
  - Consolidated mobile Sort & Affordable-only controls into an accessible, focus-trapped **Sort & filter** bottom sheet (`Escape` close, focus restoration, active badge count) while keeping **Search**, **Sort**, **Surprise**, and horizontal **Category pills** immediately accessible.
  - Verified first product `+` / `−` controls are completely visible above the bottom bar **without scrolling** at **`390×844`** (`544px` vs `778px`), **`375×667`** (`538px` vs `601px`), and **`360×740`** (`532px` vs `674px`), with clean single-column layout and `0px` overflow at **`320×680`**.
- **P1 — Homepage, Desktop Shop, Results & Infographic Refinements**:
  - Removed `"satellites"` from Infrastructure tagline (`"Schools, hospitals, metro lines, stadiums, and airports"`).
  - Replaced `"real Indian prices"` with `"researched Indian price benchmarks"` / `"sixty Indian benchmarks"` across `/`, `/spend/`, `ScaleComparisons`, and `CategoryTiles`.
  - Upgraded the closing trolley (`ClosingCta.tsx`) into a layered Clay shopping basket so real miniatures sit inside the basket cavity behind the translucent front lattice rim.
  - Tightened mobile `ScaleComparisons` vertical height and concise assumption copy.
  - Tightened desktop product card padding & min-heights, improved small metadata contrast (`--muted: #524f49`), and eliminated redundant header/sidebar actions.
  - Eliminated duplicate category breakdown table on `/results/` via `WealthGridCanvas` `showCategoryTable={false}` beside `CategoryAllocationBars`.
  - Replaced implementation-oriented UI strings (`"frozen basket"`, `"exact whole rupees"`, `"Freeze & view results"`) with natural user-facing language (`"finished basket"`, `"tallied to the single rupee"`, `"Finish & view report"`).
  - Removed development-facing `"Art pending"` / `"Scene art pending"` / `"Illustration pending"` / `"harbour city scene pending"` pill overlays from polished UI fallbacks while retaining `data-placeholder="true"` in DOM and full reporting below.
  - Fixed 3 additional defects spotted during Phase 6 screenshot inspection: CSS specificity for hiding mobile-only `Sort` button on desktop/tablet (`button.toolbar-mobile-filter-btn`), unclipped mobile search placeholder (`"Search items…"` + conditional right padding), and deduplicated empty-finish infographic caption (`"Your entire ₹10,000 crore fortune remains untouched."`).

### 2. Executed Tests, Accessibility, Performance & Static Export Hygiene
- **Untouched Development Kit (`kit/`, Node `v24.24.0`)**: `node scripts/check.mjs`, `node --test tests/*.test.mjs` (`7 / 7`), `node scripts/art.mjs` (`74` mappings), `./node_modules/.bin/tsc --noEmit` (`0` errors) — **ALL PASSED**.
- **Web TypeScript & Unit Tests (`web/`, Node `v24.24.0`)**: `tsc --noEmit` (`0` errors), `vitest run` (`28 / 28` passed across 5 files, including all `20` exact-zero witnesses and the P0 personality regression).
- **Static Production Export (`web/out/`)**: `next build` succeeded (`/` `174 kB`, `/results` `177 kB`, `/spend` `185 kB` First Load JS). Static hygiene verified: `42` files, `1,966 KB` total, `10` WebP assets, `0` leaked dev/test/witness/raw-art files, exact 3 routes (`/`, `/spend/`, `/results/`).
- **Playwright E2E, 8-Viewport, 200% Zoom, Accessibility & Performance (`phase6-qa.mjs`, `phase4-qa.mjs`, `phase5-qa.mjs`)**:
  - **24 / 24** route × viewport checks (`1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`, `375×667`, `360×740`, `320×680`) passed with **`0` horizontal overflows**, **`0` console/page errors**, **`0` touch-target (<44px) violations**, self-hosted `Inter` + `₹` (`U+20B9`) loaded.
  - **3 / 3** **200% browser zoom** checks (`640×400` CSS viewport at 2× DPR) passed with `0` overflow.
  - **Keyboard & Reduced Motion**: Verified `Arrow` tab/canvas navigation, `Escape` close + focus restoration across drawers/sheets/dialogs, and `prefers-reduced-motion: reduce` across all 3 routes.
  - **Performance (Apple M1)**: `0` idle `requestAnimationFrame` calls over `600ms` on `/`, `/spend/`, and `/results/`; page loads `513–626 ms`; `20` rapid purchases in `1,351 ms`.
  - **Exported PNG Infographics**: All `4` samples verified at exact `1200 × 630` PNG (`tycoon` 132 KB, `balanced` 127 KB, `exact-zero` 122 KB, `empty` 117 KB).
- **Final QA Archive**: Created `Phase-6-Final-QA.zip` in the project root with full desktop/mobile/tablet screenshots, all 4 phone fold captures, 200% zoom captures, before-and-after comparison pairs, artwork contact sheet, all 4 exported infographics, metrics JSON, and final QA report.

### 3. Artwork Inventory & Priority Backlog (`10 / 74` Verified · `64 / 74` Pending)
Probed Priority 1 (`/images/hero/city.webp`) during Phase 6; `image-generator` returned `HTTP 429 RESOURCE_EXHAUSTED` (~30m28s cooldown at 18:51 IST, estimated reset ~19:21 IST). Existing `10` verified WebP assets remain preserved:
- **Verified (`10 / 74`):** `cutting-chai`, `masala-dosa`, `chicken-biryani`, `monthly-groceries`, `running-shoes`, `bicycle`, `hatchback-car`, `diamond-necklace`, `cricket-stadium`, `regional-airport`.
- **Pending (`64 / 74`) in User's Phase 6 Priority Order:**
  1. **Homepage miniature harbour city (`0 / 1`):** `/images/hero/city.webp`
  2. **Five category illustrations (`0 / 5`):** `/images/categories/{everyday,luxury,real-estate,businesses,infrastructure}.webp`
  3. **Eight personality illustrations (`0 / 8`):** `/images/personalities/{people,luxury-addict,mogul,tycoon,builder,collector,minimalist,balanced}.webp`
  4. **Remaining 50 product illustrations (`10 / 60` done):** `5` Everyday (`smartphone`, `refrigerator`, `smart-tv`, `macbook-air`, `scooter`), `13` Luxury, `12` Real estate, `10` Businesses, `10` Infrastructure.

### 4. Final Readiness Assessments
1. **Functional completeness:** Complete (`100%` of gameplay, math, persistence, report, and export requirements verified).
2. **Visual completeness:** Layout, typography, responsive hierarchy, and UI polish complete; final illustrated visual completeness pending `64 / 74` bespoke clay WebP assets.
3. **Artwork completeness:** Incomplete (`10 / 74` verified WebP; `64 / 74` pending external quota reset).
4. **Accessibility:** Verified & ready (keyboard, focus management, ≥44px targets, contrast, reduced motion, 200% zoom).
5. **Performance:** Verified & ready for 8 GB Apple MacBook Air M1 (`0` idle rAF, lean `174–185 kB` First Load JS, `1,966 KB` total static output).
6. **Deployment readiness:** Ready for static staging/functional deployment (`web/out/`); hold full flagship public launch until the remaining `64 / 74` clay WebP illustrations are generated and dynamic retail price benchmarks noted in `pricing-methodology.md` are re-verified if required.

---

## Phase 5 Summary (Completed 2026-12-29)

### 1. Outstanding Phase 4 Requirements Confirmed
- **All homepage comparison calculations verified** (`web/tests/phase4-homepage.test.ts` + `web/tests/phase4-qa.mjs`):
  - **Time tab**: Defaults to `₹10 lakh / day` (`1,00,000 days ≈ 274 years`), with exact integer division across `₹1 lakh / day` (`10,00,000 days ≈ 2,738 years`) and `₹1 crore / day` (`10,000 days ≈ 27.4 years`).
  - **Currency tab**: Explicitly communicates assumed banknote thickness (`0.11 mm per note`) directly in the main prose (`"Stacked flat at 0.11 mm per note, that single column rises roughly 22 km into the stratosphere."`) as well as in the assumption footnote.
  - **Category links**: All 5 tiles deep-link cleanly to `/spend/?category=<slug>` preserving intended category filters (`everyday`, `luxury`, `real-estate`, `businesses`, `infrastructure`).
  - **Resume safety**: Header, hero, and closing Resume CTAs are pure navigation links to `/spend/` that never overwrite or reset saved progress.
  - **Basket isolation**: `ScaleComparisons.tsx` uses strictly local React state with zero store or LocalStorage writes.

### 2. Personalized Spending Report (`/results/`)
- **Personality Reveal (`web/src/components/PersonalityReveal.tsx`, `PersonalityIllustration.tsx`, `web/src/lib/personalityMeta.ts`)**:
  - Implements all **8 spending personalities** matched verbatim against `helpers/report.ts#titles` and `Asset-Manifest.json` via `getPersonalityAsset()` (including `"The People’s Billionaire"` with typographic curly apostrophe `U+2019`).
  - Displays each personality's title (`Inter 500`, `72px` desktop → `36px` mobile), humorous `caption`, independent performance rating pill across all **7 ratings** (`Perfectly Broke` → `The Reluctant Billionaire`) with bracket subtitle, superlative note, `600ms` Motion entrance (`transition("personality", reduced)`), and Share / Download PNG / Play again actions.
  - Renders verified WebP personality scenes when ready via `isAssetReady()`; while WebP assets await quota reset, renders a bespoke, art-directed Clay miniature SVG matching each of the 8 prompts in `Personality-Prompts.json` (plus an untouched gold vault stack for empty finish) with an honest `"Illustration pending"` / `"Vault untouched"` pill.
  - Handles **empty completion (`spent === 0`, `personality === null`)** cleanly without inventing a misleading personality (`"No purchases yet"`, `The Reluctant Billionaire`).
  - Handles **direct navigation (`completed === null`)** cleanly with a centered warm empty-state card offering `"Finish current basket now"` when a live basket exists, or `"Start spending"` + `"Back to home"`.
- **Editorial Spending Statistics & Highlights (`web/src/app/results/page.tsx`)**:
  - Clean 4-column `.metrics` ledger strip (`4 → 2 → 1` responsive, tabular numerals, restrained hairline rules): **Total spent** (+ `progressLabel(spent)`), **Remaining balance** (+ `"Exact zero achieved"` at `₹0`), **Distinct products (`N / 60`)**, and **Total units**.
  - Editorial 3-column **Highlights strip** (when `spent > 0`): **Largest purchase by expenditure**, **Most frequently purchased product**, and **Largest spending category** (with swatch & share of `₹10,000 crore`).
- **Interactive 1,000-Block Allocation & Category Bars (`web/src/components/CategoryAllocationBars.tsx`, reused `WealthGridCanvas.tsx`)**:
  - Reuses the full interactive 40 × 25 `WealthGridCanvas` paired with five interactive category allocation bars showing exact category expenditure, item counts, and percentage share against the **full `₹10,000 crore` starting budget (`START_INR`)** via `formatBudgetShare()` (`0%`, `<0.01%`, `99.99%`, `100%`).
  - Selecting any category highlights its blocks in `WealthGridCanvas` AND highlights matching line items in `ThermalReceipt` below (with a clear `"Clear highlight"` control), never modifying the frozen completed basket.
- **Torn Thermal-Paper Receipt (`web/src/components/ThermalReceipt.tsx`)**:
  - Crafted warm thermal paper (`#fffdf7`, `max-width: 540px`, `32px` desktop / `16px` mobile padding) with realistic serrated torn top & bottom SVG edges, monospaced tabular typography, category colour dots, dashed rules, right-aligned rupees, and wrapping product names.
  - Displays the **5 largest purchases** initially with an accessible `"Show all N items (+M more)"` / `"Show top 5 largest"` toggle (`aria-expanded`) and notifies if highlighted category items are collapsed below the top 5.
  - **Complete basket totals** (`TOTAL SPENT`, `STARTING FORTUNE`, `REMAINING BALANCE`, `BASKET SUMMARY`) remain visible and exact even while collapsed.
  - Includes a personality/exact-zero/empty-specific humorous closing message, barcode visual, and `"Copy text receipt"` action powered by `helpers/report.ts#receipt()`.
- **1200 × 630 Downloadable PNG Infographic & Native Share (`web/src/lib/infographic.ts`, `helpers/browser.ts#share`)**:
  - Independently art-directed `1200 × 630` Canvas PNG artifact (NOT a DOM screenshot) featuring a 5-category Clay top ribbon, 4-tile brand emblem + `"Spend ₹10,000 Crore"` wordmark, personality miniature frame (embedding verified WebP when ready or matching bespoke canvas miniature emblem), wrapped title & caption, performance rating pill, total spent + `progressLabel`, remaining balance, items/units, largest purchase card, `40 × 25` `drawGrid` (with micro-purchase hairline preservation), and 5 category bars + exact shares.
  - Precomputes the `File` (`spending.png`) on snapshot load so Web Share API retains user-gesture activation on mobile; calls `share(file)` directly from `helpers/browser.ts`, guaranteeing `AbortError` cancellation returns `"cancelled"` with **zero unwanted download fallback**; displays an alert with `"Retry PNG"` if canvas export fails while keeping the receipt fully accessible.
- **Play Again & State Integrity**:
  - `"Play again"` calls `playAgain()`, clearing `spend.inr.v1` and `spend.completed.v1` while preserving `spend.sound.v1`, then routes cleanly to `/spend/`.

### 3. Artwork Backlog & Prioritized Queue (`10 / 74` Verified · `64 / 74` Pending)
`image-generator` quota cooldown from 16:47 IST (~19:21 IST reset) remained active during Phase 5. Temporary art remains strictly isolated behind `isAssetReady()` / `AVAILABLE_ASSET_PATHS` and is never presented as completed artwork. Prioritized generation order upon quota reset:
1. **Priority 1 — Homepage hero (`0 / 1`):** `/images/hero/city.webp`
2. **Priority 2 — Eight personality illustrations (`0 / 8`):** `/images/personalities/{people,luxury-addict,mogul,tycoon,builder,collector,minimalist,balanced}.webp`
3. **Priority 3 — Five category illustrations (`0 / 5`):** `/images/categories/{everyday,luxury,real-estate,businesses,infrastructure}.webp`
4. **Priority 4 — Remaining 50 product illustrations (`10 / 60` done):** `5` remaining Everyday + `13` Luxury + `12` Real estate + `10` Businesses + `10` Infrastructure (`cutting-chai`, `masala-dosa`, `chicken-biryani`, `monthly-groceries`, `running-shoes`, `bicycle`, `hatchback-car`, `diamond-necklace`, `cricket-stadium`, `regional-airport` already verified).

### 4. Automated Tests, Build, 8-Viewport QA & Independent QA ZIP
- **Web application checks (Node `v24.24.0`)**:
  - `tsc --noEmit`: **0 errors**.
  - `vitest run`: **27 / 27 passed** across 5 test files (`phase1-store.test.ts` 6/6, `phase2-catalogue.test.ts` 6/6, `phase3-gameplay.test.ts` 6/6, `phase4-homepage.test.ts` 2/2, `phase5-results.test.ts` 7/7 — covering all 8 personalities + verbatim `Asset-Manifest.json` U+2019 match, all 7 performance ratings across exact boundaries, empty finish, `START_INR` category shares, frozen snapshot independence & corrupt recovery & sound survival on `playAgain`, receipt reconciliation, and `share()` `AbortError` cancellation with zero fallback download).
  - `next build` (static export to `web/out/`): succeeded (`/` `174 kB`, `/results` `176 kB`, `/spend` `184 kB` First Load JS).
- **Playwright Phase 4 & Phase 5 Visual & E2E QA (`web/tests/phase4-qa.mjs`, `web/tests/phase5-qa.mjs`)**:
  - Verified `/results/` across all 8 viewports (`1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`, `375×667`, `360×740`, `320×680`) — **0 horizontal overflows**, **0 console/page errors**, **`0` idle `requestAnimationFrame` calls over `600ms`**.
  - Verified Inter `72px / 500` H1, `ui-monospace` receipt typography, category highlight sync between `WealthGridCanvas` and `ThermalReceipt` (`2` highlighted Infrastructure rows), collapsed (`5`) vs expanded (`8`) receipt with identical total spent, downloaded `spending.png` binary (`1200 × 630` PNG, `132,415` bytes), reload preservation, `Play again` clearing `spend.inr.v1` + `spend.completed.v1` while preserving `spend.sound.v1 = "1"`, Exact-Zero Witness #1 (`Perfectly Broke`, `₹0` remaining), Empty finish (`No purchases yet`, `The Reluctant Billionaire`), corrupted snapshot direct-visit recovery, and blocked LocalStorage warning.
- **Independent QA Deliverable Packaged**:
  - Created `Phase-5-Visual-QA.zip` in the project root (`13 MB`, `39` real PNG screenshots across `01-homepage/`, `02-shopping/`, `03-results/`, and `04-artwork-and-infographic/` including the artwork contact sheet and exported `1200×630` PNG infographic).

### 5. Visual Defects Caught & Resolved During Phase 5 QA
1. **Missing band spacing below `.results-hero-card`**: Hero card lacked `.band`, placing `"The ledger at a glance"` directly flush beneath it. Added `.band` to `PersonalityReveal` so `spend.css` enforces the `96px` desktop / `56px` mobile vertical rhythm.
2. **Duplicate `"No purchases yet"` copy on empty finish**: Both `h1` and `.results-caption` repeated `"No purchases yet"`. Updated the empty-finish caption to `"You kept the entire ₹1,00,00,00,00,000 fortune safely in the vault."`
3. **Mobile `390×844` two-column `.metrics` crowding**: Large 17–18 character rupee strings sat tight across the 2-column mobile grid. Scaled mobile `.metric-val` to `clamp(16.5px, 4.4vw, 21px)` with balanced column gaps.
4. **Top torn-paper edge contrast**: Added a subtle `#E5DEC9` `1.2px` sawtooth hairline stroke to both top and bottom `TornEdge` SVGs so the top serrated edge stands out crisply against the `#FFFAF0` canvas.
5. **Direct-visit card heading scale**: Reduced `.results-empty-card h1` to `clamp(28px, 3.6vw, 44px)` for refined proportions inside the `680px` empty-state card.

---

## Phase 4 Summary (Completed 2026-12-29)

### 1. Outstanding Phase 3 Verification Confirmed
- Confirmed all 10 Phase 3 sign-off checks before completing Phase 4:
  - **All 20 supplied exact-zero solutions**: verified in `web/tests/phase3-gameplay.test.ts` (20/20 pass, `₹0` left, `100%`, `Perfectly Broke`, exact 1,000-block grid fills).
  - **All 10 milestones & 90% celebration**: explicitly added isolated 90% test (`"The final stretch."`, `major: true`) in `phase3-gameplay.test.ts` AND verified live 90% celebration banner in Chromium (`phase4-qa.mjs`).
  - **Refunds & repurchases cannot duplicate milestones**: verified `peak` monotonicity preserves crossed milestones across refunds/re-buys.
  - **Sound effects & mute preferences**: verified default `false`, `spend.sound.v1` persistence, header + homepage footer `aria-pressed` sync, and `540 / 350 / 800 Hz` gating.
  - **`prefers-reduced-motion: reduce`**: verified in Chromium (`page.emulateMedia({ reducedMotion: "reduce" })`) — balance updates immediately without rAF tweens and decorative confetti dots are completely suppressed (`0` rendered).
  - **Completed snapshots independent of live baskets**: verified editing live basket after `finishSession()` never mutates the frozen snapshot.
  - **Blocked & corrupted LocalStorage**: verified corrupted `spend.inr.v1` JSON recovers cleanly to `₹1,00,00,00,00,000` in Chromium and blocked storage retains live & completed snapshots in memory.
  - **Zero idle animation loops**: confirmed `0` `requestAnimationFrame` calls over `600ms` on both `/` and `/spend/`.

### 2. Editorial Homepage Architecture (`/`)
- **Minimal Navigation & Illustrated Wordmark (`web/src/components/SiteHeader.tsx`)**:
  - Upgraded the brand mark to a crisp illustrated SVG four-category miniature tile emblem paired with `Spend ₹10,000 Crore`.
  - Minimal navigation: `How it works` (smoothly scrolls to `#how-it-works` with sticky header clearance) + `Start spending` (or conditional `Resume (… left)` when a saved session exists without silently clearing it).
- **7:5 Editorial Hero (`web/src/app/page.tsx`, `web/src/components/HeroCityArt.tsx`)**:
  - Inter 500 display headline (`72px` desktop → `36px` mobile, `-0.035em` tracking, `1.04` line height): `"You have ₹10,000 crore. Can you spend it all?"` with clean line breaks and non-breaking currency unit.
  - Conditional `Resume spending` + remaining-balance pill when a saved session exists; primary CTA sits at `337px` bottom on `375 × 667` (well above the `667px` fold).
  - `HeroCityArt` reserves `4:3` bounds, switches automatically to `/images/hero/city.webp` once generated, and renders an art-directed miniature clay harbour diorama composed from our 5 verified real clay cutouts (`cricket-stadium`, `regional-airport`, `hatchback-car`, `cutting-chai`, `diamond-necklace`) honestly captioned `"Real clay miniatures · harbour city scene pending"` while quota is unavailable.
- **Interactive 4-Mode Wealth Comparison Section (`web/src/components/ScaleComparisons.tsx`)**:
  - Keyboard-operable `tablist` (`ArrowLeft`/`ArrowRight`/`Home`/`End`) with four distinct visual representations that never modify the shopping basket:
    1. **Currency**: Proportional layered banknote stack tower (`20 crore ₹500 notes`, `20 lakh` bundles, `~22 km` stack height) with interactive `₹500 / ₹200 / ₹100` denomination toggles.
    2. **Time**: Multi-century lifespan timeline comparing one 80-year lifetime (`29%`) against **`1,00,000 days (≈ 274 years)` at `₹10 lakh / day`**, plus interactive **`₹1 lakh / day` (`10,00,000 days ≈ 2,738 years`)** and **`₹1 crore / day` (`10,000 days ≈ 27.4 years`)** presets. *(Technical note: `kit/Overview.md` wrote "1,00,000 days at ₹1 lakh per day", which multiplies to ₹1,000 crore; our UI uses verified exact division `₹1,00,00,00,00,000 ÷ daily spend` across all three rates.)*
    3. **Income**: 250-tile 40-year career dot matrix highlighting a single career against **`10,000 years` (`250` consecutive 40-year careers) at `₹1 crore / yr`**, with interactive `₹10 lakh / yr` and `₹10 crore / yr` presets.
    4. **Purchasing power**: Live clay product preview with 8 featured item pills + full 60-item selector, exact `floor(₹10,000 crore ÷ price)`, exact leftover rupees, block-grid share, playable cap reference, and explicit *"Previewing here does not modify your shopping basket."*
- **Asymmetrical 2 + 3 Illustrated Category Section (`web/src/components/CategoryTiles.tsx`)**:
  - Five category panels (`Everyday 12`, `Luxury 14` on row 1 at `628px` each; `Real estate 12`, `Businesses 10`, `Infrastructure 12` on row 2 at `411px` each at `1440px`) in assigned category washes, each acting as a single accessible `<Link href="/spend/?category=<id>">` with accurate counts, price ranges, and subtle hover lift.
  - Displays verified clay cutout compositions for Everyday, Luxury, and Infrastructure (`Scene art pending`) and custom architectural clay SVG compositions for Real estate and Businesses (`Art pending`), switching seamlessly to `/images/categories/<id>.webp` once generated.
- **Closing Trolley CTA, Warm Cream Footer & Pricing Methodology Drawer (`ClosingCta.tsx`, `MethodologyDrawer.tsx`)**:
  - Pre-footer closing CTA band featuring a miniature shopping trolley composition built from our verified clay cutouts (`regional-airport`, `hatchback-car`, `chicken-biryani`, `running-shoes`, `cutting-chai`).
  - Warm cream `#faf5e8` footer with **Pricing methodology** drawer trigger, **Sound: On/Off** toggle (`aria-pressed`), confirmed **Reset saved session** control, and direct links to `/spend/` and `/results/`.
  - `MethodologyDrawer` presents all fixed-INR rules, 6 pricing basis definitions, rounding/theoretical-count explanations, and the *"Verify before public release"* checklist from `kit/data/pricing-methodology.md` inside a focus-trapped slide-over drawer (`Escape` restores focus).

### 3. Artwork Inventory & Quota Check (`10 / 74` Verified · `64 / 74` Pending)
- Executed one prioritized probe for `/images/hero/city.webp` (`Hero City Illustrator`) without retries: confirmed `image-generator` quota remained in cooldown (`HTTP 429 RESOURCE_EXHAUSTED`, reset ~2h34m from 16:47 IST).
- **Verified WebP (`10 / 74`):** `cutting-chai`, `masala-dosa`, `chicken-biryani`, `monthly-groceries`, `running-shoes`, `bicycle`, `hatchback-car`, `diamond-necklace`, `cricket-stadium`, `regional-airport`.
- **Pending (`64 / 74`):** `1` Hero city (`hero/city.webp`, top priority on reset), `5` Category scenes (`categories/*.webp`), `18` remaining Stage B products (5 Everyday + 13 Luxury), `22` Stage C products (12 Real estate + 10 Businesses), `10` Stage D products (Infrastructure), `8` Stage E Personality scenes (`personalities/*.webp`). Temporary visual compositions remain cleanly isolated behind `isAssetReady()` / `AVAILABLE_ASSET_PATHS`.

### 4. Automated Tests, Build & 8-Viewport Visual QA Results
- **Web application checks (Node `v24.24.0`)**:
  - `tsc --noEmit`: **0 errors**.
  - `vitest run`: **20 / 20 passed** across 4 test files (`phase1-store.test.ts` 6/6, `phase2-catalogue.test.ts` 6/6, `phase3-gameplay.test.ts` 6/6, `phase4-homepage.test.ts` 2/2).
  - `next build` (static export to `web/out/`): succeeded (`/` `173 kB`, `/spend` `183 kB`, `/results` `117 kB` First Load JS).
- **Playwright 8-Viewport Visual & E2E QA (`web/tests/phase4-qa.mjs`)**:
  - Verified exported `web/out/` at **`1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`, `375×667`, `360×740`, and `320×680`** — **0 horizontal overflows**, **0 console/page errors**, **`0` idle `requestAnimationFrame` calls over `600ms`**.
  - Verified Inter `72px / 500` H1 & `400` body, `375×667` primary CTA bottom at `337px`, all 4 comparison modes + Arrow key switching + zero LocalStorage writes, exact `2+3` desktop category tile geometry (`628px` / `411px`), `?category=real-estate` deep link (`12` items), Methodology drawer Escape focus restoration, footer Sound toggle, saved-session Resume + confirmed Reset, live 90% celebration banner, corrupted LocalStorage recovery, and `prefers-reduced-motion: reduce`.

### 5. Visual Defects Caught & Resolved During Phase 4 QA
1. **Closing trolley cutout overflow**: Missing `height: auto` on `.trolley-item` let HTML `height="600"` attributes stretch cutouts out of the trolley band and intercept footer button clicks. Fixed with `height: auto`, `overflow: hidden` on `.trolley-stage`, and `pointer-events: none` on decorative cutouts.
2. **Category tile collage specificity bug**: `.tile-art > img` overrode `.tile-cutout` sizing, stretching all collage cutouts to `100% × 100%` and hiding `regional-airport` behind `cricket-stadium`. Scoped to `.tile-art > img:not(.tile-cutout)` so Everyday (3-piece triangle) and Infrastructure (2-piece duo) frame cleanly with zero clipping.
3. **`360×740` header wrapping**: `"Start spending"` wrapped onto two lines at `360px`. Extended the `.nav-cta-short` (`Start`) breakpoint from `359px` to `374px` so `360×740` stays strictly single-row while `375×667` retains full `"Start spending"`.
4. **Currency preset order**: Reordered banknote presets to descending `₹500 note`, `₹200 note`, `₹100 note`.

---

## Phase 3 Summary (Completed 2026-12-29)

### 1. Phase 2 Verification & Hold-Lifecycle Hardening
- Re-verified all Phase 2 deliverables prior to expanding into Phase 3 (`kit/` checks, `tsc --noEmit`, Vitest, static production build).
- Caught and resolved a real-world pointer-lifecycle edge case during Phase 3 Chromium testing in `web/src/hooks/useHoldAction.ts`:
  - When a `window.blur` or `pointercancel` occurred mid-hold while the mouse button was still depressed, releasing the button afterward could emit a trailing synthetic `click` (`e.detail > 0`) and trigger an extra `+1` purchase.
  - Hardened `useHoldAction` so click suppression remains active across mid-hold `blur`/`pointercancel` until `pointerup` + 120ms while keeping keyboard `Enter`/`Space` (`e.detail === 0`) always responsive.
- Hardened milestone batching during press-and-hold: `previewHold` no longer emits milestone banners mid-hold; crossed milestones accumulate cleanly and emit once coalesced on `commitHold`.

### 2. Signature Wealth Visualization (`web/src/components/WealthGridCanvas.tsx`, `AnimatedBalance.tsx`, `PurchasingComparisons.tsx`)
- **Animated Remaining Balance (`AnimatedBalance.tsx`)**:
  - Retargets smoothly over `400ms` via `counter()` from `design/motion.ts` without restarting on identical goals (eliminating mount-time/idle rAF loops).
  - Displays exact remaining rupees (`tabular-nums`, `nowrap`), exact `% spent` via `progressLabel()` (`<0.01%` for ₹15, `>99.99%` for ₹1 left, `100%` strictly at ₹0), total spent, and net `−` / `+` debit/refund pill (`balanceFeedback()`), suppressing mid-hold live-region chatter so screen readers announce one net change on release.
- **Interactive 40 × 25 Wealth Grid (`WealthGridCanvas.tsx`)**:
  - Smooth `350ms` cubic ease-out category-total interpolation using exact contiguous block-packing matching `helpers/report.ts#grid()`, retargeting cleanly on rapid buys/holds, snapping instantly under `prefers-reduced-motion`, and running **0 idle `requestAnimationFrame` loops** once settled.
  - Accurate fractional fills and multi-category mixed blocks (e.g., Block #1 showing `Everyday ₹15 + Real estate ₹9,99,99,985`, Full block).
  - Visible subpixel hairline cue on Block #1 plus a dedicated **Block #1 Magnifier (`zoomed ×10`)** whenever `0 < spent < ₹1 crore`, making a ₹15 cutting chai immediately legible (`0.000015% of 1 block`).
  - **Pointer & Keyboard Block Inspection**: Hover/tap maps `(clientX, clientY)` → `row * 40 + col`; focusable canvas supports `ArrowLeft`/`ArrowRight`/`ArrowUp`/`ArrowDown`/`Home`/`End`/`Escape` to step through all 1,000 blocks and inspect exact slices, spent rupees, and unused rupees.
  - **Category Highlighting & Accessible Table**: Hovering, focusing, or clicking any category row in the breakdown table highlights its blocks on the canvas (dimming other categories via `drawGrid`'s `highlight` param) with a `Show all` reset control.
- **Dynamic Purchasing Power Comparisons (`PurchasingComparisons.tsx`)**:
  - Powered by `comparisons(game, lastProductId)` from `helpers/report.ts`.
  - Shows 3 curated non-zero remaining-balance equivalents (spanning relatable everyday to mega-scale anchors) plus up to 2 punchy **last-purchase equivalents** (e.g., `"1 Regional airport equals 93,66,66,666× Cutting chai"`), clearly captioned *"Theoretical count ignoring item quantity limits."*

### 3. Interactive Basket, Mobile Bottom Sheet, Milestones, Audio & Dialogs
- **Desktop Sticky Wealth Sidebar (`web/src/app/spend/page.tsx`, `BasketPanel.tsx`)**:
  - Pinned top `AnimatedBalance`, keyboard-accessible `Wealth grid` / `Basket (N)` tablist (`ArrowLeft`/`ArrowRight`), internally scrolling panel body, and pinned bottom `Undo (N)`, `Reset`, and `Finish & see report` footer.
  - `BasketPanel` displays distinct item/unit counts, total spent, category subtotal pills, and a full editable item list with `44×44` `−` / `+` steppers (wired to `useHoldAction`) that support individual refunds and increments even while catalogue filters are active.
- **Mobile & Tablet Dedicated Experience (`≤ 980px`, `MobileBasketBar.tsx`)**:
  - Compact top sticky `.wealth` balance card with expandable `Grid`/`Hide` panel (`data-open`, `Escape` close + focus restore, bounded cleanly above the bottom bar so content never clips behind it).
  - Persistent bottom `.mobile-basket-bar` sitting above `env(safe-area-inset-bottom)` with `Basket (N)` sheet trigger, `Undo`, and `Finish` CTA.
  - Focus-trapped `MobileBasketSheet` bottom sheet (`300ms` Motion transition, `useFocusTrap`, `Escape`/backdrop close, focus restore) housing the full editable basket plus `Reset` and `Finish & see report`.
- **Ten Spending Milestones & 50% / 90% / 100% Celebrations (`MilestoneBanner.tsx`)**:
  - Wired to `milestones` and `crossed(prev, next)` from `helpers/game.ts`.
  - Coalesces rapid multi-milestone sweeps cleanly (showing the highest reached milestone + `"+N earlier milestones"`), preserves `peak` across refunds/undos so milestones never re-trigger, and renders elevated Clay celebration cards with one-shot confetti dots (suppressed under `prefers-reduced-motion`, zero idle loops) at **50% ("Halfway broke.")**, **90% ("The final stretch.")**, and **100% ("Perfectly broke.")**.
  - At 100% exact zero, displays an optional `"View report"` action without blocking Undo, refunds, or basket edits.
- **Opt-In Web Audio (`web/src/lib/audio.ts`, `SiteHeader.tsx`, `SessionProvider.tsx`)**:
  - Lazy singleton `AudioContext` manager invoking `cue(ctx, kind, enabled)` from `helpers/browser.ts` (`buy` 540 Hz, `refund` 350 Hz, `major` 800 Hz), persisted to `spend.sound.v1` (default `false`), cleanly disposed on unmount/`pagehide`.
  - Accessible `Sound` toggle (`aria-pressed`) in the `/spend` header.
- **Reset, Finish Confirmation, Frozen Snapshot & Blocked-Storage Fallback**:
  - Adaptive `ConfirmDialog` copy for Reset and Finish (exact zero, untouched ₹10,000 crore, or partial spend).
  - `restoreLive()` proactively detects blocked LocalStorage (`SecurityError` / `QuotaExceededError`), surfaces the in-memory warning banner, and preserves both live gameplay and the frozen `CompletedSnapshot` across navigation to `/results/`.

### 4. Detailed Artwork Backlog (`10 / 74` Verified · `64 / 74` Pending)
Image generation remained in cooldown during Phase 3 (`HTTP 429 RESOURCE_EXHAUSTED` from Phase 2 Batch 1A). Per policy, temporary `PendingArtwork` clay SVG vignettes remain isolated behind `AVAILABLE_ASSET_PATHS` (10 verified paths) and are never presented as final artwork.

| Stage | Status | Count | Asset Paths / Scope |
|---|---|---:|---|
| **Stage A (Phase 1)** | Verified WebP | `5 / 5` | `cutting-chai`, `hatchback-car`, `cricket-stadium`, `diamond-necklace`, `regional-airport` |
| **Stage B — Batch 1A (Phase 2)** | Verified WebP | `5 / 5` | `masala-dosa`, `chicken-biryani`, `monthly-groceries`, `running-shoes`, `bicycle` |
| **Stage B — Remaining (Priority 1 on quota reset)** | Pending | `0 / 18` | **Everyday (5):** `smartphone`, `refrigerator`, `smart-tv`, `macbook-air`, `scooter`<br>**Luxury (13):** `designer-handbag`, `rolex-watch`, `harley-davidson`, `mercedes-benz-s-class`, `porsche-911`, `lamborghini-revuelto`, `rolls-royce-phantom`, `luxury-motorhome`, `helicopter`, `luxury-speedboat`, `private-jet`, `superyacht`, `private-island` |
| **Stage C (Priority 2 on quota reset)** | Pending | `0 / 22` | **Real estate (12):** `bengaluru-studio-apartment`, `bengaluru-3bhk`, `goa-beach-villa`, `mumbai-sea-facing-apartment`, `luxury-penthouse`, `farmhouse`, `heritage-mansion`, `apartment-building`, `commercial-office-building`, `five-star-hotel-property`, `shopping-mall`, `residential-township`<br>**Businesses (10):** `chai-stall-chain`, `specialty-cafe`, `restaurant`, `cloud-kitchen`, `cinema-multiplex`, `furniture-factory`, `software-company`, `food-processing-plant`, `data-centre`, `automobile-factory` |
| **Stage D (Phase 4)** | Pending | `0 / 16` | **Infrastructure (10):** `public-library`, `school-campus`, `water-treatment-plant`, `electric-bus-fleet`, `solar-power-plant`, `university-campus`, `multispeciality-hospital`, `highway`, `metro-line`, `satellite-launch`<br>**Editorial (6):** `hero/city`, `categories/{everyday,luxury,real-estate,businesses,infrastructure}` |
| **Stage E (Phase 5)** | Pending | `0 / 8` | **Personalities (8):** `personalities/{peoples-billionaire,luxury-addict,property-mogul,business-tycoon,nation-builder,collector,minimalist,balanced-billionaire}` |

### 5. Automated Tests, 20 Exact-Zero Witnesses, Build & Visual QA Results
- **Kit integrity check (Node `v24.24.0`, untouched `kit/`)**:
  - `node scripts/check.mjs`, `node --test tests/*.test.mjs` (`7 / 7`), `node scripts/art.mjs` (`74` mappings), `tsc --noEmit` (`0` errors): **ALL PASSED**.
- **Web application checks (Node `v24.24.0`)**:
  - `tsc --noEmit`: **0 errors**.
  - `vitest run`: **18 / 18 passed** across 3 test files (`phase1-store.test.ts` 6/6, `phase2-catalogue.test.ts` 6/6, `phase3-gameplay.test.ts` 6/6):
    - **All 20 supplied exact-zero solutions** (`kit/tests/solutions/solution-witnesses.json`) replayed through `useGameStore.transact()` — verifying `remaining === 0`, `spent === ₹1,00,00,00,00,000`, `progressLabel === "100%"`, `rating === "Perfectly Broke"`, exact 1,000-block grid reconciliation (`sum === ₹10 crore` on every single block `0..999`), and `100%` major milestone trigger.
    - All 10 milestones, multi-milestone coalescing, hold-release coalescing (zero mid-hold emissions), and `peak` preservation across refunds verified.
    - Opt-in Web Audio gating & frequency mapping (`540 Hz` buy, `350 Hz` refund, `800 Hz` major, zero oscillators when muted) + `spend.sound.v1` persistence verified.
    - Purchasing power comparisons & last-purchase equivalents verified (`1 Regional airport = 93,66,66,666 cutting chais`).
    - Blocked-storage fallback (`SecurityError` on `getItem`/`setItem`) verified: `storageWarning === true` and frozen `CompletedSnapshot` stays intact and immutable in memory.
  - `next build` (static export to `web/out/`): succeeded (`/` 163 kB, `/spend` 182 kB, `/results` 117 kB First Load JS).
- **Playwright Phase 3 Visual & E2E QA (`web/tests/phase3-qa.mjs`)**:
  - Verified against exported `web/out/` at `1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`, `360×740`, and `320×680`.
  - Verified sound toggle persistence, ₹15 micro-purchase magnifier (`0.000015%`), mid-hold `window.blur` cancellation + single undo without trailing double-buy, 50% major celebration (`Halfway broke.`), Block #1 mixed slices (`Everyday ₹15` + `Real estate ₹9,99,99,985`), keyboard `ArrowRight` canvas inspection (`Block #2`), category highlight toggle (`Infrastructure`), desktop Basket tab refund while `Everyday` filter remained active, mobile expanded Wealth Grid (`Escape` restore), mobile Basket Bottom Sheet (`Escape` restore), browser replay of Exact-Zero Witness #1 (`₹0`, `100% spent`, `Perfectly broke.`, non-blocking Undo), Finish modal → frozen `/results/` snapshot, blocked-storage Chromium context fallback, `0` console/page errors, `0` horizontal overflows, and **`0` idle `requestAnimationFrame` calls over `600ms`**.

### 6. Visual Defects Caught & Resolved During Phase 3 QA
1. **Desktop Basket row price clipping**: Long currency strings (`₹3,900 crore each · ₹3,900 crore`) clipped against the `44×44` basket stepper in the `360px` sidebar. Simplified single-unit rows to display the bold total cleanly (`₹3,900 crore`) and wrapped multi-unit unit prices (`(₹87.5 crore each)`), eliminating clipping completely.
2. **Block #1 magnifier header wrap**: `"Block #1 magnifier (zoomed ×10)"` wrapped `"×10)"` onto a second line on desktop. Tightened header to single-line `"Block #1 magnifier"` + `"0.000015% of 1 block"` and moved `"zoomed ×10"` into the footer line.
3. **Mobile expanded Wealth Panel overlapping bottom bar**: On `390×844`, opening the top sticky `Grid` panel extended down behind the fixed bottom `MobileBasketBar`. Updated `.wealth` `max-height` at `≤ 980px` to subtract both the top header and the `86px` bottom bar (`calc(100dvh - var(--header-offset) - 86px - env(safe-area-inset-bottom))`).
4. **Desktop sidebar vertical rhythm at `1280×800`**: Tightened `.wealth` inner padding and gaps slightly so the balance, tabs, 40×25 grid, inspector, category breakdown, and footer sit in balanced proportion.
5. **Accessible label collision**: Differentiated `BasketItemRow` group `aria-label` (`"${name} basket controls"`) from `QuantityStepper`'s `<output>` label (`"${name} quantity in basket"`).

---

## Phase 2 Summary (Completed 2026-12-29)

### 1. Phase 1 Foundation Polish & Full 60-Product Catalogue
- Integrated all **60 products** from `web/src/data/products.json` in canonical catalogue order (`12 everyday, 14 luxury, 12 real-estate, 10 businesses, 12 infrastructure`), preserving exact IDs, integer rupee prices, quantity caps, categories, and `sourceIds`.
- Refined `ProductCard` (`web/src/components/ProductCard.tsx`) for 60-card visual harmony:
  - Removed the floating category badge from `.art` so miniature clay illustrations breathe cleanly on their assigned category washes.
  - Added a quiet, accessible `44×44` info button (`i`) in the top-right corner of `.art` without squeezing long product names (e.g., `"Mumbai sea-facing apartment"`, `"Commercial office building"`).
  - Reserved consistent header (`min-height: 62px` desktop / `58px` mobile), price, subtotal (`min-height: 18px`), and disabled-reason (`min-height: 18px`) rows so neighboring cards share exact heights and stepper baselines across all 20 desktop rows (`0` alignment diffs verified in Playwright).
  - Displayed idiomatic Indian price formatting (`₹15`, `₹90,000`, `₹8 lakh`, `₹3,900 crore`) on cards with exact rupees in `title`/`aria-label` and in the Product Info Drawer.
  - Maintained `React.memo` with per-product Zustand quantity & affordability selectors plus eager loading for the first 6 cards and lazy loading below the fold.
  - Added subtle in-basket accent borders (`data-in-basket="true"`) and muted visual treatment for unaffordable cards (`data-unaffordable="true"`), with clear inline reasons (`At limit (N)`, `Not enough left`).

### 2. Press-and-Hold Engine, Toolbar & Product Information Drawer
- **`useHoldAction` (`web/src/hooks/useHoldAction.ts`)** + store hold coordination (`startHold`, `previewHold`, `commitHold`, `cancelHold`, `activeHold` in `web/src/store/gameStore.ts`):
  - Implements `Engine.md` hold physics via `hold(start, id, sign, elapsedMs)` at `t=0` and `requestAnimationFrame` from the captured start snapshot.
  - Globally rejects overlapping holds via `activeHold`, respects price-tiered speed caps (`100/s`, `10/s` at ≥₹1 lakh, `2/s` at ≥₹1 crore), caps holds at 60s, and stops rAF immediately when hitting cap/zero/balance limits.
  - Commits **exactly one** undoable transaction and one LocalStorage write on `pointerup`, `pointercancel`, `lostpointercapture`, `window.blur`, `visibilitychange`, `pagehide`, or unmount.
  - Suppresses the synthetic `click` following `pointerdown` to prevent accidental double purchases, while keyboard `Enter`/`Space` triggers a single atomic `transact(id, sign)`.
- **`ShopToolbar` (`web/src/components/ShopToolbar.tsx`)**:
  - Instant search with clear button, 5 category filter pills + `All (60)` (`aria-pressed`), custom-styled price sort (`Featured`, `Price: Low to high`, `Price: High to low`), `Affordable only` toggle (`aria-pressed`), and `Surprise me` button sampling the full 60-item eligible catalogue.
  - Accessible live confirmation toast naming the random item purchased, noting when it lies outside active filters, with inline `Undo` and dismiss controls.
  - Client-side `?category=<slug>` deep-link hydration wrapped in `<Suspense>` (validates only the 5 known category slugs).
  - Purchasing never resets active filters or scroll position; empty search / zero-affordable states offer `Clear filters` and `Finish & see report`.
- **`ProductInfoDrawer` (`web/src/components/ProductInfoDrawer.tsx`) & `useFocusTrap` (`web/src/hooks/useFocusTrap.ts`)**:
  - Right-side slide-over drawer on desktop and bottom sheet on mobile (`300ms` Motion transition respecting `prefers-reduced-motion`).
  - Displays exact integer rupee price (`₹39,00,00,00,000`), short Indian equivalent, unit, playable cap, scale impact in wealth blocks, theoretical capless count, active basket line, pricing benchmark, basis badge, review date, and verified external publisher links (`target="_blank" rel="noopener noreferrer"`).
  - Full `Tab`/`Shift+Tab` focus trap, `Escape` close, backdrop dismiss, body scroll lock, and guaranteed focus restoration to the triggering card button (also shared with `ConfirmDialog`).

### 3. Artwork Workstream — Stage B Partial (`10 / 74` Complete)
- Generated, alpha-extracted, optimized, and visually inspected **Batch 1A (5 Everyday items)** using our approved `cutting-chai` and `hatchback-car` references:
  6. `/images/products/masala-dosa.webp` (`800×600`, `47.6 KB`)
  7. `/images/products/chicken-biryani.webp` (`800×600`, `46.1 KB`)
  8. `/images/products/monthly-groceries.webp` (`800×600`, `38.5 KB`)
  9. `/images/products/running-shoes.webp` (`800×600`, `46.4 KB`)
  10. `/images/products/bicycle.webp` (`800×600`, `73.0 KB` — interior spoke/frame alpha cleaned and verified on `#1c1c1e` dark charcoal)
- **Quota Limitation Encountered (Honest Documentation)**:
  - During Batch 1A completion, the `image-generator` service reached its server quota ceiling (`HTTP 429 RESOURCE_EXHAUSTED`, resetting in ~3h29m).
  - Per project policy, the remaining **18 Stage B assets** were not faked or silently substituted as final WebP files:
    - **Everyday remaining (5)**: `smartphone`, `refrigerator`, `smart-tv`, `macbook-air`, `scooter`
    - **Luxury remaining (13)**: `designer-handbag`, `rolex-watch`, `harley-davidson`, `mercedes-benz-s-class`, `porsche-911`, `lamborghini-revuelto`, `rolls-royce-phantom`, `luxury-motorhome`, `helicopter`, `luxury-speedboat`, `private-jet`, `superyacht`, `private-island`
  - Built `PendingArtwork` (`web/src/components/PendingArtwork.tsx`) — clean, category-matched isometric matte-clay SVG temporary vignettes preserving exact 4:3 framing, final `/images/products/<id>.webp` manifest paths, and an honest `"Art pending"` label (`data-placeholder="true"`). `AVAILABLE_ASSET_PATHS` strictly lists only the `10` verified WebP files on disk.
- **Total Missing / Pending Assets (`64 / 74`)**:
  - `50` remaining product illustrations (`18` Stage B deferred on 429 quota + `22` Stage C in Phase 3 + `10` Stage D in Phase 4)
  - `1` homepage miniature harbour city hero `/images/hero/city.webp` (Phase 4)
  - `5` category scenes `/images/categories/*.webp` (Phase 4)
  - `8` personality scenes `/images/personalities/*.webp` (Phase 5)

### 4. Automated Tests, Build & Visual QA Results
- **Kit integrity check (Node `v24.24.0`, untouched `kit/`)**:
  - `node scripts/check.mjs`: passed
  - `node --test tests/*.test.mjs`: `7 / 7` passed (`162ms`)
  - `node scripts/art.mjs`: `74` mappings passed
  - `tsc --noEmit`: `0` errors
- **Web application checks (Node `v24.24.0`)**:
  - `tsc --noEmit`: `0` errors
  - `vitest run`: `12 / 12` passed (`phase1-store.test.ts` 6/6 + `phase2-catalogue.test.ts` 6/6 — covering all 60 products & source links, composable filters, hold acceleration + single undo + overlapping hold rejection, price-tiered hold speeds & refunds, Surprise Me, and `AVAILABLE_ASSET_PATHS` disk integrity)
  - `next build` (static export to `web/out/`): succeeded in `2.9s` (`/` 162 kB First Load JS, `/spend` 177 kB, `/results` 116 kB)
- **Playwright functional & multi-viewport visual QA (`web/tests/phase2-qa.mjs`)**:
  - Verified against exported `web/out/` at `1440×900`, `1280×800`, `1024×768`, `768×1024`, `390×844`, `375×667`, and `320×680`.
  - Confirmed 60 cards rendered, `10` verified WebP `<img>` elements loaded, `0` row height/stepper alignment diffs across all 20 desktop rows, single click = +1 (no double buy), keyboard `Enter` = +1, 1.8s press-and-hold accelerated to 13 units and reverted to 2 in a single Undo, Surprise Me toast worked with active category filter preserved, `At limit (1)` and `Not enough left` states verified, `Affordable only` filter verified, Product Info Drawer exact rupee price (`₹39,00,00,00,000`), `target="_blank" rel="noopener noreferrer"` source links, Escape close + focus restoration verified, `?category=real-estate` deep link verified, `0` console/page errors, `0` horizontal overflows, and `0` idle `requestAnimationFrame` calls over `600ms`.

### 5. Visual & Asset Defects Caught & Resolved During Phase 2 QA
1. **Bicycle wheel spoke alpha holes**: Initial exterior flood-fill left studio white trapped inside the wheel spokes and frame triangle (spotted on the `#1c1c1e` dark audit strip). Cleaned interior white pixels in `artwork-raw/products/bicycle.png`, re-optimized `bicycle.webp`, and re-verified on dark charcoal.
2. **`Affordable only` pill mismatch**: `design/spend.css` gave `[aria-pressed]` a `999px` pill radius that conflicted with the `12px` radius of Search, Sort, and Surprise Me. Overrode with `.spend .toolbar button.toolbar-toggle { border-radius: 12px; }` for unified primary toolbar geometry.
3. **Native `<select>` chevron cramping**: Replaced default browser select arrow with custom SVG chevron and generous `34px` right padding.
4. **Desktop/tablet toolbar orphan wrapping & mobile vertical density**: Moved active count/Clear filters into a clean conditional bar so `60 items` never orphans on a new line at `1280px`; balanced `1024px` toolbar into Search + 3 equal controls; converted mobile `≤767px` category chips to a crisp single-row horizontal scroll strip, reclaiming ~140px vertically so the first row of product cards appears right in the initial `390×844` viewport.

---

## Phase 1 Summary (Completed 2026-12-29)

### 1. Environment & Repository Structure
- Installed **Node.js `v24.24.0`** via `nvm` while strictly preserving existing Node versions and pinning global `nvm alias default` to `v22.21.0`.
- Added root `.nvmrc` (`24`).
- Established sibling layout:
  - `kit/` — Original 48-file development kit extracted verbatim and left completely unmodified.
  - `web/` — Next.js 15 App Router static-export TypeScript application (`output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`).
  - `artwork-raw/` — Transparent PNG master artwork repository kept strictly outside `web/` and `web/out/`.
- Copied `kit/helpers/`, `kit/data/`, `kit/design/`, and `kit/artwork/Asset-Manifest.json` verbatim into `web/src/` so relative `.ts` and JSON imports resolve without modifying kit logic.

### 2. Design System & Shared UI Architecture
- Imported `design/spend.css` (including self-hosted `Inter Variable` Latin + `U+20B9` `₹` subsets) verbatim and layered semantic CSS-variable component styles in `web/src/styles/components.css` (no Tailwind CSS needed).
- Implemented hydration-safe Zustand store (`web/src/store/gameStore.ts`) and storage adapter (`web/src/lib/storage.ts`) managing `spend.inr.v1`, `spend.completed.v1`, and `spend.sound.v1` with non-destructive hydration, corrupted-storage recovery, and in-memory fallback warning when storage writes throw.
- Implemented reusable components: `SessionProvider`, `SiteHeader`, `MoneyText`, `ArtworkFigure`, `QuantityStepper`, `ProductCard`, `AnimatedBalance` (retargeting via `design/motion.ts` `counter()` + `balanceFeedback()` + `progressLabel()`), `WealthGridCanvas` (DPR-scaled 40×25 canvas using `drawGrid()`, interactive cell inspector, subpixel micro-purchase magnifier, accessible category table), and `ConfirmDialog`.
- Built production-quality Phase 1 routes:
  - `/` — Editorial 7:5 Clay hero (`"You have ₹10,000 crore. Can you spend it all?"`), conditional `Resume` CTA when saved session exists, 4:3 miniature showcase stage displaying our real Phase 1 WebP cutouts, scale summary strip, and warm cream footer.
  - `/spend/` — Playable 3-product vertical slice (**Cutting chai ₹15**, **Diamond necklace ₹90,000**, **Regional airport ₹1,405 crore**), sticky desktop wealth sidebar, compact expandable mobile wealth bar (`data-open` + `Escape` dismiss), Undo, confirmed Reset, and confirmed Finish.
  - `/results/` — Static route shell reading frozen `spend.completed.v1` snapshot (graceful direct-visit state and exact totals preview).

### 3. Artwork Workstream — Stage A (`5 / 74` Complete)
- Built incremental non-kit-modifying pipeline: `web/scripts/extract-alpha.py` (exterior flood-fill alpha extraction, translucent contact-shadow preservation, anti-aliased edge defringing, optical centering) + `web/scripts/optimize-batch.mjs` (enforcing kit alpha, dimension, and size budgets via `sharp`).
- Generated and evaluated the **3 mandatory reference illustrations** individually at full scale and at 144px across all 5 category washes + white + black before proceeding:
  1. `/images/products/cutting-chai.webp` (`800×600`, `25.7 KB`) — Reference #1 (matte clay/glass & warm liquid)
  2. `/images/products/hatchback-car.webp` (`800×600`, `34.1 KB`) — Reference #2 (painted body & metallic wheels)
  3. `/images/products/cricket-stadium.webp` (`800×600`, `58.1 KB`) — Reference #3 (architectural scale & greenery)
- Following reference approval, generated the **2 additional vertical-slice illustrations**:
  4. `/images/products/diamond-necklace.webp` (`800×600`, `37.9 KB`)
  5. `/images/products/regional-airport.webp` (`800×600`, `35.6 KB`)
- **Missing / Pending Assets (`69 / 74`)**:
  - `55` remaining product illustrations (Phases 2–4)
  - `1` homepage miniature harbour city hero `/images/hero/city.webp` (Phase 4)
  - `5` category scene illustrations `/images/categories/*.webp` (Phase 4)
  - `8` personality illustrations `/images/personalities/*.webp` (Phase 5)
  - All pending paths remain explicitly tracked in `web/src/lib/assets.ts` (`AVAILABLE_ASSET_PATHS`) and are never silently disguised as final assets.

### 4. Automated Tests, Build & Visual QA Results
- **Kit verification (Node `v24.24.0`, untouched `kit/`)**:
  - `npm ci`: passed (8 packages)
  - `node scripts/check.mjs`: 60 products, 5 category counts, source references, integer prices, single-item caps, and 20 distinct exact-zero baskets verified
  - `node --test tests/*.test.mjs`: `7 / 7` passed (`182ms`)
  - `node scripts/art.mjs`: `74` prompt and path mappings passed
  - `tsc --noEmit`: `0` errors
- **Web application checks (Node `v24.24.0`)**:
  - `vitest run` (`web/tests/phase1-store.test.ts`): `6 / 6` passed (`₹15` chai debit & `<0.01%`, mixed Block #1 exact offsets `[0,15]` + `[15,90000]`, 140.5 airport blocks, undo, non-destructive hydration & corrupt storage recovery, empty vs missing completed snapshot, blocked-storage warning)
  - `tsc --noEmit`: `0` errors
  - `next build` (static export to `web/out/`): succeeded in `3.4s` (`/` 160 kB First Load JS, `/spend` 123 kB, `/results` 116 kB)
- **Playwright functional & 6-viewport visual QA (`web/tests/phase1-qa.mjs`)**:
  - Tested on `1440×900`, `1280×800`, `768×1024`, `390×844`, `375×667`, and `320×680` against exported `web/out/`.
  - Self-hosted Inter subsets confirmed loaded: `Inter (U+0-10FFFF)` and `Inter (U+20B9)` (`h1` 72px/500, `body` 400, CTA 600).
  - Homepage `375×667` primary CTA bottom at `337px` (well above the `667px` fold).
  - Verified live ₹15 chai (`₹99,99,99,99,985`, `−₹15`, `<0.01% spent`, `0.000015% of Block #1`), mixed chai + necklace Block #1 inspection, 140.5-block airport (`₹85,94,99,09,985`, `14.05% spent`), reload persistence, conditional `Resume` CTA on `/`, Undo restoration, `0` console/page errors, `0` horizontal overflows, and `0` idle `requestAnimationFrame` calls over `600ms`.

### 5. Issues Caught & Resolved During Phase 1 QA
1. **Header ResizeObserver feedback loop**: Measuring `.site-header` (including its `1px` bottom border) and writing back to `--head` (used by `.bar { min-height: var(--head) }`) caused an infinite +1px/frame layout shift caught immediately by Playwright stability checks. Fixed by writing the measured height to a separate `--header-offset` variable used only for sticky `.wealth` offsets.
2. **Homepage visual refinements**: Removed the decorative SaaS-style eyebrow badge above `h1`, enforced clean two-sentence headline wrapping so `"Can"` never strands at the end of line 2, stacked `.hero` at `≤980px` for generous `768×1024` miniature scale, and kept the `320×680` header strictly single-row (`Start` label below `360px`).
3. **Shop visual refinements**: Eliminated two-line wrapping on the mobile compact `.wealth` label/badge and `1,000-block grid` header, tightened the mobile `Grid`/`Hide` toggle for crisp `320px` padding, and reserved 2-line subtotal height on mobile 2-column cards.

### 6. Technical Decisions & Outstanding Phase 1 Limitations
- **Direct kit helper compatibility**: Next.js 15 + TypeScript 5.9 compiled `kit/helpers/*.ts` verbatim (including `.ts` extensions and JSON `with { type: "json" }` import attributes) with zero patches.
- **Scoped Phase 1 boundaries (intentional, scheduled for Phases 2–5)**:
  - `/spend` currently renders the 3 vertical-slice items; full 60-product catalogue, press-and-hold acceleration, search/filter/sort/Surprise Me, and Product Info Drawer arrive in **Phase 2**.
  - Animated wealth-grid transitions, purchasing-power comparisons, full editable basket/mobile bottom sheet, 10 milestones + major celebrations, and Web Audio arrive in **Phase 3**.
  - Full homepage 4-tab scale comparisons, 5 category tiles, trolley closing CTA, methodology drawer, and final `/images/hero/city.webp` arrive in **Phase 4** (Phase 1 hero uses a curated 2×2 showcase of our 4 verified Phase 1 miniatures).
  - Full `/results` personality reveal, category allocation bars, thermal receipt, and 1200×630 PNG export/share arrive in **Phase 5**.
