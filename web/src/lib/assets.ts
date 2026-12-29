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
 * Explicit registry of verified production WebP assets currently present under
 * public/images/. Updated at each artwork batch stage so pending assets remain
 * explicit and tracked in PROGRESS.md.
 *
 * Current inventory: 38 / 74 total manifest assets (38 / 60 products):
 *   - Everyday:       12 / 12
 *   - Luxury:         14 / 14
 *   - Real estate:    10 / 12
 *   - Businesses:      0 / 10
 *   - Infrastructure:  2 / 12
 */
export const AVAILABLE_ASSET_PATHS = new Set<string>([
  // Everyday (12 / 12)
  "/images/products/cutting-chai.webp",
  "/images/products/masala-dosa.webp",
  "/images/products/chicken-biryani.webp",
  "/images/products/monthly-groceries.webp",
  "/images/products/running-shoes.webp",
  "/images/products/bicycle.webp",
  "/images/products/smartphone.webp",
  "/images/products/refrigerator.webp",
  "/images/products/smart-tv.webp",
  "/images/products/macbook-air.webp",
  "/images/products/scooter.webp",
  "/images/products/hatchback-car.webp",
  // Luxury (14 / 14)
  "/images/products/designer-handbag.webp",
  "/images/products/rolex-watch.webp",
  "/images/products/diamond-necklace.webp",
  "/images/products/harley-davidson.webp",
  "/images/products/mercedes-benz-s-class.webp",
  "/images/products/porsche-911.webp",
  "/images/products/lamborghini-revuelto.webp",
  "/images/products/rolls-royce-phantom.webp",
  "/images/products/luxury-motorhome.webp",
  "/images/products/helicopter.webp",
  "/images/products/luxury-speedboat.webp",
  "/images/products/private-jet.webp",
  "/images/products/superyacht.webp",
  "/images/products/private-island.webp",
  // Real estate (10 / 12)
  "/images/products/bengaluru-studio-apartment.webp",
  "/images/products/bengaluru-3bhk.webp",
  "/images/products/goa-beach-villa.webp",
  "/images/products/mumbai-sea-facing-apartment.webp",
  "/images/products/luxury-penthouse.webp",
  "/images/products/farmhouse.webp",
  "/images/products/heritage-mansion.webp",
  "/images/products/apartment-building.webp",
  "/images/products/commercial-office-building.webp",
  "/images/products/shopping-mall.webp",
  // Infrastructure (2 / 12)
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
