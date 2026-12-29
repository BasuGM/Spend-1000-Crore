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
 * Explicit registry of generated WebP assets currently present under public/images/.
 * Updated at each artwork batch stage so ungenerated assets remain explicit in dev.
 */
export const AVAILABLE_ASSET_PATHS = new Set<string>([
  "/images/products/cutting-chai.webp",
  "/images/products/masala-dosa.webp",
  "/images/products/chicken-biryani.webp",
  "/images/products/monthly-groceries.webp",
  "/images/products/running-shoes.webp",
  "/images/products/bicycle.webp",
  "/images/products/hatchback-car.webp",
  "/images/products/diamond-necklace.webp",
  "/images/products/cricket-stadium.webp",
  "/images/products/regional-airport.webp",
]);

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
