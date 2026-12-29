import type { Category } from "../data/products.ts";
import { getAssetByPath, isAssetReady } from "../lib/assets.ts";
import { sitePath } from "../lib/paths.ts";
import { PendingArtwork } from "./PendingArtwork.tsx";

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
  id,
  category,
  src,
  alt = "",
  label,
  priority = false,
  className,
}: ArtworkFigureProps) {
  const meta = getAssetByPath(src);
  const width = meta?.width ?? 800;
  const height = meta?.height ?? 600;
  const ready = isAssetReady(src);

  if (!ready) {
    return (
      <PendingArtwork
        id={id ?? meta?.id ?? label.toLowerCase().replace(/\s+/g, "-")}
        category={category}
        label={label}
        className={className}
      />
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
      className={className}
    />
  );
}
