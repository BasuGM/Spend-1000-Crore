"use client";

import { START_INR } from "../data/products.ts";
import { money, type report } from "../helpers/report.ts";
import { formatBudgetShare } from "../lib/personalityMeta.ts";

type ReportResult = ReturnType<typeof report>;

interface CategoryAllocationBarsProps {
  groups: ReportResult["groups"];
  lines: ReportResult["lines"];
  highlightCategory?: string;
  onToggleCategory: (categoryId: string | undefined) => void;
}

export function CategoryAllocationBars({
  groups,
  lines,
  highlightCategory,
  onToggleCategory,
}: CategoryAllocationBarsProps) {
  const itemCounts = new Map<string, number>();
  for (const line of lines) {
    itemCounts.set(line.category, (itemCounts.get(line.category) ?? 0) + 1);
  }

  return (
    <div className="allocation-card" aria-labelledby="allocation-heading">
      <div className="allocation-head">
        <div>
          <h3 id="allocation-heading">Category breakdown</h3>
          <p className="allocation-sub">
            Share of the full <span className="nowrap">₹10,000 crore</span>{" "}
            starting fortune. Select a category to highlight its blocks and
            receipt items.
          </p>
        </div>
        {highlightCategory && (
          <button
            type="button"
            className="toolbar-clear-link"
            onClick={() => onToggleCategory(undefined)}
          >
            Clear highlight
          </button>
        )}
      </div>

      <ul className="allocation-list">
        {groups.map((group) => {
          const shareLabel = formatBudgetShare(group.total);
          const rawPct = (group.total / START_INR) * 100;
          const barWidth =
            group.total > 0 ? Math.max(1.5, Math.min(100, rawPct)) : 0;
          const count = itemCounts.get(group.id) ?? 0;
          const isSelected = highlightCategory === group.id;
          const isDimmed = Boolean(
            highlightCategory && highlightCategory !== group.id,
          );

          return (
            <li key={group.id}>
              <button
                type="button"
                className="allocation-row"
                data-cat={group.id}
                data-selected={isSelected ? "true" : undefined}
                data-dimmed={isDimmed ? "true" : undefined}
                aria-pressed={isSelected}
                onClick={() =>
                  onToggleCategory(isSelected ? undefined : group.id)
                }
              >
                <div className="allocation-row-top">
                  <span className="allocation-name">
                    <span
                      className="swatch"
                      style={{ background: group.color }}
                      aria-hidden="true"
                    />
                    <strong>{group.name}</strong>
                    <span className="allocation-count">
                      {count === 0
                        ? "0 items"
                        : count === 1
                          ? "1 item"
                          : `${count} items`}
                    </span>
                  </span>

                  <span className="allocation-amounts money nowrap">
                    <strong>{money(group.total)}</strong>
                    <span className="allocation-share">{shareLabel}</span>
                  </span>
                </div>

                <div className="allocation-track" aria-hidden="true">
                  <div
                    className="allocation-fill"
                    style={{
                      width: `${barWidth}%`,
                      background: group.color,
                    }}
                  />
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
