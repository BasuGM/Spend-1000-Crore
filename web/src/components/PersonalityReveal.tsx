"use client";

import { motion } from "motion/react";
import { transition } from "../design/motion.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";
import {
  getPersonalityMeta,
  getRatingMeta,
} from "../lib/personalityMeta.ts";
import { PersonalityIllustration } from "./PersonalityIllustration.tsx";

interface PersonalityRevealProps {
  personality: string | null;
  caption: string;
  observations?: string[];
  ratingLabel: string;
  spent: number;
  left: number;
  pngReady: boolean;
  pngLoading: boolean;
  pngError: string | null;
  shareStatus: string | null;
  onShare: () => void;
  onDownload: () => void;
  onRetryPng: () => void;
  onPlayAgain: () => void;
}

export function PersonalityReveal({
  personality,
  caption,
  observations = [],
  ratingLabel,
  spent,
  left,
  pngReady,
  pngLoading,
  pngError,
  shareStatus,
  onShare,
  onDownload,
  onRetryPng,
  onPlayAgain,
}: PersonalityRevealProps) {
  const reduced = useReducedMotion();
  const meta = getPersonalityMeta(personality);
  const ratingMeta = getRatingMeta(ratingLabel, left);
  const wash = meta?.wash ?? "#F4EFE4";
  const isEmpty = spent === 0;

  return (
    <motion.section
      className="band results-hero-card"
      data-personality={meta?.id ?? "empty"}
      data-exact-zero={ratingMeta.isExactZero ? "true" : undefined}
      initial={reduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={transition("personality", reduced)}
      aria-labelledby="results-personality-heading"
    >
      <div className="hero results-hero-grid">
        <div className="results-hero-copy">
          <div className="results-kicker-row">
            <span className="eyebrow">
              {isEmpty ? "Unspent fortune" : "Spending personality"}
            </span>
            <span
              className="rating-pill"
              data-exact-zero={ratingMeta.isExactZero ? "true" : undefined}
              style={
                ratingMeta.isExactZero
                  ? undefined
                  : meta
                    ? { background: meta.badgeBg, color: meta.badgeInk }
                    : undefined
              }
            >
              {ratingMeta.label}
            </span>
          </div>

          <h1 id="results-personality-heading">
            {personality ?? "No purchases yet"}
          </h1>

          <p className="results-caption">
            {isEmpty
              ? "You kept the entire ₹1,00,00,00,00,000 fortune safely in the vault."
              : caption}
          </p>

          <p className="results-rating-note">
            <strong>{ratingMeta.label}</strong> · {ratingMeta.bracket}
            {meta ? ` — ${meta.superlative}.` : "."}
          </p>

          {observations.length > 0 && (
            <ul
              className="results-observations"
              aria-label="Spending observations"
            >
              {observations.map((obs) => (
                <li key={obs}>{obs}</li>
              ))}
            </ul>
          )}

          <div className="results-actions">
            <button
              type="button"
              className="primary"
              onClick={onShare}
              disabled={!pngReady && !pngError}
            >
              {pngLoading ? "Preparing card…" : "Share report"}
            </button>
            <button
              type="button"
              className="btn-secondary-ctrl"
              onClick={onDownload}
              disabled={!pngReady}
            >
              Download PNG
            </button>
            <button
              type="button"
              className="btn-ghost-ctrl"
              onClick={onPlayAgain}
            >
              Play again
            </button>
          </div>

          {pngError && (
            <div className="results-feedback results-feedback-error" role="alert">
              <span>{pngError} Your receipt below is still available.</span>
              <button
                type="button"
                className="toolbar-clear-link"
                onClick={onRetryPng}
              >
                Retry PNG
              </button>
            </div>
          )}

          {shareStatus && !pngError && (
            <p className="results-feedback" role="status" aria-live="polite">
              {shareStatus}
            </p>
          )}
        </div>

        <PersonalityIllustration
          personality={personality}
          personalityId={meta?.id ?? null}
          wash={wash}
        />
      </div>
    </motion.section>
  );
}
