const { chromium } = require("playwright"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
  });
  try {
    const p = await b.newPage();
    const cards = require("../data/products.json")
      .map(
        (x) =>
          `<article class="product" data-cat="${x.category}"><div class="art"></div><div class="details"><h3>${x.name}</h3><span class="money">₹${x.price.toLocaleString("en-IN")}</span><div class="step"><button>−</button><output>${x.maxQuantity}</output><button>+</button></div></div></article>`,
      )
      .join("");
    const html = `<!doctype html><meta charset=utf-8><link rel=stylesheet href="/spend.css"><body style="margin:0"><main class="spend"><div class="wrap"><header class="bar">Spend ₹10,000 Crore<button class="primary">Finish</button></header><section class="hero"><h1>You have ₹10,000 crore. Can you spend it all?</h1><div class="art"></div></section><section class="shop"><div class="catalog">${cards}</div><aside class="wealth">₹1,00,00,00,00,000<div class="expanded"><canvas width="800" height="500"></canvas></div></aside></section></div></main>`;
    await p.route("https://layout.test/**", (r) => {
      const url = new URL(r.request().url()).pathname;
      if (url === "/")
        return r.fulfill({ body: html, contentType: "text/html" });
      if (
        !/^\/(spend.css|fonts\/inter-latin(-ext)?-wght-normal.woff2)$/.test(url)
      )
        return r.abort();
      return r.fulfill({
        body: fs.readFileSync("design" + url),
        contentType: url.endsWith("css") ? "text/css" : "font/woff2",
      });
    });
    await p.goto("https://layout.test/");
    for (const width of [
      320, 360, 375, 390, 768, 980, 981, 1024, 1151, 1280, 1440,
    ]) {
      await p.setViewportSize({ width, height: 800 });
      const result = await p.evaluate(async () => {
        await document.fonts.ready;
        return [
          document.documentElement.scrollWidth,
          Array.from(document.fonts).filter((f) => f.status === "loaded")
            .length,
          [
            ...document.querySelectorAll(
              ".product,.details,.money,.step,output,h3,button",
            ),
          ]
            .filter(
              (e) =>
                e.scrollWidth > e.clientWidth + 1 ||
                (e.matches("button") && e.offsetHeight < 44),
            )
            .map((e) => e.textContent)
            .slice(0, 3),
        ];
      });
      assert.deepEqual(
        result,
        [width, 2, []],
        String(width) + JSON.stringify(result),
      );
    }
    console.log(
      "11 layout widths, both font subsets and 60 product cards passed",
    );
  } finally {
    await b.close();
  }
})();
