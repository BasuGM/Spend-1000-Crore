"use client";

import { cue } from "../helpers/browser.ts";

export type SoundKind = "buy" | "refund" | "major";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (audioCtx && audioCtx.state !== "closed") return audioCtx;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  try {
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a short Web Audio cue via helpers/browser.ts when sound is enabled.
 * Lazily initializes and resumes a singleton AudioContext only after user opt-in.
 */
export function playCue(kind: SoundKind, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === "running") {
    cue(ctx, kind, true);
    return;
  }

  if (ctx.state === "suspended") {
    void ctx
      .resume()
      .then(() => {
        if (ctx.state === "running") {
          cue(ctx, kind, true);
        }
      })
      .catch(() => {
        // Autoplay restriction or unavailable hardware audio device
      });
  }
}

/**
 * Releases the singleton AudioContext cleanly on teardown.
 */
export function disposeAudio(): void {
  if (!audioCtx) return;
  const current = audioCtx;
  audioCtx = null;
  if (current.state !== "closed") {
    try {
      void Promise.resolve(current.close?.()).catch(() => {});
    } catch {
      // Ignore audio teardown errors
    }
  }
}
