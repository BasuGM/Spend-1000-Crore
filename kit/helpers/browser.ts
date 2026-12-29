import type { Game } from "./game.ts";
import { report, money, drawGrid, grid } from "./report.ts";
export async function infographic(g: Game): Promise<File> {
  await document.fonts.ready;
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#faf7f2";
  ctx.fillRect(0, 0, 1200, 630);
  const r = report(g);
  function label(
    value: string,
    x: number,
    y: number,
    size: number,
    width = 570,
  ) {
    ctx.fillStyle = "#111";
    ctx.font = "500 " + size + "px Inter, sans-serif";
    ctx.fillText(value, x, y, width);
  }
  label("Spend ₹10,000 Crore", 56, 74, 26);
  label(r.personality ?? "No purchases yet", 56, 168, 44);
  label(r.rating, 56, 219, 30);
  label(money(r.spent) + " spent", 56, 303, 34);
  label(money(r.left) + " remaining", 56, 352, 25);
  label("Largest purchase", 56, 456, 22);
  label(r.largest ? r.largest.name + " × " + r.largest.qty : "—", 56, 504, 32);
  label(r.largest ? money(r.largest.total) : "", 56, 548, 24);
  drawGrid(ctx, grid(g), 658, 62, 480);
  r.groups.forEach((c, i) => {
    ctx.fillStyle = c.color;
    ctx.fillRect(660, 394 + i * 37, 20, 20);
    label(c.name, 693, 412 + i * 37, 21, 160);
    label(money(c.total), 862, 412 + i * 37, 21, 274);
  });
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) =>
        b
          ? resolve(new File([b], "spending.png", { type: "image/png" }))
          : reject(Error("PNG export failed")),
      "image/png",
    ),
  );
}
// Precompute the file before the share gesture.
export async function share(file: File) {
  try {
    if (navigator.share && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return "shared";
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError")
      return "cancelled";
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  try {
    a.click();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  return "download-requested";
}
export function cue(
  ctx: AudioContext,
  kind: "buy" | "refund" | "major",
  enabled = false,
) {
  if (!enabled || ctx.state !== "running") return;
  const osc = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  osc.frequency.value = { buy: 540, refund: 350, major: 800 }[kind];
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.04, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(t + 0.17);
}
