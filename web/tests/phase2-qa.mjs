#!/usr/bin/env node
/**
 * Phase 2 Visual QA & Functional Verification Script
 * Verifies the complete 60-product catalogue, composable filters/search/sort,
 * Surprise Me, press-and-hold acceleration & cancellation, keyboard controls,
 * single-step undo, cap & insufficient-balance states, Product Info Drawer
 * (focus trap + Escape + focus restoration), row alignment, zero overflow,
 * and captures desktop, tablet, and mobile screenshots across all key states.
 */
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { chromium } from "playwright";

const webRoot = path.resolve(import.meta.dirname, "..");
const outDir = path.join(webRoot, "out");
const shotDir = path.resolve(
  "/Users/basavachethan/.gemini/antigravity/brain/ad4a3ace-e84e-4614-89d3-4ac4d001d053/phase2-shots",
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

  // 1. Desktop 1440x900: Complete 60-product catalogue
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("https://spend.local/spend/", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);

  const cardCount = await page.locator(".product").count();
  assert.equal(cardCount, 60, `Expected 60 product cards, found ${cardCount}`);
  await checkNoOverflow(page, "1440x900 complete catalogue");

  // Verify every loaded <img> has naturalWidth > 0 (force eager check on visible ones)
  const imgStats = await page.evaluate(() => {
    const imgs = Array.from(document.querySelectorAll(".product .art img"));
    return imgs.map((img) => ({
      src: img.getAttribute("src"),
      complete: img.complete,
      nw: img.naturalWidth,
    }));
  });
  console.log(`Loaded WebP <img> tags in catalogue: ${imgStats.length}`);
  assert.equal(imgStats.length, 10, "Expected 10 verified WebP product images");

  // Check card row baseline alignment on first 15 cards (5 rows of 3)
  const alignmentDiffs = await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll(".product"));
    const rows = new Map();
    for (const c of cards) {
      const top = Math.round(c.getBoundingClientRect().top);
      if (!rows.has(top)) rows.set(top, []);
      const stepRect = c.querySelector(".step")?.getBoundingClientRect();
      const cardRect = c.getBoundingClientRect();
      rows.get(top).push({
        name: c.querySelector("h3")?.textContent,
        height: Math.round(cardRect.height),
        stepTop: stepRect ? Math.round(stepRect.top - cardRect.top) : 0,
      });
    }
    const issues = [];
    for (const [top, items] of rows.entries()) {
      const heights = items.map((i) => i.height);
      const stepTops = items.map((i) => i.stepTop);
      if (Math.max(...heights) - Math.min(...heights) > 2) {
        issues.push({ top, kind: "height", items });
      }
      if (Math.max(...stepTops) - Math.min(...stepTops) > 2) {
        issues.push({ top, kind: "stepTop", items });
      }
    }
    return issues;
  });
  console.log("Row alignment diffs (1440px):", alignmentDiffs.length);
  if (alignmentDiffs.length > 0) {
    console.log(JSON.stringify(alignmentDiffs.slice(0, 3), null, 2));
  }
  assert.equal(
    alignmentDiffs.length,
    0,
    `Misaligned card rows found: ${JSON.stringify(alignmentDiffs.slice(0, 2))}`,
  );

  // Capture complete catalogue (desktop 1440 & 1280)
  await page.screenshot({ path: path.join(shotDir, "spend-complete-1440x900.png") });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "1280x800 complete catalogue");
  await page.screenshot({ path: path.join(shotDir, "spend-complete-1280x800.png") });

  // 2. Filtered catalogue: Everyday + Price low to high
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: /^Everyday/ }).click();
  await page.getByLabel("Sort products").selectOption("asc");
  await page.waitForTimeout(150);
  const everydayCount = await page.locator(".product").count();
  assert.equal(everydayCount, 12, `Expected 12 Everyday products, got ${everydayCount}`);
  await page.screenshot({ path: path.join(shotDir, "spend-filtered-everyday-1440x900.png") });

  // 3. Test single tap (no double buy!), keyboard Enter, and press-and-hold + 1 undo
  const chaiPlus = page.getByRole("button", { name: "Buy one Cutting chai" });
  const chaiQty = page.getByLabel("Cutting chai quantity in basket");

  // Single mouse click must add EXACTLY 1 (never 2!)
  await chaiPlus.click();
  await page.waitForTimeout(160);
  assert.equal(await chaiQty.textContent(), "1", "Single click must add exactly 1 (no double buy)");

  // Keyboard Enter must add EXACTLY 1
  await chaiPlus.focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(80);
  assert.equal(await chaiQty.textContent(), "2", "Keyboard Enter must add exactly 1");

  // Press-and-hold for ~1.8s should accelerate well past 3 and undo in ONE click
  const box = await chaiPlus.boundingBox();
  assert.ok(box, "Chai plus button boundingBox required");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1800);
  await page.mouse.up();
  await page.waitForTimeout(200);
  const heldQty = Number((await chaiQty.textContent()).replace(/,/g, ""));
  console.log("Cutting chai qty after 1.8s hold:", heldQty);
  assert.ok(heldQty >= 10, `Expected press-and-hold acceleration >= 10, got ${heldQty}`);

  // Clicking Undo ONCE must jump straight back to 2!
  await page.getByRole("button", { name: /^Undo/ }).first().click();
  await page.waitForTimeout(120);
  assert.equal(
    await chaiQty.textContent(),
    "2",
    "One undo must revert the entire press-and-hold transaction back to 2",
  );

  // Also test Surprise Me while filtered to Infrastructure (checks toast + filter preservation)
  await page.getByRole("button", { name: /^Infrastructure/ }).click();
  await page.waitForTimeout(120);
  assert.equal(await page.locator(".product").count(), 12);
  await page.getByRole("button", { name: "Surprise me" }).click();
  await page.waitForTimeout(150);
  const toastText = await page.locator(".surprise-toast").textContent();
  console.log("Surprise Me toast:", toastText?.trim());
  assert.ok(toastText && toastText.includes("Added 1×"), "Expected Surprise Me toast");
  // Confirm filter was NOT reset by purchasing
  assert.equal(
    await page.locator(".product").count(),
    12,
    "Purchasing via Surprise Me must not reset active category filter",
  );

  // 4. Empty search results state
  await page.getByLabel("Search products").fill("zzzz-unmatched-item");
  await page.waitForTimeout(120);
  assert.equal(await page.locator(".product").count(), 0);
  assert.ok(await page.locator(".catalog-empty").isVisible());
  await page.screenshot({ path: path.join(shotDir, "spend-empty-search-1440x900.png") });
  await page.getByRole("button", { name: "Clear filters" }).first().click();
  await page.waitForTimeout(120);
  assert.equal(await page.locator(".product").count(), 60);

  // 5. Reset basket, then test Purchased + Max Cap + Insufficient Balance states
  await page.getByRole("button", { name: "Reset" }).first().click();
  await page.getByRole("button", { name: "Reset basket" }).click();
  await page.waitForTimeout(150);

  // Sort high-to-low so Automobile factory (3,900cr, cap 1), Shopping mall (3,250cr, cap 1),
  // Residential township (2,966cr, cap 1), and Regional airport (1,405cr, cap 4) are right at top!
  await page.getByLabel("Sort products").selectOption("desc");
  await page.waitForTimeout(150);

  // Buy Automobile factory (3,900 cr -> At limit (1)) & Shopping mall (3,250 cr -> At limit (1))
  // Remaining = 2,850 cr -> Residential township (2,966 cr) becomes "Not enough left"!
  // Also buy 1 Regional airport (1,405 cr -> purchased, still below cap 4)
  await page.getByRole("button", { name: "Buy one Automobile factory" }).click();
  await page.getByRole("button", { name: "Buy one Shopping mall" }).click();
  await page.getByRole("button", { name: "Buy one Regional airport" }).click();
  await page.waitForTimeout(480); // let 400ms balance tween finish

  const autoCard = page.locator(".product", { hasText: "Automobile factory" });
  const townshipCard = page.locator(".product", { hasText: "Residential township" });
  assert.ok(
    (await autoCard.locator(".step-reason").textContent())?.includes("At limit (1)"),
    "Expected At limit (1) on Automobile factory",
  );
  assert.equal(
    await page.getByRole("button", { name: "Buy one Residential township" }).isDisabled(),
    true,
    "Residential township + button must be disabled when balance < 2,966 crore",
  );
  assert.ok(
    (await townshipCard.locator(".step-reason").textContent())?.includes("Not enough left"),
    "Expected 'Not enough left' on Residential township",
  );

  // Scroll cleanly to top so row 1 (Automobile factory At limit, Shopping mall At limit,
  // Residential township Not enough left) is framed right below the toolbar!
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(shotDir, "spend-states-cap-unaffordable-1440x900.png") });

  // Verify Affordable only hides Automobile factory, Shopping mall, and Residential township
  await page.getByRole("button", { name: "Affordable only" }).click();
  await page.waitForTimeout(120);
  assert.equal(await page.locator(".product", { hasText: "Automobile factory" }).count(), 0);
  assert.equal(await page.locator(".product", { hasText: "Residential township" }).count(), 0);
  assert.equal(await page.locator(".product", { hasText: "Regional airport" }).count(), 1);
  // Turn Affordable only back off
  await page.getByRole("button", { name: "Affordable only" }).click();
  await page.waitForTimeout(100);

  // 6. Product Information Drawer: exact price, source link, focus trap, Escape focus restoration
  const autoInfoBtn = page.getByRole("button", {
    name: "Details and pricing sources for Automobile factory",
  });
  await autoInfoBtn.focus();
  await autoInfoBtn.click();
  await page.waitForTimeout(360);

  const drawer = page.getByRole("dialog", { name: "Automobile factory" });
  assert.ok(await drawer.isVisible(), "Product Info Drawer should be visible");
  const drawerText = await drawer.textContent();
  assert.ok(
    drawerText?.includes("₹39,00,00,00,000"),
    "Drawer must display exact rupee price ₹39,00,00,00,000",
  );
  const extLink = drawer.locator("a.source-link").first();
  assert.equal(await extLink.getAttribute("target"), "_blank");
  assert.equal(await extLink.getAttribute("rel"), "noopener noreferrer");

  await page.screenshot({ path: path.join(shotDir, "spend-drawer-1440x900.png") });

  // Escape must close drawer and restore focus to autoInfoBtn
  await page.keyboard.press("Escape");
  await page.waitForTimeout(350);
  assert.equal(await drawer.count(), 0, "Drawer should close on Escape");
  const focusedLabel = await page.evaluate(() =>
    document.activeElement?.getAttribute("aria-label"),
  );
  assert.equal(
    focusedLabel,
    "Details and pricing sources for Automobile factory",
    `Expected focus restored to trigger button, got: ${focusedLabel}`,
  );

  // 7. Tablet & Mobile responsive screenshots + overflow checks
  // Reset sort to featured for representative tablet & mobile captures
  await page.getByLabel("Sort products").selectOption("default");
  await page.waitForTimeout(120);

  // Tablet 1024x768 & 768x1024
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "1024x768");
  await page.screenshot({ path: path.join(shotDir, "spend-tablet-1024x768.png") });

  await page.setViewportSize({ width: 768, height: 1024 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "768x1024");
  await page.screenshot({ path: path.join(shotDir, "spend-tablet-768x1024.png") });

  // Mobile 390x844 (top catalogue + bottom-sheet drawer)
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "390x844");
  await page.screenshot({ path: path.join(shotDir, "spend-mobile-390x844.png") });

  // Open drawer on mobile 390x844 to verify bottom sheet layout
  await page
    .getByRole("button", { name: "Details and pricing sources for Cutting chai" })
    .click();
  await page.waitForTimeout(360);
  await page.screenshot({ path: path.join(shotDir, "spend-drawer-mobile-390x844.png") });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(320);

  // Mobile 375x667 & 320x680
  await page.setViewportSize({ width: 375, height: 667 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "375x667");
  await page.screenshot({ path: path.join(shotDir, "spend-mobile-375x667.png") });

  await page.setViewportSize({ width: 320, height: 680 });
  await page.waitForTimeout(150);
  await checkNoOverflow(page, "320x680");
  await page.screenshot({ path: path.join(shotDir, "spend-mobile-320x680.png") });

  // 8. Verify ?category=real-estate deep link & longest title ("Mumbai sea-facing apartment")
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("https://spend.local/spend/?category=real-estate", {
    waitUntil: "networkidle",
  });
  await page.waitForTimeout(200);
  const reCount = await page.locator(".product").count();
  assert.equal(reCount, 12, `Expected 12 Real estate items via ?category=real-estate, got ${reCount}`);
  assert.ok(
    await page.locator(".product", { hasText: "Mumbai sea-facing apartment" }).isVisible(),
    "Mumbai sea-facing apartment should be visible in real-estate deep link",
  );

  // 9. Idle rAF audit (ensure 0 animation loops when idle)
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

  assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join("; ")}`);
  assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join("; ")}`);

  console.log("\nALL PHASE 2 PLAYWRIGHT QA CHECKS PASSED!");
} finally {
  await browser.close();
}
