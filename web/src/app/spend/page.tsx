"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import categoriesData from "../../data/categories.json";
import { START_INR, type Category, type Product } from "../../data/products.ts";
import {
  available,
  filterProducts,
  products,
  remaining,
} from "../../helpers/game.ts";
import { progressLabel } from "../../helpers/display.ts";
import { money } from "../../helpers/report.ts";
import { useGameStore } from "../../store/gameStore.ts";
import { SiteHeader } from "../../components/SiteHeader.tsx";
import {
  ShopToolbar,
  type SortMode,
  type SurpriseToast,
} from "../../components/ShopToolbar.tsx";
import { ProductCard } from "../../components/ProductCard.tsx";
import { ProductInfoDrawer } from "../../components/ProductInfoDrawer.tsx";
import { AnimatedBalance } from "../../components/AnimatedBalance.tsx";
import { WealthGridCanvas } from "../../components/WealthGridCanvas.tsx";
import { PurchasingComparisons } from "../../components/PurchasingComparisons.tsx";
import { BasketPanel } from "../../components/BasketPanel.tsx";
import { MobileBasketBar } from "../../components/MobileBasketBar.tsx";
import { MilestoneBanner } from "../../components/MilestoneBanner.tsx";
import { ConfirmDialog } from "../../components/ConfirmDialog.tsx";

const VALID_CATEGORIES = new Set<string>(categoriesData.map((c) => c.id));
const PRODUCT_BY_ID = new Map(products.map((p) => [p.id, p]));

const CATEGORY_COUNTS: Record<string, number> = products.reduce(
  (acc, p) => {
    acc[p.category] = (acc[p.category] ?? 0) + 1;
    return acc;
  },
  {} as Record<string, number>,
);

type SidebarTab = "grid" | "basket";

function CategoryQuerySync({
  onInitialCategory,
}: {
  onInitialCategory: (cat: Category) => void;
}) {
  const searchParams = useSearchParams();
  const appliedRef = useRef(false);

  useEffect(() => {
    if (appliedRef.current) return;
    const raw = searchParams.get("category");
    if (raw && VALID_CATEGORIES.has(raw)) {
      appliedRef.current = true;
      onInitialCategory(raw as Category);
    }
  }, [searchParams, onInitialCategory]);

  return null;
}

export default function SpendPage() {
  const router = useRouter();
  const game = useGameStore((s) => s.game);
  const lastChange = useGameStore((s) => s.lastChange);
  const lastProductId = useGameStore((s) => s.lastProductId);
  const activeHold = useGameStore((s) => s.activeHold);
  const storageWarning = useGameStore((s) => s.storageWarning);
  const surpriseBuy = useGameStore((s) => s.surpriseBuy);
  const undoLast = useGameStore((s) => s.undoLast);
  const resetSession = useGameStore((s) => s.resetSession);
  const finishSession = useGameStore((s) => s.finishSession);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [sort, setSort] = useState<SortMode>("default");
  const [affordable, setAffordable] = useState(false);

  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [surpriseToast, setSurpriseToast] = useState<SurpriseToast | null>(null);

  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("grid");
  const [wealthOpen, setWealthOpen] = useState(false);
  const [basketSheetOpen, setBasketSheetOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const gridTabRef = useRef<HTMLButtonElement>(null);
  const basketTabRef = useRef<HTMLButtonElement>(null);

  const left = remaining(game);
  const spent = START_INR - left;
  const canUndo = game.history.length > 0;
  const distinctCount = Object.keys(game.basket).length;
  const hasItems = distinctCount > 0;
  const hasActiveFilters = Boolean(
    query.trim() || category || affordable || sort !== "default",
  );

  const visibleProducts = useMemo(
    () =>
      filterProducts(game, {
        query,
        category,
        affordable,
        sort,
      }),
    [game, query, category, affordable, sort],
  );

  const canSurprise = useMemo(
    () => products.some((p) => available(game, p.id) > 0),
    [game],
  );

  const handleInitialCategory = useCallback((cat: Category) => {
    setCategory(cat);
  }, []);

  const handleInspect = useCallback((product: Product) => {
    setInspectedProduct(product);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setInspectedProduct(null);
  }, []);

  const handleClearFilters = useCallback(() => {
    setQuery("");
    setCategory("");
    setSort("default");
    setAffordable(false);
  }, []);

  const handleSurprise = useCallback(() => {
    const boughtId = surpriseBuy();
    if (!boughtId) return;
    const item = PRODUCT_BY_ID.get(boughtId);
    if (!item) return;

    const latestGame = useGameStore.getState().game;
    const visibleAfter = filterProducts(latestGame, {
      query,
      category,
      affordable,
      sort,
    });
    const hiddenByFilters = !visibleAfter.some((p) => p.id === boughtId);

    setSurpriseToast((prev) => ({
      productId: item.id,
      productName: item.name,
      priceFormatted: money(item.price, item.price >= 1e5),
      hiddenByFilters,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, [surpriseBuy, query, category, affordable, sort]);

  const handleUndoSurprise = useCallback(() => {
    undoLast();
    setSurpriseToast(null);
  }, [undoLast]);

  useEffect(() => {
    if (!surpriseToast) return;
    const timer = window.setTimeout(() => {
      setSurpriseToast((current) =>
        current?.seq === surpriseToast.seq ? null : current,
      );
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [surpriseToast]);

  useEffect(() => {
    if (!wealthOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setWealthOpen(false);
        toggleBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [wealthOpen]);

  const handleSidebarTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const next: SidebarTab = sidebarTab === "grid" ? "basket" : "grid";
        setSidebarTab(next);
        (next === "grid" ? gridTabRef : basketTabRef).current?.focus();
      }
    },
    [sidebarTab],
  );

  const handleConfirmReset = useCallback(() => {
    resetSession();
    setSurpriseToast(null);
    setConfirmReset(false);
    setBasketSheetOpen(false);
  }, [resetSession]);

  const handleConfirmFinish = useCallback(() => {
    finishSession();
    setConfirmFinish(false);
    setBasketSheetOpen(false);
    router.push("/results/");
  }, [finishSession, router]);

  const finishTitle =
    left === 0
      ? "Perfectly broke — view your report?"
      : spent === 0
        ? "Finish with ₹10,000 crore untouched?"
        : "Finish shopping now?";

  const finishDescription =
    left === 0
      ? "You spent every single rupee of ₹10,000 crore. Finish now to lock in your basket and open your personalized spending report."
      : spent === 0
        ? "You haven't bought anything yet. Finishing will record an untouched ₹10,000 crore report."
        : `You still have ${money(left)} remaining (${progressLabel(spent)} spent). Finish now to lock in your basket and view your spending report.`;

  return (
    <>
      <Suspense fallback={null}>
        <CategoryQuerySync onInitialCategory={handleInitialCategory} />
      </Suspense>

      <SiteHeader route="spend" />

      <main className="shop-page">
        <div className="wrap">
          {storageWarning && (
            <div className="storage-notice" role="status">
              Local storage is unavailable in this browser. Your session and
              finished report are kept in memory until you close or reload this
              tab.
            </div>
          )}

          <section className="shop">
            <div className="shop-main">
              <div className="shop-intro">
                <div>
                  <h1>Shop the fortune</h1>
                  <p className="shop-subtitle">
                    60 researched Indian price benchmarks from a{" "}
                    <span className="nowrap">₹15</span> cutting chai to a{" "}
                    <span className="nowrap">₹3,900 crore</span> automobile
                    factory. Hold <span className="kbd-inline">+</span> or{" "}
                    <span className="kbd-inline">−</span> to accelerate.
                  </p>
                </div>
              </div>

              <ShopToolbar
                query={query}
                category={category}
                sort={sort}
                affordable={affordable}
                totalCount={products.length}
                visibleCount={visibleProducts.length}
                categoryCounts={CATEGORY_COUNTS}
                canSurprise={canSurprise}
                hasActiveFilters={hasActiveFilters}
                surpriseToast={surpriseToast}
                onQueryChange={setQuery}
                onCategoryChange={setCategory}
                onSortChange={setSort}
                onAffordableToggle={() => setAffordable((v) => !v)}
                onSurprise={handleSurprise}
                onClearFilters={handleClearFilters}
                onUndoSurprise={handleUndoSurprise}
                onDismissToast={() => setSurpriseToast(null)}
              />

              {visibleProducts.length > 0 ? (
                <div className="catalog" aria-label="Product catalogue">
                  {visibleProducts.map((product, index) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      priority={index < 6}
                      onInspect={handleInspect}
                    />
                  ))}
                </div>
              ) : (
                <div className="catalog-empty" role="status">
                  <h2>
                    {affordable && !query.trim() && !category
                      ? "Nothing left you can afford"
                      : "No matching items"}
                  </h2>
                  <p>
                    {affordable && !canSurprise
                      ? `You have ${money(left)} left and no remaining items within budget and quantity limits.`
                      : "Try clearing your search or switching categories to browse all 60 items."}
                  </p>
                  <div className="catalog-empty-actions">
                    {hasActiveFilters && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={handleClearFilters}
                      >
                        Clear filters
                      </button>
                    )}
                    <button
                      type="button"
                      className="primary"
                      onClick={() => setConfirmFinish(true)}
                    >
                      Finish &amp; see report
                    </button>
                  </div>
                </div>
              )}
            </div>

            <aside
              className="wealth"
              data-open={wealthOpen ? "" : undefined}
              aria-label="Wealth visualization and basket"
            >
              <div className="wealth-summary-row">
                <AnimatedBalance
                  remainingRupees={left}
                  lastChange={lastChange}
                  isHolding={activeHold !== null}
                />
                <button
                  ref={toggleBtnRef}
                  type="button"
                  className="wealth-mobile-toggle"
                  aria-expanded={wealthOpen}
                  aria-label={
                    wealthOpen ? "Hide wealth grid" : "Show wealth grid"
                  }
                  onClick={() => setWealthOpen((v) => !v)}
                >
                  {wealthOpen ? "Hide" : "Grid"}
                </button>
              </div>

              <div className="expanded">
                <div className="wealth-expanded-inner">
                  <div
                    className="wealth-tabs"
                    role="tablist"
                    aria-label="Wealth panel views"
                    onKeyDown={handleSidebarTabKeyDown}
                  >
                    <button
                      ref={gridTabRef}
                      type="button"
                      role="tab"
                      id="tab-wealth-grid"
                      aria-selected={sidebarTab === "grid"}
                      aria-controls="panel-wealth-grid"
                      tabIndex={sidebarTab === "grid" ? 0 : -1}
                      className="wealth-tab"
                      onClick={() => setSidebarTab("grid")}
                    >
                      Wealth grid
                    </button>
                    <button
                      ref={basketTabRef}
                      type="button"
                      role="tab"
                      id="tab-wealth-basket"
                      aria-selected={sidebarTab === "basket"}
                      aria-controls="panel-wealth-basket"
                      tabIndex={sidebarTab === "basket" ? 0 : -1}
                      className="wealth-tab"
                      onClick={() => setSidebarTab("basket")}
                    >
                      Basket
                      <span className="wealth-tab-count">{distinctCount}</span>
                    </button>
                  </div>

                  <div className="wealth-scroll">
                    <div
                      id="panel-wealth-grid"
                      role="tabpanel"
                      aria-labelledby="tab-wealth-grid"
                      hidden={sidebarTab !== "grid"}
                      className="wealth-tabpanel"
                    >
                      <WealthGridCanvas game={game} />
                      <PurchasingComparisons
                        game={game}
                        lastProductId={lastProductId}
                      />
                    </div>

                    <div
                      id="panel-wealth-basket"
                      role="tabpanel"
                      aria-labelledby="tab-wealth-basket"
                      hidden={sidebarTab !== "basket"}
                      className="wealth-tabpanel"
                    >
                      <BasketPanel
                        game={game}
                        onReturnToShop={() => setSidebarTab("grid")}
                      />
                    </div>
                  </div>

                  <div className="wealth-footer">
                    <div className="wealth-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={undoLast}
                        disabled={!canUndo}
                      >
                        Undo{canUndo ? ` (${game.history.length})` : ""}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setConfirmReset(true)}
                        disabled={!hasItems}
                      >
                        Reset
                      </button>
                    </div>

                    <button
                      type="button"
                      className="primary wealth-finish-btn"
                      onClick={() => setConfirmFinish(true)}
                    >
                      Finish &amp; see report
                    </button>
                  </div>
                </div>
              </div>
            </aside>
          </section>
        </div>
      </main>

      <MobileBasketBar
        game={game}
        open={basketSheetOpen}
        canUndo={canUndo}
        onOpen={() => {
          setWealthOpen(false);
          setBasketSheetOpen(true);
        }}
        onClose={() => setBasketSheetOpen(false)}
        onUndo={undoLast}
        onResetRequest={() => setConfirmReset(true)}
        onFinishRequest={() => setConfirmFinish(true)}
      />

      <MilestoneBanner onViewResults={() => setConfirmFinish(true)} />

      <ProductInfoDrawer
        product={inspectedProduct}
        onClose={handleCloseDrawer}
      />

      <ConfirmDialog
        open={confirmReset}
        title="Reset your basket?"
        description="This clears all current purchases and restores your full ₹10,000 crore balance."
        confirmLabel="Reset basket"
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmReset(false)}
      />

      <ConfirmDialog
        open={confirmFinish}
        title={finishTitle}
        description={finishDescription}
        confirmLabel="Finish & view report"
        onConfirm={handleConfirmFinish}
        onCancel={() => setConfirmFinish(false)}
      />
    </>
  );
}
