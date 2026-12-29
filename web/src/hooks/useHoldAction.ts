"use client";

import { useCallback, useEffect, useRef, type MouseEvent, type PointerEvent } from "react";
import { available, crossed, hold, type Game } from "../helpers/game.ts";
import { useGameStore, type Milestone } from "../store/gameStore.ts";

interface HoldSession {
  start: Game;
  lastPreview: Game;
  lastQty: number;
  startTime: number;
  pointerId: number;
  element: HTMLButtonElement | null;
  rafId: number;
  milestones: Milestone[];
  cleanupWindow: () => void;
}

/**
 * Implements Engine.md press-and-hold physics:
 * - Captures pointer + start snapshot on primary pointerdown.
 * - Rejects overlapping holds globally via gameStore.activeHold.
 * - Calls hold(start, id, sign, elapsedMs) at t=0 and on animation frames.
 * - Updates preview only when quantity changes; stops at 60s or cap/zero.
 * - Commits ONCE (single undo step + single LocalStorage save) on pointerup,
 *   pointercancel, lostpointercapture, window blur, visibilitychange, pagehide,
 *   or component unmount.
 * - Suppresses the synthetic click following pointerdown; keyboard Enter/Space
 *   executes a single atomic transact(id, sign).
 */
export function useHoldAction(productId: string, sign: 1 | -1, disabled: boolean) {
  const sessionRef = useRef<HoldSession | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);

  const finalize = useCallback(
    (scheduleClearSuppression: boolean) => {
      const session = sessionRef.current;
      if (!session) return;
      sessionRef.current = null;

      window.cancelAnimationFrame(session.rafId);
      session.cleanupWindow();

      if (session.element) {
        try {
          if (session.element.hasPointerCapture?.(session.pointerId)) {
            session.element.releasePointerCapture(session.pointerId);
          }
        } catch {
          // Ignore if element is detached or capture was already released
        }
      }

      const store = useGameStore.getState();
      if (session.lastPreview !== session.start) {
        store.commitHold(
          session.start,
          session.lastPreview,
          productId,
          session.milestones,
        );
      } else {
        store.cancelHold();
      }

      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = null;
      }

      if (scheduleClearSuppression) {
        suppressClickRef.current = true;
        suppressTimerRef.current = window.setTimeout(() => {
          suppressClickRef.current = false;
          suppressTimerRef.current = null;
        }, 120);
      }
    },
    [productId],
  );

  // Stop hold acceleration immediately on unmount (including route navigation)
  useEffect(() => {
    return () => {
      finalize(false);
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = null;
      }
    };
  }, [finalize]);

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLButtonElement>) => {
      if (disabled) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (sessionRef.current) return;

      const store = useGameStore.getState();
      if (store.activeHold) return;

      const start = store.game;
      const firstPreview = hold(start, productId, sign, 0);
      if (firstPreview === start) return;

      if (!store.startHold(productId, sign)) return;

      suppressClickRef.current = true;
      const element = e.currentTarget;
      try {
        element.setPointerCapture?.(e.pointerId);
      } catch {
        // Some synthetic or headless pointer events do not support capture
      }

      const initialMilestones = crossed(start, firstPreview);
      store.previewHold(start, firstPreview, productId);

      const onWindowStop = () => finalize(false);
      const onVisibilityChange = () => {
        if (document.hidden) finalize(false);
      };

      window.addEventListener("blur", onWindowStop);
      window.addEventListener("pagehide", onWindowStop);
      document.addEventListener("visibilitychange", onVisibilityChange);

      const cleanupWindow = () => {
        window.removeEventListener("blur", onWindowStop);
        window.removeEventListener("pagehide", onWindowStop);
        document.removeEventListener("visibilitychange", onVisibilityChange);
      };

      const session: HoldSession = {
        start,
        lastPreview: firstPreview,
        lastQty: firstPreview.basket[productId] ?? 0,
        startTime: performance.now(),
        pointerId: e.pointerId,
        element,
        rafId: 0,
        milestones: [...initialMilestones],
        cleanupWindow,
      };
      sessionRef.current = session;

      const canContinue = (g: Game) =>
        sign === 1
          ? available(g, productId) > 0
          : (g.basket[productId] ?? 0) > 0;

      if (!canContinue(firstPreview)) {
        return;
      }

      const tick = (now: number) => {
        const current = sessionRef.current;
        if (!current) return;

        const elapsed = Math.max(0, now - current.startTime);
        const nextPreview = hold(current.start, productId, sign, elapsed);
        const nextQty = nextPreview.basket[productId] ?? 0;

        if (nextQty !== current.lastQty) {
          const stepMilestones = crossed(current.lastPreview, nextPreview);
          if (stepMilestones.length > 0) {
            current.milestones.push(...stepMilestones);
          }
          current.lastPreview = nextPreview;
          current.lastQty = nextQty;
          useGameStore
            .getState()
            .previewHold(current.start, nextPreview, productId);
        }

        if (elapsed >= 60_000 || !canContinue(current.lastPreview)) {
          current.rafId = 0;
          return;
        }

        current.rafId = window.requestAnimationFrame(tick);
      };

      session.rafId = window.requestAnimationFrame(tick);
    },
    [disabled, finalize, productId, sign],
  );

  const onPointerUp = useCallback(() => {
    if (sessionRef.current) {
      finalize(true);
    } else if (suppressClickRef.current) {
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
      suppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
        suppressTimerRef.current = null;
      }, 120);
    }
  }, [finalize]);

  const onPointerCancel = useCallback(() => {
    finalize(true);
  }, [finalize]);

  const onLostPointerCapture = useCallback(() => {
    finalize(false);
  }, [finalize]);

  const onClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      if (e.detail > 0 && suppressClickRef.current) {
        suppressClickRef.current = false;
        if (suppressTimerRef.current !== null) {
          window.clearTimeout(suppressTimerRef.current);
          suppressTimerRef.current = null;
        }
        e.preventDefault();
        return;
      }
      if (disabled) return;
      if (useGameStore.getState().activeHold) return;
      useGameStore.getState().transact(productId, sign);
    },
    [disabled, productId, sign],
  );

  return {
    onPointerDown,
    onPointerUp,
    onPointerCancel,
    onLostPointerCapture,
    onClick,
  };
}
