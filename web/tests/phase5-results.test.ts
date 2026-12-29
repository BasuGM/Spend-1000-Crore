import { afterEach, describe, expect, it, vi } from "vitest";
import { START_INR } from "../src/data/products.ts";
import { fresh, order, products, type Game } from "../src/helpers/game.ts";
import { rating, receipt, report, titles } from "../src/helpers/report.ts";
import { share } from "../src/helpers/browser.ts";
import { getPersonalityAsset } from "../src/lib/assets.ts";
import {
  formatBudgetShare,
  getPersonalityMeta,
  getRatingMeta,
  getReceiptClosing,
  PERSONALITY_META,
} from "../src/lib/personalityMeta.ts";
import {
  COMPLETED_KEY,
  LIVE_KEY,
  SOUND_KEY,
  clearCompleted,
  clearLive,
  loadSoundPref,
  restoreCompleted,
  saveCompleted,
  saveLive,
  saveSoundPref,
} from "../src/lib/storage.ts";

function buildBasket(entries: [string, number][]): Game {
  let g = fresh();
  for (const [id, qty] of entries) {
    g = order(g, id, qty);
  }
  return g;
}

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(index: number) {
    return Array.from(this.map.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, value);
  }
}

describe("Phase 5 — Results Report, Personalities, Ratings & Share", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("classifies all 8 spending personalities and matches every Asset-Manifest entry verbatim", () => {
    const cases: { name: string; game: Game }[] = [
      // 0: The People’s Billionaire (everyday is the dominant expenditure category)
      {
        name: titles[0],
        game: buildBasket([
          ["cutting-chai", 120],
          ["hatchback-car", 5],
        ]),
      },
      // 1: The Luxury Addict (luxury dominant)
      {
        name: titles[1],
        game: buildBasket([["private-island", 1]]),
      },
      // 2: The Property Mogul (real-estate dominant)
      {
        name: titles[2],
        game: buildBasket([["residential-township", 1]]),
      },
      // 3: The Business Tycoon (businesses dominant)
      {
        name: titles[3],
        game: buildBasket([["automobile-factory", 1]]),
      },
      // 4: The Nation Builder (infrastructure dominant)
      {
        name: titles[4],
        game: buildBasket([["regional-airport", 1]]),
      },
      // 5: The Collector (>= 20 distinct items)
      {
        name: titles[5],
        game: buildBasket(products.slice(0, 20).map((p) => [p.id, 1])),
      },
      // 6: The Minimalist (<= 3 distinct items & >= 75% spent)
      {
        name: titles[6],
        game: buildBasket([
          ["automobile-factory", 1], // ₹3,900 cr
          ["shopping-mall", 1], // ₹3,250 cr
          ["regional-airport", 1], // ₹1,405 cr (total ₹8,555 cr = 85.55%)
        ]),
      },
      // 7: The Balanced Billionaire (every category between 10% and 35% of spent)
      {
        name: titles[7],
        game: buildBasket([
          ["hatchback-car", 50], // everyday (₹4 cr)
          ["mercedes-benz-s-class", 2], // luxury (₹4.4 cr)
          ["goa-beach-villa", 2], // real-estate (₹4.4 cr)
          ["petrol-station", 6], // businesses (₹4.5 cr)
          ["public-park", 1], // infrastructure (₹3.45 cr)
        ]),
      },
    ];

    const seen = new Set<string>();
    for (const c of cases) {
      const r = report(c.game);
      expect(r.personality).toBe(c.name);
      seen.add(r.personality!);

      const asset = getPersonalityAsset(r.personality!);
      expect(asset, `manifest asset missing for ${r.personality}`).toBeDefined();
      expect(asset!.name).toBe(c.name);

      const meta = getPersonalityMeta(r.personality);
      expect(meta, `meta missing for ${r.personality}`).not.toBeNull();
    }

    expect(seen.size).toBe(8);
    expect(PERSONALITY_META).toHaveLength(8);
    // Explicitly check curly apostrophe U+2019 in The People’s Billionaire
    expect(titles[0]).toContain("\u2019");
    expect(getPersonalityAsset("The People\u2019s Billionaire")?.id).toBe("people");
  });

  it("regression: large quantities of inexpensive items never override major expenditure distribution", () => {
    // Exact basket from independent Phase 5 review:
    // ₹3,900 cr Businesses, ₹2,966 cr Real estate, ₹1,855 cr Infrastructure,
    // ₹700 cr Luxury, and ₹80,03,750 Everyday (250 cutting chais + 10 hatchbacks).
    const reviewBasket = buildBasket([
      ["automobile-factory", 1], // ₹3,900 cr (businesses)
      ["residential-township", 1], // ₹2,966 cr (real-estate)
      ["regional-airport", 1], // ₹1,405 cr (infrastructure)
      ["cricket-stadium", 1], // ₹450 cr (infrastructure) -> ₹1,855 cr total
      ["superyacht", 1], // ₹500 cr (luxury)
      ["private-island", 1], // ₹200 cr (luxury) -> ₹700 cr total
      ["hatchback-car", 10], // ₹80,00,000 (everyday)
      ["cutting-chai", 250], // ₹3,750 (everyday) -> ₹80,03,750 total (<0.01% of wealth)
    ]);

    const r = report(reviewBasket);
    expect(r.groups.find((g) => g.id === "businesses")?.total).toBe(39_000_000_000);
    expect(r.groups.find((g) => g.id === "real-estate")?.total).toBe(29_660_000_000);
    expect(r.groups.find((g) => g.id === "infrastructure")?.total).toBe(18_550_000_000);
    expect(r.groups.find((g) => g.id === "luxury")?.total).toBe(7_000_000_000);
    expect(r.groups.find((g) => g.id === "everyday")?.total).toBe(8_003_750);

    // Must classify by dominant expenditure (Businesses), NOT People's Billionaire
    expect(r.personality).toBe("The Business Tycoon");
    expect(r.largestCategory?.id).toBe("businesses");
    // Performance rating remains independent of personality
    expect(r.rating).toBe("Big Spender");
    // Humorous behavioural observation captures the 250 cutting chais
    expect(r.observations.length).toBeGreaterThan(0);
    expect(r.observations[0]).toContain("250 cups of cutting chai");

    // Similarly, 500 chais + 1 Rolex (₹8L) must classify as Luxury Addict, not People's Billionaire
    const chaiPlusWatch = buildBasket([
      ["cutting-chai", 500],
      ["rolex-watch", 1],
    ]);
    const r2 = report(chaiPlusWatch);
    expect(r2.personality).toBe("The Luxury Addict");
    expect(r2.observations.some((o) => o.includes("500 cups of cutting chai"))).toBe(
      true,
    );
  });

  it("evaluates all 7 performance ratings accurately across exact thresholds", () => {
    const brackets: [number, string][] = [
      [0, "Perfectly Broke"],
      [1, "Financial Magician"],
      [99_999, "Financial Magician"],
      [100_000, "Wealth Destroyer"],
      [9_999_999, "Wealth Destroyer"],
      [10_000_000, "Professional Spender"],
      [99_999_999, "Professional Spender"],
      [100_000_000, "Luxury Expert"],
      [999_999_999, "Luxury Expert"],
      [1_000_000_000, "Big Spender"],
      [9_999_999_999, "Big Spender"],
      [10_000_000_000, "The Reluctant Billionaire"],
      [START_INR, "The Reluctant Billionaire"],
    ];

    const unique = new Set<string>();
    for (const [left, expected] of brackets) {
      const label = rating(left);
      expect(label).toBe(expected);
      unique.add(label);
      const rm = getRatingMeta(label, left);
      expect(rm.isExactZero).toBe(left === 0);
    }
    expect(unique.size).toBe(7);
  });

  it("handles empty finish gracefully without inventing a personality", () => {
    const empty = fresh();
    const r = report(empty);
    expect(r.spent).toBe(0);
    expect(r.left).toBe(START_INR);
    expect(r.personality).toBeNull();
    expect(r.caption).toBe("No purchases yet.");
    expect(r.rating).toBe("The Reluctant Billionaire");
    expect(r.largestCategory).toBeNull();
    expect(r.largest).toBeUndefined();
    expect(r.mostUnits).toBeUndefined();
    expect(getPersonalityMeta(r.personality)).toBeNull();
    expect(getReceiptClosing(r.personality, r.left, r.spent)).toContain(
      "Not a single rupee spent",
    );
  });

  it("formats category budget shares against START_INR without rounding sub-100% up to 100%", () => {
    expect(formatBudgetShare(0)).toBe("0%");
    expect(formatBudgetShare(15)).toBe("<0.01%");
    expect(formatBudgetShare(1_000_000)).toBe("<0.01%"); // ₹10L is 0.001%
    expect(formatBudgetShare(10_000_000)).toBe("0.01%"); // ₹1Cr is 0.01%
    expect(formatBudgetShare(14_050_000_000)).toBe("14.1%"); // ₹1,405Cr is 14.05%
    expect(formatBudgetShare(START_INR - 1)).toBe("99.99%");
    expect(formatBudgetShare(START_INR)).toBe("100%");
  });

  it("keeps frozen completed snapshots independent, survives corrupt storage, and preserves sound pref on play-again", () => {
    const store = new MemoryStorage();
    saveSoundPref(true, store);
    const live = buildBasket([["regional-airport", 1]]);
    saveLive(live, store);
    saveCompleted(live, store, 1700000000000);

    // Mutate live basket afterwards — completed snapshot must remain untouched
    const mutatedLive = order(live, "cutting-chai", 10);
    saveLive(mutatedLive, store);

    const restored = restoreCompleted(store);
    expect(restored).not.toBeNull();
    expect(restored!.game.basket).toEqual({ "regional-airport": 1 });
    expect(restored!.completedAt).toBe(1700000000000);

    // Play-again clears live & completed keys while preserving sound preference
    clearLive(store);
    clearCompleted(store);
    expect(store.getItem(LIVE_KEY)).toBeNull();
    expect(store.getItem(COMPLETED_KEY)).toBeNull();
    expect(store.getItem(SOUND_KEY)).toBe("1");
    expect(loadSoundPref(store)).toBe(true);

    // Corrupted completed snapshot safely resolves to null
    store.setItem(COMPLETED_KEY, "{not-valid-json");
    expect(restoreCompleted(store)).toBeNull();

    // Empty basket finish is distinguishable from absent snapshot
    saveCompleted(fresh(), store, 1700000001000);
    const emptyRestored = restoreCompleted(store);
    expect(emptyRestored).not.toBeNull();
    expect(emptyRestored!.game.basket).toEqual({});
  });

  it("reconciles plain-text receipt totals with full basket even when UI collapses >5 items", () => {
    const g = buildBasket([
      ["cutting-chai", 5],
      ["masala-dosa", 3],
      ["bicycle", 2],
      ["hatchback-car", 1],
      ["diamond-necklace", 2],
      ["goa-beach-villa", 1],
      ["regional-airport", 1],
    ]);
    const r = report(g);
    expect(r.lines.length).toBe(7);
    const sumAllLines = r.lines.reduce((s, l) => s + l.total, 0);
    expect(sumAllLines).toBe(r.spent);
    expect(r.spent + r.left).toBe(START_INR);

    const text = receipt(g);
    expect(text).toContain("Regional airport × 1");
    expect(text).toContain("Cutting chai × 5");
    expect(text).toContain("Spent ");
    expect(text).toContain("Remaining ");
  });

  it("cancels native share cleanly on AbortError without triggering an unwanted download", async () => {
    const file = new File(["png-bytes"], "spending.png", { type: "image/png" });
    const clickSpy = vi.fn();
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
      const el = origCreate(tag);
      if (tag === "a") {
        el.click = clickSpy;
      }
      return el;
    }) as typeof document.createElement);

    const abortErr = new DOMException("Share cancelled", "AbortError");
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: () => true,
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: vi.fn().mockRejectedValue(abortErr),
    });

    const outcome = await share(file);
    expect(outcome).toBe("cancelled");
    expect(clickSpy).not.toHaveBeenCalled();

    // When native share is unavailable, falls back to download
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: undefined,
    });
    const origCreateUrl = URL.createObjectURL;
    const origRevokeUrl = URL.revokeObjectURL;
    URL.createObjectURL = vi.fn(() => "blob:mock-png");
    URL.revokeObjectURL = vi.fn();
    try {
      const fallbackOutcome = await share(file);
      expect(fallbackOutcome).toBe("download-requested");
      expect(clickSpy).toHaveBeenCalledTimes(1);
    } finally {
      URL.createObjectURL = origCreateUrl;
      URL.revokeObjectURL = origRevokeUrl;
    }
  });
});
