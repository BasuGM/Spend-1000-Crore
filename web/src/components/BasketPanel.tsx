"use client";

import { useMemo } from "react";
import { available, type Game } from "../helpers/game.ts";
import { money, report } from "../helpers/report.ts";
import { useHoldAction } from "../hooks/useHoldAction.ts";
import { useGameStore } from "../store/gameStore.ts";

interface BasketItemRowProps {
  id: string;
  name: string;
  category: string;
  price: number;
  qty: number;
  total: number;
  maxQuantity: number;
  canBuyMore: boolean;
}

function BasketItemRow({
  id,
  name,
  category,
  price,
  qty,
  total,
  maxQuantity,
  canBuyMore,
}: BasketItemRowProps) {
  const atCap = qty >= maxQuantity;
  const plusDisabled = atCap || !canBuyMore;

  const isHoldingPlus = useGameStore(
    (s) => s.activeHold?.id === id && s.activeHold.sign === 1,
  );
  const isHoldingMinus = useGameStore(
    (s) => s.activeHold?.id === id && s.activeHold.sign === -1,
  );

  const minusHold = useHoldAction(id, -1, qty <= 0);
  const plusHold = useHoldAction(id, 1, plusDisabled);

  return (
    <li className="basket-row" data-cat={category}>
      <div className="basket-row-info">
        <span className="basket-row-name">{name}</span>
        <span className="basket-row-sub">
          <strong className="nowrap">{money(total, total >= 1e5)}</strong>
          {qty > 1 && (
            <span className="basket-row-unit nowrap">
              {" "}
              ({money(price, price >= 1e5)} each)
            </span>
          )}
        </span>
      </div>

      <div
        className="basket-row-step"
        role="group"
        aria-label={`${name} basket controls`}
      >
        <button
          type="button"
          className="basket-step-btn"
          data-holding={isHoldingMinus ? "true" : undefined}
          aria-label={`Refund one ${name}`}
          onContextMenu={(e) => e.preventDefault()}
          {...minusHold}
        >
          −
        </button>
        <output className="basket-step-qty" aria-live="off">
          {qty.toLocaleString("en-IN")}
        </output>
        <button
          type="button"
          className="basket-step-btn basket-step-plus"
          disabled={plusDisabled}
          data-holding={isHoldingPlus ? "true" : undefined}
          aria-label={`Buy one more ${name}`}
          onContextMenu={(e) => e.preventDefault()}
          {...plusHold}
        >
          +
        </button>
      </div>
    </li>
  );
}

interface BasketPanelProps {
  game: Game;
  onReturnToShop?: () => void;
}

export function BasketPanel({ game, onReturnToShop }: BasketPanelProps) {
  const summary = useMemo(() => report(game), [game]);
  const activeGroups = summary.groups.filter((g) => g.total > 0);

  if (summary.lines.length === 0) {
    return (
      <div className="basket-empty" role="status">
        <p className="basket-empty-title">Your basket is empty</p>
        <p className="basket-empty-desc">
          Pick any item from the catalogue to start chipping away at{" "}
          <span className="nowrap">₹10,000 crore</span>.
        </p>
        {onReturnToShop && (
          <button
            type="button"
            className="btn-secondary"
            onClick={onReturnToShop}
          >
            Browse items
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="basket-panel">
      <div className="basket-summary-strip">
        <span>
          <strong>{summary.distinct}</strong>{" "}
          {summary.distinct === 1 ? "item" : "items"} ·{" "}
          <strong>{summary.units.toLocaleString("en-IN")}</strong>{" "}
          {summary.units === 1 ? "unit" : "units"}
        </span>
        <strong className="money nowrap">{money(summary.spent)}</strong>
      </div>

      <div className="basket-cats" aria-label="Basket category subtotals">
        {activeGroups.map((g) => (
          <div key={g.id} className="basket-cat-pill">
            <span
              className="swatch"
              style={{ background: g.color }}
              aria-hidden="true"
            />
            <span className="basket-cat-name">{g.name}</span>
            <strong className="nowrap">{money(g.total, g.total >= 1e5)}</strong>
          </div>
        ))}
      </div>

      <ul className="basket-list" aria-label="Purchased items">
        {summary.lines.map((line) => (
          <BasketItemRow
            key={line.id}
            id={line.id}
            name={line.name}
            category={line.category}
            price={line.price}
            qty={line.qty}
            total={line.total}
            maxQuantity={line.maxQuantity}
            canBuyMore={available(game, line.id) > 0}
          />
        ))}
      </ul>
    </div>
  );
}
