import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BLOCK_INR, START_INR } from "../src/data/products.ts";
import {
  crossed,
  fresh,
  hold,
  milestones,
  remaining,
} from "../src/helpers/game.ts";
import { progressLabel } from "../src/helpers/display.ts";
import { comparisons, grid, report } from "../src/helpers/report.ts";
import { disposeAudio } from "../src/lib/audio.ts";
import { SOUND_KEY } from "../src/lib/storage.ts";
import { useGameStore } from "../src/store/gameStore.ts";

interface Witness {
  basket: Record<string, number>;
  total: number;
}

const witnessesPath = path.resolve(
  import.meta.dirname,
  "../../kit/tests/solutions/solution-witnesses.json",
);
const witnesses = JSON.parse(
  fs.readFileSync(witnessesPath, "utf8"),
) as Witness[];

function resetStore() {
  localStorage.clear();
  disposeAudio();
  useGameStore.setState({
    game: fresh(),
    hydrated: true,
    hasSavedSession: false,
    completed: null,
    soundEnabled: false,
    storageWarning: false,
    lastChange: null,
    lastProductId: null,
    recentMilestones: [],
    milestoneSeq: 0,
    activeHold: null,
  });
}

describe("Phase 3 — Wealth Visualization, Milestones, Audio, Basket & 20 Exact-Zero Witnesses", () => {
  beforeEach(() => {
    resetStore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    disposeAudio();
  });

  it("replays all 20 supplied exact-zero solutions cleanly through the store with exact 1,000-block grid fills", () => {
    expect(witnesses).toHaveLength(20);

    for (const [idx, witness] of witnesses.entries()) {
      resetStore();
      for (const [productId, qty] of Object.entries(witness.basket)) {
        const ok = useGameStore.getState().transact(productId, qty);
        expect(ok, `witness #${idx + 1} failed to buy ${productId} × ${qty}`).toBe(
          true,
        );
      }

      const { game, recentMilestones } = useGameStore.getState();
      const left = remaining(game);
      const r = report(game);
      const cells = grid(game);

      expect(left, `witness #${idx + 1} left`).toBe(0);
      expect(r.spent, `witness #${idx + 1} spent`).toBe(START_INR);
      expect(progressLabel(r.spent)).toBe("100%");
      expect(r.rating).toBe("Perfectly Broke");
      expect(recentMilestones.some((m) => m.at === START_INR && m.major)).toBe(
        true,
      );

      // Every single block 0..999 must sum to exactly BLOCK_INR (₹10 crore)
      expect(cells).toHaveLength(1000);
      let totalGridRupees = 0;
      for (const cell of cells) {
        const cellSum = cell.reduce((s, slice) => s + slice.rupees, 0);
        expect(cellSum).toBe(BLOCK_INR);
        totalGridRupees += cellSum;
      }
      expect(totalGridRupees).toBe(START_INR);
    }
  });

  it("fires all 10 milestones accurately, coalesces multi-milestone jumps, and never re-triggers after refunds", () => {
    expect(milestones).toHaveLength(10);

    // 1. ₹15 chai crosses ₹1 milestone only
    useGameStore.getState().transact("cutting-chai", 1);
    expect(useGameStore.getState().recentMilestones.map((m) => m.at)).toEqual([
      1,
    ]);

    // 2. Automobile factory (₹3,900 cr) jumps past ₹1 cr, ₹100 cr, ₹1,000 cr, ₹2,500 cr in one transaction
    useGameStore.getState().transact("automobile-factory", 1);
    expect(useGameStore.getState().recentMilestones.map((m) => m.at)).toEqual([
      1e7, 1e9, 1e10, 25e9,
    ]);

    // 3. Refunding the automobile factory preserves peak and must NOT re-trigger milestones when re-bought
    useGameStore.getState().dismissMilestones();
    useGameStore.getState().transact("automobile-factory", -1);
    expect(useGameStore.getState().recentMilestones).toEqual([]);
    expect(useGameStore.getState().game.peak).toBe(39_000_000_015);

    useGameStore.getState().transact("automobile-factory", 1);
    expect(useGameStore.getState().recentMilestones).toEqual([]);

    // 4. Buying Shopping mall (₹3,250 cr) reaches ₹7,150 cr -> crosses 50% (major)
    useGameStore.getState().transact("shopping-mall", 1);
    const fifty = useGameStore.getState().recentMilestones;
    expect(fifty.map((m) => m.at)).toEqual([50e9]);
    expect(fifty[0].major).toBe(true);
    expect(fifty[0].text).toBe("Halfway broke.");

    // 5. Buying Regional airport × 2 (₹2,810 cr) reaches ₹9,960 cr -> crosses 75%, 90% (major), 99%
    useGameStore.getState().transact("regional-airport", 2);
    const ninety = useGameStore.getState().recentMilestones;
    expect(ninety.map((m) => m.at)).toEqual([75e9, 90e9, 99e9]);
    const ninetyMajor = ninety.find((m) => m.at === 90e9);
    expect(ninetyMajor?.major).toBe(true);
    expect(ninetyMajor?.text).toBe("The final stretch.");

    // 6. Explicitly test crossing 90% alone triggers "The final stretch." as the featured major milestone
    resetStore();
    useGameStore.getState().transact("automobile-factory", 1); // 3,900 cr
    useGameStore.getState().transact("shopping-mall", 1); // 7,150 cr (50% crossed)
    useGameStore.getState().transact("regional-airport", 1); // 8,555 cr (75% crossed)
    useGameStore.getState().dismissMilestones();
    useGameStore.getState().transact("software-company", 1); // 9,555 cr -> crosses ONLY 90% (major)!
    expect(useGameStore.getState().recentMilestones).toEqual([
      { at: 90e9, major: true, text: "The final stretch." },
    ]);
  });

  it("coalesces milestones across a continuous hold without emitting mid-hold", () => {
    const store = useGameStore.getState();
    store.startHold("regional-airport", 1);
    const start = useGameStore.getState().game;
    const mid = hold(start, "regional-airport", 1, 2000); // 2 regional airports = ₹2,810 cr

    // previewHold must NOT populate recentMilestones mid-hold
    useGameStore.getState().previewHold(start, mid, "regional-airport");
    expect(useGameStore.getState().recentMilestones).toEqual([]);

    // commitHold emits all crossed milestones once on release
    const accumulated = crossed(start, mid);
    useGameStore
      .getState()
      .commitHold(start, mid, "regional-airport", accumulated);
    expect(useGameStore.getState().recentMilestones.map((m) => m.at)).toEqual([
      1, 1e7, 1e9, 1e10, 25e9,
    ]);
    expect(useGameStore.getState().game.history).toHaveLength(1);
  });

  it("gates Web Audio cues strictly on soundEnabled and maps buy/refund/major frequencies", () => {
    const createdOscFreqs: number[] = [];

    class FakeAudioContext {
      state: AudioContextState = "running";
      currentTime = 0;
      destination = {} as AudioDestinationNode;
      createOscillator() {
        const osc = {
          frequency: { value: 0 },
          connect: vi.fn().mockReturnThis(),
          start: vi.fn(() => {
            createdOscFreqs.push(osc.frequency.value);
          }),
          stop: vi.fn(),
        };
        return osc as unknown as OscillatorNode;
      }
      createGain() {
        return {
          gain: {
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn().mockReturnThis(),
        } as unknown as GainNode;
      }
      resume = vi.fn().mockResolvedValue(undefined);
      close = vi.fn().mockResolvedValue(undefined);
    }

    vi.stubGlobal("AudioContext", FakeAudioContext);

    // Sound defaults to OFF -> buying produces zero audio cues
    expect(useGameStore.getState().soundEnabled).toBe(false);
    useGameStore.getState().transact("cutting-chai", 1);
    expect(createdOscFreqs).toEqual([]);

    // Toggle sound ON -> persisted to spend.sound.v1 + plays confirmation buy cue (540 Hz)
    useGameStore.getState().toggleSound();
    expect(useGameStore.getState().soundEnabled).toBe(true);
    expect(localStorage.getItem(SOUND_KEY)).toBe("1");
    expect(createdOscFreqs).toEqual([540]);

    // Refund plays 350 Hz
    useGameStore.getState().transact("cutting-chai", -1);
    expect(createdOscFreqs).toEqual([540, 350]);

    // Crossing 50% plays major cue (800 Hz)
    useGameStore.getState().transact("automobile-factory", 1); // 3,900 cr -> 540
    useGameStore.getState().transact("shopping-mall", 1); // 7,150 cr -> major 800
    expect(createdOscFreqs).toEqual([540, 350, 540, 800]);
  });

  it("computes accurate dynamic purchasing power comparisons and last-purchase equivalents", () => {
    useGameStore.getState().transact("regional-airport", 1); // ₹1,405 cr
    const { game, lastProductId } = useGameStore.getState();
    expect(lastProductId).toBe("regional-airport");

    const comps = comparisons(game, lastProductId ?? undefined);
    const chaiComp = comps.find((c) => c.name === "Cutting chai");
    expect(chaiComp).toBeDefined();
    // Remaining: 100,000,000,000 - 14,050,000,000 = 85,950,000,000 / 15 = 5,730,000,000
    expect(chaiComp?.remainingUnits).toBe(5_730_000_000);
    // 1 Regional airport (14,050,000,000) / 15 = 936,666,666
    expect(chaiComp?.perLastUnit).toBe(936_666_666);
  });

  it("preserves frozen completion snapshot in memory when LocalStorage is completely blocked", () => {
    useGameStore.setState({ hydrated: false, storageWarning: false });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("Storage blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Storage blocked", "SecurityError");
    });

    useGameStore.getState().hydrate();
    expect(useGameStore.getState().storageWarning).toBe(true);

    useGameStore.getState().transact("regional-airport", 1);
    const snap = useGameStore.getState().finishSession();

    expect(snap.game.basket).toEqual({ "regional-airport": 1 });
    expect(useGameStore.getState().completed?.game.basket).toEqual({
      "regional-airport": 1,
    });

    // Editing live basket after finish must NOT mutate the frozen snapshot
    useGameStore.getState().transact("cutting-chai", 2);
    expect(useGameStore.getState().completed?.game.basket).toEqual({
      "regional-airport": 1,
    });
  });
});
