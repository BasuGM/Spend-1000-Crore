"use client";

import { useCallback, useMemo, useState } from "react";
import { motion } from "motion/react";
import categoriesData from "../data/categories.json";
import { START_INR } from "../data/products.ts";
import type { Game } from "../helpers/game.ts";
import { money, receipt, type report } from "../helpers/report.ts";
import { transition } from "../design/motion.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";
import { getReceiptClosing } from "../lib/personalityMeta.ts";

type ReportResult = ReturnType<typeof report>;

const CATEGORY_COLOR = new Map(categoriesData.map((c) => [c.id, c.color]));
const CATEGORY_NAME = new Map(categoriesData.map((c) => [c.id, c.name]));

const DEFAULT_VISIBLE = 5;

interface ThermalReceiptProps {
  game: Game;
  summary: ReportResult;
  completedAt: number;
  highlightCategory?: string;
}

function TornEdge({ flip = false }: { flip?: boolean }) {
  const teeth = 28;
  const width = 560;
  const step = width / teeth;
  const saw: string[] = [];
  if (!flip) {
    saw.push(`0,10`);
    for (let i = 0; i < teeth; i++) {
      const xMid = i * step + step / 2;
      const xEnd = (i + 1) * step;
      saw.push(`${xMid.toFixed(1)},1.5`);
      saw.push(`${xEnd.toFixed(1)},10`);
    }
    const poly = [...saw, `${width},12`, `0,12`].join(" ");
    return (
      <svg
        className="receipt-edge"
        viewBox={`0 0 ${width} 12`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <polygon points={poly} fill="#FFFDF7" />
        <polyline
          points={saw.join(" ")}
          fill="none"
          stroke="#E5DEC9"
          strokeWidth="1.2"
        />
      </svg>
    );
  }
  saw.push(`${width},2`);
  for (let i = teeth - 1; i >= 0; i--) {
    const xMid = i * step + step / 2;
    const xStart = i * step;
    saw.push(`${xMid.toFixed(1)},10.5`);
    saw.push(`${xStart.toFixed(1)},2`);
  }
  const poly = [`0,0`, `${width},0`, ...saw].join(" ");
  return (
    <svg
      className="receipt-edge"
      viewBox={`0 0 ${width} 12`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polygon points={poly} fill="#FFFDF7" />
      <polyline
        points={saw.join(" ")}
        fill="none"
        stroke="#E5DEC9"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function ThermalReceipt({
  game,
  summary,
  completedAt,
  highlightCategory,
}: ThermalReceiptProps) {
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const visibleLines = expanded
    ? summary.lines
    : summary.lines.slice(0, DEFAULT_VISIBLE);
  const hasMore = summary.lines.length > DEFAULT_VISIBLE;
  const hiddenCount = Math.max(0, summary.lines.length - DEFAULT_VISIBLE);

  const hiddenHighlightCount = useMemo(() => {
    if (!highlightCategory || expanded) return 0;
    return summary.lines
      .slice(DEFAULT_VISIBLE)
      .filter((l) => l.category === highlightCategory).length;
  }, [highlightCategory, expanded, summary.lines]);

  const formattedDate = useMemo(() => {
    if (!completedAt || completedAt <= 0) return "SESSION RECORD";
    try {
      return new Intl.DateTimeFormat("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(completedAt));
    } catch {
      return "SESSION RECORD";
    }
  }, [completedAt]);

  const closingMessage = getReceiptClosing(
    summary.personality,
    summary.left,
    summary.spent,
  );

  const handleCopyText = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(receipt(game));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }, [game]);

  const highlightName = highlightCategory
    ? CATEGORY_NAME.get(highlightCategory)
    : undefined;

  return (
    <motion.section
      className="receipt-section"
      aria-labelledby="receipt-heading"
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={transition("receipt", reduced)}
    >
      <div className="receipt-wrap">
        <TornEdge />

        <div className="receipt thermal-receipt">
          <header className="receipt-head">
            <h2 id="receipt-heading" className="receipt-brand">
              SPEND ₹10,000 CRORE
            </h2>
            <p className="receipt-meta">OFFICIAL ITEMIZED RECEIPT</p>
            <div className="receipt-stamp-row">
              <span>{formattedDate}</span>
              <span>#10K-CR</span>
            </div>
          </header>

          <hr className="receipt-rule" />

          {summary.lines.length === 0 ? (
            <div className="receipt-empty">
              <p>NO ITEMS PURCHASED</p>
              <p className="receipt-empty-sub">
                0 items · 0 units · Full fortune intact
              </p>
            </div>
          ) : (
            <>
              <div className="receipt-col-head" aria-hidden="true">
                <span>ITEM × QTY</span>
                <span>AMOUNT</span>
              </div>

              <ol className="receipt-items">
                {visibleLines.map((item) => {
                  const isMatch = highlightCategory === item.category;
                  const isDimmed = Boolean(
                    highlightCategory && highlightCategory !== item.category,
                  );
                  return (
                    <li
                      key={item.id}
                      className="line receipt-item-row"
                      data-cat={item.category}
                      data-highlighted={isMatch ? "true" : undefined}
                      data-dimmed={isDimmed ? "true" : undefined}
                    >
                      <span className="receipt-item-left">
                        <span
                          className="receipt-cat-dot"
                          style={{
                            background:
                              CATEGORY_COLOR.get(item.category) ?? "#0a0a0a",
                          }}
                          aria-hidden="true"
                        />
                        <span className="receipt-item-name">
                          {item.name}{" "}
                          <span className="receipt-item-qty nowrap">
                            × {item.qty.toLocaleString("en-IN")}
                          </span>
                        </span>
                      </span>
                      <span className="receipt-item-amt money nowrap">
                        {money(item.total)}
                      </span>
                    </li>
                  );
                })}
              </ol>

              {hasMore && (
                <div className="receipt-expand-wrap">
                  {!expanded && hiddenHighlightCount > 0 && highlightName && (
                    <p className="receipt-hidden-note">
                      +{hiddenHighlightCount} more {highlightName}{" "}
                      {hiddenHighlightCount === 1 ? "item" : "items"} below top{" "}
                      {DEFAULT_VISIBLE}
                    </p>
                  )}
                  <button
                    type="button"
                    className="receipt-toggle-btn"
                    aria-expanded={expanded}
                    onClick={() => setExpanded((prev) => !prev)}
                  >
                    {expanded
                      ? `Show top ${DEFAULT_VISIBLE} largest`
                      : `Show all ${summary.lines.length} items (+${hiddenCount} more)`}
                  </button>
                </div>
              )}
            </>
          )}

          <hr className="receipt-rule" />

          {/* Totals always reflect the COMPLETE basket, even when collapsed */}
          <dl className="receipt-totals">
            <div className="line receipt-total-row receipt-total-main">
              <dt>TOTAL SPENT</dt>
              <dd className="money nowrap">{money(summary.spent)}</dd>
            </div>
            <div className="line receipt-total-row">
              <dt>STARTING FORTUNE</dt>
              <dd className="money nowrap">{money(START_INR)}</dd>
            </div>
            <div
              className="line receipt-total-row"
              data-exact-zero={summary.left === 0 ? "true" : undefined}
            >
              <dt>REMAINING BALANCE</dt>
              <dd className="money nowrap">{money(summary.left)}</dd>
            </div>
            <div className="line receipt-total-row receipt-total-counts">
              <dt>BASKET SUMMARY</dt>
              <dd className="nowrap">
                {summary.distinct} {summary.distinct === 1 ? "item" : "items"} ·{" "}
                {summary.units.toLocaleString("en-IN")}{" "}
                {summary.units === 1 ? "unit" : "units"}
              </dd>
            </div>
          </dl>

          <hr className="receipt-rule" />

          <footer className="receipt-footer">
            <p className="receipt-closing">{closingMessage}</p>
            <div className="receipt-barcode" aria-hidden="true">
              {Array.from({ length: 34 }).map((_, i) => (
                <span
                  key={i}
                  style={{
                    width: i % 5 === 0 ? "3px" : i % 3 === 0 ? "2px" : "1px",
                    opacity: i % 4 === 0 ? 0.85 : 0.65,
                  }}
                />
              ))}
            </div>
            <button
              type="button"
              className="receipt-copy-btn"
              onClick={handleCopyText}
            >
              {copied ? "Copied plain-text receipt" : "Copy text receipt"}
            </button>
          </footer>
        </div>

        <TornEdge flip />
      </div>
    </motion.section>
  );
}
