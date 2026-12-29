import {
  amount,
  fresh,
  restore,
  save,
  type Basket,
  type Game,
} from "../helpers/game.ts";
import { START_INR } from "../data/products.ts";

export const LIVE_KEY = "spend.inr.v1";
export const COMPLETED_KEY = "spend.completed.v1";
export const SOUND_KEY = "spend.sound.v1";

export type CompletedSnapshot = {
  game: Game;
  completedAt: number;
};

function getStorage(store?: Storage): Storage | null {
  if (store) return store;
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function restoreLive(store?: Pick<Storage, "getItem">): {
  game: Game;
  hasSaved: boolean;
  storageAvailable: boolean;
} {
  const s = store ?? getStorage();
  if (!s) return { game: fresh(), hasSaved: false, storageAvailable: false };
  try {
    s.getItem(LIVE_KEY);
  } catch {
    return { game: fresh(), hasSaved: false, storageAvailable: false };
  }
  const game = restore(s);
  const hasSaved = Object.keys(game.basket).length > 0;
  return { game, hasSaved, storageAvailable: true };
}

export function saveLive(
  game: Game,
  store?: Pick<Storage, "setItem">,
): boolean {
  const s = store ?? getStorage();
  if (!s) return false;
  return save(game, s);
}

export function clearLive(store?: Pick<Storage, "removeItem">): boolean {
  const s = store ?? getStorage();
  if (!s) return false;
  try {
    s.removeItem(LIVE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Saves the frozen completed snapshot under spend.completed.v1 using a
 * key-remapping adapter so it stays independent of the live basket and
 * distinguishes an intentionally empty finish from a missing session.
 */
export function saveCompleted(
  game: Game,
  store?: Pick<Storage, "setItem">,
  completedAt = Date.now(),
): boolean {
  const s = store ?? getStorage();
  if (!s) return false;
  try {
    // Validate via amount() before persisting
    const total = amount(game.basket);
    const peak = Math.max(game.peak, total);
    s.setItem(
      COMPLETED_KEY,
      JSON.stringify({
        v: 1,
        basket: game.basket,
        peak,
        completedAt,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function restoreCompleted(
  store?: Pick<Storage, "getItem">,
): CompletedSnapshot | null {
  const s = store ?? getStorage();
  if (!s) return null;
  try {
    const raw = s.getItem(COMPLETED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      v?: unknown;
      basket?: unknown;
      peak?: unknown;
      completedAt?: unknown;
    };
    if (
      parsed?.v === 1 &&
      parsed.basket &&
      typeof parsed.basket === "object" &&
      !Array.isArray(parsed.basket) &&
      typeof parsed.peak === "number" &&
      Number.isSafeInteger(parsed.peak) &&
      parsed.peak <= START_INR
    ) {
      const basket = parsed.basket as Basket;
      const total = amount(basket);
      if (parsed.peak < total) return null;
      return {
        game: { basket, history: [], peak: parsed.peak },
        completedAt:
          typeof parsed.completedAt === "number" &&
          Number.isFinite(parsed.completedAt)
            ? parsed.completedAt
            : 0,
      };
    }
  } catch {
    // Corrupt completed storage gracefully treated as absent
  }
  return null;
}

export function clearCompleted(store?: Pick<Storage, "removeItem">): boolean {
  const s = store ?? getStorage();
  if (!s) return false;
  try {
    s.removeItem(COMPLETED_KEY);
    return true;
  } catch {
    return false;
  }
}

export function loadSoundPref(store?: Pick<Storage, "getItem">): boolean {
  const s = store ?? getStorage();
  if (!s) return false;
  try {
    return s.getItem(SOUND_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveSoundPref(
  enabled: boolean,
  store?: Pick<Storage, "setItem">,
): boolean {
  const s = store ?? getStorage();
  if (!s) return false;
  try {
    s.setItem(SOUND_KEY, enabled ? "1" : "0");
    return true;
  } catch {
    return false;
  }
}
