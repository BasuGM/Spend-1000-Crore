"use client";

import { useState } from "react";
import { getPersonalityAsset } from "../lib/assets.ts";
import { sitePath } from "../lib/paths.ts";
import type { PersonalityId } from "../lib/personalityMeta.ts";

interface PersonalityIllustrationProps {
  personality: string | null;
  personalityId: PersonalityId | null;
  wash: string;
}

/**
 * Renders the verified transparent WebP illustration for all eight spending
 * personalities, with a serene untouched-vault graphic strictly for empty
 * baskets (spent === 0) and clean runtime image-error resilience.
 */
export function PersonalityIllustration({
  personality,
  personalityId,
  wash,
}: PersonalityIllustrationProps) {
  const [failed, setFailed] = useState(false);
  const asset = personality ? getPersonalityAsset(personality) : undefined;

  if (asset && !failed) {
    return (
      <div
        className="personality-stage"
        data-personality={personalityId ?? undefined}
        style={{ background: wash }}
      >
        <img
          src={sitePath(asset.path)}
          alt={asset.alt}
          width={asset.width}
          height={asset.height}
          loading="eager"
          decoding="async"
          className="personality-img"
          onError={() => setFailed(true)}
        />
      </div>
    );
  }

  if (asset && failed) {
    return (
      <div className="personality-stage" style={{ background: wash }}>
        <div className="art-error-fallback" role="img" aria-label={asset.alt}>
          <span>{asset.name}</span>
        </div>
      </div>
    );
  }

  // Empty finish (spent === 0, no personality assigned): untouched vault stacks
  return (
    <div
      className="personality-stage personality-stage-empty"
      style={{ background: wash }}
    >
      <svg
        viewBox="0 0 400 300"
        fill="none"
        role="img"
        aria-label="Illustration of an untouched stack of golden rupee bars waiting to be spent"
      >
        <ellipse cx="200" cy="236" rx="110" ry="22" fill="#D9CEB8" opacity="0.55" />
        <rect x="122" y="176" width="156" height="36" rx="14" fill="#D49B26" />
        <rect x="128" y="142" width="144" height="36" rx="14" fill="#E9AE32" />
        <rect x="134" y="108" width="132" height="36" rx="14" fill="#F6CA5E" />
        <text
          x="200"
          y="133"
          textAnchor="middle"
          fill="#6B4905"
          fontSize="24"
          fontWeight="600"
          fontFamily="Inter, sans-serif"
        >
          ₹
        </text>
      </svg>
    </div>
  );
}
