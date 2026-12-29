"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import categoriesData from "../data/categories.json";
import type { Category } from "../data/products.ts";
import { transition } from "../design/motion.ts";
import { useFocusTrap } from "../hooks/useFocusTrap.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";

export type SortMode = "default" | "asc" | "desc";

export interface SurpriseToast {
  productId: string;
  productName: string;
  priceFormatted: string;
  hiddenByFilters: boolean;
  seq: number;
}

interface ShopToolbarProps {
  query: string;
  category: Category | "";
  sort: SortMode;
  affordable: boolean;
  totalCount: number;
  visibleCount: number;
  categoryCounts: Record<string, number>;
  canSurprise: boolean;
  hasActiveFilters: boolean;
  surpriseToast: SurpriseToast | null;
  onQueryChange: (value: string) => void;
  onCategoryChange: (value: Category | "") => void;
  onSortChange: (value: SortMode) => void;
  onAffordableToggle: () => void;
  onSurprise: () => void;
  onClearFilters: () => void;
  onUndoSurprise: () => void;
  onDismissToast: () => void;
}

const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "default", label: "Featured order" },
  { value: "asc", label: "Price: Low to high" },
  { value: "desc", label: "Price: High to low" },
];

export function ShopToolbar({
  query,
  category,
  sort,
  affordable,
  totalCount,
  visibleCount,
  categoryCounts,
  canSurprise,
  hasActiveFilters,
  surpriseToast,
  onQueryChange,
  onCategoryChange,
  onSortChange,
  onAffordableToggle,
  onSurprise,
  onClearFilters,
  onUndoSurprise,
  onDismissToast,
}: ShopToolbarProps) {
  const reduced = useReducedMotion();
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useFocusTrap({
    open: filterSheetOpen,
    containerRef: sheetRef,
    initialFocusRef: closeBtnRef,
    onClose: () => setFilterSheetOpen(false),
  });

  const secondaryFilterCount = (sort !== "default" ? 1 : 0) + (affordable ? 1 : 0);

  return (
    <div className="shop-controls" role="region" aria-label="Catalogue filters">
      <div className="toolbar toolbar-primary">
        <div className="search-field">
          <svg
            className="search-icon"
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="9"
              cy="9"
              r="6"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M13.5 13.5L17.5 17.5"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <input
            type="search"
            className="search-input"
            data-has-query={query ? "true" : undefined}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search items…"
            aria-label="Search products"
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onQueryChange("")}
              aria-label="Clear search"
            >
              ×
            </button>
          )}
        </div>

        {/* Desktop inline Sort & Affordable controls */}
        <label className="sr-only" htmlFor="shop-sort-select">
          Sort products by price
        </label>
        <select
          id="shop-sort-select"
          className="toolbar-select toolbar-desktop-only"
          value={sort}
          onChange={(e) => onSortChange(e.target.value as SortMode)}
          aria-label="Sort products"
        >
          <option value="default">Sort: Featured</option>
          <option value="asc">Price: Low to high</option>
          <option value="desc">Price: High to low</option>
        </select>

        <button
          type="button"
          className="toolbar-toggle toolbar-desktop-only"
          aria-pressed={affordable}
          onClick={onAffordableToggle}
        >
          Affordable only
        </button>

        {/* Mobile compact Filter & Sort sheet trigger */}
        <button
          type="button"
          className="btn-secondary toolbar-mobile-filter-btn"
          aria-expanded={filterSheetOpen}
          aria-controls="mobile-filter-sheet"
          aria-label={
            secondaryFilterCount > 0
              ? `Sort and filters (${secondaryFilterCount} active)`
              : "Sort and filters"
          }
          onClick={() => setFilterSheetOpen(true)}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M3 5h14M6 10h8M8.5 15h3" />
          </svg>
          <span className="toolbar-mobile-filter-label">Sort</span>
          {secondaryFilterCount > 0 && (
            <span className="filter-badge-count">{secondaryFilterCount}</span>
          )}
        </button>

        <button
          type="button"
          className="btn-secondary toolbar-surprise"
          onClick={onSurprise}
          disabled={!canSurprise}
          aria-label="Surprise me: buy one random affordable item"
          title={
            canSurprise
              ? "Buy one random affordable item from the full catalogue"
              : "No affordable items left within quantity caps"
          }
        >
          <span className="surprise-label-full">Surprise me</span>
          <span className="surprise-label-short" aria-hidden="true">
            Surprise
          </span>
        </button>
      </div>

      <div className="toolbar-cats-row">
        <div
          className="category-pills"
          role="group"
          aria-label="Filter by category"
        >
          <button
            type="button"
            className="cat-pill"
            aria-pressed={category === ""}
            onClick={() => onCategoryChange("")}
          >
            All <span className="cat-pill-count">{totalCount}</span>
          </button>
          {categoriesData.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className="cat-pill"
              aria-pressed={category === cat.id}
              onClick={() =>
                onCategoryChange(
                  category === cat.id ? "" : (cat.id as Category),
                )
              }
            >
              <span
                className="cat-pill-dot"
                style={{ backgroundColor: cat.color }}
                aria-hidden="true"
              />
              {cat.name}
              <span className="cat-pill-count">
                {categoryCounts[cat.id] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>

      {hasActiveFilters && (
        <div className="toolbar-active-bar">
          <span className="toolbar-count" aria-live="polite">
            Showing {visibleCount} of {totalCount} items
          </span>
          <button
            type="button"
            className="toolbar-clear-link"
            onClick={onClearFilters}
          >
            Clear filters
          </button>
        </div>
      )}

      {surpriseToast && (
        <div className="surprise-toast" role="status" aria-live="polite">
          <span className="surprise-toast-text">
            Added <strong>1× {surpriseToast.productName}</strong> (
            <span className="money nowrap">{surpriseToast.priceFormatted}</span>
            )
            {surpriseToast.hiddenByFilters
              ? " — outside your active filters"
              : ""}
          </span>
          <div className="surprise-toast-actions">
            <button
              type="button"
              className="toast-btn"
              onClick={onUndoSurprise}
            >
              Undo
            </button>
            <button
              type="button"
              className="toast-close"
              onClick={onDismissToast}
              aria-label="Dismiss notification"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Accessible Mobile Filter & Sort Bottom Sheet */}
      <AnimatePresence>
        {filterSheetOpen && (
          <motion.div
            className="sheet-backdrop"
            role="presentation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={transition("drawer", reduced)}
            onClick={(e) => {
              if (e.target === e.currentTarget) setFilterSheetOpen(false);
            }}
          >
            <motion.div
              ref={sheetRef}
              id="mobile-filter-sheet"
              className="sheet-panel filter-sheet-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="mobile-filter-title"
              tabIndex={-1}
              initial={reduced ? { opacity: 0 } : { y: "100%" }}
              animate={reduced ? { opacity: 1 } : { y: 0 }}
              exit={reduced ? { opacity: 0 } : { y: "100%" }}
              transition={transition("drawer", reduced)}
            >
              <div className="drawer-header">
                <div className="drawer-title-group">
                  <span className="drawer-cat-tag">
                    Showing {visibleCount} of {totalCount} items
                  </span>
                  <h2 id="mobile-filter-title">Sort &amp; filter</h2>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  className="drawer-close"
                  onClick={() => setFilterSheetOpen(false)}
                  aria-label="Close sort and filter options"
                >
                  ×
                </button>
              </div>

              <div className="sheet-body filter-sheet-body">
                <fieldset className="filter-sheet-group">
                  <legend>Sort order</legend>
                  <div className="filter-sheet-options">
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className="filter-option-btn"
                        aria-pressed={sort === opt.value}
                        onClick={() => onSortChange(opt.value)}
                      >
                        <span>{opt.label}</span>
                        {sort === opt.value && (
                          <span className="filter-option-check" aria-hidden="true">
                            ✓
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <div className="filter-sheet-group">
                  <span className="filter-sheet-legend">Budget filter</span>
                  <button
                    type="button"
                    className="filter-option-btn"
                    aria-pressed={affordable}
                    onClick={onAffordableToggle}
                  >
                    <span>Affordable only</span>
                    <span className="filter-option-state">
                      {affordable ? "On" : "Off"}
                    </span>
                  </button>
                </div>
              </div>

              <div className="sheet-footer">
                <button
                  type="button"
                  className="btn-secondary"
                  disabled={!hasActiveFilters}
                  onClick={() => {
                    onClearFilters();
                  }}
                >
                  Reset
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() => setFilterSheetOpen(false)}
                >
                  Show {visibleCount} {visibleCount === 1 ? "item" : "items"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
