#!/usr/bin/env node
/**
 * Phase 4 Visual QA & Functional Verification Script
 * Verifies:
 *  - Homepage across all 8 viewports (1440, 1280, 1024, 768, 390, 375, 360, 320)
 *  - Hero typography, 375x667 above-the-fold CTA, Resume detection (non-destructive)
 *  - All 4 interactive wealth comparison tabs (Currency, Time, Income, Purchasing power)
 *    with keyboard Arrow navigation and zero basket mutation
 *  - Asymmetrical 2+3 desktop category tiles + deep-link into /spend/?category=<slug>
 *  - Closing trolley CTA + warm cream footer + Pricing Methodology Drawer (focus trap + Escape)
 *  - Footer sound toggle & confirmed Reset
 *  - Outstanding Phase 3 checks: 90% celebration, prefers-reduced-motion, corrupted LocalStorage
 *  - Zero horizontal overflow, zero idle rAF loops, zero console/page errors
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const webRoot = path.resolve(import.meta.dirname, "..");
const outDir = path.join(webRoot, "out");
const shotDir = path.resolve(
  "/Users/basavachethan/.gemini/antigravity/brain/ad4a3ace-e84e-4614-89d3-4ac4d001d053/phase4-shots",
);
fs.mkdirSync(shotDir, { recursive: true });

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function findChromium() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const cacheDir = path.join(
    process.env.HOME || "",
    "Library/Caches/ms-playwright",
  );
  if (!fs.existsSync(cacheDir)) return undefined;
  const dirs = fs
    .readdirSync(cacheDir)
    .filter((d) => d.startsWith("chromium-"))
    .sort()
    .reverse();
  for (const d of dirs) {
    const candidates = [
      path.join(
        cacheDir,
        d,
        "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
      ),
      path.join(cacheDir, d, "chrome-mac/Chromium.app/Contents/MacOS/Chromium"),
    ];
    for (const c of candidates) {
      if (fs.existsSync(c)) return c;
    }
  }
  return undefined;
}

function resolveStaticFile(urlPathname) {
  let rel = decodeURIComponent(urlPathname).replace(/^\/+/, "");
  if (!rel || rel.endsWith("/")) rel = path.join(rel, "index.html");
  let full = path.join(outDir, rel);
  if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
    full = path.join(full, "index.html");
  }
  if (!fs.existsSync(full)) {
    const withIndex = path.join(outDir, rel, "index.html");
    if (fs.existsSync(withIndex)) full = withIndex;
  }
  return fs.existsSync(full) && fs.statSync(full).isFile() ? full : null;
}

async function attachStaticRoute(page) {
  await page.route("https://spend.local/**", async (route) => {
    const url = new URL(route.request().url());
    const filePath = resolveStaticFile(url.pathname);
    if (!filePath) {
      await route.fulfill({ status: 404, body: "Not found" });
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    await route.fulfill({
      status: 200,
      contentType: MIME[ext] || "application/octet-stream",
      body: fs.readFileSync(filePath),
    });
  });
}

async function checkNoOverflow(page, label) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  assert.ok(
    scrollWidth <= clientWidth + 1,
    `Horizontal overflow on ${label}: scrollWidth=${scrollWidth} > clientWidth=${clientWidth}`,
  );
}

const execPath = findChromium();
console.log("Using Chromium:", execPath || "(Playwright default)");

const browser = await chromium.launch({ executablePath: execPath });
const consoleErrors = [];
const pageErrors = [];

try {
  const context = await browser.newContext({ deviceScaleFactor: 2 });
  const page = await context.newPage();

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => {
    pageErrors.push(String(err));
  });

  await attachStaticRoute(page);

  // ── 1. Desktop 1440×900: Hero, Fonts, Full-Page, 4 Comparison States, Categories, Methodology ──
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("https://spend.local/", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700); // let 600ms hero entrance settle
  await checkNoOverflow(page, "home 1440x900");

  // Verify computed Inter font & hero H1 metrics
  const typeMetrics = await page.evaluate(() => {
    const h1 = document.querySelector("h1");
    const body = document.querySelector(".spend");
    const h1Style = h1 ? getComputedStyle(h1) : null;
    const bodyStyle = body ? getComputedStyle(body) : null;
    return {
      h1Font: h1Style?.fontFamily,
      h1Size: h1Style?.fontSize,
      h1Weight: h1Style?.fontWeight,
      bodyWeight: bodyStyle?.fontWeight,
    };
  });
  console.log("Typography metrics (1440px):", typeMetrics);
  assert.ok(typeMetrics.h1Font?.includes("Inter"));
  assert.equal(typeMetrics.h1Weight, "500");
  assert.equal(typeMetrics.bodyWeight, "400");

  // Capture desktop hero & full-page desktop
  await page.screenshot({
    path: path.join(shotDir, "home-hero-1440x900.png"),
  });
  await page.screenshot({
    path: path.join(shotDir, "home-full-1440x900.png"),
    fullPage: true,
  });

  // Check all 4 comparison modes with keyboard navigation & verify exact math + zero basket mutation
  const compareSection = page.locator("#how-it-works");
  await compareSection.scrollIntoViewIfNeeded();
  await page.waitForTimeout(200);

  // State 1: Currency (default)
  const currencyText = await page.locator(".compare-card").textContent();
  assert.ok(
    currencyText?.includes("20 crore") && currencyText?.includes("₹500 notes"),
    `Expected 20 crore ₹500 notes in Currency tab, got: ${currencyText}`,
  );
  await page.locator(".compare-card").screenshot({
    path: path.join(shotDir, "home-compare-currency.png"),
  });

  // Keyboard ArrowRight -> State 2: Time
  await page.getByRole("tab", { name: "Currency" }).focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(320);
  const timeText = await page.locator(".compare-card").textContent();
  assert.ok(
    timeText?.includes("1,00,000 days") && timeText?.includes("274"),
    `Expected 1,00,000 days (~274 years) at ₹10 lakh/day, got: ${timeText}`,
  );
  await page.locator(".compare-card").screenshot({
    path: path.join(shotDir, "home-compare-time.png"),
  });

  // Keyboard ArrowRight -> State 3: Income
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(320);
  const incomeText = await page.locator(".compare-card").textContent();
  assert.ok(
    incomeText?.includes("10,000 years") && incomeText?.includes("250"),
    `Expected 10,000 years / 250 careers in Income tab, got: ${incomeText}`,
  );
  await page.locator(".compare-card").screenshot({
    path: path.join(shotDir, "home-compare-income.png"),
  });

  // Keyboard ArrowRight -> State 4: Purchasing power
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(320);
  const powerText = await page.locator(".compare-card").textContent();
  assert.ok(
    powerText?.includes("6,66,66,66,666") &&
      powerText?.includes("Cutting chai") &&
      powerText?.includes("never changes your basket"),
    `Expected Cutting chai theoretical count in Purchasing power tab, got: ${powerText}`,
  );
  // Click Regional airport preset and verify preview never touches localStorage basket
  await page.locator(".preset-chip", { hasText: "Regional airport" }).click();
  await page.waitForTimeout(150);
  assert.ok(
    (await page.locator(".compare-card").textContent())?.includes("7×"),
    "Expected 7× Regional airport in Purchasing power preview",
  );
  assert.equal(
    await page.evaluate(() => localStorage.getItem("spend.inr.v1")),
    null,
    "Homepage comparison preview must never write or mutate the shopping basket",
  );
  await page.locator(".compare-card").screenshot({
    path: path.join(shotDir, "home-compare-power.png"),
  });

  // Category section: verify 2 + 3 desktop layout geometry & capture screenshot
  const tilesSection = page.locator("section", {
    has: page.locator("#categories-heading"),
  });
  await page.mouse.move(0, 0);
  await page.evaluate(() => {
    const h = document.getElementById("categories-heading");
    if (h) {
      const y = h.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo(0, Math.max(0, y));
    }
  });
  await page.waitForTimeout(250);
  const tileLayout = await page.evaluate(() => {
    const tiles = Array.from(document.querySelectorAll(".tiles .tile"));
    return tiles.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        cat: el.getAttribute("data-cat"),
        top: Math.round(r.top),
        width: Math.round(r.width),
      };
    });
  });
  console.log("Category tiles geometry (1440px):", tileLayout);
  assert.equal(tileLayout.length, 5, "Expected 5 category tiles");
  // First 2 share row 1 and are wider than row 2's 3 tiles
  assert.ok(Math.abs(tileLayout[0].top - tileLayout[1].top) <= 2);
  assert.ok(Math.abs(tileLayout[2].top - tileLayout[3].top) <= 2);
  assert.ok(Math.abs(tileLayout[3].top - tileLayout[4].top) <= 2);
  assert.ok(tileLayout[0].width > tileLayout[2].width * 1.3);
  await tilesSection.screenshot({
    path: path.join(shotDir, "home-categories-1440x900.png"),
  });

  // Pricing Methodology Drawer: open, capture, Escape focus restore
  const methBtn = page.getByRole("button", { name: "Pricing methodology" });
  await methBtn.scrollIntoViewIfNeeded();
  await methBtn.focus();
  await methBtn.click();
  await page.waitForTimeout(360);
  const methDialog = page.getByRole("dialog", { name: "Pricing methodology" });
  assert.ok(await methDialog.isVisible());
  await page.screenshot({
    path: path.join(shotDir, "home-methodology-1440x900.png"),
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(320);
  assert.equal(await methDialog.count(), 0);
  const restoredText = await page.evaluate(
    () => document.activeElement?.textContent,
  );
  assert.equal(
    restoredText?.trim(),
    "Pricing methodology",
    "Focus must restore to Pricing methodology trigger on Escape",
  );

  // Footer Sound toggle works on homepage
  const footerSound = page.getByRole("button", { name: /^Sound:/ });
  assert.equal(await footerSound.getAttribute("aria-pressed"), "false");
  await footerSound.click();
  assert.equal(await footerSound.getAttribute("aria-pressed"), "true");
  await footerSound.click();
  assert.equal(await footerSound.getAttribute("aria-pressed"), "false");

  // Idle rAF audit on /
  const homeIdleRafs = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let count = 0;
        const orig = window.requestAnimationFrame;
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
  console.log("Homepage idle rAF calls over 600ms:", homeIdleRafs);
  assert.equal(homeIdleRafs, 0, `Expected 0 idle rAF calls, got ${homeIdleRafs}`);

  // ── 2. Check all remaining 7 required viewports (1280, 1024, 768, 390, 375, 360, 320) ──
  const viewports = [
    [1280, 800, "home-1280x800.png"],
    [1024, 768, "home-1024x768.png"],
    [768, 1024, "home-768x1024.png"],
    [390, 844, "home-hero-390x844.png"],
    [375, 667, "home-hero-375x667.png"],
    [360, 740, "home-hero-360x740.png"],
    [320, 680, "home-hero-320x680.png"],
  ];

  for (const [width, height, filename] of viewports) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);
    await checkNoOverflow(page, `home ${width}x${height}`);
    await page.screenshot({ path: path.join(shotDir, filename) });

    if (width === 375 && height === 667) {
      const ctaBox = await page
        .locator(".hero-cta-row a.btn-primary")
        .boundingBox();
      assert.ok(ctaBox, "Primary CTA must exist at 375x667");
      console.log("375x667 Primary CTA bottom:", Math.round(ctaBox.y + ctaBox.height));
      assert.ok(
        ctaBox.y + ctaBox.height <= 667,
        `Primary CTA bottom (${ctaBox.y + ctaBox.height}) exceeds 667px fold!`,
      );
    }

    if (width === 390 && height === 844) {
      await page.screenshot({
        path: path.join(shotDir, "home-full-390x844.png"),
        fullPage: true,
      });
    }
  }

  // ── 3. Verify deep-link from Category tile -> /spend/?category=real-estate ──
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator('a.tile-link[data-cat="real-estate"]').click();
  await page.waitForURL("**/spend/?category=real-estate");
  await page.waitForTimeout(200);
  assert.equal(await page.locator(".product").count(), 12);

  // ── 4. Confirm Phase 3 outstanding checks: 90% celebration + Resume + Reset + Reduced motion + Corrupted LS ──
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.getByLabel("Sort products").selectOption("desc");
  await page.waitForTimeout(120);
  await page
    .getByRole("button", { name: "Buy one Automobile factory" })
    .click(); // 3,900 cr
  await page.getByRole("button", { name: "Buy one Shopping mall" }).click(); // 7,150 cr (50%)
  await page.getByRole("button", { name: "Buy one Regional airport" }).click(); // 8,555 cr (75%)
  await page.waitForTimeout(150);
  await page.getByRole("button", { name: "Buy one Software company" }).click(); // 9,555 cr -> 90% major!
  await page.waitForTimeout(450);
  const ninetyBanner = await page.locator(".milestone-card").textContent();
  console.log("90% Celebration banner:", ninetyBanner?.trim());
  assert.ok(
    ninetyBanner?.includes("The final stretch.") &&
      ninetyBanner?.includes("90% spent"),
    `Expected 90% celebration banner, got: ${ninetyBanner}`,
  );

  // Navigate back to / -> must detect saved session & show Resume WITHOUT clearing it!
  await page.locator("a.brand-link").click();
  await page.waitForURL("https://spend.local/");
  await page.waitForTimeout(250);
  assert.ok(
    await page
      .locator(".hero-cta-row")
      .getByRole("link", { name: "Resume spending" })
      .isVisible(),
    "Homepage must show Resume spending when a saved session exists",
  );
  // Reset saved session from homepage footer with confirmation
  const footerReset = page.getByRole("button", { name: "Reset saved session" });
  assert.equal(await footerReset.isDisabled(), false);
  await footerReset.click();
  await page.getByRole("button", { name: "Reset session" }).click();
  await page.waitForTimeout(150);
  assert.ok(
    await page
      .locator(".hero-cta-row")
      .getByRole("link", { name: "Start spending" })
      .isVisible(),
    "Homepage should revert to Start spending after confirmed reset",
  );

  // Test corrupted LocalStorage recovery + prefers-reduced-motion: reduce
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.evaluate(() => {
    localStorage.setItem("spend.inr.v1", "{corrupt-json!!!");
  });
  await page.goto("https://spend.local/spend/", { waitUntil: "load" });
  await page.waitForTimeout(200);
  assert.equal(
    (await page.locator(".wealth-balance").textContent())?.trim(),
    "₹1,00,00,00,00,000",
    "Corrupted LocalStorage must recover cleanly to ₹1,00,00,00,00,000",
  );
  // Under reduced motion, buying immediately snaps balance without rAF tween & renders 0 confetti dots
  await page.getByRole("button", { name: "Buy one Automobile factory" }).click();
  await page.getByRole("button", { name: "Buy one Shopping mall" }).click();
  await page.waitForTimeout(80);
  assert.equal(
    (await page.locator(".wealth-balance").textContent())?.trim(),
    "₹28,50,00,00,000",
    "Balance must update immediately under prefers-reduced-motion",
  );
  assert.equal(
    await page.locator(".milestone-confetti").count(),
    0,
    "Decorative confetti must be suppressed under prefers-reduced-motion",
  );

  assert.equal(
    consoleErrors.length,
    0,
    `Console errors: ${consoleErrors.join("; ")}`,
  );
  assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join("; ")}`);

  console.log("\nALL PHASE 4 PLAYWRIGHT QA CHECKS PASSED!");
} finally {
  await browser.close();
}
