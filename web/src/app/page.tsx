"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { transition } from "../design/motion.ts";
import { useReducedMotion } from "../hooks/useReducedMotion.ts";
import { useGameStore } from "../store/gameStore.ts";
import { remaining } from "../helpers/game.ts";
import { money } from "../helpers/report.ts";
import { SiteHeader } from "../components/SiteHeader.tsx";
import { HeroCityArt } from "../components/HeroCityArt.tsx";
import { ScaleComparisons } from "../components/ScaleComparisons.tsx";
import { CategoryTiles } from "../components/CategoryTiles.tsx";
import { ClosingCta } from "../components/ClosingCta.tsx";
import { MethodologyDrawer } from "../components/MethodologyDrawer.tsx";
import { ConfirmDialog } from "../components/ConfirmDialog.tsx";

export default function HomePage() {
  const reduced = useReducedMotion();
  const hydrated = useGameStore((s) => s.hydrated);
  const hasSavedSession = useGameStore((s) => s.hasSavedSession);
  const game = useGameStore((s) => s.game);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const resetSession = useGameStore((s) => s.resetSession);

  const [methodologyOpen, setMethodologyOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const left = remaining(game);
  const canResume = hydrated && hasSavedSession;

  const handleConfirmReset = useCallback(() => {
    resetSession();
    setConfirmReset(false);
  }, [resetSession]);

  return (
    <>
      <SiteHeader route="home" />

      <main>
        <section className="hero-section">
          <div className="wrap">
            <div className="hero">
              <motion.div
                className="hero-copy"
                initial={reduced ? false : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={transition("hero", reduced)}
              >
                <h1>
                  <span className="hero-h1-line">
                    You have <span className="nowrap">₹10,000 crore.</span>
                  </span>{" "}
                  <span className="hero-h1-line">Can you spend it all?</span>
                </h1>

                <p className="hero-lead">
                  Explore{" "}
                  <span className="money nowrap">₹1,00,00,00,00,000</span>{" "}
                  across 60 researched Indian price benchmarks — from a{" "}
                  <span className="nowrap">₹15</span> cutting chai to a{" "}
                  <span className="nowrap">₹3,900 crore</span> automobile
                  factory.
                </p>

                <div className="hero-cta-row">
                  {canResume ? (
                    <>
                      <Link href="/spend/" className="btn-primary">
                        Resume spending
                      </Link>
                      <span className="hero-saved-pill nowrap">
                        {money(left, true)} left
                      </span>
                    </>
                  ) : (
                    <>
                      <Link href="/spend/" className="btn-primary">
                        Start spending
                      </Link>
                      <a href="#how-it-works" className="btn-secondary">
                        See the scale
                      </a>
                    </>
                  )}
                </div>

                <p className="hero-subnote">
                  1,000 visual blocks · Exact rupee math · Reversible · No
                  countdown
                </p>
              </motion.div>

              <HeroCityArt />
            </div>
          </div>
        </section>

        <ScaleComparisons />

        <CategoryTiles />

        <ClosingCta hasSavedSession={canResume} remainingRupees={left} />
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-grid">
            <div className="footer-brand-col">
              <div className="footer-brand">
                <span className="brand-mark" aria-hidden="true">
                  <svg viewBox="0 0 28 28" width="24" height="24" fill="none">
                    <rect
                      x="1"
                      y="1"
                      width="26"
                      height="26"
                      rx="7"
                      fill="#F4BE42"
                      stroke="#0A0A0A"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx="14"
                      cy="14"
                      r="9.75"
                      stroke="#0A0A0A"
                      strokeWidth="1.1"
                      strokeOpacity="0.22"
                    />
                    <path
                      d="M9.6 9.1H18.4M9.6 12.3H18.4M10.5 9.1H13C15.1 9.1 16 10.4 16 12.1C16 13.8 14.9 15.2 12.7 15.2H10.4L16.8 20"
                      stroke="#0A0A0A"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span>
                  Spend <span className="nowrap">₹10,000 Crore</span>
                </span>
              </div>
              <p className="footer-desc">
                An interactive Indian purchasing-power exploration. Runs
                entirely in your browser with local progress saving and zero
                tracking.
              </p>
            </div>

            <div className="footer-controls" aria-label="Footer controls">
              <button
                type="button"
                className="footer-action-btn"
                onClick={() => setMethodologyOpen(true)}
              >
                Pricing methodology
              </button>
              <button
                type="button"
                className="footer-action-btn"
                aria-pressed={soundEnabled}
                onClick={toggleSound}
              >
                Sound: {soundEnabled ? "On" : "Off"}
              </button>
              <button
                type="button"
                className="footer-action-btn"
                disabled={!canResume}
                onClick={() => setConfirmReset(true)}
              >
                Reset saved session
              </button>
              <Link href="/spend/" className="footer-nav-link">
                Open shop
              </Link>
              <Link href="/results/" className="footer-nav-link">
                Results
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <MethodologyDrawer
        open={methodologyOpen}
        onClose={() => setMethodologyOpen(false)}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Reset your saved session?"
        description="This clears your saved basket and restores the full ₹10,000 crore balance."
        confirmLabel="Reset session"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmReset(false)}
      />
    </>
  );
}
