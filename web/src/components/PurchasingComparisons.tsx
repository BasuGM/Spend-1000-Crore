"use client";

import { useMemo } from "react";
import { products, remaining, type Game } from "../helpers/game.ts";
import { comparisons, report } from "../helpers/report.ts";

const PRODUCT_BY_ID = new Map(products.map((p) => [p.id, p]));
const PRODUCT_BY_NAME = new Map(products.map((p) => [p.name, p]));

// Relatable anchors across everyday, middle-class milestone, and mega-scale tiers
const REMAINING_ANCHOR_IDS = [
  "cutting-chai",
  "hatchback-car",
  "bengaluru-3bhk",
  "cricket-stadium",
  "regional-airport",
] as const;

const EQUIV_ANCHOR_IDS = [
  "cutting-chai",
  "monthly-groceries",
  "smartphone",
  "hatchback-car",
  "bengaluru-3bhk",
] as const;

function formatCount(n: number): string {
  return n.toLocaleString("en-IN");
}

interface PurchasingComparisonsProps {
  game: Game;
  lastProductId: string | null;
}

export function PurchasingComparisons({
  game,
  lastProductId,
}: PurchasingComparisonsProps) {
  const left = remaining(game);

  const effectiveLastId = useMemo(() => {
    if (lastProductId && game.basket[lastProductId]) return lastProductId;
    const r = report(game);
    return r.largest?.id ?? null;
  }, [game, lastProductId]);

  const lastProduct = effectiveLastId
    ? PRODUCT_BY_ID.get(effectiveLastId) ?? null
    : null;

  const { remainingPicks, lastEquivalents } = useMemo(() => {
    const all = comparisons(game, effectiveLastId ?? undefined);
    const byId = new Map(
      all
        .map((c) => {
          const prod = PRODUCT_BY_NAME.get(c.name);
          return prod ? ([prod.id, c] as const) : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null),
    );

    // Pick 3 well-spaced non-zero remaining balance equivalents
    const picks: { name: string; count: number }[] = [];
    for (const id of REMAINING_ANCHOR_IDS) {
      const entry = byId.get(id);
      if (entry && entry.remainingUnits >= 1) {
        picks.push({ name: entry.name, count: entry.remainingUnits });
      }
      if (picks.length === 3) break;
    }
    if (picks.length < 3 && left > 0) {
      for (const entry of all) {
        if (
          entry.remainingUnits >= 1 &&
          !picks.some((p) => p.name === entry.name)
        ) {
          picks.push({ name: entry.name, count: entry.remainingUnits });
          if (picks.length === 3) break;
        }
      }
    }

    // Pick up to 2 punchy last-purchase equivalents where perLastUnit >= 2
    const equivs: { name: string; count: number }[] = [];
    if (effectiveLastId) {
      for (const id of EQUIV_ANCHOR_IDS) {
        const entry = byId.get(id);
        if (entry && entry.perLastUnit >= 2) {
          equivs.push({ name: entry.name, count: entry.perLastUnit });
        }
        if (equivs.length === 2) break;
      }
      if (equivs.length < 2) {
        for (const entry of all) {
          if (
            entry.perLastUnit >= 2 &&
            !equivs.some((e) => e.name === entry.name)
          ) {
            equivs.push({ name: entry.name, count: entry.perLastUnit });
            if (equivs.length === 2) break;
          }
        }
      }
    }

    return { remainingPicks: picks, lastEquivalents: equivs };
  }, [game, effectiveLastId, left]);

  return (
    <section className="scale-panel" aria-label="Purchasing power comparisons">
      <div className="scale-panel-head">
        <span className="grid-title">Scale in perspective</span>
      </div>

      {left === 0 ? (
        <p className="scale-zero-note">
          ₹0 remaining — every last rupee of the ₹10,000 crore fortune is spent.
        </p>
      ) : remainingPicks.length > 0 ? (
        <div className="scale-group">
          <p className="scale-group-label">Remaining balance could still buy</p>
          <ul className="scale-list">
            {remainingPicks.map((item) => (
              <li key={item.name} className="scale-row">
                <span className="scale-row-name">{item.name}</span>
                <strong className="scale-row-val nowrap">
                  {formatCount(item.count)}×
                </strong>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="scale-zero-note">
          Remaining balance is below the price of the cheapest item (₹15).
        </p>
      )}

      {lastProduct && lastEquivalents.length > 0 && (
        <div className="scale-group scale-group-divider">
          <p className="scale-group-label">
            1 {lastProduct.name} equals
          </p>
          <ul className="scale-list">
            {lastEquivalents.map((item) => (
              <li key={item.name} className="scale-row">
                <span className="scale-row-name">{item.name}</span>
                <strong className="scale-row-val nowrap">
                  {formatCount(item.count)}×
                </strong>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="scale-footnote">
        Theoretical count ignoring item quantity limits.
      </p>
    </section>
  );
}
