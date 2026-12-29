import { surprise, type Game } from "../helpers/game.ts";

export function surpriseWithItem(
  game: Game,
  rng: () => number = Math.random,
): { next: Game; itemId: string | null } {
  const next = surprise(game, rng);
  if (next === game) return { next, itemId: null };
  for (const [id, qty] of Object.entries(next.basket)) {
    if ((game.basket[id] ?? 0) !== qty) {
      return { next, itemId: id };
    }
  }
  return { next, itemId: null };
}
