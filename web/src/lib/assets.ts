import manifestRaw from "../data/Asset-Manifest.json";

export interface AssetEntry {
  id: string;
  kind: "products" | "categories" | "personalities" | "hero";
  name: string;
  path: string;
  alt: string;
  width: number;
  height: number;
  source: string;
}

export const assetManifest = manifestRaw as AssetEntry[];

const byId = new Map(assetManifest.map((entry) => [`${entry.kind}:${entry.id}`, entry]));
const byPath = new Map(assetManifest.map((entry) => [entry.path, entry]));
const byPersonalityName = new Map(
  assetManifest
    .filter((entry) => entry.kind === "personalities")
    .map((entry) => [entry.name, entry]),
);

/**
 * Authoritative registry of all 74 verified production transparent WebP assets
 * under web/public/images/:
 *   - Products:      60 / 60 (Everyday 12, Luxury 14, Real estate 12, Businesses 10, Infrastructure 12)
 *   - Categories:     5 / 5
 *   - Personalities:  8 / 8
 *   - Hero:           1 / 1
 */
export const AVAILABLE_ASSET_PATHS = new Set<string>(
  assetManifest.map((entry) => entry.path),
);

export function getAsset(kind: AssetEntry["kind"], id: string): AssetEntry | undefined {
  return byId.get(`${kind}:${id}`);
}

export function getAssetByPath(path: string): AssetEntry | undefined {
  return byPath.get(path);
}

export function getPersonalityAsset(name: string): AssetEntry | undefined {
  return byPersonalityName.get(name);
}

export function isAssetReady(path: string): boolean {
  return AVAILABLE_ASSET_PATHS.has(path);
}
