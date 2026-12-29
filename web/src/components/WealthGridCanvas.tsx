"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Game } from "../helpers/game.ts";
import { drawGrid, grid, money, report, type Slice } from "../helpers/report.ts";
import { durations } from "../design/motion.ts";
import { BLOCK_INR } from "../data/products.ts";
import categoriesData from "../data/categories.json";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";

const CATEGORY_META = categoriesData.map((c) => ({
  id: c.id,
  name: c.name,
  color: c.color,
}));
const CATEGORY_NAME_MAP = new Map(CATEGORY_META.map((c) => [c.id, c.name]));
const CATEGORY_COLOR_MAP = new Map(CATEGORY_META.map((c) => [c.id, c.color]));

/**
 * Packs arbitrary per-category rupee totals into the exact 1,000-block layout
 * used by helpers/report.ts#grid() so intermediate 350ms animation frames
 * match the exact category stacking and mixed-block geometry.
 */
function buildCellsFromTotals(totals: readonly number[]): Slice[][] {
  const cells = Array.from({ length: 1000 }, (): Slice[] => []);
  let cursor = 0;
  for (let i = 0; i < CATEGORY_META.length; i++) {
    const meta = CATEGORY_META[i];
    let rest = Math.max(0, Math.round(totals[i] ?? 0));
    while (rest > 0 && cursor < 1000 * BLOCK_INR) {
      const idx = Math.floor(cursor / BLOCK_INR);
      const offset = cursor % BLOCK_INR;
      const rupees = Math.min(rest, BLOCK_INR - offset);
      cells[idx].push({
        id: meta.id,
        color: meta.color,
        offset,
        rupees,
      });
      cursor += rupees;
      rest -= rupees;
    }
  }
  return cells;
}

function drawCanvasFrame(
  canvas: HTMLCanvasElement,
  cells: Slice[][],
  cssWidth: number,
  highlight: string | undefined,
  activeCell: number | null,
  showSubpixelCue: boolean,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const width = Math.max(120, cssWidth);
  const height = (width * 25) / 40;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const targetW = Math.round(width * dpr);
  const targetH = Math.round(height * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  drawGrid(ctx, cells, 0, 0, width, highlight);

  // Give subpixel purchases (like ₹15 cutting chai) a crisp 1.5px leading-edge
  // visibility cue in Block #1 while keeping true fractional geometry intact.
  if (showSubpixelCue && cells[0]?.length > 0) {
    const pitch = width / 40;
    const size = pitch * 0.86;
    const firstSlice = cells[0][0];
    const dimmed = highlight && highlight !== firstSlice.id;
    ctx.fillStyle = firstSlice.color + (dimmed ? "66" : "");
    ctx.fillRect(0, 0, Math.max(1.5, pitch * 0.24), size);
  }

  if (activeCell !== null && activeCell >= 0 && activeCell < 1000) {
    const pitch = width / 40;
    const size = pitch * 0.86;
    const col = activeCell % 40;
    const row = Math.floor(activeCell / 40);
    ctx.strokeStyle = "#0a0a0a";
    ctx.lineWidth = Math.max(1.4, pitch * 0.16);
    ctx.strokeRect(
      col * pitch - 0.5,
      row * pitch - 0.5,
      size + 1,
      size + 1,
    );
  }
}

interface WealthGridCanvasProps {
  game: Game;
  highlightCategory?: string;
  onHighlightChange?: (categoryId: string | undefined) => void;
  showCategoryTable?: boolean;
}

export function WealthGridCanvas({
  game,
  highlightCategory,
  onHighlightChange,
  showCategoryTable = true,
}: WealthGridCanvasProps) {
  const reduced = useReducedMotion();
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [cssWidth, setCssWidth] = useState(312);
  const [activeCell, setActiveCell] = useState<number | null>(null);
  const [internalPinned, setInternalPinned] = useState<string | undefined>(
    undefined,
  );
  const [hoveredCat, setHoveredCat] = useState<string | undefined>(undefined);

  const cells = useMemo(() => grid(game), [game]);
  const summary = useMemo(() => report(game), [game]);
  const targetTotals = useMemo(
    () => summary.groups.map((g) => g.total),
    [summary],
  );

  const effectiveHighlight =
    highlightCategory ?? hoveredCat ?? internalPinned;

  const isMicroPurchase = summary.spent > 0 && summary.spent < 10_000_000;

  // Store latest paint parameters in refs so rAF animation never restarts on hover/focus
  const paintedTotalsRef = useRef<number[]>(targetTotals);
  const animRef = useRef<{
    rafId: number;
    from: number[];
    to: number[];
    startTime: number;
  } | null>(null);
  const paintParamsRef = useRef({
    cssWidth,
    highlight: effectiveHighlight,
    activeCell,
    showSubpixelCue: isMicroPurchase,
    exactCells: cells,
  });

  paintParamsRef.current = {
    cssWidth,
    highlight: effectiveHighlight,
    activeCell,
    showSubpixelCue: isMicroPurchase,
    exactCells: cells,
  };

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const updateWidth = () => {
      const inner = el.clientWidth - 16; // 8px padding each side
      if (inner > 40) setCssWidth(inner);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Animate transitions smoothly over 350ms when category totals change; zero idle rAF
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const prevTotals = paintedTotalsRef.current;
    const changed = targetTotals.some((v, i) => v !== (prevTotals[i] ?? 0));

    if (!changed || reduced) {
      if (animRef.current) {
        window.cancelAnimationFrame(animRef.current.rafId);
        animRef.current = null;
      }
      paintedTotalsRef.current = [...targetTotals];
      const p = paintParamsRef.current;
      drawCanvasFrame(
        canvas,
        p.exactCells,
        p.cssWidth,
        p.highlight,
        p.activeCell,
        p.showSubpixelCue,
      );
      return;
    }

    if (animRef.current) {
      window.cancelAnimationFrame(animRef.current.rafId);
    }

    const from = [...paintedTotalsRef.current];
    const to = [...targetTotals];
    const startTime = performance.now();

    const tick = (now: number) => {
      const el = canvasRef.current;
      if (!el) {
        animRef.current = null;
        return;
      }
      const u = Math.min(1, Math.max(0, (now - startTime) / durations.grid));
      const eased = 1 - (1 - u) ** 3;
      const p = paintParamsRef.current;

      if (u >= 1) {
        paintedTotalsRef.current = to;
        animRef.current = null;
        drawCanvasFrame(
          el,
          p.exactCells,
          p.cssWidth,
          p.highlight,
          p.activeCell,
          p.showSubpixelCue,
        );
        return;
      }

      const current = from.map((a, i) => a + (to[i] - a) * eased);
      paintedTotalsRef.current = current;
      const interpSpent = current.reduce((s, x) => s + x, 0);
      drawCanvasFrame(
        el,
        buildCellsFromTotals(current),
        p.cssWidth,
        p.highlight,
        p.activeCell,
        interpSpent > 0 && interpSpent < 10_000_000,
      );

      if (animRef.current) {
        animRef.current.rafId = window.requestAnimationFrame(tick);
      }
    };

    animRef.current = {
      rafId: window.requestAnimationFrame(tick),
      from,
      to,
      startTime,
    };

    return () => {
      if (animRef.current) {
        window.cancelAnimationFrame(animRef.current.rafId);
        animRef.current = null;
      }
    };
  }, [targetTotals, reduced]);

  // Immediate repaint when width, highlight, or inspected cell changes (without restarting fill animation)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || animRef.current) return;
    drawCanvasFrame(
      canvas,
      cells,
      cssWidth,
      effectiveHighlight,
      activeCell,
      isMicroPurchase,
    );
  }, [cells, cssWidth, effectiveHighlight, activeCell, isMicroPurchase]);

  const cellIndexFromEvent = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const col = Math.min(
        39,
        Math.max(0, Math.floor(((e.clientX - rect.left) / rect.width) * 40)),
      );
      const row = Math.min(
        24,
        Math.max(0, Math.floor(((e.clientY - rect.top) / rect.height) * 25)),
      );
      return row * 40 + col;
    },
    [],
  );

  const handleCanvasKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLCanvasElement>) => {
      if (e.key === "Escape") {
        setActiveCell(null);
        return;
      }
      const stepMap: Record<string, number> = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowDown: 40,
        ArrowUp: -40,
      };
      if (e.key in stepMap) {
        e.preventDefault();
        setActiveCell((prev) => {
          const base = prev ?? 0;
          return Math.min(999, Math.max(0, base + stepMap[e.key]));
        });
      } else if (e.key === "Home") {
        e.preventDefault();
        setActiveCell(0);
      } else if (e.key === "End") {
        e.preventDefault();
        setActiveCell(999);
      }
    },
    [],
  );

  const toggleCategoryPin = useCallback(
    (catId: string) => {
      if (onHighlightChange) {
        onHighlightChange(highlightCategory === catId ? undefined : catId);
      } else {
        setInternalPinned((prev) => (prev === catId ? undefined : catId));
      }
    },
    [highlightCategory, onHighlightChange],
  );

  // Clear pinned highlight if category is refunded back to ₹0
  useEffect(() => {
    if (
      internalPinned &&
      !summary.groups.some((g) => g.id === internalPinned && g.total > 0)
    ) {
      setInternalPinned(undefined);
    }
  }, [internalPinned, summary.groups]);

  const inspectedIndex = activeCell ?? (summary.spent > 0 ? 0 : null);
  const inspectedSlices: Slice[] =
    inspectedIndex !== null ? cells[inspectedIndex] ?? [] : [];
  const inspectedSpent = inspectedSlices.reduce((s, x) => s + x.rupees, 0);
  const inspectedUnused = BLOCK_INR - inspectedSpent;

  const firstBlockRatio = Math.min(1, summary.spent / BLOCK_INR);
  const firstBlockPct = (firstBlockRatio * 100).toFixed(6);
  const magnifierFillPct = Math.max(
    1.5,
    Math.min(100, (summary.spent / 10_000_000) * 100),
  );

  const activeGroups = summary.groups.filter((g) => g.total > 0);
  const blocksUsed = (summary.spent / BLOCK_INR).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });

  const pinnedName = internalPinned
    ? CATEGORY_NAME_MAP.get(internalPinned)
    : undefined;

  return (
    <div className="grid-card">
      <div className="grid-header">
        <span className="grid-title">1,000-block grid</span>
        <span className="grid-scale nowrap">
          ₹10 cr each · {blocksUsed} used
        </span>
      </div>

      <div ref={wrapRef} className="grid-canvas-wrap">
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="img"
          aria-label={`Wealth visualization grid of 1,000 blocks, 40 columns by 25 rows. ${summary.spent > 0 ? `${money(summary.spent)} spent across ${blocksUsed} blocks.` : "All 1,000 blocks unspent."} Use arrow keys or pointer to inspect individual blocks.`}
          onPointerMove={(e) => setActiveCell(cellIndexFromEvent(e))}
          onPointerDown={(e) => setActiveCell(cellIndexFromEvent(e))}
          onPointerLeave={() => setActiveCell(null)}
          onFocus={() => setActiveCell((prev) => prev ?? 0)}
          onBlur={() => setActiveCell(null)}
          onKeyDown={handleCanvasKeyDown}
        />
      </div>

      {isMicroPurchase && (
        <div className="micro-callout" role="status">
          <div className="micro-callout-head">
            <span className="nowrap">Block #1 magnifier</span>
            <strong className="nowrap">{firstBlockPct}% of 1 block</strong>
          </div>
          <div className="micro-bar-track" aria-hidden="true">
            <div
              className="micro-bar-fill"
              style={{
                width: `${magnifierFillPct}%`,
                background:
                  CATEGORY_COLOR_MAP.get(cells[0]?.[0]?.id ?? "everyday") ??
                  "#56A9E0",
              }}
            />
          </div>
          <div className="micro-callout-foot">
            <span className="nowrap">{money(summary.spent)}</span> of{" "}
            <span className="nowrap">₹10,00,00,000</span> · zoomed ×10
          </div>
        </div>
      )}

      <div className="grid-inspector" aria-live="polite">
        {inspectedIndex === null ? (
          <span>
            Each square equals <span className="nowrap">₹10 crore</span>. Hover,
            tap, or use arrow keys on the grid to inspect blocks.
          </span>
        ) : inspectedSlices.length === 0 ? (
          <span>
            <strong>Block #{inspectedIndex + 1}</strong> · Unspent (
            <span className="nowrap">{money(BLOCK_INR)}</span> available)
          </span>
        ) : (
          <div className="inspector-slices">
            <div className="inspector-head">
              <strong>Block #{inspectedIndex + 1}</strong>
              <span className="inspector-meta nowrap">
                {inspectedUnused > 0
                  ? `${money(inspectedUnused)} unused`
                  : "Full block"}
              </span>
            </div>
            <div className="inspector-list">
              {inspectedSlices.map((s) => (
                <span key={`${s.id}-${s.offset}`} className="inspector-chip">
                  <span
                    className="swatch"
                    style={{ background: s.color }}
                    aria-hidden="true"
                  />
                  <span>{CATEGORY_NAME_MAP.get(s.id) ?? s.id}</span>{" "}
                  <strong className="nowrap">{money(s.rupees)}</strong>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {pinnedName && (
        <div className="grid-highlight-bar">
          <span>
            Highlighting <strong>{pinnedName}</strong>
          </span>
          <button
            type="button"
            className="toolbar-clear-link"
            onClick={() => setInternalPinned(undefined)}
          >
            Show all
          </button>
        </div>
      )}

      {showCategoryTable && (
        <table className="cat-table" aria-label="Category spending breakdown">
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">Blocks</th>
              <th scope="col">Spent</th>
            </tr>
          </thead>
          <tbody>
            {activeGroups.length === 0 ? (
              <tr>
                <td colSpan={3} className="cat-table-empty">
                  No spending yet — try a ₹15 chai or a ₹1,405 crore airport to
                  compare scale.
                </td>
              </tr>
            ) : (
              activeGroups.map((g) => {
                const catBlocks = g.total / BLOCK_INR;
                const blockText =
                  catBlocks < 0.01
                    ? "<0.01"
                    : catBlocks.toLocaleString("en-IN", {
                        maximumFractionDigits: 2,
                      });
                const isHighlighted = effectiveHighlight === g.id;
                const isDimmed = Boolean(
                  effectiveHighlight && effectiveHighlight !== g.id,
                );
                return (
                  <tr
                    key={g.id}
                    data-highlighted={isHighlighted ? "true" : undefined}
                    data-dimmed={isDimmed ? "true" : undefined}
                    onMouseEnter={() => setHoveredCat(g.id)}
                    onMouseLeave={() => setHoveredCat(undefined)}
                  >
                    <td>
                      <button
                        type="button"
                        className="cat-row-btn"
                        aria-pressed={internalPinned === g.id}
                        onClick={() => toggleCategoryPin(g.id)}
                        onFocus={() => setHoveredCat(g.id)}
                        onBlur={() => setHoveredCat(undefined)}
                      >
                        <span
                          className="swatch"
                          style={{ background: g.color }}
                          aria-hidden="true"
                        />
                        <span>{g.name}</span>
                      </button>
                    </td>
                    <td>{blockText}</td>
                    <td className="nowrap">{money(g.total)}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      )}
    </div>
  );
}
