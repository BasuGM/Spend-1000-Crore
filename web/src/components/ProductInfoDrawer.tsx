"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import type { Basis, Product, Source } from "../data/products.ts";
import { BLOCK_INR, START_INR } from "../data/products.ts";
import categoriesData from "../data/categories.json";
import sourcesData from "../data/sources.json";
import { transition } from "../design/motion.ts";
import { money } from "../helpers/report.ts";
import { useGameStore } from "../store/gameStore.ts";
import { useFocusTrap } from "../hooks/useFocusTrap.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";
import { ArtworkFigure } from "./ArtworkFigure.tsx";

const categoryMap = new Map(categoriesData.map((c) => [c.id, c]));
const sourceMap = new Map((sourcesData as Source[]).map((s) => [s.id, s]));

const BASIS_LABELS: Record<Basis, string> = {
  menu: "Published menu",
  retail: "Retail price",
  listing: "Market listing",
  deal: "Reported deal",
  estimate: "Cost estimate",
  proxy: "Comparable proxy",
  project: "Public project",
};

function formatReviewedDate(iso: string): string {
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatScaleRelation(price: number): string {
  const blocks = price / BLOCK_INR;
  if (blocks >= 1) {
    const rounded = Number.isInteger(blocks)
      ? blocks.toLocaleString("en-IN")
      : blocks.toLocaleString("en-IN", { maximumFractionDigits: 2 });
    return `${rounded} of 1,000 wealth blocks`;
  }
  const pctOfBlock = (price / BLOCK_INR) * 100;
  if (pctOfBlock >= 0.01) {
    return `${pctOfBlock.toLocaleString("en-IN", { maximumFractionDigits: 2 })}% of 1 block`;
  }
  return `${pctOfBlock.toFixed(6).replace(/0+$/, "")}% of 1 block`;
}

interface ProductInfoDrawerProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductInfoDrawer({ product, onClose }: ProductInfoDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();

  const qty = useGameStore((s) =>
    product ? (s.game.basket[product.id] ?? 0) : 0,
  );

  useFocusTrap({
    open: Boolean(product),
    containerRef: panelRef,
    initialFocusRef: closeBtnRef,
    onClose,
  });

  const cat = product ? categoryMap.get(product.category) : undefined;
  const sources = product
    ? product.sourceIds
        .map((id) => sourceMap.get(id))
        .filter((s): s is Source => Boolean(s))
    : [];

  const drawerTransition = transition("drawer", reduced);
  const theoreticalMax = product ? Math.floor(START_INR / product.price) : 0;

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          className="drawer-backdrop"
          role="presentation"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            ref={panelRef}
            className="drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-drawer-title"
            aria-describedby="product-drawer-desc"
            tabIndex={-1}
            initial={reduced ? false : { x: 40, opacity: 0.9 }}
            animate={{ x: 0, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { x: 40, opacity: 0 }}
            transition={drawerTransition}
          >
            <div className="drawer-header">
              <div className="drawer-title-group">
                {cat && (
                  <span className="drawer-cat-tag">
                    <span
                      className="swatch"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    {cat.name}
                  </span>
                )}
                <h2 id="product-drawer-title">{product.name}</h2>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                className="drawer-close"
                onClick={onClose}
                aria-label="Close product details"
              >
                ×
              </button>
            </div>

            <div className="drawer-body">
              <div className="drawer-art" data-cat={product.category}>
                <ArtworkFigure
                  id={product.id}
                  category={product.category}
                  src={product.image}
                  alt=""
                  label={product.name}
                  priority
                />
              </div>

              <div className="drawer-price-card">
                <div className="drawer-price-row">
                  <span className="drawer-price-label">Exact game price</span>
                  <span className="drawer-price-exact money">
                    {money(product.price, false)}
                  </span>
                </div>
                {product.price >= 1e5 && (
                  <div className="drawer-price-short">
                    Approx. {money(product.price, true)} per {product.unit}
                  </div>
                )}
                <dl className="drawer-specs">
                  <div>
                    <dt>Unit</dt>
                    <dd>Per {product.unit}</dd>
                  </div>
                  <div>
                    <dt>Playable cap</dt>
                    <dd className="money">
                      {product.maxQuantity.toLocaleString("en-IN")} max
                    </dd>
                  </div>
                  <div>
                    <dt>Scale impact</dt>
                    <dd className="money">{formatScaleRelation(product.price)}</dd>
                  </div>
                  <div>
                    <dt>Without caps</dt>
                    <dd className="money">
                      {theoreticalMax.toLocaleString("en-IN")} possible
                    </dd>
                  </div>
                </dl>
              </div>

              {qty > 0 && (
                <div className="drawer-basket-line">
                  <span>In your basket</span>
                  <strong className="money">
                    {qty.toLocaleString("en-IN")} ×{" "}
                    {money(product.price, product.price >= 1e7)} ={" "}
                    {money(qty * product.price, false)}
                  </strong>
                </div>
              )}

              <section className="drawer-section" aria-label="Pricing benchmark">
                <div className="drawer-section-head">
                  <h3>Pricing benchmark</h3>
                  <span className="basis-pill">
                    {BASIS_LABELS[product.basis]}
                  </span>
                </div>
                <p id="product-drawer-desc" className="drawer-desc">
                  {product.description}. Rounded to a clean integer rupee price
                  for gameplay while keeping real-world Indian market scale
                  intact.
                </p>
              </section>

              <section className="drawer-section" aria-label="Sources">
                <h3>Verified sources</h3>
                {sources.length > 0 ? (
                  <ul className="source-list">
                    {sources.map((src) => (
                      <li key={src.id} className="source-item">
                        <p className="source-benchmark">{src.benchmark}</p>
                        <div className="source-meta">
                          <span>Reviewed {formatReviewedDate(src.reviewed)}</span>
                          <a
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="source-link"
                          >
                            {src.publisherDomain.replace(/^www\./, "")}
                            <span aria-hidden="true"> ↗</span>
                            <span className="sr-only"> (opens in new tab)</span>
                          </a>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="drawer-desc">
                    No external source link listed for this item.
                  </p>
                )}
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
