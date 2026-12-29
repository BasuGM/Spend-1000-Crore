"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { useGameStore } from "../store/gameStore.ts";
import { remaining } from "../helpers/game.ts";
import { money } from "../helpers/report.ts";

interface SiteHeaderProps {
  route: "home" | "spend" | "results";
}

export function SiteHeader({ route }: SiteHeaderProps) {
  const headerRef = useRef<HTMLElement>(null);
  const hydrated = useGameStore((s) => s.hydrated);
  const hasSavedSession = useGameStore((s) => s.hasSavedSession);
  const game = useGameStore((s) => s.game);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);

  const left = remaining(game);

  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const syncHeight = () => {
      const root = el.closest(".spend") as HTMLElement | null;
      if (root) {
        root.style.setProperty(
          "--header-offset",
          `${Math.ceil(el.getBoundingClientRect().height)}px`,
        );
      }
    };
    syncHeight();
    const ro = new ResizeObserver(syncHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <header ref={headerRef} className="site-header">
      <div className="wrap">
        <nav className="bar" aria-label="Primary">
          <Link href="/" className="brand-link">
            <span className="brand-mark" aria-hidden="true">
              <svg
                className="brand-emblem"
                viewBox="0 0 28 28"
                width="28"
                height="28"
                fill="none"
              >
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
          </Link>

          <div className="nav-actions">
            {route === "home" && (
              <>
                <a href="#how-it-works" className="nav-link nav-link-hide-sm">
                  How it works
                </a>
                {hydrated && hasSavedSession ? (
                  <Link href="/spend/" className="btn-primary">
                    Resume{" "}
                    <span className="nav-link-hide-sm nowrap">
                      ({money(left, true)} left)
                    </span>
                  </Link>
                ) : (
                  <Link href="/spend/" className="btn-primary nav-cta">
                    <span className="nav-cta-full">Start spending</span>
                    <span className="nav-cta-short" aria-hidden="true">
                      Start
                    </span>
                  </Link>
                )}
              </>
            )}

            {route === "spend" && (
              <button
                type="button"
                className="btn-ghost sound-toggle-btn"
                aria-pressed={soundEnabled}
                aria-label={
                  soundEnabled ? "Turn sound effects off" : "Turn sound effects on"
                }
                title={soundEnabled ? "Sound on" : "Sound off"}
                onClick={toggleSound}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  {soundEnabled ? (
                    <>
                      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                    </>
                  ) : (
                    <>
                      <line x1="22" y1="9" x2="16" y2="15" />
                      <line x1="16" y1="9" x2="22" y2="15" />
                    </>
                  )}
                </svg>
                <span className="nav-link-hide-sm">
                  {soundEnabled ? "Sound on" : "Sound"}
                </span>
              </button>
            )}

            {route === "results" && (
              <Link href="/spend/" className="btn-primary">
                Back to shop
              </Link>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
