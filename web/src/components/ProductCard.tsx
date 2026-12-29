"use client";

import { memo } from "react";
import type { Product } from "../data/products.ts";
import { useGameStore } from "../store/gameStore.ts";
import { remaining } from "../helpers/game.ts";
import { money } from "../helpers/report.ts";
import { ArtworkFigure } from "./ArtworkFigure.tsx";
import { MoneyText } from "./MoneyText.tsx";
import { QuantityStepper } from "./QuantityStepper.tsx";

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  onInspect: (product: Product) => void;
}

export const ProductCard = memo(function ProductCard({
  product,
  priority = false,
  onInspect,
}: ProductCardProps) {
  const qty = useGameStore((s) => s.game.basket[product.id] ?? 0);
  const canAffordMore = useGameStore(
    (s) => remaining(s.game) >= product.price,
  );

  const lineTotal = qty * product.price;
  const atCap = qty >= product.maxQuantity;
  const dimmed = qty === 0 && !canAffordMore;

  return (
    <article
      className="product"
      data-cat={product.category}
      data-in-basket={qty > 0 ? "true" : undefined}
      data-at-cap={atCap ? "true" : undefined}
      data-unaffordable={dimmed ? "true" : undefined}
    >
      <div className="art">
        <ArtworkFigure
          id={product.id}
          category={product.category}
          src={product.image}
          alt=""
          label={product.name}
          priority={priority}
        />
        <button
          type="button"
          className="product-info-btn"
          onClick={() => onInspect(product)}
          aria-label={`Details and pricing sources for ${product.name}`}
          title="Pricing details & sources"
        >
          <span className="product-info-glyph" aria-hidden="true">
            i
          </span>
        </button>
      </div>

      <div className="details">
        <div className="product-head">
          <h3>{product.name}</h3>
          <p className="product-meta">
            Per {product.unit} · Max{" "}
            <span className="nowrap">
              {product.maxQuantity.toLocaleString("en-IN")}
            </span>
          </p>
        </div>

        <div className="product-price-block">
          <div className="product-price">
            <MoneyText amount={product.price} short={product.price >= 1e5} />
          </div>
          <div
            className="product-subtotal"
            data-active={qty > 0 ? "true" : "false"}
            title={qty > 0 ? `Subtotal: ${money(lineTotal, false)}` : undefined}
          >
            {qty > 0
              ? `Subtotal: ${money(lineTotal, lineTotal >= 1e5)}`
              : "\u00A0"}
          </div>
        </div>

        <QuantityStepper
          productId={product.id}
          productName={product.name}
          quantity={qty}
          maxQuantity={product.maxQuantity}
          canAffordMore={canAffordMore}
        />
      </div>
    </article>
  );
});
