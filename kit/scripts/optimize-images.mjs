import sharp from "sharp";
import manifest from "../artwork/Asset-Manifest.json" with { type: "json" };
import fs from "node:fs";
import path from "node:path";
const [src, dest] = process.argv.slice(2);
if (!src || !dest) throw Error("Pass the raw root and public root");
sharp.concurrency(1);
for (const a of manifest) {
  const file = path.join(src, a.source),
    to = path.join(dest, a.path);
  if (!fs.existsSync(file)) {
    console.error("Missing", file);
    process.exitCode = 1;
    continue;
  }
  const im = sharp(file),
    meta = await im.metadata();
  if (
    !meta.hasAlpha ||
    meta.width < a.width ||
    meta.height < a.height ||
    (await im.stats()).isOpaque
  )
    throw Error("Need full-size transparent image " + file);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  const info = await im
    .resize(a.width, a.height, { fit: "contain", background: "#00000000" })
    .webp({ quality: 86, alphaQuality: 100 })
    .toFile(to);
  if (info.size > (a.kind === "products" ? 160000 : 450000))
    console.warn("Review size", to, info.size);
}
