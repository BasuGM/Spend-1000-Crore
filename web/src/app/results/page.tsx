"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useGameStore } from "../../store/gameStore.ts";
import { money, report } from "../../helpers/report.ts";
import { progressLabel } from "../../helpers/display.ts";
import { share } from "../../helpers/browser.ts";
import { generateInfographic } from "../../lib/infographic.ts";
import { formatBudgetShare } from "../../lib/personalityMeta.ts";
import { SiteHeader } from "../../components/SiteHeader.tsx";
import { PersonalityReveal } from "../../components/PersonalityReveal.tsx";
import { WealthGridCanvas } from "../../components/WealthGridCanvas.tsx";
import { CategoryAllocationBars } from "../../components/CategoryAllocationBars.tsx";
import { ThermalReceipt } from "../../components/ThermalReceipt.tsx";

export default function ResultsPage() {
  const router = useRouter();
  const hydrated = useGameStore((s) => s.hydrated);
  const completed = useGameStore((s) => s.completed);
  const hasSavedSession = useGameStore((s) => s.hasSavedSession);
  const storageWarning = useGameStore((s) => s.storageWarning);
  const finishSession = useGameStore((s) => s.finishSession);
  const playAgain = useGameStore((s) => s.playAgain);

  const [highlightCategory, setHighlightCategory] = useState<
    string | undefined
  >(undefined);
  const [pngReady, setPngReady] = useState(false);
  const [pngLoading, setPngLoading] = useState(false);
  const [pngError, setPngError] = useState<string | null>(null);
  const [pngRetrySeq, setPngRetrySeq] = useState(0);
  const [shareStatus, setShareStatus] = useState<string | null>(null);
  const pngFileRef = useRef<File | null>(null);

  const summary = useMemo(
    () => (completed ? report(completed.game) : null),
    [completed],
  );

  // Precompute the 1200x630 PNG before user clicks Share so Web Share API
  // retains user-gesture activation on mobile browsers.
  useEffect(() => {
    if (!completed) {
      pngFileRef.current = null;
      setPngReady(false);
      setPngLoading(false);
      setPngError(null);
      return;
    }

    let cancelled = false;
    pngFileRef.current = null;
    setPngReady(false);
    setPngLoading(true);
    setPngError(null);

    generateInfographic(completed.game)
      .then((file) => {
        if (cancelled) return;
        pngFileRef.current = file;
        setPngReady(true);
        setPngLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        pngFileRef.current = null;
        setPngReady(false);
        setPngLoading(false);
        setPngError("Could not generate the shareable PNG card.");
      });

    return () => {
      cancelled = true;
    };
  }, [completed, pngRetrySeq]);

  const handleShare = useCallback(async () => {
    const file = pngFileRef.current;
    if (!file) {
      setPngRetrySeq((n) => n + 1);
      return;
    }
    const outcome = await share(file);
    if (outcome === "shared") {
      setShareStatus("Report card shared.");
    } else if (outcome === "cancelled") {
      setShareStatus("Share cancelled.");
    } else {
      setShareStatus(
        "Downloaded spending.png (native share is not available in this browser).",
      );
    }
  }, []);

  const handleDownload = useCallback(() => {
    const file = pngFileRef.current;
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    try {
      a.click();
      setShareStatus("Downloaded spending.png (1200 × 630).");
    } finally {
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
    }
  }, []);

  const handleRetryPng = useCallback(() => {
    setShareStatus(null);
    setPngRetrySeq((n) => n + 1);
  }, []);

  const handlePlayAgain = useCallback(() => {
    playAgain();
    router.push("/spend/");
  }, [playAgain, router]);

  const handleFinishLiveNow = useCallback(() => {
    finishSession();
  }, [finishSession]);

  return (
    <>
      <SiteHeader route="results" />

      <main className="results-page">
        <div className="wrap">
          {storageWarning && (
            <div className="storage-notice results-storage-notice" role="status">
              Browser storage is unavailable. Your report stays visible for this
              session, and you can still download the PNG card or copy your
              receipt.
            </div>
          )}

          {!hydrated ? (
            <section className="results-empty-card" aria-busy="true">
              <p className="results-loading-text">
                Loading your spending report…
              </p>
            </section>
          ) : !completed || !summary ? (
            <section className="results-empty-card">
              <span className="eyebrow">No completed report yet</span>
              <h1>Finish a shopping session to unlock your report</h1>
              <p className="hero-lead">
                Head to the shop to spend from your{" "}
                <span className="nowrap">₹10,000 crore</span> fortune. When you
                select <strong>Finish</strong>, your personality, 1,000-block
                allocation, thermal receipt, and downloadable PNG card will
                appear right here.
              </p>
              <div className="results-empty-actions">
                {hasSavedSession ? (
                  <>
                    <button
                      type="button"
                      className="primary"
                      onClick={handleFinishLiveNow}
                    >
                      Finish current basket now
                    </button>
                    <Link href="/spend/" className="btn-secondary">
                      Continue shopping
                    </Link>
                  </>
                ) : (
                  <>
                    <Link href="/spend/" className="btn-primary">
                      Start spending
                    </Link>
                    <Link href="/" className="btn-secondary">
                      Back to home
                    </Link>
                  </>
                )}
              </div>
            </section>
          ) : (
            <>
              {/* Band 1: Illustrated Personality Reveal */}
              <PersonalityReveal
                personality={summary.personality}
                caption={summary.caption}
                observations={summary.observations}
                ratingLabel={summary.rating}
                spent={summary.spent}
                left={summary.left}
                pngReady={pngReady}
                pngLoading={pngLoading}
                pngError={pngError}
                shareStatus={shareStatus}
                onShare={handleShare}
                onDownload={handleDownload}
                onRetryPng={handleRetryPng}
                onPlayAgain={handlePlayAgain}
              />

              {/* Band 2: Editorial Spending Statistics & Highlights */}
              <section
                className="band"
                aria-labelledby="results-stats-heading"
              >
                <div className="results-section-head">
                  <h2 id="results-stats-heading">The ledger at a glance</h2>
                  <p className="section-sub">
                    Every figure below is tallied to the single rupee from your
                    finished basket.
                  </p>
                </div>

                <dl className="metrics results-metrics">
                  <div className="metric-item">
                    <dt>Total spent</dt>
                    <dd className="metric-val money nowrap">
                      {money(summary.spent)}
                    </dd>
                    <dd className="metric-sub money">
                      {progressLabel(summary.spent)} of{" "}
                      <span className="nowrap">₹10,000 crore</span>
                    </dd>
                  </div>

                  <div
                    className="metric-item"
                    data-exact-zero={summary.left === 0 ? "true" : undefined}
                  >
                    <dt>Remaining balance</dt>
                    <dd className="metric-val money nowrap">
                      {money(summary.left)}
                    </dd>
                    <dd className="metric-sub">
                      {summary.left === 0
                        ? "Exact zero achieved"
                        : "Unspent rupees"}
                    </dd>
                  </div>

                  <div className="metric-item">
                    <dt>Distinct products</dt>
                    <dd className="metric-val money">
                      {summary.distinct}{" "}
                      <span className="metric-denom">/ 60</span>
                    </dd>
                    <dd className="metric-sub">
                      {summary.distinct === 0
                        ? "No items chosen"
                        : summary.distinct === 1
                          ? "1 unique item"
                          : `${summary.distinct} unique catalogue items`}
                    </dd>
                  </div>

                  <div className="metric-item">
                    <dt>Total units</dt>
                    <dd className="metric-val money">
                      {summary.units.toLocaleString("en-IN")}
                    </dd>
                    <dd className="metric-sub">
                      {summary.units === 1
                        ? "Single unit purchased"
                        : "Units across all aisles"}
                    </dd>
                  </div>
                </dl>

                {summary.spent > 0 && (
                  <div
                    className="results-highlights"
                    aria-label="Spending highlights"
                  >
                    {summary.largest && (
                      <div className="highlight-stat">
                        <span className="highlight-label">Largest purchase</span>
                        <strong className="highlight-title">
                          {summary.largest.name}{" "}
                          <span className="highlight-qty nowrap">
                            × {summary.largest.qty.toLocaleString("en-IN")}
                          </span>
                        </strong>
                        <span className="highlight-value money nowrap">
                          {money(summary.largest.total)}
                        </span>
                      </div>
                    )}

                    {summary.mostUnits && (
                      <div className="highlight-stat">
                        <span className="highlight-label">Most purchased</span>
                        <strong className="highlight-title">
                          {summary.mostUnits.name}
                        </strong>
                        <span className="highlight-value money nowrap">
                          {summary.mostUnits.qty.toLocaleString("en-IN")}{" "}
                          {summary.mostUnits.qty === 1 ? "unit" : "units"} ·{" "}
                          {money(summary.mostUnits.total)}
                        </span>
                      </div>
                    )}

                    {summary.largestCategory && (
                      <div className="highlight-stat">
                        <span className="highlight-label">Largest category</span>
                        <strong className="highlight-title">
                          <span
                            className="swatch"
                            style={{
                              background: summary.largestCategory.color,
                            }}
                            aria-hidden="true"
                          />
                          {summary.largestCategory.name}
                        </strong>
                        <span className="highlight-value money nowrap">
                          {money(summary.largestCategory.total)} (
                          {formatBudgetShare(summary.largestCategory.total)})
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Band 3: Final 1,000-Block Visualization & Category Breakdown */}
              <section
                className="band"
                aria-labelledby="results-viz-heading"
              >
                <div className="results-section-head">
                  <h2 id="results-viz-heading">Where the 1,000 blocks went</h2>
                  <p className="section-sub">
                    Every square represents{" "}
                    <span className="nowrap">₹10 crore</span>. Click any
                    category bar to spotlight its share on the grid and receipt.
                  </p>
                </div>

                <div className="results-viz-grid">
                  <div className="results-grid-panel">
                    <WealthGridCanvas
                      game={completed.game}
                      highlightCategory={highlightCategory}
                      onHighlightChange={setHighlightCategory}
                      showCategoryTable={false}
                    />
                  </div>

                  <CategoryAllocationBars
                    groups={summary.groups}
                    lines={summary.lines}
                    highlightCategory={highlightCategory}
                    onToggleCategory={setHighlightCategory}
                  />
                </div>
              </section>

              {/* Band 4: Torn Thermal-Paper Receipt */}
              <section className="band">
                <div className="results-section-head results-section-head-center">
                  <h2>Your itemized receipt</h2>
                  <p className="section-sub">
                    {summary.lines.length > 5
                      ? `Showing your 5 largest purchases first. Totals always reflect all ${summary.lines.length} items.`
                      : summary.lines.length === 0
                        ? "Zero line items recorded — the full fortune remains untouched."
                        : `Complete itemized record of all ${summary.lines.length} ${summary.lines.length === 1 ? "item" : "items"} from your session.`}
                  </p>
                </div>

                <ThermalReceipt
                  game={completed.game}
                  summary={summary}
                  completedAt={completed.completedAt}
                  highlightCategory={highlightCategory}
                />
              </section>

              {/* Band 5: Closing Yearbook Strip */}
              <section className="band results-closing-strip">
                <div className="results-closing-copy">
                  <h2>Want to try another strategy?</h2>
                  <p className="section-sub">
                    Play again to start fresh at{" "}
                    <span className="nowrap">₹10,000 crore</span> (your sound
                    preference stays as you set it), or return to the shop to
                    keep exploring.
                  </p>
                </div>
                <div className="results-closing-actions">
                  <button
                    type="button"
                    className="primary"
                    onClick={handlePlayAgain}
                  >
                    Play again
                  </button>
                  <button
                    type="button"
                    className="btn-secondary-ctrl"
                    onClick={handleDownload}
                    disabled={!pngReady}
                  >
                    Download PNG
                  </button>
                  <Link href="/" className="btn-ghost-link">
                    Home
                  </Link>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </>
  );
}
