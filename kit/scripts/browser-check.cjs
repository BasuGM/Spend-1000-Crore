const { chromium } = require("playwright"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const { stripTypeScriptTypes } = require("node:module");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const page = await browser.newPage();
    await page.route("https://game.test/**", (route) => {
      const file = new URL(route.request().url()).pathname.slice(1);
      if (!file)
        return route.fulfill({
          contentType: "text/html",
          body: "<!doctype html><title>Smoke test</title>",
        });
      if (!/^(helpers|data)\/[a-z]+\.(json|ts)$/.test(file))
        return route.abort();
      const s = fs.readFileSync(file, "utf8");
      return route.fulfill(
        file.endsWith(".ts")
          ? {
              contentType: "application/javascript",
              body: stripTypeScriptTypes(s),
            }
          : { contentType: "application/json", body: s },
      );
    });
    await page.goto("https://game.test/");
    const download = page.waitForEvent("download", { timeout: 5000 });
    const result = await page.evaluate(async () => {
      const game = await import("/helpers/game.ts"),
        ui = await import("/helpers/browser.ts");
      const g = game.order(game.fresh(), "regional-airport", 1);
      game.save(g);
      const f = await ui.infographic(g);
      const b = await createImageBitmap(f);
      Object.defineProperty(navigator, "share", { value: undefined });
      return [b.width, b.height, await ui.share(f)];
    });
    assert.deepEqual(result, [1200, 630, "download-requested"]);
    assert.equal(await (await download).failure(), null);
    await page.reload();
    assert.equal(
      await page.evaluate(
        async () =>
          (await import("/helpers/game.ts")).restore().basket[
            "regional-airport"
          ],
      ),
      1,
    );
    console.log("Chromium PNG, download and reload passed");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
