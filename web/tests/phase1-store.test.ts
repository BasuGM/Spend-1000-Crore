import { beforeEach, describe, expect, it, vi } from "vitest";
import { START_INR, BLOCK_INR } from "../src/data/products.ts";
import { fresh, remaining } from "../src/helpers/game.ts";
import { grid, money, report } from "../src/helpers/report.ts";
import { balanceFeedback, progressLabel } from "../src/helpers/display.ts";
import {
  COMPLETED_KEY,
  LIVE_KEY,
  restoreCompleted,
  restoreLive,
  saveCompleted,
  saveLive,
} from "../src/lib/storage.ts";
import { useGameStore } from "../src/store/gameStore.ts";

describe("Phase 1 vertical slice: store, rupee math, fractional blocks, and persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
    useGameStore.setState({
      game: fresh(),
      hydrated: false,
      hasSavedSession: false,
      completed: null,
      soundEnabled: false,
      storageWarning: false,
      lastChange: null,
      recentMilestones: [],
    });
  });

  it("handles a ₹15 cutting chai debit accurately without rounding to 0% or losing precision", () => {
    useGameStore.getState().hydrate();
    const ok = useGameStore.getState().transact("cutting-chai", 1);
    expect(ok).toBe(true);

    const { game, lastChange } = useGameStore.getState();
    const left = remaining(game);
    expect(left).toBe(START_INR - 15);
    expect(money(left)).toBe("₹99,99,99,99,985");
    expect(progressLabel(15)).toBe("<0.01%");
    expect(lastChange).not.toBeNull();
    expect(balanceFeedback(lastChange!.before, lastChange!.after)).toEqual({
      balance: "₹99,99,99,99,985",
      delta: "−₹15",
      spent: "<0.01%",
      complete: false,
    });
  });

  it("produces exact mixed slices in Block #1 for cutting chai + diamond necklace and 140.5 blocks for regional airport", () => {
    useGameStore.getState().hydrate();
    useGameStore.getState().transact("cutting-chai", 1);
    useGameStore.getState().transact("diamond-necklace", 1);

    const cellsMixed = grid(useGameStore.getState().game);
    expect(cellsMixed[0]).toEqual([
      { id: "everyday", color: "#56A9E0", offset: 0, rupees: 15 },
      { id: "luxury", color: "#9966DD", offset: 15, rupees: 90_000 },
    ]);

    // Add 1 Regional airport (₹1,405 crore = 140.5 blocks)
    useGameStore.getState().transact("regional-airport", 1);
    const { game } = useGameStore.getState();
    const r = report(game);
    expect(r.spent).toBe(15 + 90_000 + 14_050_000_000);
    expect(r.left + r.spent).toBe(START_INR);

    const cellsAll = grid(game);
    const totalGridRupees = cellsAll
      .flat()
      .reduce((acc, slice) => acc + slice.rupees, 0);
    expect(totalGridRupees).toBe(r.spent);
    // Infrastructure starts at offset 90,015 in cell 0 and spans into cell 140
    expect(cellsAll[0].map((s) => s.id)).toEqual([
      "everyday",
      "luxury",
      "infrastructure",
    ]);
    expect(cellsAll[140].reduce((s, x) => s + x.rupees, 0)).toBe(
      BLOCK_INR / 2 + 90_015,
    );
  });

  it("supports undo across vertical-slice purchases and restores exact prior state", () => {
    useGameStore.getState().hydrate();
    useGameStore.getState().transact("cutting-chai", 1);
    useGameStore.getState().transact("regional-airport", 1);
    expect(remaining(useGameStore.getState().game)).toBe(
      START_INR - 15 - 14_050_000_000,
    );

    expect(useGameStore.getState().undoLast()).toBe(true);
    expect(remaining(useGameStore.getState().game)).toBe(START_INR - 15);
    expect(useGameStore.getState().game.basket["regional-airport"]).toBeUndefined();

    expect(useGameStore.getState().undoLast()).toBe(true);
    expect(remaining(useGameStore.getState().game)).toBe(START_INR);
    expect(useGameStore.getState().undoLast()).toBe(false);
  });

  it("hydrates without overwriting an existing saved session and handles corrupted storage gracefully", () => {
    // Seed existing saved session
    const seeded = {
      v: 1,
      basket: { "cutting-chai": 3, "diamond-necklace": 1 },
      peak: 90_045,
    };
    window.localStorage.setItem(LIVE_KEY, JSON.stringify(seeded));

    useGameStore.getState().hydrate();
    expect(useGameStore.getState().hasSavedSession).toBe(true);
    expect(useGameStore.getState().game.basket).toEqual(seeded.basket);
    expect(JSON.parse(window.localStorage.getItem(LIVE_KEY)!).basket).toEqual(
      seeded.basket,
    );

    // Corrupted storage falls back cleanly to fresh()
    window.localStorage.setItem(LIVE_KEY, "{broken-json");
    const restored = restoreLive(window.localStorage);
    expect(restored.hasSaved).toBe(false);
    expect(restored.game.basket).toEqual({});
  });

  it("distinguishes missing completed snapshot from an intentionally empty finish", () => {
    expect(restoreCompleted(window.localStorage)).toBeNull();

    expect(saveCompleted(fresh(), window.localStorage, 12345)).toBe(true);
    const snap = restoreCompleted(window.localStorage);
    expect(snap).not.toBeNull();
    expect(snap?.game.basket).toEqual({});
    expect(snap?.completedAt).toBe(12345);
    expect(window.localStorage.getItem(COMPLETED_KEY)).toBeTruthy();
  });

  it("retains in-memory session and raises storageWarning when localStorage writes throw", () => {
    useGameStore.getState().hydrate();
    const setSpy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });

    try {
      expect(saveLive(fresh(), window.localStorage)).toBe(false);
      useGameStore.getState().transact("cutting-chai", 1);
      expect(useGameStore.getState().game.basket["cutting-chai"]).toBe(1);
      expect(useGameStore.getState().storageWarning).toBe(true);
    } finally {
      setSpy.mockRestore();
    }
  });
});
