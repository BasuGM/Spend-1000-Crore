"use client";

import { create } from "zustand";
import {
  crossed,
  fresh,
  milestones,
  order,
  remaining,
  undo,
  type Game,
} from "../helpers/game.ts";
import {
  clearCompleted,
  clearLive,
  loadSoundPref,
  restoreCompleted,
  restoreLive,
  saveCompleted,
  saveLive,
  saveSoundPref,
  type CompletedSnapshot,
} from "../lib/storage.ts";
import { surpriseWithItem } from "../lib/session.ts";
import { playCue } from "../lib/audio.ts";

export type Milestone = (typeof milestones)[number];

export interface LastChange {
  before: number;
  after: number;
  productId: string | null;
  delta: number;
  seq: number;
}

export interface ActiveHold {
  id: string;
  sign: 1 | -1;
}

interface GameStoreState {
  game: Game;
  hydrated: boolean;
  hasSavedSession: boolean;
  completed: CompletedSnapshot | null;
  soundEnabled: boolean;
  storageWarning: boolean;
  lastChange: LastChange | null;
  lastProductId: string | null;
  recentMilestones: Milestone[];
  milestoneSeq: number;
  activeHold: ActiveHold | null;

  hydrate: () => void;
  transact: (id: string, delta: number) => boolean;
  startHold: (id: string, sign: 1 | -1) => boolean;
  previewHold: (start: Game, preview: Game, id: string) => void;
  commitHold: (
    start: Game,
    preview: Game,
    id: string,
    accumulatedMilestones?: Milestone[],
  ) => boolean;
  cancelHold: () => void;
  surpriseBuy: () => string | null;
  undoLast: () => boolean;
  resetSession: () => void;
  finishSession: () => CompletedSnapshot;
  playAgain: () => void;
  toggleSound: () => void;
  dismissMilestones: () => void;
}

function triggerTransactionSound(
  enabled: boolean,
  before: number,
  after: number,
  newlyCrossed: Milestone[],
) {
  if (!enabled) return;
  if (newlyCrossed.some((m) => m.major)) {
    playCue("major", true);
  } else if (after < before) {
    playCue("buy", true);
  } else if (after > before) {
    playCue("refund", true);
  }
}

export const useGameStore = create<GameStoreState>((set, get) => ({
  game: fresh(),
  hydrated: false,
  hasSavedSession: false,
  completed: null,
  soundEnabled: false,
  storageWarning: false,
  lastChange: null,
  lastProductId: null,
  recentMilestones: [],
  milestoneSeq: 0,
  activeHold: null,

  hydrate: () => {
    if (get().hydrated) return;
    const { game, hasSaved, storageAvailable } = restoreLive();
    const completed = restoreCompleted();
    const soundEnabled = loadSoundPref();
    const firstId = Object.keys(game.basket).at(-1) ?? null;
    set({
      game,
      hydrated: true,
      hasSavedSession: hasSaved,
      completed,
      soundEnabled,
      storageWarning: !storageAvailable,
      lastProductId: firstId,
    });
  },

  transact: (id, delta) => {
    const state = get();
    const prev = state.game;
    const next = order(prev, id, delta);
    if (next === prev) return false;

    const before = remaining(prev);
    const after = remaining(next);
    const newlyCrossed = crossed(prev, next);
    const saved = state.hydrated ? saveLive(next) : true;
    const nextLastProductId =
      delta > 0
        ? id
        : state.lastProductId && next.basket[state.lastProductId]
          ? state.lastProductId
          : null;

    set({
      game: next,
      hasSavedSession: Object.keys(next.basket).length > 0,
      storageWarning: state.storageWarning || !saved,
      lastProductId: nextLastProductId,
      lastChange: {
        before,
        after,
        productId: id,
        delta,
        seq: (state.lastChange?.seq ?? 0) + 1,
      },
      recentMilestones: newlyCrossed.length
        ? newlyCrossed
        : state.recentMilestones,
      milestoneSeq: newlyCrossed.length
        ? state.milestoneSeq + 1
        : state.milestoneSeq,
    });

    triggerTransactionSound(state.soundEnabled, before, after, newlyCrossed);
    return true;
  },

  startHold: (id, sign) => {
    if (get().activeHold) return false;
    set({ activeHold: { id, sign } });
    return true;
  },

  previewHold: (start, preview, id) => {
    const state = get();
    const before = remaining(start);
    const after = remaining(preview);
    const delta = (preview.basket[id] ?? 0) - (start.basket[id] ?? 0);
    set({
      game: preview,
      hasSavedSession: Object.keys(preview.basket).length > 0,
      lastProductId: delta > 0 ? id : state.lastProductId,
      lastChange: {
        before,
        after,
        productId: id,
        delta,
        seq: (state.lastChange?.seq ?? 0) + 1,
      },
    });
  },

  commitHold: (start, preview, id, accumulatedMilestones) => {
    const state = get();
    if (preview === start) {
      if (state.activeHold) set({ activeHold: null });
      return false;
    }
    const before = remaining(start);
    const after = remaining(preview);
    const delta = (preview.basket[id] ?? 0) - (start.basket[id] ?? 0);
    if (delta === 0) {
      if (state.activeHold) set({ activeHold: null });
      return false;
    }

    const newlyCrossed =
      accumulatedMilestones && accumulatedMilestones.length > 0
        ? accumulatedMilestones
        : crossed(start, preview);
    const saved = state.hydrated ? saveLive(preview) : true;
    const nextLastProductId =
      delta > 0
        ? id
        : state.lastProductId && preview.basket[state.lastProductId]
          ? state.lastProductId
          : null;

    set({
      game: preview,
      activeHold: null,
      hasSavedSession: Object.keys(preview.basket).length > 0,
      storageWarning: state.storageWarning || !saved,
      lastProductId: nextLastProductId,
      lastChange: {
        before,
        after,
        productId: id,
        delta,
        seq: (state.lastChange?.seq ?? 0) + 1,
      },
      recentMilestones: newlyCrossed.length
        ? newlyCrossed
        : state.recentMilestones,
      milestoneSeq: newlyCrossed.length
        ? state.milestoneSeq + 1
        : state.milestoneSeq,
    });

    triggerTransactionSound(state.soundEnabled, before, after, newlyCrossed);
    return true;
  },

  cancelHold: () => {
    if (get().activeHold) set({ activeHold: null });
  },

  surpriseBuy: () => {
    const state = get();
    const prev = state.game;
    const { next, itemId } = surpriseWithItem(prev);
    if (!itemId || next === prev) return null;

    const before = remaining(prev);
    const after = remaining(next);
    const newlyCrossed = crossed(prev, next);
    const saved = state.hydrated ? saveLive(next) : true;

    set({
      game: next,
      hasSavedSession: Object.keys(next.basket).length > 0,
      storageWarning: state.storageWarning || !saved,
      lastProductId: itemId,
      lastChange: {
        before,
        after,
        productId: itemId,
        delta: 1,
        seq: (state.lastChange?.seq ?? 0) + 1,
      },
      recentMilestones: newlyCrossed.length
        ? newlyCrossed
        : state.recentMilestones,
      milestoneSeq: newlyCrossed.length
        ? state.milestoneSeq + 1
        : state.milestoneSeq,
    });

    triggerTransactionSound(state.soundEnabled, before, after, newlyCrossed);
    return itemId;
  },

  undoLast: () => {
    const state = get();
    const prev = state.game;
    const next = undo(prev);
    if (next === prev) return false;

    const before = remaining(prev);
    const after = remaining(next);
    const saved = state.hydrated ? saveLive(next) : true;
    const nextLastProductId =
      state.lastProductId && next.basket[state.lastProductId]
        ? state.lastProductId
        : null;

    set({
      game: next,
      hasSavedSession: Object.keys(next.basket).length > 0,
      storageWarning: state.storageWarning || !saved,
      lastProductId: nextLastProductId,
      lastChange: {
        before,
        after,
        productId: null,
        delta: 0,
        seq: (state.lastChange?.seq ?? 0) + 1,
      },
    });

    triggerTransactionSound(state.soundEnabled, before, after, []);
    return true;
  },

  resetSession: () => {
    const state = get();
    const clean = fresh();
    const saved = state.hydrated ? saveLive(clean) : true;
    set({
      game: clean,
      hasSavedSession: false,
      storageWarning: state.storageWarning || !saved,
      lastChange: null,
      lastProductId: null,
      recentMilestones: [],
      milestoneSeq: state.milestoneSeq + 1,
    });
  },

  finishSession: () => {
    const state = get();
    const completedAt = Date.now();
    const frozen: Game = {
      basket: { ...state.game.basket },
      history: [],
      peak: state.game.peak,
    };
    const saved = saveCompleted(frozen, undefined, completedAt);
    const snapshot: CompletedSnapshot = { game: frozen, completedAt };
    set({
      completed: snapshot,
      storageWarning: state.storageWarning || !saved,
    });
    return snapshot;
  },

  playAgain: () => {
    const state = get();
    const clean = fresh();
    const okLive = clearLive();
    const okDone = clearCompleted();
    set({
      game: clean,
      hasSavedSession: false,
      completed: null,
      storageWarning: state.storageWarning || (!okLive && !okDone),
      lastChange: null,
      lastProductId: null,
      recentMilestones: [],
      milestoneSeq: state.milestoneSeq + 1,
    });
  },

  toggleSound: () => {
    const next = !get().soundEnabled;
    saveSoundPref(next);
    set({ soundEnabled: next });
    if (next) {
      playCue("buy", true);
    }
  },

  dismissMilestones: () => set({ recentMilestones: [] }),
}));
