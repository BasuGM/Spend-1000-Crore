/**
 * CI & Local E2E Verification for Spend ₹10,000 Crore Static Export (web/out/).
 *
 * Supports both origin-root (NEXT_PUBLIC_BASE_PATH="") and GitHub Pages project
 * path (NEXT_PUBLIC_BASE_PATH="/Spend-1000-Crore").
 * Blocks all external network traffic and fails on any 404/5xx asset or console error.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, "..");
const OUT_DIR = path.join(WEB_DIR, "out");
const RAW_BASE = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").trim();
const BASE_PATH = RAW_BASE.replace(/\/+$/, "");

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

function assert(cond, msg) {
  if (!cond) throw new Error(`E2E ASSERTION FAILED: ${msg}`);
}

function walkFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, acc);
    else acc.push(full);
  }
  return acc;
}

function routeUrl(route) {
  const normalized = route.startsWith("/") ? route : `/${route}`;
  return `https://spend.local${BASE_PATH}${normalized}`;
}

async function attachStaticExport(page, failures) {
  await page.route("**/*", async (route) => {
    const reqUrl = route.request().url();
    if (!reqUrl.startsWith("https://spend.local/")) {
      failures.push(`Blocked external request: ${reqUrl}`);
      await route.abort("blockedbyclient");
      return;
    }

    const parsed = new URL(reqUrl);
    let rel = decodeURIComponent(parsed.pathname);

    if (BASE_PATH) {
      if (rel === BASE_PATH || rel === `${BASE_PATH}/`) {
        rel = "/";
      } else if (rel.startsWith(`${BASE_PATH}/`)) {
        rel = rel.slice(BASE_PATH.length);
      } else {
        failures.push(`Path escaped basePath (${BASE_PATH}): ${parsed.pathname}`);
        await route.fulfill({ status: 404, body: `Outside basePath: ${parsed.pathname}` });
        return;
      }
    }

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
      failures.push(`404 static asset: ${parsed.pathname} -> ${rel}`);
      await route.fulfill({ status: 404, body: `Not found: ${rel}` });
    }
  });
}

async function main() {
  assert(fs.existsSync(OUT_DIR), "web/out/ directory must exist before running test:e2e");

  // 1. Export hygiene
  const exported = walkFiles(OUT_DIR).map((f) => path.relative(OUT_DIR, f));
  const forbidden = exported.filter((f) =>
    /solution-witnesses|Product-Prompts|Category-Prompts|Personality-Prompts|Hero-Prompt|artwork-raw/i.test(
      f,
    ),
  );
  assert(forbidden.length === 0, `Forbidden files leaked into web/out: ${forbidden.join(", ")}`);
  assert(exported.includes("assets/spend-mark.svg"), "Missing favicon web/out/assets/spend-mark.svg");

  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const failures = [];

    page.on("pageerror", (err) => failures.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") failures.push(`console.error: ${msg.text()}`);
    });

    await attachStaticExport(page, failures);

    // 2. Direct load checks across all 3 routes on desktop + mobile
    for (const vp of [
      { name: "desktop", width: 1280, height: 800 },
      { name: "mobile", width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of ["/", "/spend/", "/results/"]) {
        await page.goto(routeUrl(route), { waitUntil: "networkidle" });
        await page.waitForTimeout(150);

        const check = await page.evaluate((expectedBase) => {
          const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          const brandEmblem = document.querySelector("header svg.brand-emblem");
          const iconLink = document.querySelector('link[rel="icon"]')?.getAttribute("href") ?? "";
          const brokenImgs = Array.from(document.querySelectorAll("img"))
            .filter((img) => img.complete && img.naturalWidth === 0)
            .map((img) => img.getAttribute("src"));
          return {
            overflow,
            hasBrandEmblem: Boolean(brandEmblem),
            iconLink,
            brokenImgs,
            expectedBase,
          };
        }, BASE_PATH);

        assert(check.overflow <= 1, `${route} (${vp.name}) horizontal overflow: ${check.overflow}px`);
        assert(check.hasBrandEmblem, `${route} (${vp.name}) missing header brand emblem SVG`);
        assert(
          check.iconLink.includes(`${BASE_PATH}/assets/spend-mark.svg`),
          `${route} (${vp.name}) favicon href mismatch: ${check.iconLink}`,
        );
        assert(
          check.brokenImgs.length === 0,
          `${route} (${vp.name}) broken images: ${check.brokenImgs.join(", ")}`,
        );
      }
    }

    // 3. Interactive gameplay flow: /spend/ -> buy -> undo -> re-buy -> finish -> /results/ -> PNG export
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(routeUrl("/spend/"), { waitUntil: "networkidle" });

    const plusChai = page.locator('button[aria-label="Buy one Cutting chai"]');
    await plusChai.click();
    await page.waitForTimeout(150);

    const balanceAfterBuy = await page
      .locator("output.wealth-balance")
      .first()
      .getAttribute("aria-label");
    assert(
      balanceAfterBuy?.includes("99,99,99,99,985"),
      `Unexpected balance after ₹15 chai: ${balanceAfterBuy}`,
    );

    await page.locator('.wealth button', { hasText: "Undo" }).first().click();
    await page.waitForTimeout(150);
    const balanceAfterUndo = await page
      .locator("output.wealth-balance")
      .first()
      .getAttribute("aria-label");
    assert(
      balanceAfterUndo?.includes("1,00,00,00,00,000"),
      `Unexpected balance after undo: ${balanceAfterUndo}`,
    );

    // Search and purchase a big-ticket item, then finish to /results/
    await page.locator('input[type="search"]').fill("stadium");
    await page.waitForTimeout(150);
    await page.locator('button[aria-label="Buy one Cricket stadium"]').click();
    await page.waitForTimeout(150);

    await page.locator(".wealth button.primary", { hasText: "Finish" }).first().click();
    await page.waitForTimeout(150);
    await page.locator('[role="dialog"] button.primary').click();
    await page.waitForURL((u) => u.pathname.endsWith(`${BASE_PATH}/results/`));
    await page.waitForLoadState("networkidle");

    const title = await page.locator("h1").first().textContent();
    assert(
      title?.includes("Nation Builder"),
      `Expected The Nation Builder personality after Cricket stadium, got: ${title}`,
    );

    assert(failures.length === 0, `Runtime/network failures:\n${failures.join("\n")}`);
    console.log(
      `PASS: Static export E2E verified for basePath="${BASE_PATH || "/"}" (${exported.length} exported files).`,
    );
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
