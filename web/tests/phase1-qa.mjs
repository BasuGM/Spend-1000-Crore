#!/usr/bin/env node
/**
 * Phase 1 Visual QA & Functional Verification Script
 * Serves the static export (web/out/) directly to Chromium, checks fonts,
 * layout invariants, live transactions (chai, diamond necklace, airport, undo),
 * persistence, idle rAF behavior, and captures all 6 required viewports.
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const webRoot = path.resolve(import.meta.dirname, "..");
const outDir = path.join(webRoot, "out");
const shotDir = path.resolve(
  "/Users/basavachethan/.gemini/antigravity/brain/ad4a3ace-e84e-4614-89d3-4ac4d001d053/phase1-shots",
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
  const cacheDir = path.join(process.env.HOME || "", "Library/Caches/ms-playwright");
  if (!fs.existsSync(cacheDir)) return undefined;
  const dirs = fs
    .readdirSync(cacheDir)
    .filter((d) => d.startsWith("chromium-"))
    .sort()
    .reverse();
  for (const d of dirs) {
    const candidates = [
      path.join(cacheDir, d, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing"),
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

const VIEWPORTS = [
  { name: "1440x900", width: 1440, height: 900 },
  { name: "1280x800", width: 1280, height: 800 },
  { name: "768x1024", width: 768, height: 1024 },
  { name: "390x844", width: 390, height: 844 },
  { name: "375x667", width: 375, height: 667 },
  { name: "320x680", width: 320, height: 680 },
];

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
  page.on("pageerror", (err) => pageErrors.push(String(err)));

  await page.route("https://spend.local/**", (route) => {
    const u = new URL(route.request().url());
    const file = resolveStaticFile(u.pathname);
    if (!file) {
      return route.fulfill({ status: 404, body: "Not found" });
    }
    const ext = path.extname(file);
    return route.fulfill({
      status: 200,
      contentType: MIME[ext] || "application/octet-stream",
      body: fs.readFileSync(file),
    });
  });

  // ── 1. Homepage Checks across all 6 viewports ──
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("https://spend.local/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const fontReport = await page.evaluate(() => {
    const loaded = Array.from(document.fonts)
      .filter((f) => f.status === "loaded")
      .map((f) => `${f.family} (${f.unicodeRange || "latin"})`);
    const h1 = document.querySelector("h1");
    const cta = document.querySelector(".hero-cta-row a.btn-primary");
    const body = document.querySelector(".spend");
    return {
      loaded,
      h1Font: h1 ? getComputedStyle(h1).fontFamily : "",
      h1Weight: h1 ? getComputedStyle(h1).fontWeight : "",
      h1Size: h1 ? getComputedStyle(h1).fontSize : "",
      bodyFont: body ? getComputedStyle(body).fontFamily : "",
      bodyWeight: body ? getComputedStyle(body).fontWeight : "",
      ctaWeight: cta ? getComputedStyle(cta).fontWeight : "",
    };
  });
  console.log("Font verification:", JSON.stringify(fontReport));
  assert(fontReport.loaded.length >= 2, `Expected >=2 Inter font subsets loaded, got ${fontReport.loaded.length}`);
  assert(fontReport.h1Font.includes("Inter"), `Expected Inter on h1, got ${fontReport.h1Font}`);
  assert.equal(fontReport.h1Weight, "500");
  assert.equal(fontReport.bodyWeight, "400");
  assert.equal(fontReport.ctaWeight, "600");

  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(250);
    const metrics = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      const brokenImgs = imgs
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.src);
      const cta = document.querySelector(".hero-cta-row a.btn-primary");
      const ctaRect = cta ? cta.getBoundingClientRect() : null;
      const smallBtns = Array.from(
        document.querySelectorAll("button, a.btn-primary, a.btn-secondary"),
      )
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.height < 43.5;
        })
        .map((el) => `${el.textContent?.trim()}:${el.getBoundingClientRect().height}`);
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        brokenImgs,
        ctaBottom: ctaRect ? Math.round(ctaRect.bottom) : null,
        smallBtns,
      };
    });
    assert(
      metrics.scrollWidth <= metrics.innerWidth,
      `Home overflow at ${vp.name}: scrollWidth=${metrics.scrollWidth} > ${metrics.innerWidth}`,
    );
    assert.deepEqual(metrics.brokenImgs, [], `Broken images on home at ${vp.name}`);
    assert.deepEqual(metrics.smallBtns, [], `Buttons < 44px on home at ${vp.name}`);
    if (vp.name === "375x667") {
      console.log(`Home 375x667 CTA bottom: ${metrics.ctaBottom}px (viewport height 667px)`);
      assert(
        metrics.ctaBottom !== null && metrics.ctaBottom <= 667,
        `CTA below fold at 375x667: bottom=${metrics.ctaBottom}`,
      );
    }
    await page.screenshot({
      path: path.join(shotDir, `home-${vp.name}.png`),
      fullPage: vp.width >= 1280 ? false : true,
    });
  }
  console.log("Homepage 6-viewport audit passed");

  // ── 2. Shop (/spend/) Functional & Visual Audit ──
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("https://spend.local/spend/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(200);

  // Buy 1 Cutting chai (₹15)
  await page.getByRole("button", { name: "Buy one Cutting chai" }).click();
  await page.waitForTimeout(550);
  const afterChai = await page.evaluate(() => ({
    balance: document.querySelector(".wealth-balance")?.textContent?.trim(),
    percent: document.querySelector(".wealth-percent")?.textContent?.trim(),
    delta: document.querySelector(".delta-pill")?.textContent?.trim(),
    micro: document.querySelector(".micro-callout")?.textContent?.trim(),
    inspector: document.querySelector(".grid-inspector")?.textContent?.trim(),
  }));
  console.log("After ₹15 chai:", JSON.stringify(afterChai));
  assert.equal(afterChai.balance, "₹99,99,99,99,985");
  assert.equal(afterChai.percent, "<0.01% spent");
  assert.equal(afterChai.delta, "−₹15");
  assert(afterChai.micro?.includes("0.000015%"), `Missing subpixel callout: ${afterChai.micro}`);

  // Buy 1 Diamond necklace (₹90,000) -> check mixed cell #1
  await page.getByRole("button", { name: "Buy one Diamond necklace" }).click();
  await page.waitForTimeout(550);
  const afterMixed = await page.evaluate(() => ({
    balance: document.querySelector(".wealth-balance")?.textContent?.trim(),
    inspector: document.querySelector(".grid-inspector")?.textContent?.trim(),
  }));
  console.log("After chai + necklace:", JSON.stringify(afterMixed));
  assert.equal(afterMixed.balance, "₹99,99,99,09,985");
  assert(
    afterMixed.inspector?.includes("Everyday ₹15") &&
      afterMixed.inspector?.includes("Luxury ₹90,000"),
    `Expected mixed Block #1 slices, got: ${afterMixed.inspector}`,
  );

  // Buy 1 Regional airport (₹1,405 crore) -> 140.5 blocks
  await page.getByRole("button", { name: "Buy one Regional airport" }).click();
  await page.waitForTimeout(600);
  const afterAirport = await page.evaluate(() => ({
    balance: document.querySelector(".wealth-balance")?.textContent?.trim(),
    percent: document.querySelector(".wealth-percent")?.textContent?.trim(),
    delta: document.querySelector(".delta-pill")?.textContent?.trim(),
    scale: document.querySelector(".grid-scale")?.textContent?.trim(),
  }));
  console.log("After airport:", JSON.stringify(afterAirport));
  assert.equal(afterAirport.balance, "₹85,94,99,09,985");
  assert.equal(afterAirport.percent, "14.05% spent");
  assert.equal(afterAirport.delta, "−₹14,05,00,00,000");

  // Capture /spend screenshots across all 6 viewports in active spent state
  for (const vp of VIEWPORTS) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(250);

    // On mobile/tablet (<=980px), capture collapsed AND expanded on 390x844
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    assert(!overflow, `Spend overflow at ${vp.name}`);

    await page.screenshot({
      path: path.join(shotDir, `spend-${vp.name}.png`),
      fullPage: vp.width >= 1280 ? false : true,
    });

    if (vp.name === "390x844") {
      await page.getByRole("button", { name: "Show wealth grid" }).click();
      await page.waitForTimeout(250);
      await page.screenshot({
        path: path.join(shotDir, `spend-390x844-expanded.png`),
        fullPage: false,
      });
      await page.getByRole("button", { name: "Hide wealth grid" }).click();
      await page.waitForTimeout(150);
    }
  }

  // Test reload persistence & conditional Resume CTA on /
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(250);
  const afterReloadBalance = await page
    .locator(".wealth-balance")
    .textContent();
  assert.equal(afterReloadBalance?.trim(), "₹85,94,99,09,985");

  await page.goto("https://spend.local/", { waitUntil: "networkidle" });
  await page.waitForTimeout(200);
  const hasResume = await page
    .getByRole("link", { name: /Resume spending/i })
    .isVisible();
  assert(hasResume, "Expected conditional Resume spending CTA on homepage");

  // Go back to /spend/, test Undo back to fresh state
  await page.goto("https://spend.local/spend/", { waitUntil: "networkidle" });
  await page.waitForTimeout(200);
  // Perform a fresh buy + undo cycle
  await page.getByRole("button", { name: "Buy one Cutting chai" }).click();
  await page.waitForTimeout(450);
  assert.equal(
    (await page.locator(".wealth-balance").textContent())?.trim(),
    "₹85,94,99,09,970",
  );
  await page.getByRole("button", { name: "Undo last purchase" }).click();
  await page.waitForTimeout(450);
  assert.equal(
    (await page.locator(".wealth-balance").textContent())?.trim(),
    "₹85,94,99,09,985",
  );

  // Verify idle page stops requesting animation frames
  const idleRafs = await page.evaluate(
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
  console.log("Idle rAF calls over 600ms:", idleRafs);
  assert(idleRafs === 0, `Expected 0 idle rAF calls, got ${idleRafs}`);

  assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join("; ")}`);
  assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join("; ")}`);

  console.log("ALL Phase 1 Playwright functional & 6-viewport checks PASSED!");
} finally {
  await browser.close();
}
