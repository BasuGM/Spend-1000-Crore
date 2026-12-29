import test from "node:test";
import a from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  order,
  fresh,
  undo,
  hold,
  surprise,
  restore,
  save,
  remaining,
  products,
  crossed,
  filterProducts,
} from "../helpers/game.ts";
import {
  report,
  grid,
  money,
  rating,
  comparisons,
  receipt,
  titles,
  tween,
} from "../helpers/report.ts";
const zero = fresh(),
  tea = "cutting-chai",
  cash = 1e11;
const winners = JSON.parse(
  readFileSync(new URL("./solutions/solution-witnesses.json", import.meta.url)),
);
const fill = (b) =>
  Object.entries(b).reduce((g, [id, n]) => order(g, id, n), zero);
test("all exact finishes and replay", () => {
  for (const { basket } of winners) {
    let g = fill(basket);
    a.equal(remaining(g), 0);
    a.equal(surprise(g), g);
    a.equal(filterProducts(g, { affordable: true }).length, 0);
    a.equal(crossed(zero, g).length, 10);
    a.equal(report(g).rating, "Perfectly Broke");
    a.ok(grid(g).every((c) => c.reduce((s, x) => s + x.rupees, 0) === 1e8));
    const back = undo(g);
    a.deepEqual(crossed(back, g), []);
    for (const [id, n] of Object.entries(basket)) g = order(g, id, -n);
    a.equal(remaining(g), cash);
  }
});
test("whole orders and grouped hold", () => {
  for (const p of products) {
    for (const bad of [0, -1, 1.1, Infinity, NaN, p.maxQuantity + 1])
      a.equal(order(zero, p.id, bad), zero);
    const g = hold(zero, p.id, 1, 60000);
    a.equal(g.basket[p.id], p.maxQuantity);
    a.deepEqual(undo(g).basket, {});
    a.equal(remaining(hold(g, p.id, -1, 60000)), cash);
  }
  a.equal(order(zero, "__proto__", 1), zero);
  a.equal(hold(zero, tea, 1, 1000).basket[tea], 3);
  a.equal(remaining(surprise(zero, () => 0)), cash - 15);
});
test("mixed cell exact offsets and labels", () => {
  const g = fill({ [tea]: 1, "diamond-necklace": 1 });
  const cell = grid(g)[0];
  a.deepEqual(
    cell.map((x) => [x.offset, x.rupees]),
    [
      [0, 15],
      [15, 90000],
    ],
  );
  a.equal(money(cash), "₹1,00,00,00,00,000");
  a.equal(money(1e5, true), "₹1 lakh");
  a.equal(comparisons(g, "diamond-necklace")[0].perLastUnit, 6000);
  a.match(receipt(g), /90,015/);
  a.equal(tween(cash, 0, 1), 0);
});
test("storage and rejected saves", () => {
  let value;
  const store = { getItem: () => value, setItem: (_, v) => (value = v) };
  const g = order(zero, tea, 1);
  a.ok(save(g, store));
  a.deepEqual(restore(store), { ...g, history: [] });
  for (const v of [
    "{",
    "null",
    "[]",
    ...["bad", { x: 1 }, { [tea]: -1 }, { [tea]: 1001 }, []].map((basket) =>
      JSON.stringify({ v: 1, basket, peak: cash }),
    ),
  ]) {
    value = v;
    a.deepEqual(restore(store), zero);
  }
  a.equal(
    save(g, {
      setItem() {
        throw Error();
      },
    }),
    false,
  );
});
test("eight profiles and seven ratings", () => {
  const baskets = [
    ...[
      "cutting-chai",
      "superyacht",
      "farmhouse",
      "restaurant",
      "public-bus",
    ].map((id) => ({ [id]: 1 })),
    Object.fromEntries(products.slice(0, 20).map((p) => [p.id, 1])),
    { "automobile-factory": 1, "shopping-mall": 1, "regional-airport": 1 },
    {
      "hatchback-car": 50,
      "luxury-motorhome": 10,
      "bengaluru-studio-apartment": 12,
      "coffee-shop": 20,
      "public-bus": 2,
    },
  ];
  a.deepEqual(
    baskets.map((b) => report(fill(b)).personality),
    titles,
  );
  a.equal(report(zero).personality, null);
  a.equal(new Set([0, 1, 1e5, 1e7, 1e8, 1e9, 1e10].map(rating)).size, 7);
});
