"use client";

import { useEffect, useRef, useState } from "react";
import { counter } from "../design/motion.ts";
import { balanceFeedback, progressLabel } from "../helpers/display.ts";
import { money } from "../helpers/report.ts";
import { START_INR } from "../data/products.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";
import type { LastChange } from "../store/gameStore.ts";

interface AnimatedBalanceProps {
  remainingRupees: number;
  lastChange: LastChange | null;
  isHolding?: boolean;
}

export function AnimatedBalance({
  remainingRupees,
  lastChange,
  isHolding = false,
}: AnimatedBalanceProps) {
  const reduced = useReducedMotion();
  const [displayed, setDisplayed] = useState(remainingRupees);
  const animRef = useRef<ReturnType<typeof counter> | null>(null);
  const lastGoalRef = useRef(remainingRupees);

  useEffect(() => {
    const c = counter(remainingRupees, (val) => setDisplayed(val));
    animRef.current = c;
    lastGoalRef.current = remainingRupees;
    return () => {
      c.cancel();
      animRef.current = null;
    };
    // Initialize once; subsequent updates retarget cleanly via animRef.current.update
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (remainingRupees === lastGoalRef.current) return;
    lastGoalRef.current = remainingRupees;

    if (!animRef.current) {
      setDisplayed(remainingRupees);
      return;
    }
    // Retarget smoothly from current displayed amount; instant if reduced motion
    animRef.current.update(remainingRupees, reduced);
  }, [remainingRupees, reduced]);

  const spent = START_INR - remainingRupees;
  const pctLabel = progressLabel(spent);
  const fb = lastChange
    ? balanceFeedback(lastChange.before, lastChange.after)
    : null;
  const deltaDir =
    lastChange && lastChange.after < lastChange.before
      ? "debit"
      : lastChange && lastChange.after > lastChange.before
        ? "refund"
        : null;

  return (
    <div className="wealth-summary">
      <div className="wealth-top-row">
        <span className="wealth-label">Remaining balance</span>
        <span
          className="wealth-percent"
          data-complete={remainingRupees === 0 ? "true" : "false"}
        >
          {pctLabel} spent
        </span>
      </div>

      <output
        className="wealth-balance nowrap"
        aria-label={`Remaining balance ${money(remainingRupees)}`}
        title={money(remainingRupees)}
      >
        {money(displayed)}
      </output>

      <div className="wealth-subrow">
        <span className="wealth-spent-text">
          Spent: <span className="nowrap">{money(spent)}</span>
        </span>
        {fb && fb.delta && deltaDir && (
          <span
            className="delta-pill nowrap"
            data-dir={deltaDir}
            aria-live={isHolding ? "off" : "polite"}
          >
            {fb.delta}
          </span>
        )}
      </div>
    </div>
  );
}
