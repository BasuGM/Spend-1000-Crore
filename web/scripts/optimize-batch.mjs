#!/usr/bin/env node
/**
 * Reusable incremental artwork optimizer mirroring kit/scripts/optimize-images.mjs
 * without modifying the original kit.
 *
 * Features:
 *   - Supports --only=id1,id2,... for targeted batches
 *   - Supports --skip-existing to preserve previously verified WebPs byte-for-byte
 *   - Supports optional per-asset WebP quality overrides in artwork-batch-config.json
 *   - Enforces kit alpha transparency, minimum dimensions, and size-budget reporting
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const rootDir = path.resolve(import.meta.dirname, "../..");
const kitRequire = createRequire(path.join(rootDir, "kit/package.json"));
const sharp = kitRequire("sharp");

const manifest = JSON.parse(
  fs.readFileSync(path.join(rootDir, "kit/artwork/Asset-Manifest.json"), "utf8"),
);

const args = process.argv.slice(2);
const onlyArg = args.find((a) => a.startsWith("--only="));
const onlySet = onlyArg
  ? new Set(onlyArg.slice(7).split(",").filter(Boolean))
  : null;
const skipExisting = args.includes("--skip-existing");
const configArg = args.find((a) => a.startsWith("--config="));
const configPath = configArg
  ? path.resolve(configArg.slice(9))
  : path.join(import.meta.dirname, "artwork-batch-config.json");
const batchCfg = fs.existsSync(configPath)
  ? JSON.parse(fs.readFileSync(configPath, "utf8"))
  : {};
const qualityOverrides = batchCfg.webpQualityOverrides ?? {};

const srcRoot = path.join(rootDir, "artwork-raw");
const destRoot = path.join(rootDir, "web/public");

sharp.concurrency(1);

let converted = 0;
let skippedExisting = 0;
let pending = 0;
const warnings = [];

for (const a of manifest) {
  if (onlySet && !onlySet.has(a.id)) continue;
  const file = path.join(srcRoot, a.source);
  const to = path.join(destRoot, a.path);

  if (skipExisting && fs.existsSync(to)) {
    skippedExisting++;
    continue;
  }

  if (!fs.existsSync(file)) {
    pending++;
    continue;
  }

  const im = sharp(file);
  const meta = await im.metadata();
  const stats = await im.stats();
  if (
    !meta.hasAlpha ||
    meta.width < a.width ||
    meta.height < a.height ||
    stats.isOpaque
  ) {
    throw new Error(
      `Need full-size transparent image for ${a.id}: got ${meta.width}x${meta.height}, hasAlpha=${meta.hasAlpha}, isOpaque=${stats.isOpaque}`,
    );
  }

  const quality = Number(qualityOverrides[a.id] ?? 86);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  const pipeline =
    meta.width === a.width && meta.height === a.height
      ? im
      : im.resize(a.width, a.height, { fit: "contain", background: "#00000000" });
  const info = await pipeline
    .webp({ quality, alphaQuality: 100 })
    .toFile(to);

  const maxBytes = a.kind === "products" ? 160000 : 450000;
  const flag = info.size > maxBytes ? " [OVER BUDGET]" : "";
  if (info.size > maxBytes) {
    warnings.push(`${a.path}: ${(info.size / 1024).toFixed(1)} KB (budget ${Math.round(maxBytes / 1024)} KB)`);
  }
  console.log(
    `Optimized ${a.path} (${info.width}x${info.height}, q=${quality}, ${(info.size / 1024).toFixed(1)} KB)${flag}`,
  );
  converted++;
}

if (warnings.length > 0) {
  console.warn("Budget exceptions to review:\n  " + warnings.join("\n  "));
}
console.log(
  `Batch optimization complete: ${converted} converted, ${skippedExisting} skipped-existing, ${pending} pending.`,
);
