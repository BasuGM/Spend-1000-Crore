"use client";

import Link from "next/link";
import categoriesData from "../data/categories.json";
import type { Category } from "../data/products.ts";
import { products } from "../helpers/game.ts";
import { money } from "../helpers/report.ts";
import { isAssetReady } from "../lib/assets.ts";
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

function CategorySceneVisual({ id, name, sceneSrc }: { id: Category; name: string; sceneSrc: string }) {
  if (isAssetReady(sceneSrc)) {
    return (
      <div className="tile-art">
        <img
          src={sitePath(sceneSrc)}
          alt={`${name} miniature clay scene`}
          width={1200}
          height={900}
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }

  // Honest curated composition while full /images/categories/*.webp scenes await image quota
  if (id === "everyday") {
    return (
      <div className="tile-art tile-collage" data-placeholder="true">
        <img
          src={sitePath("/images/products/hatchback-car.webp")}
          alt=""
          aria-hidden="true"
          width={800}
          height={600}
          loading="lazy"
          className="tile-cutout tile-cutout-back"
        />
        <img
          src={sitePath("/images/products/cutting-chai.webp")}
          alt=""
          aria-hidden="true"
          width={800}
          height={600}
          loading="lazy"
          className="tile-cutout tile-cutout-front-left"
        />
        <img
          src={sitePath("/images/products/masala-dosa.webp")}
          alt=""
          aria-hidden="true"
          width={800}
          height={600}
          loading="lazy"
          className="tile-cutout tile-cutout-front-right"
        />
      </div>
    );
  }

  if (id === "luxury") {
    return (
      <div className="tile-art tile-collage tile-collage-single" data-placeholder="true">
        <img
          src={sitePath("/images/products/diamond-necklace.webp")}
          alt=""
          aria-hidden="true"
          width={800}
          height={600}
          loading="lazy"
          className="tile-cutout tile-cutout-hero"
        />
      </div>
    );
  }

  if (id === "infrastructure") {
    return (
      <div className="tile-art tile-collage tile-collage-duo" data-placeholder="true">
        <img
          src={sitePath("/images/products/cricket-stadium.webp")}
          alt=""
          aria-hidden="true"
          width={800}
          height={600}
          loading="lazy"
          className="tile-cutout tile-cutout-duo-left"
        />
        <img
          src={sitePath("/images/products/regional-airport.webp")}
          alt=""
          aria-hidden="true"
          width={800}
          height={600}
          loading="lazy"
          className="tile-cutout tile-cutout-duo-right"
        />
      </div>
    );
  }

  if (id === "real-estate") {
    return (
      <div className="tile-art tile-svg-scene" data-placeholder="true">
        <svg viewBox="0 0 360 220" fill="none" aria-hidden="true">
          <ellipse cx="185" cy="186" rx="115" ry="22" fill="#E3B3A1" opacity="0.48" />
          {/* Stepped apartment tower */}
          <polygon points="150,52 225,22 288,48 214,78" fill="#FFF7F2" />
          <polygon points="150,52 214,78 214,166 150,140" fill="#F0B19B" />
          <polygon points="214,78 288,48 288,136 214,166" fill="#D98367" />
          {/* Coral roof villa in foreground */}
          <polygon points="88,118 148,92 204,116 144,142" fill="#ED8065" />
          <polygon points="94,121 144,142 144,182 94,161" fill="#FFF7F2" />
          <polygon points="144,142 198,119 198,159 144,182" fill="#F3C4B4" />
          {/* Balconies */}
          <rect x="226" y="78" width="18" height="10" rx="2" fill="#FFF7F2" opacity="0.9" />
          <rect x="254" y="67" width="18" height="10" rx="2" fill="#FFF7F2" opacity="0.9" />
          <rect x="226" y="104" width="18" height="10" rx="2" fill="#FFF7F2" opacity="0.9" />
          <rect x="254" y="93" width="18" height="10" rx="2" fill="#FFF7F2" opacity="0.9" />
          {/* Miniature clay palm */}
          <path d="M266 172C269 152 276 138 283 128" stroke="#9C7A5B" strokeWidth="6" strokeLinecap="round" />
          <ellipse cx="288" cy="124" rx="16" ry="7" transform="rotate(-14 288 124)" fill="#42B883" />
          <ellipse cx="272" cy="126" rx="14" ry="6" transform="rotate(24 272 126)" fill="#58C996" />
        </svg>
      </div>
    );
  }

  // Businesses SVG miniature composition (sawtooth factory + striped cafe)
  return (
    <div className="tile-art tile-svg-scene" data-placeholder="true">
      <svg viewBox="0 0 360 220" fill="none" aria-hidden="true">
        <ellipse cx="182" cy="186" rx="116" ry="22" fill="#DEC27B" opacity="0.46" />
        {/* Sawtooth factory */}
        <polygon points="122,76 174,52 174,72 224,48 276,72 204,104" fill="#FFF8E3" />
        <polygon points="122,76 204,104 204,166 122,138" fill="#E9AE32" />
        <polygon points="204,104 276,72 276,136 204,166" fill="#C98D1A" />
        {/* Striped café in front */}
        <polygon points="84,126 144,102 194,122 134,146" fill="#D95D48" />
        <polygon points="88,128 134,146 134,182 88,164" fill="#FFFBF0" />
        <polygon points="134,146 190,124 190,160 134,182" fill="#F2D79B" />
        {/* Delivery van */}
        <rect x="210" y="138" width="52" height="28" rx="7" fill="#F5C445" />
        <rect x="242" y="144" width="14" height="10" rx="3" fill="#FFF8E3" />
        <circle cx="222" cy="168" r="7" fill="#2E2E2E" />
        <circle cx="250" cy="168" r="7" fill="#2E2E2E" />
      </svg>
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
