"use client";

import { useHoldAction } from "../hooks/useHoldAction.ts";
import { useGameStore } from "../store/gameStore.ts";

interface QuantityStepperProps {
  productId: string;
  productName: string;
  quantity: number;
  maxQuantity: number;
  canAffordMore: boolean;
}

export function QuantityStepper({
  productId,
  productName,
  quantity,
  maxQuantity,
  canAffordMore,
}: QuantityStepperProps) {
  const atZero = quantity <= 0;
  const atCap = quantity >= maxQuantity;
  const plusDisabled = atCap || !canAffordMore;

  const isHoldingPlus = useGameStore(
    (s) => s.activeHold?.id === productId && s.activeHold.sign === 1,
  );
  const isHoldingMinus = useGameStore(
    (s) => s.activeHold?.id === productId && s.activeHold.sign === -1,
  );

  const plusHold = useHoldAction(productId, 1, plusDisabled);
  const minusHold = useHoldAction(productId, -1, atZero);

  const reason = atCap
    ? `At limit (${maxQuantity.toLocaleString("en-IN")})`
    : !canAffordMore
      ? "Not enough left"
      : "";

  const reasonId = `step-reason-${productId}`;

  return (
    <div className="product-controls">
      <div className="step" role="group" aria-label={`${productName} quantity`}>
        <button
          type="button"
          className="step-minus"
          disabled={atZero}
          data-holding={isHoldingMinus ? "true" : undefined}
          aria-label={`Remove one ${productName}`}
          onContextMenu={(e) => e.preventDefault()}
          {...minusHold}
        >
          −
        </button>
        <output
          aria-label={`${productName} quantity in basket`}
          aria-live="off"
        >
          {quantity.toLocaleString("en-IN")}
        </output>
        <button
          type="button"
          className="step-plus"
          disabled={plusDisabled}
          data-holding={isHoldingPlus ? "true" : undefined}
          aria-label={`Buy one ${productName}`}
          aria-describedby={reason ? reasonId : undefined}
          onContextMenu={(e) => e.preventDefault()}
          {...plusHold}
        >
          +
        </button>
      </div>
      <div id={reasonId} className="step-reason" aria-live="polite">
        {reason || "\u00A0"}
      </div>
    </div>
  );
}
