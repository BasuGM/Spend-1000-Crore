"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { transition } from "../design/motion.ts";
import { sitePath } from "../lib/paths.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";

const HERO_CITY_SRC = "/images/hero/city.webp";

export function HeroCityArt() {
  const reduced = useReducedMotion();
  const [failed, setFailed] = useState(false);

  return (
    <motion.div
      className="hero-city-stage"
      initial={reduced ? false : { opacity: 0, scale: 0.97, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={transition("hero", reduced)}
    >
      {failed ? (
        <div
          className="art-error-fallback hero-city-fallback"
          role="img"
          aria-label="Miniature Indian harbour city illustration"
        >
          <span>Miniature Indian harbour city</span>
        </div>
      ) : (
        <img
          src={sitePath(HERO_CITY_SRC)}
          alt="Miniature clay Indian harbour city with coral tower, cricket stadium, red hatchback car, white yacht, currency bundles, and jet"
          width={1600}
          height={1200}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className="hero-city-img"
          onError={() => setFailed(true)}
        />
      )}
    </motion.div>
  );
}
