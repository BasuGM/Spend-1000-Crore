"use client";

import { useState } from "react";
import Link from "next/link";
import categoriesData from "../data/categories.json";
import type { Category } from "../data/products.ts";
import { products } from "../helpers/game.ts";
import { money } from "../helpers/report.ts";
import { sitePath } from "../lib/paths.ts";

interface CategoryTileMeta {
  id: Category;
  name: string;
  count: number;
  range: string;
  tagline: string;
  sceneSrc: string;
}

const TAGLINES: Record<Category, string> = {
  everyday: "Chai, dosas, gadgets, and daily wheels",
  luxury: "Timepieces, supercars, jets, and private islands",
  "real-estate": "City flats, coastal villas, penthouses, and townships",
  businesses: "Cafés, multiplexes, data centres, and factories",
  infrastructure: "Schools, hospitals, metro lines, stadiums, and airports",
};

const CATEGORY_TILES: CategoryTileMeta[] = categoriesData.map((c) => {
  const id = c.id as Category;
  const items = products.filter((p) => p.category === id);
  const prices = items.map((p) => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return {
    id,
    name: c.name,
    count: items.length,
    range: `${money(min, min >= 1e5)} – ${money(max, max >= 1e5)}`,
    tagline: TAGLINES[id],
    sceneSrc: `/images/categories/${id}.webp`,
  };
});

function CategorySceneVisual({
  id,
  name,
  sceneSrc,
}: {
  id: Category;
  name: string;
  sceneSrc: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="tile-art" data-scene={id}>
      {failed ? (
        <div className="art-error-fallback">
          <span>{name}</span>
        </div>
      ) : (
        <img
          src={sitePath(sceneSrc)}
          alt={`${name} miniature clay scene`}
          width={1200}
          height={900}
          loading="lazy"
          decoding="async"
          className="tile-scene-img"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

export function CategoryTiles() {
  return (
    <section className="band" aria-labelledby="categories-heading">
      <div className="wrap">
        <div className="section-head">
          <h2 id="categories-heading">Five aisles, sixty Indian benchmarks</h2>
          <p className="section-sub">
            Jump straight into any department — each tile opens the catalogue
            pre-filtered to that category.
          </p>
        </div>

        <div className="tiles">
          {CATEGORY_TILES.map((tile) => (
            <Link
              key={tile.id}
              href={`/spend/?category=${tile.id}`}
              className="tile tile-link"
              data-cat={tile.id}
            >
              <CategorySceneVisual
                id={tile.id}
                name={tile.name}
                sceneSrc={tile.sceneSrc}
              />

              <div className="tile-body">
                <div className="tile-top">
                  <h3>{tile.name}</h3>
                  <span className="tile-count nowrap">{tile.count} items</span>
                </div>
                <p className="tile-tagline">{tile.tagline}</p>
                <div className="tile-foot">
                  <span className="tile-range money nowrap">{tile.range}</span>
                  <span className="tile-arrow" aria-hidden="true">
                    Browse →
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
