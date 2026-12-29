import fs from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import categoriesData from "../src/data/categories.json";
import sourcesData from "../src/data/sources.json";
import { START_INR, type Source } from "../src/data/products.ts";
import {
  available,
  filterProducts,
  fresh,
  hold,
  order,
  products,
  remaining,
} from "../src/helpers/game.ts";
import { AVAILABLE_ASSET_PATHS, getAssetByPath } from "../src/lib/assets.ts";
import { surpriseWithItem } from "../src/lib/session.ts";
import { useGameStore } from "../src/store/gameStore.ts";

function resetStore() {
  localStorage.clear();
  useGameStore.setState({
    game: fresh(),
    hydrated: true,
    hasSavedSession: false,
    completed: null,
    soundEnabled: false,
    storageWarning: false,
    lastChange: null,
    recentMilestones: [],
    activeHold: null,
  });
}

describe("Phase 2 — 60-Product Catalogue, Filtering, Hold Engine & Sources", () => {
  beforeEach(() => {
    resetStore();
  });

  it("loads all 60 products across the 5 categories with valid source references", () => {
    expect(products).toHaveLength(60);

    const counts: Record<string, number> = {};
    const sourceMap = new Map((sourcesData as Source[]).map((s) => [s.id, s]));

    for (const p of products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
      expect(Number.isSafeInteger(p.price)).toBe(true);
      expect(p.price).toBeGreaterThan(0);
      expect(Number.isSafeInteger(p.maxQuantity)).toBe(true);
      expect(p.maxQuantity).toBeGreaterThan(0);
      expect(p.sourceIds.length).toBeGreaterThan(0);
      for (const sid of p.sourceIds) {
        const src = sourceMap.get(sid);
        expect(src, `missing source ${sid} for ${p.id}`).toBeDefined();
        expect(src?.url.startsWith("https://")).toBe(true);
      }
    }

    expect(categoriesData).toHaveLength(5);
    expect(counts).toEqual({
      everyday: 12,
      luxury: 14,
      "real-estate": 12,
      businesses: 10,
      infrastructure: 12,
    });
  });

  it("composes search, category, sort, and affordable-only filters accurately", () => {
    // Default returns all 60
    expect(filterProducts(fresh())).toHaveLength(60);

    // Search + category
    const cars = filterProducts(fresh(), {
      query: "car",
      category: "everyday",
    });
    expect(cars.map((p) => p.id)).toEqual(["hatchback-car"]);

    // Sort asc / desc
    const asc = filterProducts(fresh(), { sort: "asc" });
    expect(asc[0].id).toBe("cutting-chai");
    expect(asc.at(-1)?.id).toBe("automobile-factory");
    const desc = filterProducts(fresh(), { sort: "desc" });
    expect(desc[0].id).toBe("automobile-factory");
    expect(desc.at(-1)?.id).toBe("cutting-chai");

    // Affordable hides both over-budget items and items at maxQuantity
    let g = order(fresh(), "automobile-factory", 1); // 3,900 cr (cap 1)
    g = order(g, "shopping-mall", 1); // 3,250 cr (cap 1)
    g = order(g, "residential-township", 1); // 2,966 cr -> rejected! (> 2,850 cr left)
    expect(g.basket["residential-township"]).toBeUndefined();
    expect(remaining(g)).toBe(START_INR - 39_000_000_000 - 32_500_000_000);

    const aff = filterProducts(g, { affordable: true });
    expect(aff.some((p) => p.id === "automobile-factory")).toBe(false); // at cap
    expect(aff.some((p) => p.id === "shopping-mall")).toBe(false); // at cap
    expect(aff.some((p) => p.id === "residential-township")).toBe(false); // unaffordable (2,966 cr > 2,850 cr)
    expect(aff.some((p) => p.id === "regional-airport")).toBe(true); // affordable (1,405 cr)
  });

  it("executes press-and-hold acceleration as a single undoable transaction and blocks overlapping holds", () => {
    const store = useGameStore.getState();

    // Overlapping hold rejection
    expect(store.startHold("cutting-chai", 1)).toBe(true);
    expect(useGameStore.getState().startHold("masala-dosa", 1)).toBe(false);

    // Simulate holding cutting-chai for 4 seconds from fresh start
    const start = useGameStore.getState().game;
    const p1 = hold(start, "cutting-chai", 1, 0);
    expect(p1.basket["cutting-chai"]).toBe(1);

    const p2 = hold(start, "cutting-chai", 1, 4000);
    const qtyAfter4s = p2.basket["cutting-chai"] ?? 0;
    expect(qtyAfter4s).toBeGreaterThan(100);
    expect(qtyAfter4s).toBeLessThanOrEqual(1000);

    useGameStore.getState().previewHold(start, p2, "cutting-chai");
    const committed = useGameStore
      .getState()
      .commitHold(start, p2, "cutting-chai", []);
    expect(committed).toBe(true);

    // Exactly ONE undo step, activeHold cleared, exact rupee math
    const afterCommit = useGameStore.getState();
    expect(afterCommit.activeHold).toBeNull();
    expect(afterCommit.game.history).toHaveLength(1);
    expect(remaining(afterCommit.game)).toBe(START_INR - qtyAfter4s * 15);

    // One undo restores exact pre-hold state
    expect(afterCommit.undoLast()).toBe(true);
    expect(useGameStore.getState().game.basket["cutting-chai"]).toBeUndefined();
    expect(remaining(useGameStore.getState().game)).toBe(START_INR);
  });

  it("respects price-tiered hold speed caps and accelerated refunds", () => {
    // High-price (>= 1 crore) slows to 2 units/sec
    const jetStart = fresh();
    const jetHold = hold(jetStart, "private-jet", 1, 10_000);
    expect(jetHold.basket["private-jet"]).toBe(4); // capped at maxQuantity 4

    // Accelerated refund stops cleanly at 0
    const chaiFull = order(fresh(), "cutting-chai", 50);
    const refunded = hold(chaiFull, "cutting-chai", -1, 5000);
    expect(refunded.basket["cutting-chai"]).toBeUndefined();
    expect(refunded.history).toHaveLength(2); // 1 buy + 1 hold refund
  });

  it("selects valid affordable items with Surprise Me and respects caps", () => {
    const start = fresh();
    const { next, itemId } = surpriseWithItem(start, () => 0);
    expect(itemId).toBe("cutting-chai");
    expect(next.basket["cutting-chai"]).toBe(1);

    const bought = useGameStore.getState().surpriseBuy();
    expect(bought).toBeTruthy();
    expect(available(useGameStore.getState().game, bought!)).toBeGreaterThanOrEqual(0);
    expect(remaining(useGameStore.getState().game)).toBeLessThan(START_INR);
  });

  it("verifies every asset registered in AVAILABLE_ASSET_PATHS exists on disk and in manifest", () => {
    const publicDir = path.resolve(import.meta.dirname, "../public");
    expect(AVAILABLE_ASSET_PATHS.size).toBe(10);
    for (const relPath of AVAILABLE_ASSET_PATHS) {
      expect(getAssetByPath(relPath)).toBeDefined();
      const fullPath = path.join(publicDir, relPath.replace(/^\//, ""));
      expect(fs.existsSync(fullPath), `missing WebP file ${fullPath}`).toBe(
        true,
      );
    }
  });
});
