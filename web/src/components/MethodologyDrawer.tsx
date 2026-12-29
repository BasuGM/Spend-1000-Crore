"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { transition } from "../design/motion.ts";
import { useFocusTrap } from "../hooks/useFocusTrap.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";

interface MethodologyDrawerProps {
  open: boolean;
  onClose: () => void;
}

const BASIS_LIST = [
  {
    term: "Menu & retail",
    desc: "Uses a specified published menu or direct retail example (e.g., ₹15 Amboli cutting chai, ₹99,900 smartphone rounded to ₹1,00,000).",
  },
  {
    term: "Listing",
    desc: "Covers property asking prices or quoted vehicle prices (mixing on-road and ex-showroom examples as cited).",
  },
  {
    term: "Deal",
    desc: "Uses a reported historical transaction (such as marquee Mumbai or Gurugram residential sales).",
  },
  {
    term: "Project",
    desc: "Uses reported capital expenditure — sometimes a planned project budget or a single corridor/phase component.",
  },
  {
    term: "Estimate",
    desc: "Selects a representative value within a quoted range or scales an industry unit rate.",
  },
  {
    term: "Proxy",
    desc: "Uses a related asset where direct public pricing equivalence is limited (such as a business division or secondary island listing).",
  },
] as const;

export function MethodologyDrawer({ open, onClose }: MethodologyDrawerProps) {
  const reduced = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useFocusTrap({
    open,
    containerRef: panelRef,
    initialFocusRef: closeBtnRef,
    onClose,
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="drawer-backdrop"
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
            ref={panelRef}
            className="drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="methodology-title"
            tabIndex={-1}
            initial={reduced ? { opacity: 0 } : { x: "100%" }}
            animate={reduced ? { opacity: 1 } : { x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: "100%" }}
            transition={transition("drawer", reduced)}
          >
            <div className="drawer-header">
              <div className="drawer-title-group">
                <span className="drawer-cat-tag">
                  Reviewed 29 December 2026
                </span>
                <h2 id="methodology-title">Pricing methodology</h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="drawer-close"
                onClick={onClose}
                aria-label="Close pricing methodology"
              >
                ×
              </button>
            </div>

            <div className="drawer-body">
              <section className="drawer-section">
                <h3>Fixed gameplay values in INR</h3>
                <p className="drawer-desc">
                  The 60 prices are fixed integer-rupee gameplay values curated
                  for comparison across Indian cities, dates, and public
                  reports. None represents a national average, and original
                  nominal figures are preserved without inflation adjustments.
                </p>
                <p className="drawer-desc">
                  Acquisition taxes, land, import duties, operating expenses,
                  and financing are included only to the extent already present
                  in the cited reference. Every item&apos;s benchmark, basis,
                  review date, and publisher link can be inspected via the{" "}
                  <strong>i</strong> button on its product card.
                </p>
              </section>

              <section className="drawer-section">
                <h3>Pricing basis definitions</h3>
                <dl className="methodology-dl">
                  {BASIS_LIST.map((item) => (
                    <div key={item.term} className="methodology-dl-row">
                      <dt>{item.term}</dt>
                      <dd>{item.desc}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="drawer-section">
                <h3>Rounding &amp; theoretical scale</h3>
                <p className="drawer-desc">
                  Card values are rounded for clean scanning while keeping
                  meaningful precision (for instance, ₹269 becomes ₹270 while
                  ₹707 crore stays exact). Theoretical counts divide your
                  balance by price and round down (
                  <code>floor(balance / price)</code>), separate from playable
                  quantity caps.
                </p>
                <p className="drawer-desc">
                  Opening a shop, acquiring a business, and funding public
                  infrastructure are distinct spending scenarios — civic assets
                  represent funding equivalent projects rather than private
                  ownership.
                </p>
              </section>

              <section className="drawer-section methodology-callout">
                <h3>Source verification notes</h3>
                <p className="drawer-desc">
                  Evidence was collected from public search extracts; dynamic
                  property and retail listings may change over time. Before any
                  commercial public launch, re-verify the island asking price,
                  aircraft and yacht ranges, variable jewellery prices, business
                  setup budgets, property listings, hotel development asset,
                  software division proxy, elevated metro corridor range,
                  regional international airport, township agreement, and
                  highway scope against primary documents.
                </p>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
