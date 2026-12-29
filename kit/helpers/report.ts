import { products, remaining, type Game } from "./game.ts";
import categories from "../data/categories.json" with { type: "json" };
import { START_INR as budget, BLOCK_INR as block } from "../data/products.ts";
const fmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
export function money(n: number, short = false) {
  if (!Number.isSafeInteger(n) || n < 0)
    throw RangeError("Expected whole rupees");
  const unit = short && n >= 1e7 ? 1e7 : short && n >= 1e5 ? 1e5 : 1;
  return (
    (unit > 1 && n % (unit / 100) ? "≈" : "") +
    "₹" +
    fmt.format(n / unit) +
    (unit === 1e7 ? " crore" : unit === 1e5 ? " lakh" : "")
  );
}
export function rating(left: number) {
  return left === 0
    ? "Perfectly Broke"
    : left < 1e5
      ? "Financial Magician"
      : left < 1e7
        ? "Wealth Destroyer"
        : left < 1e8
          ? "Professional Spender"
          : left < 1e9
            ? "Luxury Expert"
            : left < 1e10
              ? "Big Spender"
              : "The Reluctant Billionaire";
}
export const titles = [
  "The People’s Billionaire",
  "The Luxury Addict",
  "The Property Mogul",
  "The Business Tycoon",
  "The Nation Builder",
  "The Collector",
  "The Minimalist",
  "The Balanced Billionaire",
];
export const captions = [
  "Enough chai to make friends.",
  "The garage needs its own postcode.",
  "One house was never going to be enough.",
  "You bought the entire supply chain.",
  "Your shopping list looks like a city plan.",
  "One of everything, please.",
  "Few items. Very large invoices.",
  "Every department got a budget.",
];
export function report(g: Game) {
  const left = remaining(g),
    spent = budget - left;
  const lines = products
    .filter((p) => g.basket[p.id])
    .map((p) => ({
      ...p,
      qty: g.basket[p.id],
      total: p.price * g.basket[p.id],
    }))
    .sort((a, b) => b.total - a.total);
  const groups = categories.map((c) => ({
    ...c,
    total: lines.reduce((s, p) => s + (p.category === c.id ? p.total : 0), 0),
  }));
  const dominant = groups.findIndex(
    (c) => c.total === Math.max(...groups.map((x) => x.total)),
  );
  const units = lines.reduce((s, p) => s + p.qty, 0);
  const everyday = lines.reduce(
    (s, p) => (p.category === "everyday" ? s + p.qty : s),
    0,
  );
  const rank = !spent
    ? -1
    : lines.length >= 20
      ? 5
      : lines.length <= 3 && spent >= budget * 0.75
        ? 6
        : groups.every((c) => c.total >= spent * 0.1 && c.total <= spent * 0.35)
          ? 7
          : everyday >= 100 && everyday >= units * 0.9
            ? 0
            : dominant;
  return {
    left,
    spent,
    units,
    lines,
    groups,
    percent: (100 * spent) / budget,
    distinct: lines.length,
    largest: lines.at(0),
    mostUnits: [...lines].sort((a, b) => b.qty - a.qty).at(0),
    largestCategory: spent ? groups[dominant] : null,
    rating: rating(left),
    personality: titles[rank] ?? null,
    caption: captions[rank] ?? "No purchases yet.",
  };
}
export function receipt(g: Game) {
  const r = report(g);
  return [
    "Spend ₹10,000 Crore",
    ...r.lines.map((p) => p.name + " × " + p.qty + "   " + money(p.total)),
    "Spent " + money(r.spent),
    "Remaining " + money(r.left),
  ].join("\n");
}
// Theoretical purchasing power ignores inventory caps.
export function comparisons(g: Game, lastId?: string) {
  const price = products.find((p) => p.id === lastId)?.price ?? 0;
  const left = remaining(g);
  return products
    .filter((p) => p.id !== lastId)
    .map((p) => ({
      name: p.name,
      remainingUnits: Math.floor(left / p.price),
      perLastUnit: Math.floor(price / p.price),
    }));
}
export type Slice = {
  id: string;
  color: string;
  offset: number;
  rupees: number;
};
export function grid(g: Game) {
  const cells = Array.from({ length: 1000 }, (): Slice[] => []);
  let cursor = 0;
  for (const c of report(g).groups) {
    let rest = c.total;
    while (rest) {
      const offset = cursor % block,
        rupees = Math.min(rest, block - offset);
      cells[Math.floor(cursor / block)].push({
        id: c.id,
        color: c.color,
        offset,
        rupees,
      });
      cursor += rupees;
      rest -= rupees;
    }
  }
  return cells;
}
export function drawGrid(
  ctx: CanvasRenderingContext2D,
  cells: Slice[][],
  x: number,
  y: number,
  width: number,
  highlight?: string,
) {
  const pitch = width / 40,
    size = pitch * 0.86;
  cells.forEach((parts, i) => {
    const a = x + (i % 40) * pitch,
      b = y + Math.floor(i / 40) * pitch;
    ctx.fillStyle = "#e9e5df";
    ctx.fillRect(a, b, size, size);
    for (const p of parts) {
      ctx.fillStyle = p.color + (highlight && highlight !== p.id ? "44" : "");
      ctx.fillRect(
        a + (size * p.offset) / block,
        b,
        (size * p.rupees) / block,
        size,
      );
    }
  });
}
export function tween(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * (1 - (1 - Math.max(0, Math.min(1, t))) ** 3));
}
