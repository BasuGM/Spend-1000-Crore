import raw from "../data/products.json" with { type: "json" };
import { START_INR as budget, type Product } from "../data/products.ts";
export const products = raw as Product[];
const index = new Map(products.map((p) => [p.id, p]));
export type Basket = Readonly<Record<string, number>>;
export type Game = { basket: Basket; history: readonly Basket[]; peak: number };
export const fresh = (): Game => ({ basket: {}, history: [], peak: 0 });
export const milestones = [
  1,
  1e7,
  1e9,
  1e10,
  25e9,
  50e9,
  75e9,
  90e9,
  99e9,
  budget,
].map((at, i) => ({
  at,
  major: [5, 7, 9].includes(i),
  text: [
    "That was easy.",
    "Your first crore.",
    "Serious shopping.",
    "Four figures, in crores.",
    "A quarter gone.",
    "Halfway broke.",
    "Getting expensive.",
    "The final stretch.",
    "Almost there.",
    "Perfectly broke.",
  ][i],
}));
export function amount(b: Basket) {
  let total = 0;
  for (const [id, n] of Object.entries(b)) {
    const p = index.get(id);
    if (!p || !Number.isSafeInteger(n) || n < 1 || n > p.maxQuantity)
      throw Error("Invalid basket");
    total += p.price * n;
  }
  if (total > budget) throw Error("Over budget");
  return total;
}
export const remaining = (g: Game) => budget - amount(g.basket);
export function available(g: Game, id: string) {
  const p = index.get(id);
  return p
    ? Math.min(
        p.maxQuantity - (g.basket[id] ?? 0),
        Math.floor(remaining(g) / p.price),
      )
    : 0;
}
// Atomic orders reject excess. Holds use a cumulative count from the original snapshot.
export function order(g: Game, id: string, delta: number): Game {
  if (
    !index.has(id) ||
    !Number.isSafeInteger(delta) ||
    !delta ||
    delta > available(g, id)
  )
    return g;
  const n = (g.basket[id] ?? 0) + delta;
  if (n < 0) return g;
  const basket = { ...g.basket, [id]: n };
  if (!n) delete basket[id];
  return {
    basket,
    history: [...g.history.slice(-99), g.basket],
    peak: Math.max(g.peak, amount(basket)),
  };
}
export function undo(g: Game): Game {
  const basket = g.history.at(-1);
  return basket ? { ...g, basket, history: g.history.slice(0, -1) } : g;
}
export const crossed = (prev: Game, next: Game) =>
  milestones.filter((m) => prev.peak < m.at && m.at <= next.peak);
export function hold(start: Game, id: string, sign: 1 | -1, ms: number) {
  const p = index.get(id);
  if (!p || !Number.isFinite(ms) || ms < 0) return start;
  const seconds = Math.min(60, ms / 1000);
  const cap = p.price >= 1e7 ? 2 : p.price >= 1e5 ? 10 : 100;
  const count =
    1 +
    Math.floor(
      Math.max(0, Math.min(seconds - 0.5, 1)) * Math.min(cap, 5) +
        Math.max(0, Math.min(seconds - 1.5, 1.5)) * Math.min(cap, 20) +
        Math.max(0, seconds - 3) * cap,
    );
  return order(
    start,
    id,
    sign *
      Math.min(
        count,
        sign === 1 ? available(start, id) : (start.basket[id] ?? 0),
      ),
  );
}
export function surprise(g: Game, rng = Math.random) {
  const choices = products.filter((p) => available(g, p.id) > 0);
  const p = choices[Math.floor(rng() * choices.length)];
  return p ? order(g, p.id, 1) : g;
}
export function filterProducts(
  g: Game,
  { query = "", category = "", affordable = false, sort = "default" } = {},
) {
  const cash = remaining(g);
  return products
    .filter(
      (p) =>
        (!category || category === p.category) &&
        p.name.toLowerCase().includes(query.trim().toLowerCase()) &&
        (!affordable ||
          (cash >= p.price && (g.basket[p.id] ?? 0) < p.maxQuantity)),
    )
    .sort((a, b) =>
      sort === "asc"
        ? a.price - b.price
        : sort === "desc"
          ? b.price - a.price
          : 0,
    );
}
const key = "spend.inr.v1";
export function save(g: Game, store?: Pick<Storage, "setItem">) {
  try {
    (store ?? localStorage).setItem(
      key,
      JSON.stringify({ v: 1, basket: g.basket, peak: g.peak }),
    );
    return true;
  } catch {
    return false;
  }
}
export function restore(store?: Pick<Storage, "getItem">): Game {
  try {
    const x = JSON.parse((store ?? localStorage).getItem(key) ?? "null");
    if (
      x?.v === 1 &&
      x.basket &&
      typeof x.basket === "object" &&
      !Array.isArray(x.basket) &&
      Number.isSafeInteger(x.peak) &&
      x.peak >= amount(x.basket) &&
      x.peak <= budget
    )
      return { ...fresh(), basket: x.basket, peak: x.peak };
  } catch {}
  return fresh();
}
