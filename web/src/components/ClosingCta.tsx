"use client";

import Link from "next/link";
import { money } from "../helpers/report.ts";
import { sitePath } from "../lib/paths.ts";

interface ClosingCtaProps {
  hasSavedSession: boolean;
  remainingRupees: number;
}

export function ClosingCta({
  hasSavedSession,
  remainingRupees,
}: ClosingCtaProps) {
  return (
    <section className="band" aria-labelledby="closing-cta-heading">
      <div className="wrap">
        <div className="closing-band">
          <div className="closing-copy">
            <h2 id="closing-cta-heading">
              Think you can reach <span className="nowrap">₹0</span>?
            </h2>
            <p className="closing-lead">
              Every purchase is reversible, twenty distinct baskets reach exact
              zero, and you can finish at any time for a personalized spending
              report and downloadable receipt.
            </p>
            <div className="closing-actions">
              {hasSavedSession ? (
                <Link href="/spend/" className="btn-primary">
                  Resume spending{" "}
                  <span className="nowrap">
                    ({money(remainingRupees, true)} left)
                  </span>
                </Link>
              ) : (
                <Link href="/spend/" className="btn-primary">
                  Start spending
                </Link>
              )}
            </div>
          </div>

          {/* Layered clay shopping basket with real miniatures nestled inside */}
          <div
            className="trolley-stage"
            aria-label="Miniature shopping trolley filled with clay products"
          >
            {/* Back rim and soft warm backdrop behind items */}
            <svg
              className="trolley-back"
              viewBox="0 0 420 260"
              fill="none"
              aria-hidden="true"
            >
              <ellipse cx="222" cy="236" rx="142" ry="15" fill="#E3DAC8" />
              {/* Handle & chassis arm */}
              <path
                d="M42 78H78L108 188H318"
                stroke="#1A3A3A"
                strokeWidth="10"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Soft coral clay handle grip */}
              <rect x="28" y="69" width="32" height="18" rx="9" fill="#ED8065" />
              {/* Back wall of the shopping basket */}
              <path
                d="M92 104H346L324 186H112L92 104Z"
                fill="#EAE3D3"
                stroke="#C9BFA9"
                strokeWidth="3"
                strokeLinejoin="round"
              />
            </svg>

            {/* Real clay miniatures tucked inside the basket cavity */}
            <img
              src={sitePath("/images/products/cricket-stadium.webp")}
              alt=""
              aria-hidden="true"
              width={800}
              height={600}
              loading="lazy"
              className="trolley-item trolley-item-1"
            />
            <img
              src={sitePath("/images/products/hatchback-car.webp")}
              alt=""
              aria-hidden="true"
              width={800}
              height={600}
              loading="lazy"
              className="trolley-item trolley-item-2"
            />
            <img
              src={sitePath("/images/products/diamond-necklace.webp")}
              alt=""
              aria-hidden="true"
              width={800}
              height={600}
              loading="lazy"
              className="trolley-item trolley-item-3"
            />
            <img
              src={sitePath("/images/products/cutting-chai.webp")}
              alt=""
              aria-hidden="true"
              width={800}
              height={600}
              loading="lazy"
              className="trolley-item trolley-item-4"
            />

            {/* Front basket lattice, rim & chunky clay wheels layered in front */}
            <svg
              className="trolley-front"
              viewBox="0 0 420 260"
              fill="none"
              aria-hidden="true"
            >
              {/* Front translucent basket body */}
              <path
                d="M100 132H344L322 192H118L100 132Z"
                fill="rgba(255, 250, 240, 0.72)"
                stroke="#1A3A3A"
                strokeWidth="7"
                strokeLinejoin="round"
              />
              {/* Basket ribs */}
              <path
                d="M110 162H333M154 134L162 190M218 134V190M282 134L274 190"
                stroke="#1A3A3A"
                strokeWidth="3.2"
                strokeLinecap="round"
                opacity="0.32"
              />
              {/* Undercarriage bar */}
              <path
                d="M126 206H306"
                stroke="#1A3A3A"
                strokeWidth="6"
                strokeLinecap="round"
              />
              {/* Chunky clay caster wheels */}
              <circle cx="148" cy="220" r="15" fill="#0A0A0A" />
              <circle cx="148" cy="220" r="6" fill="#FFFAF0" />
              <circle cx="288" cy="220" r="15" fill="#0A0A0A" />
              <circle cx="288" cy="220" r="6" fill="#FFFAF0" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
