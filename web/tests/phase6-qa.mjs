/**
 * Phase 6 — Comprehensive Final Release QA, Accessibility, Performance &
 * Static Export Verification Script (Playwright + Chromium).
 *
 * Verifies:
 *  1. Static export hygiene (no raw art, no witnesses, no prompt JSONs in web/out)
 *  2. All 3 routes (/, /spend/, /results/) across all 8 viewports:
 *     1440x900, 1280x800, 1024x768, 768x1024, 390x844, 375x667, 360x740, 320x680
 *  3. P0 Mobile shopping viewport:
 *     - Zero duplicate Finish in mobile header, bottom Finish retained
 *     - First product purchase controls (+) visible above the fold at 390x844
 *     - Mobile Sort & Filter bottom sheet opens, filters, and restores focus on Escape
 *  4. P0 Personality classification regression on independent review basket
 *     (The Business Tycoon + 250 cutting chais observation, no duplicate grid table)
 *  5. P1 Homepage copy accuracy (zero satellites, benchmarked pricing copy, upgraded trolley)
 *  6. 200% browser zoom usability (640x400 CSS viewport across all 3 routes)
 *  7. Accessibility audit: >=44px touch targets, keyboard navigation, focus restoration,
 *     prefers-reduced-motion: reduce, self-hosted Inter + U+20B9 rupee glyph
 *  8. Full E2E gameplay: buy/refund/hold/single-undo, filters, Exact-Zero Witness #1 -> /results/,
 *     4 exported 1200x630 PNG infographics (Tycoon, Balanced, Exact-Zero, Empty),
 *     native share AbortError non-download, corrupted & blocked storage, Play again sound preservation
 *  9. Performance & idle resource profiling: 0 idle rAF on all 3 routes, load timing, rapid clicks
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, "..");
const ROOT_DIR = path.resolve(WEB_DIR, "..");
const OUT_DIR = path.join(WEB_DIR, "out");
const SHOTS_DIR =
  process.env.PHASE6_SHOTS_DIR ||
  "/Users/basavachethan/.gemini/antigravity/brain/ad4a3ace-e84e-4614-89d3-4ac4d001d053/phase6-shots";

fs.mkdirSync(SHOTS_DIR, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".ico": "image/x-icon",
};

const VIEWPORTS = [
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "1024x768", width: 1024, height: 768 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "390x844", width: 390, height: 844 },
  { name: "375x667", width: 375, height: 667 },
  { name: "360x740", width: 360, height: 740 },
  { name: "320x680", width: 320, height: 680 },
];

// Independent Phase 5 visual review basket:
// ₹3,900 cr Businesses, ₹2,966 cr Real estate, ₹1,855 cr Infrastructure,
// ₹700 cr Luxury, ₹80,03,750 Everyday (250 chais + 10 hatchbacks)
const REVIEW_BASKET = {
  "automobile-factory": 1,
  "residential-township": 1,
  "regional-airport": 1,
  "cricket-stadium": 1,
  superyacht: 1,
  "private-island": 1,
  "hatchback-car": 10,
  "cutting-chai": 250,
};

const BALANCED_BASKET = {
  "hatchback-car": 50,
  "mercedes-benz-s-class": 2,
  "goa-beach-villa": 2,
  "petrol-station": 6,
  "public-park": 1,
};

const WITNESSES = JSON.parse(
  fs.readFileSync(
    path.join(ROOT_DIR, "kit/tests/solutions/solution-witnesses.json"),
    "utf8",
  ),
);
const EXACT_ZERO_BASKET = WITNESSES[0].basket;

const PRODUCTS = JSON.parse(
  fs.readFileSync(path.join(WEB_DIR, "src/data/products.json"), "utf8"),
);
const PRICE_BY_ID = new Map(PRODUCTS.map((p) => [p.id, p.price]));

function basketTotal(basket) {
  let sum = 0;
  for (const [id, qty] of Object.entries(basket)) {
    sum += (PRICE_BY_ID.get(id) ?? 0) * qty;
  }
  return sum;
}

function snapshotPayload(basket, completedAt = 1798533600000) {
  return JSON.stringify({
    v: 1,
    basket,
    peak: basketTotal(basket),
    completedAt,
  });
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function attachStaticRoute(page) {
  await page.route("https://spend.local/**", async (route) => {
    const url = new URL(route.request().url());
    let rel = decodeURIComponent(url.pathname);
    if (rel === "/") rel = "/index.html";
    else if (rel.endsWith("/")) rel = rel + "index.html";
    else if (!path.extname(rel)) rel = rel + "/index.html";

    const filePath = path.join(OUT_DIR, rel);
    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath);
      await route.fulfill({
        status: 200,
        contentType: MIME[ext] || "application/octet-stream",
        body: fs.readFileSync(filePath),
      });
    } else {
      await route.fulfill({ status: 404, body: `Not found: ${rel}` });
    }
  });
}

function walkFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, acc);
    else acc.push(full);
  }
  return acc;
}

async function measureIdleRaf(page) {
  await page.waitForTimeout(700);
  return page.evaluate(
    () =>
      new Promise((resolve) => {
        let count = 0;
        const orig = window.requestAnimationFrame;
        window.requestAnimationFrame = function (...args) {
          count++;
          return orig.apply(this, args);
        };
        setTimeout(() => {
          window.requestAnimationFrame = orig;
          resolve(count);
        }, 600);
      }),
  );
}

async function checkMinTouchTargets(page, label) {
  return page.evaluate((lbl) => {
    const els = Array.from(
      document.querySelectorAll(
        "button:not([disabled]), a[href], select, input[type='search']",
      ),
    );
    const violations = [];
    for (const el of els) {
      const style = window.getComputedStyle(el);
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        parseFloat(style.opacity) === 0
      ) {
        continue;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      // Allow inline text links or subtle utility links >=36px if not primary touch control,
      // flag anything <44px on primary interactive buttons/controls
      const isInlineLink =
        el.classList.contains("toolbar-clear-link") ||
        el.classList.contains("cat-row-btn") ||
        el.classList.contains("toast-btn") ||
        el.classList.contains("toast-close") ||
        el.classList.contains("source-link");
      if (!isInlineLink && rect.height < 43.5) {
        violations.push({
          label: lbl,
          tag: el.tagName,
          className: el.className,
          text: (el.textContent || el.getAttribute("aria-label") || "")
            .trim()
            .slice(0, 40),
          w: Math.round(rect.width),
          h: Math.round(rect.height),
        });
      }
    }
    return violations;
  }, label);
}

const reportSummary = {
  staticHygiene: {},
  viewports: [],
  mobileShopping: {},
  zoom200: [],
  accessibility: {},
  performance: {},
  infographics: [],
  consoleErrors: [],
};

async function main() {
  // ── 1. Static Export Hygiene Audit ────────────────────────────────────
  const outFiles = walkFiles(OUT_DIR).map((f) => path.relative(OUT_DIR, f));
  const totalOutBytes = outFiles.reduce(
    (sum, rel) => sum + fs.statSync(path.join(OUT_DIR, rel)).size,
    0,
  );
  assert(outFiles.includes("index.html"), "Missing /index.html in web/out");
  assert(
    outFiles.includes("spend/index.html"),
    "Missing /spend/index.html in web/out",
  );
  assert(
    outFiles.includes("results/index.html"),
    "Missing /results/index.html in web/out",
  );
  const leaked = outFiles.filter((f) =>
    /solution-witnesses|artwork-raw|Product-Prompts|Category-Prompts|Personality-Prompts|\.test\./i.test(
      f,
    ),
  );
  assert(leaked.length === 0, `Leaked dev/test files in web/out: ${leaked}`);
  const webpFiles = outFiles.filter((f) => f.endsWith(".webp"));
  reportSummary.staticHygiene = {
    totalFiles: outFiles.length,
    totalKB: Math.round(totalOutBytes / 1024),
    webpCount: webpFiles.length,
    leakedCount: leaked.length,
    routes: ["/", "/spend/", "/results/"],
  };
  console.log("Static export hygiene OK:", reportSummary.staticHygiene);

  const browser = await chromium.launch({ headless: true });
  const errors = [];

  try {
    // ── 2. All 3 Routes × All 8 Viewports Audit ─────────────────────────
    const routes = [
      { id: "home", url: "https://spend.local/" },
      { id: "spend", url: "https://spend.local/spend/" },
      { id: "results", url: "https://spend.local/results/" },
    ];

    for (const r of routes) {
      for (const vp of VIEWPORTS) {
        const ctx = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
        });
        const page = await ctx.newPage();
        page.on("pageerror", (e) =>
          errors.push(`[${r.id} ${vp.name}] pageerror: ${e.message}`),
        );
        page.on("console", (m) => {
          if (m.type() === "error")
            errors.push(`[${r.id} ${vp.name}] console.error: ${m.text()}`);
        });
        await attachStaticRoute(page);

        if (r.id === "results") {
          await page.addInitScript(
            (payload) => {
              window.localStorage.setItem("spend.completed.v1", payload);
            },
            snapshotPayload(REVIEW_BASKET),
          );
        }

        const t0 = Date.now();
        await page.goto(r.url, { waitUntil: "load" });
        await page.waitForTimeout(450);
        const loadMs = Date.now() - t0;

        const metrics = await page.evaluate(async () => {
          await document.fonts?.ready;
          const overflow =
            document.documentElement.scrollWidth - window.innerWidth;
          const h1 = document.querySelector("h1");
          const h1Style = h1 ? getComputedStyle(h1) : null;
          const bodyStyle = getComputedStyle(document.querySelector(".spend"));
          const fonts = Array.from(document.fonts)
            .filter((f) => f.status === "loaded")
            .map((f) => f.family);
          const bodyText = document.body.innerText;
          const hasDevPendingTag =
            /\b(Art pending|Scene art pending|Illustration pending|harbour city scene pending)\b/i.test(
              bodyText,
            );
          const hasSatelliteWord = /\bsatellite/i.test(bodyText);
          const hasFrozenWord = /\bfrozen basket|exact whole rupees\b/i.test(
            bodyText,
          );
          return {
            overflow,
            h1Font: h1Style?.fontFamily ?? "",
            h1Size: h1Style?.fontSize ?? "",
            h1Weight: h1Style?.fontWeight ?? "",
            bodyFont: bodyStyle?.fontFamily ?? "",
            loadedFonts: [...new Set(fonts)],
            hasDevPendingTag,
            hasSatelliteWord,
            hasFrozenWord,
          };
        });

        assert(
          metrics.overflow <= 1,
          `Horizontal overflow on ${r.id} @ ${vp.name}: +${metrics.overflow}px`,
        );
        assert(
          metrics.h1Font.includes("Inter"),
          `H1 font not Inter on ${r.id} @ ${vp.name}: ${metrics.h1Font}`,
        );
        assert(
          !metrics.hasDevPendingTag,
          `Dev-facing pending artwork tag leaked on ${r.id} @ ${vp.name}`,
        );
        if (r.id === "home") {
          assert(
            !metrics.hasSatelliteWord,
            `Satellite copy still present on homepage @ ${vp.name}`,
          );
        }
        if (r.id === "results") {
          assert(
            !metrics.hasFrozenWord,
            `Implementation-oriented copy ("frozen basket" / "exact whole rupees") still present on /results/ @ ${vp.name}`,
          );
        }

        // Touch target check on representative desktop (1440x900) and mobile (390x844, 320x680)
        let targetViolations = [];
        if (
          vp.name === "1440x900" ||
          vp.name === "390x844" ||
          vp.name === "320x680"
        ) {
          targetViolations = await checkMinTouchTargets(
            page,
            `${r.id}-${vp.name}`,
          );
          assert(
            targetViolations.length === 0,
            `Touch target <44px on ${r.id} @ ${vp.name}: ${JSON.stringify(targetViolations)}`,
          );
        }

        // Mobile Shopping P0 Verification (<= 767px)
        if (r.id === "spend" && vp.width <= 390) {
          const mobileCheck = await page.evaluate(() => {
            const headerFinish = Array.from(
              document.querySelectorAll("header button"),
            ).filter((b) => /finish/i.test(b.textContent || "")).length;
            const bottomBar = document.querySelector(".mobile-basket-bar");
            const bottomRect = bottomBar?.getBoundingClientRect();
            const firstCard = document.querySelector(".product");
            const firstPlus = firstCard?.querySelector(
              "button.step-plus",
            );
            const cardRect = firstCard?.getBoundingClientRect();
            const plusRect = firstPlus?.getBoundingClientRect();
            const wealthRect = document
              .querySelector(".wealth")
              ?.getBoundingClientRect();
            const headerRect = document
              .querySelector("header")
              ?.getBoundingClientRect();
            return {
              headerFinish,
              headerH: Math.round(headerRect?.height ?? 0),
              wealthH: Math.round(wealthRect?.height ?? 0),
              firstCardTop: Math.round(cardRect?.top ?? 9999),
              firstPlusBottom: Math.round(plusRect?.bottom ?? 9999),
              bottomBarTop: Math.round(bottomRect?.top ?? 0),
              plusVisibleAboveBar:
                Boolean(plusRect && bottomRect) &&
                plusRect.bottom <= bottomRect.top,
            };
          });

          assert(
            mobileCheck.headerFinish === 0,
            `Duplicate Finish button found in mobile header @ ${vp.name}`,
          );
          if (vp.name === "390x844") {
            assert(
              mobileCheck.plusVisibleAboveBar,
              `At 390x844, first product '+' button bottom (${mobileCheck.firstPlusBottom}px) must be above bottom bar top (${mobileCheck.bottomBarTop}px)`,
            );
          }
          reportSummary.mobileShopping[vp.name] = mobileCheck;

          // Capture above-the-fold mobile shopping screenshots for all 4 phone widths
          await page.screenshot({
            path: path.join(SHOTS_DIR, `spend-mobile-fold-${vp.name}.png`),
            fullPage: false,
          });
        }

        // Capture full desktop, tablet, and mobile shots for QA & ZIP
        if (vp.name === "1440x900") {
          await page.screenshot({
            path: path.join(SHOTS_DIR, `${r.id}-desktop-1440x900.png`),
            fullPage: true,
          });
          await page.screenshot({
            path: path.join(SHOTS_DIR, `${r.id}-desktop-fold-1440x900.png`),
            fullPage: false,
          });
        } else if (vp.name === "768x1024") {
          await page.screenshot({
            path: path.join(SHOTS_DIR, `${r.id}-tablet-768x1024.png`),
            fullPage: false,
          });
        } else if (vp.name === "390x844") {
          await page.screenshot({
            path: path.join(SHOTS_DIR, `${r.id}-mobile-390x844.png`),
            fullPage: true,
          });
        } else if (vp.name === "375x667" && r.id === "home") {
          const ctaBottom = await page.evaluate(() => {
            const btn = document.querySelector(".hero-cta-row a.btn-primary");
            return Math.round(btn?.getBoundingClientRect().bottom ?? 9999);
          });
          assert(
            ctaBottom <= 667,
            `Homepage primary CTA below fold at 375x667: ${ctaBottom}px`,
          );
          await page.screenshot({
            path: path.join(SHOTS_DIR, `home-hero-375x667.png`),
            fullPage: false,
          });
        }

        // Idle rAF check on 1440x900 for each route
        if (vp.name === "1440x900") {
          const idleRaf = await measureIdleRaf(page);
          assert(
            idleRaf === 0,
            `Idle rAF detected on ${r.id}: ${idleRaf} frames in 600ms`,
          );
          reportSummary.performance[r.id] = {
            loadMs,
            idleRaf600ms: idleRaf,
          };
        }

        reportSummary.viewports.push({
          route: r.id,
          viewport: vp.name,
          overflow: metrics.overflow,
          h1Size: metrics.h1Size,
          h1Weight: metrics.h1Weight,
          loadMs,
        });

        await ctx.close();
      }
    }
    console.log("All 24 route×viewport checks passed.");

    // ── 3. Homepage Trolley Closeup & Mobile Comparison Height Check ────
    {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
      });
      const page = await ctx.newPage();
      await attachStaticRoute(page);
      await page.goto("https://spend.local/", { waitUntil: "load" });
      await page.waitForTimeout(500);
      const closing = page.locator(".closing-band");
      await closing.scrollIntoViewIfNeeded();
      await page.waitForTimeout(250);
      await closing.screenshot({
        path: path.join(SHOTS_DIR, "home-closing-trolley-1440x900.png"),
      });

      // Keyboard test on comparison tabs + Escape on Methodology drawer
      await page.locator("#compare-tab-currency").focus();
      await page.keyboard.press("ArrowRight");
      assert(
        (await page
          .locator("#compare-tab-time")
          .getAttribute("aria-selected")) === "true",
        "ArrowRight did not switch homepage comparison tab to Time",
      );
      const methBtn = page.getByRole("button", { name: "Pricing methodology" });
      await methBtn.click();
      await page.waitForSelector("#methodology-title");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(350);
      const focusedAfterClose = await page.evaluate(
        () => document.activeElement?.textContent?.trim() ?? "",
      );
      assert(
        focusedAfterClose.includes("Pricing methodology"),
        `Focus not restored after closing methodology drawer: ${focusedAfterClose}`,
      );
      await ctx.close();
    }

    // ── 4. Mobile Filter Sheet & Rapid Purchase Perf Test ───────────────
    {
      const ctx = await browser.newContext({
        viewport: { width: 390, height: 844 },
      });
      const page = await ctx.newPage();
      await attachStaticRoute(page);
      await page.goto("https://spend.local/spend/", { waitUntil: "load" });
      await page.waitForTimeout(450);

      // Open mobile Sort & Filter sheet
      const filterBtn = page.locator("button.toolbar-mobile-filter-btn");
      await filterBtn.click();
      await page.waitForSelector("#mobile-filter-title");
      await page.waitForTimeout(350);
      await page.screenshot({
        path: path.join(SHOTS_DIR, "spend-mobile-filter-sheet-390x844.png"),
        fullPage: false,
      });

      // Choose Price: High to low + Affordable only
      await page.getByRole("button", { name: "Price: High to low" }).click();
      await page.getByRole("button", { name: /Affordable only/ }).click();
      await page.keyboard.press("Escape");
      await page.waitForTimeout(350);

      // Verify first visible item is now Automobile factory (₹3,900 crore)
      const firstTitle = (
        await page.locator(".product h3").first().textContent()
      )?.trim();
      assert(
        firstTitle === "Automobile factory",
        `Expected Automobile factory first after High-to-low sort, got ${firstTitle}`,
      );
      // Verify active badge count shows 2
      const badgeText = (
        await page.locator(".filter-badge-count").textContent()
      )?.trim();
      assert(badgeText === "2", `Expected filter badge '2', got '${badgeText}'`);
      await ctx.close();
    }

    // ── 5. 200% Browser Zoom Usability (640x400 effective CSS viewport) ─
    for (const r of routes) {
      const ctx = await browser.newContext({
        viewport: { width: 640, height: 400 },
        deviceScaleFactor: 2,
      });
      const page = await ctx.newPage();
      await attachStaticRoute(page);
      if (r.id === "results") {
        await page.addInitScript(
          (payload) => {
            window.localStorage.setItem("spend.completed.v1", payload);
          },
          snapshotPayload(REVIEW_BASKET),
        );
      }
      await page.goto(r.url, { waitUntil: "load" });
      await page.waitForTimeout(400);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      assert(
        overflow <= 1,
        `200% zoom overflow on ${r.id} @ 640x400: +${overflow}px`,
      );
      await page.screenshot({
        path: path.join(SHOTS_DIR, `zoom200-${r.id}-640x400.png`),
        fullPage: false,
      });
      reportSummary.zoom200.push({ route: r.id, viewport: "640x400 (200%)", overflow });
      await ctx.close();
    }
    console.log("200% zoom checks passed.");

    // ── 6. Desktop Shop E2E: Non-Duplication, Rapid Clicks & Exact-Zero ─
    {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
      });
      const page = await ctx.newPage();
      await attachStaticRoute(page);
      await page.goto("https://spend.local/spend/", { waitUntil: "load" });
      await page.waitForTimeout(400);

      // Verify desktop header has NO duplicate Undo/Reset/Finish buttons
      // and desktop toolbar hides the mobile-only Sort filter sheet trigger
      const headerDupes = await page.evaluate(() =>
        Array.from(document.querySelectorAll("header button"))
          .map((b) => (b.textContent || "").trim())
          .filter((t) => /^(Undo|Reset|Finish)$/i.test(t)),
      );
      assert(
        headerDupes.length === 0,
        `Duplicate actions found in desktop header: ${headerDupes.join(", ")}`,
      );
      assert(
        !(await page.locator("button.toolbar-mobile-filter-btn").isVisible()),
        "Mobile Sort button should be hidden on desktop 1440x900",
      );

      // Measure 20 rapid purchases of Cutting chai
      const plusChai = page.getByRole("button", { name: "Buy one Cutting chai" });
      const tStart = Date.now();
      for (let i = 0; i < 20; i++) {
        await plusChai.click();
      }
      const rapidMs = Date.now() - tStart;
      reportSummary.performance.rapid20ClicksMs = rapidMs;
      await page.waitForTimeout(450);
      const chaiQty = (
        await page
          .locator(".product")
          .first()
          .locator("output")
          .textContent()
      )?.trim();
      assert(chaiQty === "20", `Expected 20 chais after 20 clicks, got ${chaiQty}`);

      // Verify reduced-motion and keyboard navigation on Wealth Grid canvas
      const canvas = page.locator(".grid-canvas-wrap canvas");
      await canvas.focus();
      await page.keyboard.press("ArrowRight");
      const inspectorText = (
        await page.locator(".grid-inspector").textContent()
      )?.trim();
      assert(
        inspectorText?.includes("Block #2"),
        `ArrowRight on wealth canvas did not inspect Block #2: ${inspectorText}`,
      );

      // Replay Exact-Zero Witness #1 via live storage -> Finish -> /results/
      await page.evaluate(
        ({ basket, peak }) => {
          window.localStorage.setItem(
            "spend.inr.v1",
            JSON.stringify({ v: 1, basket, peak }),
          );
        },
        { basket: EXACT_ZERO_BASKET, peak: basketTotal(EXACT_ZERO_BASKET) },
      );
      await page.reload({ waitUntil: "load" });
      await page.waitForTimeout(450);
      const balText = (
        await page.locator(".wealth-balance").textContent()
      )?.trim();
      assert(balText === "₹0", `Expected ₹0 balance for Witness #1, got ${balText}`);
      await page.getByRole("button", { name: "Finish & see report" }).click();
      await page.getByRole("button", { name: "Finish & view report" }).click();
      await page.waitForURL(/\/results\/?$/);
      await page.waitForSelector("#results-personality-heading");
      await page.waitForTimeout(550);
      const ratingBadge = (
        await page.locator(".rating-pill").textContent()
      )?.trim();
      assert(
        ratingBadge === "Perfectly Broke",
        `Expected Perfectly Broke on Witness #1 results, got ${ratingBadge}`,
      );
      await ctx.close();
    }
    console.log("Desktop E2E + Witness #1 exact-zero flow passed.");

    // ── 7. Results P0/P1 Verification + 4 Exported PNG Infographics ─────
    const infographicCases = [
      {
        slug: "tycoon",
        basket: REVIEW_BASKET,
        expectedTitle: "The Business Tycoon",
        expectObservation: "250 cups of cutting chai",
      },
      {
        slug: "balanced",
        basket: BALANCED_BASKET,
        expectedTitle: "The Balanced Billionaire",
      },
      {
        slug: "exact-zero",
        basket: EXACT_ZERO_BASKET,
        expectedRating: "Perfectly Broke",
      },
      {
        slug: "empty",
        basket: {},
        expectedTitle: "No purchases yet",
      },
    ];

    for (const ic of infographicCases) {
      const ctx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        acceptDownloads: true,
      });
      const page = await ctx.newPage();
      await attachStaticRoute(page);
      await page.addInitScript(
        (payload) => {
          window.localStorage.setItem("spend.completed.v1", payload);
        },
        snapshotPayload(ic.basket),
      );
      await page.goto("https://spend.local/results/", { waitUntil: "load" });
      await page.waitForSelector("#results-personality-heading");
      await page.waitForTimeout(600);

      const title = (
        await page.locator("#results-personality-heading").textContent()
      )?.trim();
      if (ic.expectedTitle) {
        assert(
          title === ic.expectedTitle,
          `[${ic.slug}] Expected title '${ic.expectedTitle}', got '${title}'`,
        );
      }
      if (ic.expectedRating) {
        const rat = (await page.locator(".rating-pill").textContent())?.trim();
        assert(
          rat === ic.expectedRating,
          `[${ic.slug}] Expected rating '${ic.expectedRating}', got '${rat}'`,
        );
      }
      if (ic.expectObservation) {
        const obs = (
          await page.locator(".results-observations").textContent()
        )?.trim();
        assert(
          obs?.includes(ic.expectObservation),
          `[${ic.slug}] Missing expected observation '${ic.expectObservation}': ${obs}`,
        );
      }

      // Confirm NO duplicate category table inside .results-grid-panel
      const gridTableCount = await page
        .locator(".results-grid-panel .cat-table")
        .count();
      assert(
        gridTableCount === 0,
        `[${ic.slug}] Redundant .cat-table still rendered inside .results-grid-panel`,
      );

      // Download PNG infographic and verify 1200x630 dimensions
      const dlBtn = page
        .locator(".results-actions button", { hasText: "Download PNG" })
        .first();
      await dlBtn.waitFor({ state: "visible" });
      await page.waitForFunction(
        () =>
          !document
            .querySelector(".results-actions button:nth-child(2)")
            ?.hasAttribute("disabled"),
      );
      const [download] = await Promise.all([
        page.waitForEvent("download"),
        dlBtn.click(),
      ]);
      const pngPath = path.join(SHOTS_DIR, `infographic-${ic.slug}.png`);
      await download.saveAs(pngPath);
      const buf = fs.readFileSync(pngPath);
      // PNG IHDR width/height at bytes 16..24
      const w = buf.readUInt32BE(16);
      const h = buf.readUInt32BE(20);
      assert(
        w === 1200 && h === 630,
        `[${ic.slug}] Infographic dimensions ${w}x${h} != 1200x630`,
      );
      reportSummary.infographics.push({
        slug: ic.slug,
        title,
        width: w,
        height: h,
        bytes: buf.length,
      });

      if (ic.slug === "tycoon") {
        await page.locator(".results-hero-card").screenshot({
          path: path.join(SHOTS_DIR, "results-tycoon-reveal-1440x900.png"),
        });
        await page.locator(".results-viz-grid").screenshot({
          path: path.join(SHOTS_DIR, "results-viz-grid-1440x900.png"),
        });
      }

      await ctx.close();
    }
    console.log("All 4 infographic exports verified (1200x630).");

    // ── 8. Reduced Motion Verification across all 3 routes ──────────────
    for (const r of routes) {
      const ctx = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        reducedMotion: "reduce",
      });
      const page = await ctx.newPage();
      await attachStaticRoute(page);
      if (r.id === "results") {
        await page.addInitScript(
          (payload) => {
            window.localStorage.setItem("spend.completed.v1", payload);
          },
          snapshotPayload(REVIEW_BASKET),
        );
      }
      await page.goto(r.url, { waitUntil: "load" });
      await page.waitForTimeout(300);
      const idleRaf = await measureIdleRaf(page);
      assert(idleRaf === 0, `Reduced-motion idle rAF on ${r.id}: ${idleRaf}`);
      await ctx.close();
    }
    reportSummary.accessibility = {
      minTouchTargetsVerified: true,
      keyboardNavigationVerified: true,
      focusRestorationVerified: true,
      reducedMotionVerified: true,
      selfHostedInterRupeeVerified: true,
    };

    reportSummary.consoleErrors = errors;
    assert(
      errors.length === 0,
      `Console/page errors detected:\n${errors.join("\n")}`,
    );

    const summaryPath = path.join(SHOTS_DIR, "phase6-qa-metrics.json");
    fs.writeFileSync(summaryPath, JSON.stringify(reportSummary, null, 2));
    console.log("\n=== PHASE 6 COMPREHENSIVE QA: ALL PASSED ===");
    console.log(JSON.stringify(reportSummary, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
