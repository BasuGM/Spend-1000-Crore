/**
 * Phase 5 Playwright QA & Screenshot Script
 * Serves static export web/out/ over in-memory Playwright routing (sandbox-safe),
 * verifies normal completion, exact-zero completion, empty completion, direct visit,
 * category highlight sync across grid + receipt, receipt expand/collapse, 1200x630
 * PNG export, Play again (preserving sound pref), corrupted & blocked storage,
 * and captures all 8 required viewports + key interaction states.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = path.join(ROOT, "out");
const KIT_WITNESSES = path.resolve(
  ROOT,
  "..",
  "kit",
  "tests",
  "solutions",
  "solution-witnesses.json",
);
const ARTIFACT_DIR =
  "/Users/basavachethan/.gemini/antigravity/brain/ad4a3ace-e84e-4614-89d3-4ac4d001d053/phase5-shots";

fs.mkdirSync(ARTIFACT_DIR, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function resolveOutFile(urlPath) {
  let rel = decodeURIComponent(urlPath.split("?")[0]);
  if (rel.endsWith("/")) rel += "index.html";
  const candidate = path.join(OUT_DIR, rel);
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }
  const indexFallback = path.join(OUT_DIR, rel, "index.html");
  if (fs.existsSync(indexFallback) && fs.statSync(indexFallback).isFile()) {
    return indexFallback;
  }
  return null;
}

async function attachStaticRoute(page) {
  await page.route("https://spend.local/**", async (route) => {
    const u = new URL(route.request().url());
    const file = resolveOutFile(u.pathname);
    if (!file) {
      await route.fulfill({ status: 404, body: "Not found" });
      return;
    }
    const ext = path.extname(file);
    await route.fulfill({
      status: 200,
      contentType: MIME[ext] ?? "application/octet-stream",
      body: fs.readFileSync(file),
    });
  });
}

// Rich 8-item basket (spans all 5 categories, tests top-5 collapsed vs 8 expanded)
const PRODUCTS = JSON.parse(
  fs.readFileSync(path.join(ROOT, "src", "data", "products.json"), "utf8"),
);
const PRICE_BY_ID = new Map(PRODUCTS.map((p) => [p.id, p.price]));

const RICH_BASKET = {
  "automobile-factory": 1, // ₹3,900 cr (businesses)
  "residential-township": 1, // ₹2,966 cr (real-estate)
  "regional-airport": 1, // ₹1,405 cr (infrastructure)
  "superyacht": 1, // ₹500 cr (luxury)
  "cricket-stadium": 1, // ₹450 cr (infrastructure)
  "private-island": 1, // ₹200 cr (luxury)
  "hatchback-car": 10, // everyday
  "cutting-chai": 250, // everyday
};
const RICH_TOTAL = Object.entries(RICH_BASKET).reduce(
  (sum, [id, qty]) => sum + PRICE_BY_ID.get(id) * qty,
  0,
);

// Exact-zero witness from kit/tests/solution-witnesses.json (loaded purely in test script)
const WITNESSES = JSON.parse(fs.readFileSync(KIT_WITNESSES, "utf8"));
const EXACT_ZERO_BASKET = WITNESSES[0].basket;

function snapshotPayload(basket, peak = 100_000_000_000) {
  return JSON.stringify({
    v: 1,
    basket,
    peak,
    completedAt: Date.UTC(2026, 11, 29, 11, 30),
  });
}

function assert(cond, msg) {
  if (!cond) throw new Error(`QA assertion failed: ${msg}`);
}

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

async function run() {
  const browser = await chromium.launch({ headless: true });
  const errors = [];

  try {
    // 1. Primary desktop 1440x900 deep functional + visual verification
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
    });
    const page = await context.newPage();
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
    });
    await attachStaticRoute(page);

    // Seed rich completed report + sound=on once per test session (so reload & Play again are genuine)
    await page.addInitScript(
      ({ completedStr, liveStr }) => {
        if (!window.sessionStorage.getItem("__seeded")) {
          window.sessionStorage.setItem("__seeded", "1");
          window.localStorage.setItem("spend.completed.v1", completedStr);
          window.localStorage.setItem("spend.inr.v1", liveStr);
          window.localStorage.setItem("spend.sound.v1", "1");
        }
      },
      {
        completedStr: snapshotPayload(RICH_BASKET, RICH_TOTAL),
        liveStr: JSON.stringify({
          v: 1,
          basket: RICH_BASKET,
          peak: RICH_TOTAL,
        }),
      },
    );

    await page.goto("https://spend.local/results/", { waitUntil: "load" });
    await page.waitForSelector("#results-personality-heading");
    await page.waitForFunction(() => {
      const btn = document.querySelector(".results-actions button.primary");
      return btn && !btn.hasAttribute("disabled");
    });

    // Wait briefly for entrance motion to settle
    await page.waitForTimeout(700);

    // Verify computed fonts & zero idle rAF
    const fontCheck = await page.evaluate(async () => {
      await document.fonts.ready;
      const h1 = document.querySelector("#results-personality-heading");
      const receiptEl = document.querySelector(".thermal-receipt");
      const h1Style = h1 ? getComputedStyle(h1) : null;
      const bodyStyle = getComputedStyle(document.body.querySelector(".spend"));
      const receiptStyle = receiptEl ? getComputedStyle(receiptEl) : null;
      const overflow =
        document.documentElement.scrollWidth > window.innerWidth + 1;
      return {
        h1Font: h1Style?.fontFamily,
        h1Weight: h1Style?.fontWeight,
        h1Size: h1Style?.fontSize,
        bodyFont: bodyStyle?.fontFamily,
        receiptFont: receiptStyle?.fontFamily,
        overflow,
      };
    });
    assert(!fontCheck.overflow, "Horizontal overflow on desktop 1440x900");
    assert(
      fontCheck.h1Font?.includes("Inter"),
      `Expected Inter on H1, got ${fontCheck.h1Font}`,
    );

    // Full desktop screenshot + Personality reveal crop
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, "results-full-1440x900.png"),
      fullPage: true,
    });
    await page
      .locator(".results-hero-card")
      .screenshot({
        path: path.join(ARTIFACT_DIR, "results-personality-1440x900.png"),
      });

    // Verify category breakdown + click highlight sync across grid & receipt
    const infraBar = page.locator('button.allocation-row[data-cat="infrastructure"]');
    await infraBar.click();
    await page.waitForTimeout(150);
    assert(
      (await infraBar.getAttribute("aria-pressed")) === "true",
      "Infrastructure allocation bar did not toggle aria-pressed",
    );
    const highlightedRows = await page
      .locator('.receipt-item-row[data-highlighted="true"]')
      .count();
    assert(
      highlightedRows === 2,
      `Expected 2 highlighted infrastructure receipt rows, got ${highlightedRows}`,
    );
    await page.evaluate(() => {
      const el = document.querySelector(".results-viz-grid");
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
      }
    });
    await page.waitForTimeout(80);
    await page
      .locator(".results-viz-grid")
      .screenshot({
        path: path.join(ARTIFACT_DIR, "results-breakdown-1440x900.png"),
      });

    // Clear highlight before receipt captures
    await infraBar.click();
    await page.waitForTimeout(120);

    // Verify collapsed receipt (5 rows) vs expanded receipt (8 rows) & totals identical
    const collapsedCount = await page.locator(".receipt-item-row").count();
    assert(collapsedCount === 5, `Expected 5 collapsed receipt rows, got ${collapsedCount}`);
    const totalSpentCollapsed = await page
      .locator(".receipt-total-main dd")
      .textContent();
    await page.evaluate(() => {
      const el = document.querySelector(".receipt-wrap");
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
      }
    });
    await page.waitForTimeout(80);
    await page
      .locator(".receipt-wrap")
      .screenshot({
        path: path.join(ARTIFACT_DIR, "results-receipt-collapsed.png"),
      });

    const toggleBtn = page.locator("button.receipt-toggle-btn");
    await toggleBtn.click();
    await page.waitForTimeout(150);
    const expandedCount = await page.locator(".receipt-item-row").count();
    assert(expandedCount === 8, `Expected 8 expanded receipt rows, got ${expandedCount}`);
    const totalSpentExpanded = await page
      .locator(".receipt-total-main dd")
      .textContent();
    assert(
      totalSpentCollapsed === totalSpentExpanded,
      `Collapsed total (${totalSpentCollapsed}) !== expanded total (${totalSpentExpanded})`,
    );
    await page.evaluate(() => {
      const el = document.querySelector(".receipt-wrap");
      if (el) {
        const y = el.getBoundingClientRect().top + window.scrollY - 96;
        window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
      }
    });
    await page.waitForTimeout(80);
    await page
      .locator(".receipt-wrap")
      .screenshot({
        path: path.join(ARTIFACT_DIR, "results-receipt-expanded.png"),
      });

    // Verify PNG Infographic Download produces valid 1200x630 PNG binary
    const downloadPromise = page.waitForEvent("download");
    await page
      .locator(".results-actions button", { hasText: "Download PNG" })
      .click();
    const download = await downloadPromise;
    assert(
      download.suggestedFilename() === "spending.png",
      `Expected spending.png, got ${download.suggestedFilename()}`,
    );
    const pngPath = path.join(ARTIFACT_DIR, "exported-infographic.png");
    await download.saveAs(pngPath);
    const pngBytes = fs.readFileSync(pngPath);
    // Validate PNG signature + IHDR width/height (bytes 16..24 big-endian)
    assert(
      pngBytes.length > 5000 &&
        pngBytes[0] === 0x89 &&
        pngBytes[1] === 0x50 &&
        pngBytes[2] === 0x4e &&
        pngBytes[3] === 0x47,
      "Exported file is not a valid PNG",
    );
    const pngW = pngBytes.readUInt32BE(16);
    const pngH = pngBytes.readUInt32BE(20);
    assert(
      pngW === 1200 && pngH === 630,
      `Expected 1200x630 PNG, got ${pngW}x${pngH}`,
    );

    // Verify zero idle rAF over 600ms
    const idleRafs = await page.evaluate(
      () =>
        new Promise((resolve) => {
          let count = 0;
          const orig = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            count++;
            return orig(cb);
          };
          setTimeout(() => {
            window.requestAnimationFrame = orig;
            resolve(count);
          }, 600);
        }),
    );
    assert(idleRafs === 0, `Expected 0 idle rAF calls, got ${idleRafs}`);

    // Verify Results refresh preserves completed snapshot
    const initialTitle = (
      await page.locator("#results-personality-heading").textContent()
    )?.trim();
    assert(
      initialTitle === "The Business Tycoon",
      `Expected The Business Tycoon for RICH_BASKET, got ${initialTitle}`,
    );
    await page.reload({ waitUntil: "load" });
    await page.waitForSelector("#results-personality-heading");
    assert(
      (await page.locator("#results-personality-heading").textContent())?.trim() ===
        initialTitle,
      "Reload did not preserve frozen personality",
    );

    // Verify Play again resets live + completed while preserving sound=1
    await page
      .locator(".results-actions button", { hasText: "Play again" })
      .click();
    await page.waitForURL(/\/spend\/?$/);
    const afterPlayAgain = await page.evaluate(() => ({
      live: window.localStorage.getItem("spend.inr.v1"),
      completed: window.localStorage.getItem("spend.completed.v1"),
      sound: window.localStorage.getItem("spend.sound.v1"),
    }));
    assert(afterPlayAgain.live === null, "Play again did not clear live storage");
    assert(
      afterPlayAgain.completed === null,
      "Play again did not clear completed storage",
    );
    assert(
      afterPlayAgain.sound === "1",
      "Play again did not preserve sound preference",
    );

    await context.close();

    // 2. Capture all 8 viewports on /results/
    for (const vp of VIEWPORTS) {
      const vpCtx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
      });
      const vpPage = await vpCtx.newPage();
      vpPage.on("pageerror", (e) => errors.push(`[${vp.name}] ${e.message}`));
      await attachStaticRoute(vpPage);
      await vpPage.addInitScript(
        (completedStr) => {
          window.localStorage.setItem("spend.completed.v1", completedStr);
        },
        snapshotPayload(RICH_BASKET, RICH_TOTAL),
      );
      await vpPage.goto("https://spend.local/results/", { waitUntil: "load" });
      await vpPage.waitForSelector("#results-personality-heading");
      await vpPage.waitForTimeout(650);

      const overflow = await vpPage.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert(!overflow, `Horizontal overflow at ${vp.name}`);

      await vpPage.screenshot({
        path: path.join(ARTIFACT_DIR, `results-${vp.name}.png`),
        fullPage: vp.name === "390x844",
      });
      await vpCtx.close();
    }

    // 3. Exact-zero completion screenshot + infographic
    {
      const ezCtx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        acceptDownloads: true,
      });
      const ezPage = await ezCtx.newPage();
      ezPage.on("pageerror", (e) => errors.push(`[exact-zero] ${e.message}`));
      await attachStaticRoute(ezPage);
      await ezPage.addInitScript(
        (completedStr) => {
          window.localStorage.setItem("spend.completed.v1", completedStr);
        },
        snapshotPayload(EXACT_ZERO_BASKET, 100_000_000_000),
      );
      await ezPage.goto("https://spend.local/results/", { waitUntil: "load" });
      await ezPage.waitForSelector('[data-exact-zero="true"]');
      await ezPage.waitForTimeout(650);

      const ratingTxt = await ezPage.locator(".rating-pill").textContent();
      assert(
        ratingTxt?.trim() === "Perfectly Broke",
        `Expected Perfectly Broke, got ${ratingTxt}`,
      );
      await ezPage.screenshot({
        path: path.join(ARTIFACT_DIR, "results-exact-zero-1440x900.png"),
        fullPage: true,
      });
      await ezCtx.close();
    }

    // 4. Empty finish (spent === 0) screenshot
    {
      const emptyCtx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
      });
      const emptyPage = await emptyCtx.newPage();
      emptyPage.on("pageerror", (e) => errors.push(`[empty] ${e.message}`));
      await attachStaticRoute(emptyPage);
      await emptyPage.addInitScript(
        (completedStr) => {
          window.localStorage.setItem("spend.completed.v1", completedStr);
        },
        snapshotPayload({}, 0),
      );
      await emptyPage.goto("https://spend.local/results/", { waitUntil: "load" });
      await emptyPage.waitForSelector("#results-personality-heading");
      await emptyPage.waitForTimeout(650);

      const h1 = await emptyPage
        .locator("#results-personality-heading")
        .textContent();
      assert(
        h1?.trim() === "No purchases yet",
        `Expected "No purchases yet", got ${h1}`,
      );
      await emptyPage.screenshot({
        path: path.join(ARTIFACT_DIR, "results-empty-finish-1440x900.png"),
        fullPage: true,
      });
      await emptyCtx.close();
    }

    // 5. Direct navigation without completed session + corrupted localStorage recovery
    {
      const dirCtx = await browser.newContext({
        viewport: { width: 1440, height: 900 },
      });
      const dirPage = await dirCtx.newPage();
      dirPage.on("pageerror", (e) => errors.push(`[direct] ${e.message}`));
      await attachStaticRoute(dirPage);
      await dirPage.addInitScript(() => {
        window.localStorage.setItem("spend.completed.v1", "{{corrupt");
      });
      await dirPage.goto("https://spend.local/results/", { waitUntil: "load" });
      await dirPage.waitForSelector(".results-empty-card h1");
      await dirPage.screenshot({
        path: path.join(ARTIFACT_DIR, "results-direct-visit-1440x900.png"),
      });
      await dirCtx.close();
    }

    // 6. Blocked localStorage graceful handling
    {
      const blkCtx = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const blkPage = await blkCtx.newPage();
      blkPage.on("pageerror", (e) => errors.push(`[blocked] ${e.message}`));
      await attachStaticRoute(blkPage);
      await blkPage.addInitScript(() => {
        Object.defineProperty(window, "localStorage", {
          configurable: true,
          get() {
            throw new DOMException("Blocked", "SecurityError");
          },
        });
      });
      await blkPage.goto("https://spend.local/results/", { waitUntil: "load" });
      await blkPage.waitForSelector(".results-storage-notice");
      await blkPage.waitForSelector(".results-empty-card h1");
      await blkCtx.close();
    }

    assert(errors.length === 0, `Browser errors encountered:\n${errors.join("\n")}`);

    console.log(
      JSON.stringify(
        {
          status: "PASS",
          fontCheck,
          idleRafs,
          pngDimensions: `${pngW}x${pngH}`,
          pngBytes: pngBytes.length,
          viewportsChecked: VIEWPORTS.map((v) => v.name),
          screenshotsDir: ARTIFACT_DIR,
        },
        null,
        2,
      ),
    );
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
