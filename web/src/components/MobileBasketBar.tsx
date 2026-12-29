"use client";

import { useMemo, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Game } from "../helpers/game.ts";
import { money, report } from "../helpers/report.ts";
import { transition } from "../design/motion.ts";
import { useFocusTrap } from "../hooks/useFocusTrap.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";
import { BasketPanel } from "./BasketPanel.tsx";

interface MobileBasketBarProps {
  game: Game;
  open: boolean;
  canUndo: boolean;
  onOpen: () => void;
  onClose: () => void;
  onUndo: () => void;
  onResetRequest: () => void;
  onFinishRequest: () => void;
}

export function MobileBasketBar({
  game,
  open,
  canUndo,
  onOpen,
  onClose,
  onUndo,
  onResetRequest,
  onFinishRequest,
}: MobileBasketBarProps) {
  const reduced = useReducedMotion();
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useFocusTrap({
    open,
    containerRef: sheetRef,
    initialFocusRef: closeBtnRef,
    onClose,
  });

  const summary = useMemo(() => report(game), [game]);
  const hasItems = summary.lines.length > 0;

  return (
    <>
      <div className="mobile-basket-bar" role="region" aria-label="Basket bar">
        <button
          type="button"
          className="mobile-basket-trigger"
          aria-expanded={open}
          aria-controls="mobile-basket-sheet"
          onClick={open ? onClose : onOpen}
        >
          <span className="mobile-basket-label">
            Basket
            {summary.distinct > 0 ? ` (${summary.distinct})` : ""}
          </span>
          <span className="mobile-basket-spent nowrap">
            {summary.spent > 0
              ? `${money(summary.spent, summary.spent >= 1e5)} spent`
              : "Empty"}
          </span>
        </button>

        <div className="mobile-basket-actions">
          <button
            type="button"
            className="btn-secondary mobile-undo-btn"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo last transaction"
          >
            Undo
          </button>
          <button
            type="button"
            className="primary mobile-finish-btn"
            onClick={onFinishRequest}
          >
            Finish
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            className="sheet-backdrop"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={transition("drawer", reduced)}
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose();
            }}
          >
            <motion.div
              ref={sheetRef}
              id="mobile-basket-sheet"
              className="sheet-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-basket-title"
              tabIndex={-1}
              initial={reduced ? { opacity: 0 } : { y: "100%" }}
              animate={reduced ? { opacity: 1 } : { y: 0 }}
              exit={reduced ? { opacity: 0 } : { y: "100%" }}
              transition={transition("drawer", reduced)}
            >
              <div className="drawer-header">
                <div className="drawer-title-group">
                  <span className="drawer-cat-tag">
                    Remaining: {money(summary.left)}
                  </span>
                  <h2 id="mobile-basket-title">Your basket</h2>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  className="drawer-close"
                  onClick={onClose}
                  aria-label="Close basket"
                >
                  ×
                </button>
              </div>

              <div className="sheet-body">
                <BasketPanel game={game} onReturnToShop={onClose} />
              </div>

              <div className="sheet-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={!hasItems}
                  onClick={() => {
                    onClose();
                    onResetRequest();
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    onClose();
                    onFinishRequest();
                  }}
                >
                  Finish &amp; see report
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
