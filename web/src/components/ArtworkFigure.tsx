"use client";

import { useState } from "react";
import type { Category } from "../data/products.ts";
import { getAssetByPath } from "../lib/assets.ts";
import { sitePath } from "../lib/paths.ts";

interface ArtworkFigureProps {
  id?: string;
  category?: Category;
  src: string;
  alt?: string;
  label: string;
  priority?: boolean;
  className?: string;
}

export function ArtworkFigure({
  src,
  alt = "",
  label,
  priority = false,
  className,
}: ArtworkFigureProps) {
  const [failed, setFailed] = useState(false);
  const meta = getAssetByPath(src);
  const width = meta?.width ?? 800;
  const height = meta?.height ?? 600;

  if (failed) {
    return (
      <div
        className={className ? `art-error-fallback ${className}` : "art-error-fallback"}
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
      >
        <span>{label}</span>
      </div>
    );
  }

  return (
    <img
      src={sitePath(src)}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      decoding={priority ? "sync" : "async"}
      fetchPriority={priority ? "high" : undefined}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
