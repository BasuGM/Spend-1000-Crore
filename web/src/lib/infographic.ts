import type { Game } from "../helpers/game.ts";
import { drawGrid, grid, money, report } from "../helpers/report.ts";
import { progressLabel } from "../helpers/display.ts";
import { START_INR } from "../data/products.ts";
import { getPersonalityAsset, isAssetReady } from "./assets.ts";
import { sitePath } from "./paths.ts";
import {
  formatBudgetShare,
  getPersonalityMeta,
  type PersonalityId,
} from "./personalityMeta.ts";

const CATEGORY_SWATCHES = [
  "#56A9E0",
  "#9966DD",
  "#ED8065",
  "#E9AE32",
  "#42B883",
];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  // If words remained after hitting maxLines, attach and clip with ellipsis
  const usedWords = lines.join(" ").split(/\s+/).length;
  if (usedWords < words.length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (
      last.length > 2 &&
      ctx.measureText(`${last}…`).width > maxWidth
    ) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines.slice(0, maxLines);
}

async function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined") return null;
  return new Promise((resolve) => {
    const img = new Image();
    const timer = window.setTimeout(() => resolve(null), 3500);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img.naturalWidth > 0 ? img : null);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.decoding = "async";
    img.src = src;
  });
}

/**
 * Draws a bespoke clay-style miniature emblem for each personality inside the
 * infographic frame whenever the final transparent WebP asset is pending.
 */
function drawPersonalityEmblem(
  ctx: CanvasRenderingContext2D,
  id: PersonalityId | null,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.translate(x, y);
  const cx = w / 2;
  const cy = h / 2 + 4;

  // Soft contact shadow
  ctx.fillStyle = "rgba(10, 10, 10, 0.08)";
  ctx.beginPath();
  ctx.ellipse(cx + 2, h - 16, w * 0.34, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (id === "people") {
    // Blue handcart + kettle + chai glasses
    ctx.fillStyle = "#56A9E0";
    drawRoundedRect(ctx, cx - 34, cy - 8, 68, 22, 6);
    ctx.fill();
    ctx.fillStyle = "#E9AE32";
    drawRoundedRect(ctx, cx - 22, cy - 26, 26, 20, 6);
    ctx.fill();
    ctx.fillStyle = "#D48148";
    drawRoundedRect(ctx, cx + 10, cy - 22, 12, 16, 4);
    ctx.fill();
    drawRoundedRect(ctx, cx + 24, cy - 20, 10, 14, 3);
    ctx.fill();
    ctx.fillStyle = "#2E2E2E";
    ctx.beginPath();
    ctx.arc(cx - 20, cy + 18, 7, 0, Math.PI * 2);
    ctx.arc(cx + 20, cy + 18, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "luxury-addict") {
    // Violet velvet ramp & gleaming yacht hull
    ctx.fillStyle = "#9966DD";
    drawRoundedRect(ctx, cx - 38, cy + 6, 76, 14, 5);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy + 8);
    ctx.lineTo(cx + 36, cy + 8);
    ctx.lineTo(cx + 24, cy - 10);
    ctx.lineTo(cx - 22, cy - 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#6F3FB5";
    drawRoundedRect(ctx, cx - 14, cy - 22, 30, 12, 4);
    ctx.fill();
    ctx.fillStyle = "#E9AE32";
    ctx.beginPath();
    ctx.arc(cx + 24, cy - 16, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === "mogul") {
    // Three ascending coral roofs + brass key ring
    const roofs = [
      { ox: -28, oy: 4, s: 24, c: "#F09B84" },
      { ox: -4, oy: -4, s: 28, c: "#ED8065" },
      { ox: 22, oy: -14, s: 30, c: "#D46348" },
    ];
    for (const r of roofs) {
      ctx.fillStyle = "#FFF7F2";
      drawRoundedRect(ctx, cx + r.ox - r.s / 2, cy + r.oy, r.s, 24 - r.oy * 0.4, 3);
      ctx.fill();
      ctx.fillStyle = r.c;
      ctx.beginPath();
      ctx.moveTo(cx + r.ox - r.s / 2 - 3, cy + r.oy + 2);
      ctx.lineTo(cx + r.ox, cy + r.oy - 14);
      ctx.lineTo(cx + r.ox + r.s / 2 + 3, cy + r.oy + 2);
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = "#C78E20";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx - 26, cy - 18, 9, 0, Math.PI * 2);
    ctx.stroke();
  } else if (id === "tycoon") {
    // Ochre sawtooth factory + conveyor cartons
    ctx.fillStyle = "#E9AE32";
    drawRoundedRect(ctx, cx - 34, cy - 16, 46, 36, 5);
    ctx.fill();
    ctx.fillStyle = "#FFF8E3";
    ctx.beginPath();
    ctx.moveTo(cx - 34, cy - 16);
    ctx.lineTo(cx - 22, cy - 28);
    ctx.lineTo(cx - 11, cy - 16);
    ctx.lineTo(cx + 1, cy - 28);
    ctx.lineTo(cx + 12, cy - 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#3E3B36";
    drawRoundedRect(ctx, cx + 10, cy + 8, 28, 7, 3);
    ctx.fill();
    ctx.fillStyle = "#C97A42";
    drawRoundedRect(ctx, cx + 16, cy - 4, 14, 12, 2);
    ctx.fill();
  } else if (id === "builder") {
    // Mint bridge across blue river connecting school & hospital
    ctx.fillStyle = "#6BB9EA";
    drawRoundedRect(ctx, cx - 38, cy + 8, 76, 12, 6);
    ctx.fill();
    ctx.strokeStyle = "#42B883";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy + 12, 26, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#FFFBF0";
    drawRoundedRect(ctx, cx - 38, cy - 14, 18, 22, 3);
    ctx.fill();
    drawRoundedRect(ctx, cx + 20, cy - 16, 18, 24, 3);
    ctx.fill();
    ctx.fillStyle = "#ED8065";
    ctx.fillRect(cx + 27, cy - 11, 4, 10);
    ctx.fillRect(cx + 24, cy - 8, 10, 4);
  } else if (id === "collector") {
    // Five-cubby wooden display case with 5 category colours
    ctx.fillStyle = "#B88652";
    drawRoundedRect(ctx, cx - 36, cy - 24, 72, 46, 7);
    ctx.fill();
    const cubbies = [
      { dx: -30, dy: -18, w: 20, h: 16, c: "#56A9E0" },
      { dx: -6, dy: -18, w: 20, h: 16, c: "#9966DD" },
      { dx: 18, dy: -18, w: 12, h: 16, c: "#ED8065" },
      { dx: -30, dy: 2, w: 28, h: 14, c: "#E9AE32" },
      { dx: 2, dy: 2, w: 28, h: 14, c: "#42B883" },
    ];
    for (const c of cubbies) {
      ctx.fillStyle = c.c;
      drawRoundedRect(ctx, cx + c.dx, cy + c.dy, c.w, c.h, 3);
      ctx.fill();
    }
  } else if (id === "minimalist") {
    // Gleaming silver jet on black velvet cushion
    ctx.fillStyle = "#1E1E1E";
    drawRoundedRect(ctx, cx - 32, cy + 4, 64, 16, 7);
    ctx.fill();
    ctx.fillStyle = "#D9DEE3";
    ctx.beginPath();
    ctx.ellipse(cx, cy - 6, 30, 8, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#A9B4BE";
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 8);
    ctx.lineTo(cx + 12, cy - 22);
    ctx.lineTo(cx + 18, cy - 10);
    ctx.closePath();
    ctx.fill();
  } else if (id === "balanced") {
    // Five-spoke balanced carousel
    ctx.strokeStyle = "#B5A894";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 24, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI * 2) / 5;
      const px = cx + Math.cos(angle) * 24;
      const py = cy - 2 + Math.sin(angle) * 24;
      ctx.fillStyle = CATEGORY_SWATCHES[i];
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#0A0A0A";
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Untouched vault / gold stack for empty finish
    ctx.fillStyle = "#E9AE32";
    drawRoundedRect(ctx, cx - 26, cy + 4, 52, 12, 6);
    ctx.fill();
    ctx.fillStyle = "#F5C95B";
    drawRoundedRect(ctx, cx - 24, cy - 8, 48, 12, 6);
    ctx.fill();
    ctx.fillStyle = "#FFE184";
    drawRoundedRect(ctx, cx - 22, cy - 20, 44, 12, 6);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Generates an independently art-directed 1200 × 630 Clay PNG infographic
 * matching the exact report() math, 1,000-block grid, and personality identity.
 */
export async function generateInfographic(g: Game): Promise<File> {
  if (typeof document === "undefined") {
    throw new Error("Canvas export requires a browser environment");
  }
  await document.fonts?.ready;

  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas context unavailable");

  const r = report(g);
  const cells = grid(g);
  const meta = getPersonalityMeta(r.personality);
  const asset = r.personality ? getPersonalityAsset(r.personality) : undefined;
  const artImg =
    asset && isAssetReady(asset.path)
      ? await loadImageSafe(sitePath(asset.path))
      : null;

  // 1. Warm Clay Paper Backdrop
  ctx.fillStyle = "#FFFAF0";
  ctx.fillRect(0, 0, 1200, 630);

  // Subtle top 5-category editorial ribbon
  const segW = 1200 / 5;
  CATEGORY_SWATCHES.forEach((color, idx) => {
    ctx.fillStyle = color;
    ctx.fillRect(idx * segW, 0, segW + 1, 7);
  });

  // Outer warm hairline frame
  ctx.strokeStyle = "#E7E0D2";
  ctx.lineWidth = 1.5;
  drawRoundedRect(ctx, 24, 24, 1152, 582, 24);
  ctx.stroke();

  // 2. Top Brand Row — Geometric Clay Rupee Coin Emblem (28x28)
  drawRoundedRect(ctx, 53, 47, 26, 26, 7);
  ctx.fillStyle = "#F4BE42";
  ctx.fill();
  ctx.strokeStyle = "#0A0A0A";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(66, 60, 9.75, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(10, 10, 10, 0.22)";
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(61.6, 55.1);
  ctx.lineTo(70.4, 55.1);
  ctx.moveTo(61.6, 58.3);
  ctx.lineTo(70.4, 58.3);
  ctx.moveTo(62.5, 55.1);
  ctx.lineTo(65, 55.1);
  ctx.bezierCurveTo(67.1, 55.1, 68, 56.4, 68, 58.1);
  ctx.bezierCurveTo(68, 59.8, 66.9, 61.2, 64.7, 61.2);
  ctx.lineTo(62.4, 61.2);
  ctx.lineTo(68.8, 66);
  ctx.strokeStyle = "#0A0A0A";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();

  ctx.fillStyle = "#0A0A0A";
  ctx.font = "600 20px Inter, sans-serif";
  ctx.fillText("Spend ₹10,000 Crore", 92, 67);

  ctx.fillStyle = "#6B675E";
  ctx.font = "600 13px Inter, sans-serif";
  const tagText = "PERSONALIZED SPENDING REPORT";
  const tagW = ctx.measureText(tagText).width;
  ctx.fillText(tagText, 1148 - tagW, 65);

  // 3. Left Editorial Column (x: 52..604)
  // Personality illustration frame (124 x 96)
  const artX = 52;
  const artY = 100;
  const artW = 128;
  const artH = 104;
  drawRoundedRect(ctx, artX, artY, artW, artH, 18);
  ctx.fillStyle = meta?.wash ?? "#F2ECE0";
  ctx.fill();
  ctx.strokeStyle = "rgba(10, 10, 10, 0.08)";
  ctx.lineWidth = 1;
  ctx.stroke();

  if (artImg) {
    const pad = 10;
    const scale = Math.min(
      (artW - pad * 2) / artImg.naturalWidth,
      (artH - pad * 2) / artImg.naturalHeight,
    );
    const dw = artImg.naturalWidth * scale;
    const dh = artImg.naturalHeight * scale;
    ctx.drawImage(
      artImg,
      artX + (artW - dw) / 2,
      artY + (artH - dh) / 2,
      dw,
      dh,
    );
  } else {
    drawPersonalityEmblem(ctx, meta?.id ?? null, artX, artY, artW, artH);
  }

  // Personality Title & Caption to the right of the emblem
  const titleX = 198;
  const titleMaxW = 412;
  const heading = r.personality ?? "No purchases yet";
  ctx.fillStyle = "#0A0A0A";
  ctx.font = "500 34px Inter, sans-serif";
  const titleLines = wrapText(ctx, heading, titleMaxW, 2);
  let cursorY = titleLines.length === 1 ? 142 : 134;
  for (const line of titleLines) {
    ctx.fillText(line, titleX, cursorY);
    cursorY += 38;
  }

  ctx.fillStyle = "#4A4640";
  ctx.font = "400 16px Inter, sans-serif";
  const captionText =
    r.spent === 0
      ? "Your entire ₹10,000 crore fortune remains untouched."
      : r.caption;
  const capLines = wrapText(ctx, captionText, titleMaxW, 2);
  let capY = Math.max(cursorY + 2, 174);
  for (const line of capLines) {
    ctx.fillText(line, titleX, capY);
    capY += 22;
  }

  // Performance Rating Pill (below emblem/title)
  const pillY = 224;
  const pillLabel = `Rating: ${r.rating}`;
  ctx.font = "600 15px Inter, sans-serif";
  const pillW = Math.min(550, ctx.measureText(pillLabel).width + 32);
  drawRoundedRect(ctx, 52, pillY, pillW, 36, 999);
  ctx.fillStyle = r.left === 0 ? "#135438" : meta?.badgeBg ?? "#0A0A0A";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.fillText(pillLabel, 68, pillY + 23);

  // Key Financial Figures Card
  drawRoundedRect(ctx, 52, 280, 558, 166, 18);
  ctx.fillStyle = "#FAF5E8";
  ctx.fill();
  ctx.strokeStyle = "#E6DFD1";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#6B675E";
  ctx.font = "600 13px Inter, sans-serif";
  ctx.fillText("TOTAL SPENT", 74, 308);

  const pctStr = progressLabel(r.spent);
  ctx.fillStyle = "#1A3A3A";
  ctx.font = "600 14px Inter, sans-serif";
  const pctBadgeText = `${pctStr} of ₹10,000 cr`;
  const pctBadgeW = ctx.measureText(pctBadgeText).width + 20;
  drawRoundedRect(ctx, 590 - pctBadgeW, 290, pctBadgeW, 26, 999);
  ctx.fillStyle = r.left === 0 ? "#DDF5E9" : "#EFE9DC";
  ctx.fill();
  ctx.fillStyle = r.left === 0 ? "#135438" : "#1A3A3A";
  ctx.fillText(pctBadgeText, 590 - pctBadgeW + 10, 308);

  ctx.fillStyle = "#0A0A0A";
  ctx.font = "600 32px Inter, sans-serif";
  ctx.fillText(money(r.spent), 74, 348, 514);

  // Divider inside figures card
  ctx.strokeStyle = "#E6DFD1";
  ctx.beginPath();
  ctx.moveTo(74, 370);
  ctx.lineTo(588, 370);
  ctx.stroke();

  // Bottom row of figures card: Remaining + Basket Count
  ctx.fillStyle = "#6B675E";
  ctx.font = "600 12px Inter, sans-serif";
  ctx.fillText("REMAINING BALANCE", 74, 396);
  ctx.fillStyle = r.left === 0 ? "#135438" : "#0A0A0A";
  ctx.font = "600 20px Inter, sans-serif";
  ctx.fillText(money(r.left), 74, 424, 310);

  ctx.fillStyle = "#6B675E";
  ctx.font = "600 12px Inter, sans-serif";
  ctx.fillText("ITEMS & UNITS", 408, 396);
  ctx.fillStyle = "#0A0A0A";
  ctx.font = "600 18px Inter, sans-serif";
  ctx.fillText(
    `${r.distinct} items · ${r.units.toLocaleString("en-IN")} units`,
    408,
    424,
    182,
  );

  // Largest Purchase Card
  drawRoundedRect(ctx, 52, 464, 558, 114, 18);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#E6DFD1";
  ctx.stroke();

  ctx.fillStyle = "#6B675E";
  ctx.font = "600 12px Inter, sans-serif";
  ctx.fillText("LARGEST PURCHASE", 74, 492);

  if (r.largest) {
    ctx.fillStyle = "#0A0A0A";
    ctx.font = "600 24px Inter, sans-serif";
    ctx.fillText(
      `${r.largest.name} × ${r.largest.qty.toLocaleString("en-IN")}`,
      74,
      528,
      514,
    );
    ctx.fillStyle = "#4A4640";
    ctx.font = "500 18px Inter, sans-serif";
    ctx.fillText(money(r.largest.total), 74, 558, 514);
  } else {
    ctx.fillStyle = "#4A4640";
    ctx.font = "500 22px Inter, sans-serif";
    ctx.fillText("No purchases recorded yet", 74, 532);
    ctx.font = "400 15px Inter, sans-serif";
    ctx.fillStyle = "#6B675E";
    ctx.fillText("Full ₹1,00,00,00,00,000 remains untouched", 74, 558);
  }

  // 4. Right Visualization Column (x: 636..1148)
  drawRoundedRect(ctx, 636, 100, 512, 478, 20);
  ctx.fillStyle = "#FAF5E8";
  ctx.fill();
  ctx.strokeStyle = "#E6DFD1";
  ctx.stroke();

  ctx.fillStyle = "#0A0A0A";
  ctx.font = "600 15px Inter, sans-serif";
  ctx.fillText("1,000-block wealth grid", 662, 130);

  ctx.fillStyle = "#6B675E";
  ctx.font = "500 13px Inter, sans-serif";
  const scaleTxt = "₹10 cr per block";
  ctx.fillText(scaleTxt, 1122 - ctx.measureText(scaleTxt).width, 130);

  // Grid inner white frame
  drawRoundedRect(ctx, 660, 144, 464, 294, 12);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.strokeStyle = "#EBE4D6";
  ctx.stroke();

  const gridX = 670;
  const gridY = 154;
  const gridW = 444;
  drawGrid(ctx, cells, gridX, gridY, gridW);

  // Preserve subtle visibility cue for subpixel purchases (< ₹1 cr)
  if (r.spent > 0 && r.spent < 10_000_000 && cells[0]?.[0]) {
    const pitch = gridW / 40;
    const size = pitch * 0.86;
    ctx.fillStyle = cells[0][0].color;
    ctx.fillRect(gridX, gridY, Math.max(2, pitch * 0.25), size);
  }

  // 5 Category rows below the grid
  const listTop = 456;
  const rowGap = 23;
  r.groups.forEach((c, i) => {
    const ry = listTop + i * rowGap;
    drawRoundedRect(ctx, 662, ry - 11, 13, 13, 3);
    ctx.fillStyle = c.color;
    ctx.fill();

    ctx.fillStyle = "#0A0A0A";
    ctx.font = "500 14px Inter, sans-serif";
    ctx.fillText(c.name, 684, ry, 140);

    // Mini progress bar against START_INR
    const barX = 828;
    const barW = 92;
    drawRoundedRect(ctx, barX, ry - 8, barW, 7, 4);
    ctx.fillStyle = "#E8E2D6";
    ctx.fill();
    if (c.total > 0) {
      const fillW = Math.max(3, (c.total / START_INR) * barW);
      drawRoundedRect(ctx, barX, ry - 8, fillW, 7, 4);
      ctx.fillStyle = c.color;
      ctx.fill();
    }

    const shareTxt = formatBudgetShare(c.total);
    ctx.fillStyle = "#6B675E";
    ctx.font = "500 12.5px Inter, sans-serif";
    ctx.fillText(shareTxt, 928, ry, 54);

    const amtTxt = money(c.total, c.total >= 1e7);
    ctx.fillStyle = c.total > 0 ? "#0A0A0A" : "#7A766C";
    ctx.font = "600 13.5px Inter, sans-serif";
    const amtW = ctx.measureText(amtTxt).width;
    ctx.fillText(amtTxt, 1122 - amtW, ry);
  });

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) =>
        b
          ? resolve(new File([b], "spending.png", { type: "image/png" }))
          : reject(new Error("PNG export failed")),
      "image/png",
    ),
  );
}
