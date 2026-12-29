"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { transition } from "../design/motion.ts";
import { money } from "../helpers/report.ts";
import { START_INR } from "../data/products.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";
import { useGameStore } from "../store/gameStore.ts";

const CONFETTI_DOTS = [
  { color: "#56a9e0", x: -92, y: -38, r: -18 },
  { color: "#9966dd", x: -56, y: -52, r: 24 },
  { color: "#ed8065", x: -18, y: -44, r: -30 },
  { color: "#e9ae32", x: 22, y: -50, r: 16 },
  { color: "#42b883", x: 60, y: -42, r: -22 },
  { color: "#56a9e0", x: 96, y: -34, r: 28 },
  { color: "#ed8065", x: -74, y: -18, r: 12 },
  { color: "#42b883", x: 78, y: -16, r: -14 },
];

function milestoneBadge(at: number): string {
  if (at === START_INR) return "100% spent · Exact zero";
  if (at === 90_000_000_000) return "90% spent · Major milestone";
  if (at === 50_000_000_000) return "50% spent · Major milestone";
  if (at === 1) return "First purchase";
  return `${money(at, true)} milestone`;
}

interface MilestoneBannerProps {
  onViewResults: () => void;
}

export function MilestoneBanner({ onViewResults }: MilestoneBannerProps) {
  const reduced = useReducedMotion();
  const recentMilestones = useGameStore((s) => s.recentMilestones);
  const milestoneSeq = useGameStore((s) => s.milestoneSeq);
  const dismissMilestones = useGameStore((s) => s.dismissMilestones);

  const featured =
    recentMilestones.length > 0
      ? recentMilestones.at(-1)!
      : null;
  const extraCount = Math.max(0, recentMilestones.length - 1);
  const isMajor = Boolean(featured?.major);
  const isExactZero = featured?.at === START_INR;

  // Auto-dismiss non-100% banners gently after a readable window; keep 100% banner until dismissed or edited
  useEffect(() => {
    if (!featured || isExactZero) return;
    const ms = isMajor ? 7000 : 4800;
    const timer = window.setTimeout(() => {
      dismissMilestones();
    }, ms);
    return () => window.clearTimeout(timer);
  }, [featured, milestoneSeq, isMajor, isExactZero, dismissMilestones]);

  return (
    <div
      className="milestone-region"
      aria-live={isMajor ? "assertive" : "polite"}
      aria-atomic="true"
    >
      <AnimatePresence mode="wait">
        {featured && (
          <motion.div
            key={`${milestoneSeq}-${featured.at}`}
            className="milestone-card"
            data-major={isMajor ? "true" : "false"}
            data-complete={isExactZero ? "true" : "false"}
            role="status"
            initial={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, y: 18, scale: isMajor ? 0.96 : 0.98 }
            }
            animate={
              reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
            }
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
            transition={transition("milestone", reduced)}
          >
            {isMajor && !reduced && (
              <div className="milestone-confetti" aria-hidden="true">
                {CONFETTI_DOTS.map((dot, idx) => (
                  <motion.span
                    key={idx}
                    className="confetti-dot"
                    style={{ background: dot.color }}
                    initial={{ x: 0, y: 0, scale: 0.4, opacity: 1, rotate: 0 }}
                    animate={{
                      x: dot.x,
                      y: dot.y,
                      scale: 1,
                      opacity: 0,
                      rotate: dot.r,
                    }}
                    transition={{
                      duration: 0.85,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                ))}
              </div>
            )}

            <div className="milestone-body">
              <div className="milestone-meta-row">
                <span className="milestone-badge">
                  {milestoneBadge(featured.at)}
                </span>
                {extraCount > 0 && (
                  <span className="milestone-extra">
                    +{extraCount} earlier{" "}
                    {extraCount === 1 ? "milestone" : "milestones"}
                  </span>
                )}
              </div>
              <p className="milestone-title">{featured.text}</p>
              {isExactZero && (
                <p className="milestone-sub">
                  You can still inspect, undo, or edit your basket — or freeze
                  your spending report whenever you&apos;re ready.
                </p>
              )}
            </div>

            <div className="milestone-actions">
              {isExactZero && (
                <button
                  type="button"
                  className="primary milestone-cta"
                  onClick={onViewResults}
                >
                  View report
                </button>
              )}
              <button
                type="button"
                className="milestone-close"
                aria-label="Dismiss milestone notification"
                onClick={dismissMilestones}
              >
                ×
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
