#!/usr/bin/env node
/**
 * Phase 3 Visual QA & Functional Verification Script
 * Verifies:
 *  - Phase 2 hold acceleration, single undo, blur/cancel stop, no double buy
 *  - ₹15 micro-purchase magnifier & subpixel visibility
 *  - Mixed-category 40x25 blocks, category highlight, pointer + keyboard inspection
 *  - Dynamic purchasing power comparisons & last-purchase equivalents
 *  - Desktop Basket tab + refunds with active shop filters
 *  - 50% & 100% major milestone celebrations (non-blocking at exact zero)
 *  - Sound toggle persistence (aria-pressed + spend.sound.v1)
 *  - Finish confirmation modal & frozen /results/ snapshot
 *  - Mobile compact wealth panel (expand/Escape) & persistent bottom basket bar + sheet
 *  - Blocked-storage in-memory fallback
 *  - Zero horizontal overflow & zero idle rAF loops
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const webRoot = path.resolve(import.meta.dirname, "..");
const outDir = path.join(webRoot, "out");
const shotDir = path.resolve(
  "/Users/basavachethan/.gemini/antigravity/brain/ad4a3ace-e84e-4614-89d3-4ac4d001d053/phase3-shots",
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

  // ── 1. Desktop 1440×900: ₹15 micro-purchase + magnifier + sound toggle ──
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("https://spend.local/spend/", { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await checkNoOverflow(page, "1440x900 initial");

  // Sound toggle defaults to OFF, toggles to ON and persists
  const soundBtn = page.locator("button.sound-toggle-btn");
  assert.equal(await soundBtn.getAttribute("aria-pressed"), "false");
  await soundBtn.click();
  assert.equal(await soundBtn.getAttribute("aria-pressed"), "true");
  assert.equal(
    await page.evaluate(() => localStorage.getItem("spend.sound.v1")),
    "1",
  );
  // Toggle back off for clean quiet tests
  await soundBtn.click();
  assert.equal(await soundBtn.getAttribute("aria-pressed"), "false");

  // Single click ₹15 Cutting chai (verifies no double buy + micro-magnifier + 1st milestone)
  const chaiPlus = page.getByRole("button", { name: "Buy one Cutting chai" });
  const chaiQty = page.getByLabel("Cutting chai quantity in basket");
  await chaiPlus.click();
  await page.waitForTimeout(480);
  assert.equal(await chaiQty.textContent(), "1");
  assert.ok(await page.locator(".micro-callout").isVisible());
  const microText = await page.locator(".micro-callout").textContent();
  assert.ok(
    microText?.includes("0.000015%"),
    `Expected 0.000015% in micro magnifier, got: ${microText}`,
  );
  assert.ok(
    (await page.locator(".wealth-percent").textContent())?.includes("<0.01%"),
  );
  assert.ok(
    (await page.locator(".milestone-card").textContent())?.includes(
      "That was easy.",
    ),
  );
  await page.screenshot({
    path: path.join(shotDir, "phase3-micro-chai-1440x900.png"),
  });

  // Dismiss milestone
  await page.getByLabel("Dismiss milestone notification").click();
  await page.waitForTimeout(250);

  // ── 2. Hold cancellation on window blur + single undo ──
  const box = await chaiPlus.boundingBox();
  assert.ok(box);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1100);
  // Trigger window blur mid-hold — must immediately stop acceleration & commit!
  await page.evaluate(() => window.dispatchEvent(new Event("blur")));
  await page.waitForTimeout(150);
  const qtyAfterBlur = Number(
    (await chaiQty.textContent()).replace(/,/g, ""),
  );
  await page.waitForTimeout(450);
  const qtyLater = Number((await chaiQty.textContent()).replace(/,/g, ""));
  await page.mouse.up();
  assert.equal(
    qtyLater,
    qtyAfterBlur,
    `Hold must stop immediately on window blur (${qtyAfterBlur} vs ${qtyLater})`,
  );
  assert.ok(
    qtyAfterBlur >= 3,
    `Expected hold acceleration before blur >= 3, got ${qtyAfterBlur}`,
  );

  // Single Undo restores back to 1
  await page.getByRole("button", { name: /^Undo/ }).first().click();
  await page.waitForTimeout(150);
  assert.equal(await chaiQty.textContent(), "1");

  // ── 3. Mixed blocks + 50% major celebration + category highlight + keyboard grid ──
  await page.getByLabel("Sort products").selectOption("desc");
  await page.waitForTimeout(120);
  await page
    .getByRole("button", { name: "Buy one Automobile factory" })
    .click();
  await page.getByRole("button", { name: "Buy one Shopping mall" }).click();
  await page.waitForTimeout(550);

  // Check 50% major milestone celebration (₹3,900 cr + ₹3,250 cr = ₹7,150 cr)
  const milestoneText = await page.locator(".milestone-card").textContent();
  console.log("50% Milestone banner:", milestoneText?.trim());
  assert.ok(
    milestoneText?.includes("Halfway broke."),
    `Expected 50% Halfway broke milestone, got: ${milestoneText}`,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(150);
  await page.screenshot({
    path: path.join(shotDir, "phase3-milestone-50-1440x900.png"),
  });

  // Now also buy 1 Regional airport (₹1,405 cr -> crosses 75% milestone + adds Infrastructure slices)
  await page.getByRole("button", { name: "Buy one Regional airport" }).click();
  await page.waitForTimeout(550);

  // Check Purchasing Power Comparisons show remaining & last-purchase equivalents
  const scaleText = await page.locator(".scale-panel").textContent();
  assert.ok(
    scaleText?.includes("1 Regional airport equals"),
    `Expected last-purchase equivalent for Regional airport, got: ${scaleText}`,
  );
  assert.ok(
    scaleText?.includes("Theoretical count ignoring item quantity limits"),
  );

  // Check Block #1 inspector shows mixed slices (Everyday + Real estate / Businesses / Infrastructure)
  const inspectorText = await page.locator(".grid-inspector").textContent();
  console.log("Block #1 inspector:", inspectorText?.trim());
  assert.ok(
    inspectorText?.includes("Everyday") && inspectorText?.includes("₹15"),
    `Expected Everyday ₹15 slice in Block #1, got: ${inspectorText}`,
  );

  // Keyboard arrow navigation on canvas moves from Block #1 -> Block #2
  const canvas = page.locator(".grid-canvas-wrap canvas");
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(100);
  assert.ok(
    (await page.locator(".grid-inspector").textContent())?.includes("Block #2"),
    "ArrowRight on canvas must inspect Block #2",
  );
  await page.keyboard.press("Escape");

  // Click category row button to highlight Infrastructure
  await page.locator(".cat-row-btn", { hasText: "Infrastructure" }).click();
  await page.waitForTimeout(150);
  assert.ok(
    (await page.locator(".grid-highlight-bar").textContent())?.includes(
      "Infrastructure",
    ),
  );

  // Clear highlight and dismiss milestone
  await page.getByRole("button", { name: "Show all" }).click();
  await page.getByLabel("Dismiss milestone notification").click();
  await page.waitForTimeout(200);

  // Also capture 1280x800 desktop sidebar proportions
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "1280x800 with mixed grid");
  await page.screenshot({
    path: path.join(shotDir, "phase3-desktop-1280x800.png"),
  });

  // ── 4. Desktop Basket tab + refund while category filter is active ──
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator(".cat-pill", { hasText: "Everyday" }).click();
  await page.waitForTimeout(120);
  assert.equal(await page.locator(".product").count(), 12);

  await page.getByRole("tab", { name: /^Basket/ }).click();
  await page.waitForTimeout(150);
  assert.ok(await page.locator(".basket-panel").isVisible());
  assert.equal(await page.locator(".basket-row").count(), 4);

  await page.screenshot({
    path: path.join(shotDir, "phase3-desktop-basket-1440x900.png"),
  });

  // Refund 1 Regional airport directly from Basket while Everyday filter is active!
  await page
    .getByRole("button", { name: "Refund one Regional airport" })
    .click();
  await page.waitForTimeout(480);
  assert.equal(await page.locator(".basket-row").count(), 3);
  assert.equal(
    await page.locator(".product").count(),
    12,
    "Refunding from basket must preserve active shop category filter",
  );

  // Switch back to Wealth grid tab & clear filters
  await page.getByRole("tab", { name: "Wealth grid" }).click();
  await page.getByRole("button", { name: "Clear filters" }).click();
  await page.waitForTimeout(120);

  // ── 5. Tablet & Mobile dedicated views (1024, 768, 390, 360, 320) ──
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "1024x768");
  await page.screenshot({
    path: path.join(shotDir, "phase3-tablet-1024x768.png"),
  });

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "768x1024");
  assert.ok(await page.locator(".mobile-basket-bar").isVisible());
  await page.screenshot({
    path: path.join(shotDir, "phase3-tablet-768x1024.png"),
  });

  // Mobile 390×844 collapsed + bottom bar
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "390x844 collapsed");
  await page.screenshot({
    path: path.join(shotDir, "phase3-mobile-390x844.png"),
  });

  // Expand top mobile Wealth Grid & capture
  const gridToggle = page.locator("button.wealth-mobile-toggle");
  await gridToggle.click();
  await page.waitForTimeout(200);
  assert.equal(await gridToggle.getAttribute("aria-expanded"), "true");
  await page.screenshot({
    path: path.join(shotDir, "phase3-mobile-grid-open-390x844.png"),
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
  assert.equal(await gridToggle.getAttribute("aria-expanded"), "false");

  // Open Mobile Basket Bottom Sheet & capture
  const basketTrigger = page.locator("button.mobile-basket-trigger");
  await basketTrigger.click();
  await page.waitForTimeout(360);
  const sheet = page.locator("#mobile-basket-sheet");
  assert.ok(await sheet.isVisible());
  await page.screenshot({
    path: path.join(shotDir, "phase3-mobile-basket-sheet-390x844.png"),
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(350);
  assert.equal(await sheet.count(), 0);

  // Mobile 360×740 & 320×680
  await page.setViewportSize({ width: 360, height: 740 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "360x740");
  await page.screenshot({
    path: path.join(shotDir, "phase3-mobile-360x740.png"),
  });

  await page.setViewportSize({ width: 320, height: 680 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "320x680");
  await page.screenshot({
    path: path.join(shotDir, "phase3-mobile-320x680.png"),
  });

  // ── 6. Replay Exact-Zero Witness #1 in browser + 100% Celebration + Finish ──
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Reset" }).first().click();
  await page.getByRole("button", { name: "Reset basket" }).click();
  await page.waitForTimeout(150);

  // Witness #1: automobile-factory:1, luxury-penthouse:1, farmhouse:2, shopping-mall:1, regional-airport:1, software-company:1
  const witness1 = [
    ["Automobile factory", 1],
    ["Luxury penthouse", 1],
    ["Farmhouse", 2],
    ["Shopping mall", 1],
    ["Regional airport", 1],
    ["Software company", 1],
  ];
  for (const [name, count] of witness1) {
    const btn = page.getByRole("button", { name: `Buy one ${name}` });
    for (let i = 0; i < count; i++) {
      await btn.click();
    }
  }
  await page.waitForTimeout(550);

  assert.equal(
    (await page.locator(".wealth-balance").textContent())?.trim(),
    "₹0",
    "Exact-zero witness must reach ₹0",
  );
  assert.ok(
    (await page.locator(".wealth-percent").textContent())?.includes(
      "100% spent",
    ),
  );
  const zeroBanner = await page.locator(".milestone-card").textContent();
  assert.ok(
    zeroBanner?.includes("Perfectly broke."),
    `Expected Perfectly broke banner, got: ${zeroBanner}`,
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(120);
  await page.screenshot({
    path: path.join(shotDir, "phase3-exact-zero-1440x900.png"),
  });

  // Verify 100% completion does NOT block Undo or editing
  await page.getByRole("button", { name: /^Undo/ }).first().click();
  await page.waitForTimeout(460);
  assert.notEqual(
    (await page.locator(".wealth-balance").textContent())?.trim(),
    "₹0",
    "Undo must still work after reaching exact zero",
  );
  // Re-buy Software company to reach exact zero again
  await page.getByRole("button", { name: "Buy one Software company" }).click();
  await page.waitForTimeout(480);
  assert.equal(
    (await page.locator(".wealth-balance").textContent())?.trim(),
    "₹0",
  );

  // Open Finish confirmation modal -> capture -> confirm -> verify frozen /results/
  await page.getByRole("button", { name: "Finish & see report" }).click();
  await page.waitForTimeout(150);
  await page.screenshot({
    path: path.join(shotDir, "phase3-finish-modal-1440x900.png"),
  });
  await page.getByRole("button", { name: "Finish & view report" }).click();
  await page.waitForURL("**/results/**");
  await page.waitForTimeout(200);
  const resultsText = await page.locator(".results-card").textContent();
  assert.ok(
    resultsText?.includes("Perfectly Broke") && resultsText?.includes("100%"),
    `Expected frozen Perfectly Broke snapshot on /results/, got: ${resultsText}`,
  );

  // ── 7. Idle rAF audit on /spend (must be 0 once settled) ──
  await page.goto("https://spend.local/spend/", { waitUntil: "load" });
  await page.waitForTimeout(600);
  const idleRafs = await page.evaluate(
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
  console.log("Idle rAF calls over 600ms:", idleRafs);
  assert.equal(idleRafs, 0, `Expected 0 idle rAF calls, got ${idleRafs}`);

  // ── 8. Blocked-storage fallback in fresh context ──
  const blockedContext = await browser.newContext({ deviceScaleFactor: 2 });
  await blockedContext.addInitScript(() => {
    const fail = () => {
      throw new DOMException("Storage blocked", "SecurityError");
    };
    Storage.prototype.getItem = fail;
    Storage.prototype.setItem = fail;
    Storage.prototype.removeItem = fail;
  });
  const blockedPage = await blockedContext.newPage();
  await attachStaticRoute(blockedPage);
  await blockedPage.setViewportSize({ width: 1280, height: 800 });
  await blockedPage.goto("https://spend.local/spend/", {
    waitUntil: "load",
  });
  await blockedPage.locator(".storage-notice").waitFor({ state: "visible", timeout: 8000 });
  assert.ok(
    await blockedPage.locator(".storage-notice").isVisible(),
    "Blocked storage must show in-memory fallback notice",
  );
  await blockedPage.getByRole("button", { name: "Buy one Cutting chai" }).click();
  await blockedPage.waitForTimeout(450);
  await blockedPage.getByRole("button", { name: "Finish & see report" }).click();
  await blockedPage.getByRole("button", { name: "Finish & view report" }).click();
  await blockedPage.waitForURL("**/results/**");
  await blockedPage.waitForTimeout(200);
  const blockedResults = await blockedPage
    .locator(".results-card")
    .textContent();
  assert.ok(
    blockedResults?.includes("₹15"),
    `In-memory frozen snapshot should survive navigation to /results/ when storage is blocked: ${blockedResults}`,
  );
  await blockedContext.close();

  assert.equal(
    consoleErrors.length,
    0,
    `Console errors: ${consoleErrors.join("; ")}`,
  );
  assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join("; ")}`);

  console.log("\nALL PHASE 3 PLAYWRIGHT QA CHECKS PASSED!");
} finally {
  await browser.close();
}
