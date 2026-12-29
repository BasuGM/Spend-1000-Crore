import fs from "node:fs";
import assert from "node:assert/strict";
import { titles } from "../helpers/report.ts";
import { products } from "../helpers/game.ts";
import cats from "../data/categories.json" with { type: "json" };
const read = (p) => fs.readFileSync("artwork/" + p, "utf8");
const output = (p, s) =>
  process.argv.includes("--write")
    ? fs.writeFileSync("artwork/" + p, s)
    : assert.equal(read(p), s, p);
const manifest = [];
function build(kind, names, ids, subjects, w, h) {
  assert.equal(names.length, subjects.length);
  const entries = names.map((name, i) => {
    const id = ids[i],
      path = "/images/" + kind + "/" + id + ".webp";
    if (kind === "products") assert.equal(products[i].image, path);
    const alt = kind === "products" ? name : subjects[i];
    manifest.push({
      id,
      kind,
      name,
      path,
      alt,
      width: w,
      height: h,
      source: kind + "/" + id + ".png",
    });
    const prompt =
      "Create one transparent " +
      w +
      " × " +
      h +
      " illustration for an Indian wealth game. " +
      subjects[i] +
      " Hand-modelled clay miniature, gently rounded bevels, subtle thumb texture, muted mineral colours and one vivid accent. Orthographic 3/4 view from 30 degrees above, front toward lower left. Broad upper-left softbox, short translucent contact shadow to lower right. Keep the silhouette readable at thumbnail size, centre by visual mass with at least 9% clear margin including shadow. No backdrop, lettering, labels, logos, watermark, border, extra props or flat base disc. Preserve alpha.";
    return { id, name, path, prompt };
  });
  return entries;
}
const save = (p, v) => output(p + ".json", JSON.stringify(v, null, 2) + "\n");
save(
  "Product-Prompts",
  build(
    "products",
    products.map((p) => p.name),
    products.map((p) => p.id),
    read("subjects.txt").trim().split("\n"),
    800,
    600,
  ),
);
save(
  "Category-Prompts",
  build(
    "categories",
    cats.map((c) => c.name),
    cats.map((c) => c.id),
    [
      "Park a white scooter behind an oversized tea glass and sky-blue grocery bag in a tight triangle.",
      "Set a jade coupe in front of a pearl yacht with a lavender watch looped over the bow.",
      "Place a coral roof villa beneath stepped apartment balconies and a single palm.",
      "Nest a striped café and yellow delivery van in front of a sawtooth factory roof.",
      "Sweep a curved mint metro viaduct around an oval cricket ground with a tiny electric bus below.",
    ],
    1200,
    900,
  ),
);
save(
  "Personality-Prompts",
  build(
    "personalities",
    titles,
    [
      "people",
      "luxury-addict",
      "mogul",
      "tycoon",
      "builder",
      "collector",
      "minimalist",
      "balanced",
    ],
    [
      "A blue handcart overflowing with groceries, stacked steel tiffins and a kettle pouring tea into a row of glasses.",
      "A tiny marina garage with an extravagant violet velvet car ramp leading onto a yacht.",
      "Three ascending coral townhouse roofs held together by an oversized brass key ring.",
      "An ochre production line passing miniature cartons from a factory to a storefront.",
      "A mint bridge connects a school courtyard to a hospital across a narrow blue river.",
      "A five-cubby wooden display case crowded with a toy scooter, watch, villa, factory and stadium.",
      "A single gleaming silver plane on one small black velvet cushion, generous negative space.",
      "A balanced five-spoke carousel with a basket, yacht, villa, shop and metro train equally spaced.",
    ],
    1024,
    768,
  ),
);
const hero = build(
  "hero",
  ["The miniature city"],
  ["city"],
  [
    "Build a compact Indian harbour city around a curving road. A coral tower anchors the back right, a teal cricket bowl balances the left. Place a scarlet hatchback and abstract unprinted currency bundles in front, a white yacht at the quay and a small business jet above the skyline. Keep a clear gap between wings and tower.",
  ],
  1600,
  1200,
)[0];
output(
  "Hero-Prompt.md",
  "# Miniature city\n\n" + hero.prompt + "\n\nExport to " + hero.path + "\n",
);
assert.equal(new Set(manifest.map((x) => x.path)).size, 74);
save("Asset-Manifest", manifest);
console.log("74 prompt and path mappings passed");
