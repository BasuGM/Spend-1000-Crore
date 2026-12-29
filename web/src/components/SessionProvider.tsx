"use client";

import { useEffect } from "react";
import { useGameStore } from "../store/gameStore.ts";
import { disposeAudio } from "../lib/audio.ts";

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const hydrate = useGameStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
    const onPageHide = () => disposeAudio();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      disposeAudio();
    };
  }, [hydrate]);

  return <>{children}</>;
}
