"use client";

import { motion } from "motion/react";
import { transition } from "../design/motion.ts";
import { isAssetReady } from "../lib/assets.ts";
import { sitePath } from "../lib/paths.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";

const HERO_CITY_SRC = "/images/hero/city.webp";

export function HeroCityArt() {
  const reduced = useReducedMotion();
  const hasHeroCity = isAssetReady(HERO_CITY_SRC);

  if (hasHeroCity) {
    return (
      <motion.div
        className="hero-city-stage"
        initial={reduced ? false : { opacity: 0, scale: 0.97, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={transition("hero", reduced)}
      >
        <img
          src={sitePath(HERO_CITY_SRC)}
          alt="Miniature clay Indian harbour city with coral tower, cricket stadium, hatchback car, yacht, currency bundles, and jet"
          width={1600}
          height={1200}
          loading="eager"
          decoding="async"
          className="hero-city-img"
        />
      </motion.div>
    );
  }

  return (
    <motion.div
      className="hero-diorama-stage"
      data-placeholder="true"
      aria-label="Miniature clay collection preview featuring a regional airport, cricket stadium, hatchback car, diamond necklace, and cutting chai"
      initial={reduced ? false : { opacity: 0, scale: 0.98, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={transition("hero", reduced)}
    >
      {/* Subtle curving cream-mineral road and harbour horizon backdrop */}
      <svg
        className="hero-diorama-backdrop"
        viewBox="0 0 640 480"
        fill="none"
        aria-hidden="true"
      >
        <ellipse cx="320" cy="405" rx="260" ry="44" fill="#EFE7D6" />
        <path
          d="M40 330C150 280 280 390 420 350C510 325 570 295 610 310V480H40V330Z"
          fill="#E4F1FA"
          opacity="0.58"
        />
        <path
          d="M92 374C185 332 308 328 418 358C486 376 544 362 584 334"
          stroke="#DDD3BE"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M92 374C185 332 308 328 418 358C486 376 544 362 584 334"
          stroke="#FAF5E8"
          strokeWidth="2"
          strokeDasharray="8 10"
          strokeLinecap="round"
        />
      </svg>

      {/* Curated multi-scale miniature diorama composed from verified clay cutouts */}
      <div className="hero-piece hero-piece-stadium">
        <img
          src={sitePath("/images/products/cricket-stadium.webp")}
          alt="Miniature clay cricket stadium"
          width={800}
          height={600}
          loading="eager"
          decoding="async"
        />
        <span className="hero-piece-pill nowrap">₹450 cr</span>
      </div>

      <div className="hero-piece hero-piece-airport">
        <img
          src={sitePath("/images/products/regional-airport.webp")}
          alt="Miniature clay regional airport"
          width={800}
          height={600}
          loading="eager"
          decoding="async"
        />
        <span className="hero-piece-pill nowrap">₹1,405 cr</span>
      </div>

      <div className="hero-piece hero-piece-car">
        <img
          src={sitePath("/images/products/hatchback-car.webp")}
          alt="Miniature clay hatchback car"
          width={800}
          height={600}
          loading="eager"
          decoding="async"
        />
        <span className="hero-piece-pill nowrap">₹8 lakh</span>
      </div>

      <div className="hero-piece hero-piece-chai">
        <img
          src={sitePath("/images/products/cutting-chai.webp")}
          alt="Miniature clay cutting chai"
          width={800}
          height={600}
          loading="eager"
          decoding="async"
        />
        <span className="hero-piece-pill nowrap">₹15</span>
      </div>

      <div className="hero-piece hero-piece-necklace">
        <img
          src={sitePath("/images/products/diamond-necklace.webp")}
          alt="Miniature clay diamond necklace"
          width={800}
          height={600}
          loading="eager"
          decoding="async"
        />
        <span className="hero-piece-pill nowrap">₹90,000</span>
      </div>
    </motion.div>
  );
}
