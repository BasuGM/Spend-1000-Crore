#!/usr/bin/env node
/**
 * Incremental artwork optimizer mirroring kit/scripts/optimize-images.mjs
 * without modifying the original kit. Only optimizes raw PNGs currently present
 * in artwork-raw/ (or specific IDs passed via --only=id1,id2), while enforcing
 * the kit's alpha transparency, minimum dimension, and file size checks.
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
const onlySet = onlyArg ? new Set(onlyArg.slice(7).split(",").filter(Boolean)) : null;

const srcRoot = path.join(rootDir, "artwork-raw");
const destRoot = path.join(rootDir, "web/public");

sharp.concurrency(1);

let converted = 0;
let skipped = 0;

for (const a of manifest) {
  if (onlySet && !onlySet.has(a.id)) continue;
  const file = path.join(srcRoot, a.source);
  const to = path.join(destRoot, a.path);

  if (!fs.existsSync(file)) {
    skipped++;
    continue;
  }

  const im = sharp(file);
  const meta = await im.metadata();
  const stats = await im.stats();
  if (!meta.hasAlpha || meta.width < a.width || meta.height < a.height || stats.isOpaque) {
    throw new Error(
      `Need full-size transparent image for ${a.id}: got ${meta.width}x${meta.height}, hasAlpha=${meta.hasAlpha}, isOpaque=${stats.isOpaque}`,
    );
  }

  fs.mkdirSync(path.dirname(to), { recursive: true });
  const info = await im
    .resize(a.width, a.height, { fit: "contain", background: "#00000000" })
    .webp({ quality: 86, alphaQuality: 100 })
    .toFile(to);

  const maxBytes = a.kind === "products" ? 160000 : 450000;
  if (info.size > maxBytes) {
    console.warn(`Review size: ${a.path} is ${info.size} bytes (budget ${maxBytes})`);
  }
  console.log(`Optimized ${a.path} (${info.width}x${info.height}, ${(info.size / 1024).toFixed(1)} KB)`);
  converted++;
}

console.log(`Batch optimization complete: ${converted} converted, ${skipped} pending.`);
