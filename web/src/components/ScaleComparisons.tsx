"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BLOCK_INR, START_INR } from "../data/products.ts";
import { products } from "../helpers/game.ts";
import { money } from "../helpers/report.ts";
import { transition } from "../design/motion.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";
import { ArtworkFigure } from "./ArtworkFigure.tsx";

export type ComparisonMode = "currency" | "time" | "income" | "power";

const TABS: { id: ComparisonMode; label: string }[] = [
  { id: "currency", label: "Currency" },
  { id: "time", label: "Time" },
  { id: "income", label: "Income" },
  { id: "power", label: "Purchasing power" },
];

const DENOMINATIONS = [
  { value: 500, label: "₹500 note" },
  { value: 200, label: "₹200 note" },
  { value: 100, label: "₹100 note" },
] as const;

const DAILY_RATES = [
  { perDay: 100_000, label: "₹1 lakh / day" },
  { perDay: 1_000_000, label: "₹10 lakh / day" },
  { perDay: 10_000_000, label: "₹1 crore / day" },
] as const;

const ANNUAL_INCOMES = [
  { perYear: 1_000_000, label: "₹10 lakh / yr" },
  { perYear: 10_000_000, label: "₹1 crore / yr" },
  { perYear: 100_000_000, label: "₹10 crore / yr" },
] as const;

const FEATURED_POWER_IDS = [
  "cutting-chai",
  "masala-dosa",
  "diamond-necklace",
  "hatchback-car",
  "bengaluru-3bhk",
  "cricket-stadium",
  "regional-airport",
  "automobile-factory",
] as const;

const PRODUCT_BY_ID = new Map(products.map((p) => [p.id, p]));

function formatIndianCount(n: number): string {
  return n.toLocaleString("en-IN");
}

function formatCroreCount(n: number): string {
  if (n >= 1e7) {
    const cr = n / 1e7;
    return `${cr.toLocaleString("en-IN", { maximumFractionDigits: 2 })} crore`;
  }
  if (n >= 1e5) {
    const lk = n / 1e5;
    return `${lk.toLocaleString("en-IN", { maximumFractionDigits: 2 })} lakh`;
  }
  return n.toLocaleString("en-IN");
}

export function ScaleComparisons() {
  const reduced = useReducedMotion();
  const [mode, setMode] = useState<ComparisonMode>("currency");
  const [denom, setDenom] = useState<number>(500);
  const [dailyRate, setDailyRate] = useState<number>(1_000_000);
  const [annualIncome, setAnnualIncome] = useState<number>(10_000_000);
  const [selectedId, setSelectedId] = useState<string>("cutting-chai");

  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const idx = TABS.findIndex((t) => t.id === mode);
      let nextIdx = -1;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % TABS.length;
      else if (e.key === "ArrowLeft")
        nextIdx = (idx - 1 + TABS.length) % TABS.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = TABS.length - 1;

      if (nextIdx >= 0) {
        e.preventDefault();
        setMode(TABS[nextIdx].id);
        tabRefs.current[nextIdx]?.focus();
      }
    },
    [mode],
  );

  // Exact integer math for Currency
  const noteCount = START_INR / denom;
  const bundleCount = noteCount / 100; // 100 notes per standard bank bundle
  // Standard Indian banknote thickness ~0.11 mm => 100 notes = 1.1 cm; 20 cr notes = 22 km
  const stackKm = Math.round((noteCount * 0.00011) / 1000);

  // Exact integer math for Time
  const days = START_INR / dailyRate;
  const years = days / 365.25;
  const lifetimes = years / 80;
  const endYear = 2026 + Math.round(years);
  const oneLifetimePct = Math.max(2, Math.min(100, (80 / years) * 100));

  // Exact integer math for Income
  const incomeYears = START_INR / annualIncome;
  const careers = incomeYears / 40;
  const careerDots = Math.min(250, Math.round(careers));

  // Exact integer math for Purchasing Power (preview only — never mutates store)
  const selectedProduct = useMemo(
    () => PRODUCT_BY_ID.get(selectedId) ?? products[0],
    [selectedId],
  );
  const theoreticalUnits = Math.floor(START_INR / selectedProduct.price);
  const leftoverRupees = START_INR - theoreticalUnits * selectedProduct.price;
  const blocksPerUnit = selectedProduct.price / BLOCK_INR;

  return (
    <section
      id="how-it-works"
      className="band"
      aria-labelledby="scale-section-heading"
    >
      <div className="wrap">
        <div className="section-head">
          <h2 id="scale-section-heading">
            How big is <span className="nowrap">₹10,000 crore</span>?
          </h2>
          <p className="section-sub">
            One lakh crore rupees (<span className="money nowrap">₹1,00,00,00,00,000</span>)
            is too large to picture at a glance. Compare it across notes, days,
            careers, and researched Indian price benchmarks.
          </p>
        </div>

        <div className="compare-card" data-mode={mode}>
          <div
            className="compare-tabs"
            role="tablist"
            aria-label="Wealth comparison perspectives"
            onKeyDown={handleTabKeyDown}
          >
            {TABS.map((tab, i) => (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`compare-tab-${tab.id}`}
                aria-selected={mode === tab.id}
                aria-controls={`compare-panel-${tab.id}`}
                tabIndex={mode === tab.id ? 0 : -1}
                className="compare-tab"
                onClick={() => setMode(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div
            id={`compare-panel-${mode}`}
            role="tabpanel"
            aria-labelledby={`compare-tab-${mode}`}
            className="compare-body"
          >
            <AnimatePresence mode="wait">
              {mode === "currency" && (
                <motion.div
                  key="currency"
                  className="compare-grid"
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={transition("filter", reduced)}
                >
                  <div className="compare-copy">
                    <div className="compare-kicker">Physical banknotes</div>
                    <p className="compare-headline money">
                      {formatCroreCount(noteCount)}{" "}
                      <span className="nowrap">₹{denom} notes</span>
                    </p>
                    <p className="compare-desc">
                      Exact count:{" "}
                      <strong className="money nowrap">
                        {formatIndianCount(noteCount)}
                      </strong>{" "}
                      notes — or{" "}
                      <strong className="money nowrap">
                        {formatCroreCount(bundleCount)}
                      </strong>{" "}
                      bank bundles of 100 notes. Stacked flat at{" "}
                      <strong className="nowrap">0.11 mm per note</strong>, that
                      single column rises roughly{" "}
                      <strong className="nowrap">
                        {formatIndianCount(stackKm)} km
                      </strong>{" "}
                      into the stratosphere.
                    </p>

                    <div
                      className="compare-presets"
                      role="group"
                      aria-label="Choose banknote denomination"
                    >
                      {DENOMINATIONS.map((d) => (
                        <button
                          key={d.value}
                          type="button"
                          className="preset-chip"
                          aria-pressed={denom === d.value}
                          onClick={() => setDenom(d.value)}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>

                    <p className="compare-assumption">
                      Exact note count; stack height assumes 0.11 mm per note.
                    </p>
                  </div>

                  <div className="compare-visual compare-visual-currency">
                    <div className="note-scale-stage" aria-hidden="true">
                      <div className="note-pillar">
                        <div className="note-stack note-stack-sm" />
                        <span className="note-pillar-val">1 bundle</span>
                        <span className="note-pillar-sub">
                          {money(denom * 100)}
                        </span>
                      </div>
                      <div className="note-pillar">
                        <div className="note-stack note-stack-md" />
                        <span className="note-pillar-val">1 block</span>
                        <span className="note-pillar-sub">₹10 crore</span>
                      </div>
                      <div className="note-pillar note-pillar-tall">
                        <div className="note-stack note-stack-lg">
                          <span className="note-altitude-tag nowrap">
                            ~{formatIndianCount(stackKm)} km high
                          </span>
                        </div>
                        <span className="note-pillar-val">Full fortune</span>
                        <span className="note-pillar-sub">
                          {formatCroreCount(noteCount)} notes
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {mode === "time" && (
                <motion.div
                  key="time"
                  className="compare-grid"
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={transition("filter", reduced)}
                >
                  <div className="compare-copy">
                    <div className="compare-kicker">Daily spending horizon</div>
                    <p className="compare-headline money">
                      {formatIndianCount(days)} days{" "}
                      <span className="compare-headline-muted nowrap">
                        (≈{" "}
                        {years >= 100
                          ? formatIndianCount(Math.round(years))
                          : years.toFixed(1)}{" "}
                        years)
                      </span>
                    </p>
                    <p className="compare-desc">
                      If you spent{" "}
                      <strong className="nowrap">{money(dailyRate, true)}</strong>{" "}
                      every single day without earning a rupee of interest, your
                      fortune would last until roughly the year{" "}
                      <strong className="money">{endYear}</strong> — about{" "}
                      <strong className="money">
                        {lifetimes >= 10
                          ? Math.round(lifetimes).toLocaleString("en-IN")
                          : lifetimes.toFixed(1)}
                        ×
                      </strong>{" "}
                      an 80-year human lifespan.
                    </p>

                    <div
                      className="compare-presets"
                      role="group"
                      aria-label="Choose daily spend rate"
                    >
                      {DAILY_RATES.map((r) => (
                        <button
                          key={r.perDay}
                          type="button"
                          className="preset-chip"
                          aria-pressed={dailyRate === r.perDay}
                          onClick={() => setDailyRate(r.perDay)}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>

                    <p className="compare-assumption">
                      Assumes 365.25 days per year, with no interest or inflation.
                    </p>
                  </div>

                  <div className="compare-visual compare-visual-time">
                    <div className="timeline-box">
                      <div className="timeline-header">
                        <span>Today (2026)</span>
                        <strong className="money">
                          Year {endYear}
                        </strong>
                      </div>

                      <div className="timeline-track" aria-hidden="true">
                        <div
                          className="timeline-lifetime"
                          style={{ width: `${oneLifetimePct}%` }}
                        />
                      </div>

                      <div className="timeline-legend">
                        <div className="timeline-legend-item">
                          <span
                            className="swatch"
                            style={{ background: "#1a3a3a" }}
                          />
                          <span>
                            One 80-year lifetime (
                            {oneLifetimePct < 10
                              ? oneLifetimePct.toFixed(1)
                              : Math.round(oneLifetimePct)}
                            %)
                          </span>
                        </div>
                        <div className="timeline-legend-item">
                          <span
                            className="swatch"
                            style={{ background: "#ed8065" }}
                          />
                          <span>
                            Remaining{" "}
                            {years > 80
                              ? `${formatIndianCount(Math.round(years - 80))} years`
                              : "0 years"}
                          </span>
                        </div>
                      </div>

                      <div className="timeline-milestones">
                        <div>
                          <span className="timeline-m-label">Daily burn</span>
                          <strong className="money nowrap">
                            {money(dailyRate)}
                          </strong>
                        </div>
                        <div>
                          <span className="timeline-m-label">Total days</span>
                          <strong className="money nowrap">
                            {formatIndianCount(days)}
                          </strong>
                        </div>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {mode === "income" && (
                <motion.div
                  key="income"
                  className="compare-grid"
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={transition("filter", reduced)}
                >
                  <div className="compare-copy">
                    <div className="compare-kicker">Earning equivalence</div>
                    <p className="compare-headline money">
                      {formatIndianCount(incomeYears)} years
                    </p>
                    <p className="compare-desc">
                      Saving{" "}
                      <strong className="nowrap">
                        {money(annualIncome, true)} every year
                      </strong>{" "}
                      (100% post-tax, zero living costs) would take{" "}
                      <strong className="money">
                        {formatIndianCount(Math.round(careers))} consecutive
                        40-year careers
                      </strong>{" "}
                      to accumulate ₹10,000 crore.
                    </p>

                    <div
                      className="compare-presets"
                      role="group"
                      aria-label="Choose annual income"
                    >
                      {ANNUAL_INCOMES.map((inc) => (
                        <button
                          key={inc.perYear}
                          type="button"
                          className="preset-chip"
                          aria-pressed={annualIncome === inc.perYear}
                          onClick={() => setAnnualIncome(inc.perYear)}
                        >
                          {inc.label}
                        </button>
                      ))}
                    </div>

                    <p className="compare-assumption">
                      Assumes a 40-year career with full savings and no returns.
                    </p>
                  </div>

                  <div className="compare-visual compare-visual-income">
                    <div className="career-matrix-card">
                      <div className="career-matrix-head">
                        <span>Each square = one 40-year career</span>
                        <strong className="money nowrap">
                          {formatIndianCount(Math.round(careers))} careers
                        </strong>
                      </div>

                      <div
                        className="career-dots-grid"
                        aria-hidden="true"
                      >
                        {Array.from({ length: careerDots }).map((_, idx) => (
                          <span
                            key={idx}
                            className="career-dot"
                            data-first={idx === 0 ? "true" : undefined}
                          />
                        ))}
                      </div>

                      <div className="career-matrix-foot">
                        <span>
                          <span
                            className="swatch"
                            style={{ background: "#1a3a3a" }}
                          />
                          Your single 40-year career ({money(annualIncome * 40, true)})
                        </span>
                        {careers > 250 && (
                          <span className="career-more">
                            Showing first 250 of{" "}
                            {formatIndianCount(Math.round(careers))}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {mode === "power" && (
                <motion.div
                  key="power"
                  className="compare-grid"
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={transition("filter", reduced)}
                >
                  <div className="compare-copy">
                    <div className="compare-kicker">
                      Theoretical purchasing power · preview only
                    </div>
                    <p className="compare-headline money">
                      {formatIndianCount(theoreticalUnits)}×{" "}
                      <span className="compare-item-name">
                        {selectedProduct.name}
                      </span>
                    </p>
                    <p className="compare-desc">
                      At{" "}
                      <strong className="money nowrap">
                        {money(selectedProduct.price)}
                      </strong>{" "}
                      per {selectedProduct.unit}, the full fortune divides into{" "}
                      <strong className="money nowrap">
                        {formatCroreCount(theoreticalUnits)}
                      </strong>{" "}
                      units
                      {leftoverRupees > 0
                        ? ` with ${money(leftoverRupees)} left over`
                        : " with ₹0 left over"}
                      . One unit equals{" "}
                      <strong className="money nowrap">
                        {blocksPerUnit < 0.01
                          ? `${(blocksPerUnit * 100).toFixed(4)}% of 1 block`
                          : `${blocksPerUnit.toLocaleString("en-IN", { maximumFractionDigits: 2 })} blocks`}
                      </strong>{" "}
                      on the 1,000-block grid.
                    </p>

                    <div
                      className="compare-presets"
                      role="group"
                      aria-label="Preview catalogue item"
                    >
                      {FEATURED_POWER_IDS.map((id) => {
                        const item = PRODUCT_BY_ID.get(id);
                        if (!item) return null;
                        return (
                          <button
                            key={id}
                            type="button"
                            className="preset-chip"
                            aria-pressed={selectedId === id}
                            onClick={() => setSelectedId(id)}
                          >
                            {item.name}
                          </button>
                        );
                      })}
                    </div>

                    <div className="compare-select-row">
                      <label htmlFor="compare-product-select">
                        Or pick any of the 60 items:
                      </label>
                      <select
                        id="compare-product-select"
                        className="toolbar-select compare-select"
                        value={selectedId}
                        onChange={(e) => setSelectedId(e.target.value)}
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({money(p.price, p.price >= 1e5)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <p className="compare-assumption">
                      Theoretical count ignores shop quantity limits and never
                      changes your basket.
                    </p>
                  </div>

                  <div
                    className="compare-visual compare-visual-power"
                    data-cat={selectedProduct.category}
                  >
                    <div className="power-stage">
                      <div className="power-art-frame">
                        <ArtworkFigure
                          src={selectedProduct.image}
                          alt={selectedProduct.name}
                          label={selectedProduct.name}
                          category={selectedProduct.category}
                          priority
                        />
                      </div>
                      <div className="power-caption-bar">
                        <span>Playable shop cap: {selectedProduct.maxQuantity.toLocaleString("en-IN")}</span>
                        <strong className="money nowrap">
                          {money(selectedProduct.price, selectedProduct.price >= 1e5)}
                        </strong>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
