#!/usr/bin/env python3
"""
Reusable contact-sheet & QA comparison generator for Spend ₹10,000 Crore artwork.

Supports:
  - Category-wash contact sheet (all available assets on assigned Clay washes)
  - Solid backdrop contact sheets (#FFFFFF white, #1C1C1E dark charcoal)
  - Pilot / high-risk multi-backdrop strip (Original vs Category vs White vs Charcoal)
  - Before-and-after background removal comparison sheets
  - Alternative variant side-by-side comparison sheets
"""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont


ROOT_DIR = Path(__file__).resolve().parents[2]
MANIFEST_PATH = ROOT_DIR / "kit" / "artwork" / "Asset-Manifest.json"
PRODUCTS_PATH = ROOT_DIR / "kit" / "data" / "products.json"
PUBLIC_DIR = ROOT_DIR / "web" / "public"
RAW_DIR = ROOT_DIR / "artwork-raw"

CATEGORY_WASH = {
    "everyday": (227, 242, 252),        # #E3F2FC sky blue
    "luxury": (240, 232, 252),          # #F0E8FC lavender
    "real-estate": (253, 236, 230),     # #FDECE6 coral
    "businesses": (255, 246, 214),      # #FFF6D6 golden yellow
    "infrastructure": (224, 245, 236),  # #E0F5EC mint green
}


def load_fonts():
    for candidate in (
        "/System/Library/Fonts/SFNS.ttf",
        "/System/Library/Fonts/Kohinoor.ttc",
        "/System/Library/Fonts/Supplemental/Arial Unicode.ttf",
    ):
        try:
            title_f = ImageFont.truetype(candidate, 24)
            label_f = ImageFont.truetype(candidate, 14)
            meta_f = ImageFont.truetype(candidate, 12)
            return title_f, label_f, meta_f
        except Exception:
            continue
    f = ImageFont.load_default()
    return f, f, f


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    s = h.lstrip("#")
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16))


def load_catalog_maps():
    manifest = json.loads(MANIFEST_PATH.read_text("utf-8"))
    products = json.loads(PRODUCTS_PATH.read_text("utf-8"))
    cat_by_id = {p["id"]: p["category"] for p in products}
    return manifest, cat_by_id


def render_contact_sheet(
    ids: list[str] | None,
    backdrop: str,
    out_path: Path,
    title: str,
    cols: int = 6,
    use_raw_masters: bool = False,
):
    manifest, cat_by_id = load_catalog_maps()
    entries = []
    id_set = set(ids) if ids else None
    for entry in manifest:
        if id_set and entry["id"] not in id_set:
            continue
        fp = (RAW_DIR / entry["source"]) if use_raw_masters else (PUBLIC_DIR / entry["path"].lstrip("/"))
        if fp.is_file():
            entries.append((entry, fp))

    if not entries:
        raise RuntimeError("No matching assets found to render contact sheet.")

    title_f, label_f, meta_f = load_fonts()
    tile_w, tile_h = 280, 210
    caption_h = 42
    pad = 18
    outer = 32
    header_h = 64

    rows = math.ceil(len(entries) / cols)
    W = outer * 2 + cols * tile_w + (cols - 1) * pad
    H = outer * 2 + header_h + rows * (tile_h + caption_h) + (rows - 1) * pad

    is_dark = backdrop.lower() in ("#1c1c1e", "charcoal", "dark")
    page_bg = (22, 22, 24) if is_dark else (255, 250, 240)
    text_fg = (244, 240, 232) if is_dark else (15, 15, 15)
    sub_fg = (176, 172, 165) if is_dark else (95, 90, 82)
    border_col = (56, 56, 62) if is_dark else (225, 218, 206)

    sheet = Image.new("RGB", (W, H), page_bg)
    draw = ImageDraw.Draw(sheet)
    draw.text((outer, outer), f"{title} ({len(entries)} assets)", fill=text_fg, font=title_f)
    draw.text(
        (outer, outer + 32),
        f"Backdrop: {backdrop} · Source: {'transparent masters' if use_raw_masters else 'production WebP (800x600)'}",
        fill=sub_fg,
        font=meta_f,
    )

    for idx, (entry, fp) in enumerate(entries):
        r = idx // cols
        c = idx % cols
        x0 = outer + c * (tile_w + pad)
        y0 = outer + header_h + r * (tile_h + caption_h + pad)

        cat = cat_by_id.get(entry["id"], "everyday")
        if backdrop == "category":
            cell_bg = CATEGORY_WASH.get(cat, (245, 240, 230))
        elif backdrop.lower() in ("charcoal", "dark"):
            cell_bg = (28, 28, 30)
        elif backdrop.lower() == "white":
            cell_bg = (255, 255, 255)
        else:
            cell_bg = hex_to_rgb(backdrop)

        draw.rounded_rectangle([x0, y0, x0 + tile_w, y0 + tile_h], radius=14, fill=cell_bg, outline=border_col, width=1)
        im = Image.open(fp).convert("RGBA")
        im.thumbnail((tile_w, tile_h), Image.Resampling.LANCZOS)
        px = x0 + (tile_w - im.width) // 2
        py = y0 + (tile_h - im.height) // 2
        sheet.paste(im, (px, py), im)

        kb = fp.stat().st_size / 1024.0
        draw.text((x0 + 2, y0 + tile_h + 6), entry["name"], fill=text_fg, font=label_f)
        draw.text(
            (x0 + 2, y0 + tile_h + 24),
            f"{cat} · {kb:.1f} KB",
            fill=sub_fg,
            font=meta_f,
        )

    out_path.parent.mkdir(parents=True, exist_ok=True)
    if out_path.suffix.lower() in (".jpg", ".jpeg"):
        sheet.save(out_path, "JPEG", quality=92)
    else:
        sheet.save(out_path, "PNG", optimize=True)
    print(f"Saved contact sheet: {out_path} ({W}x{H}, {len(entries)} items)")


def render_multi_backdrop_strip(
    ids: list[str],
    source_dir: Path,
    aliases: dict[str, str],
    out_path: Path,
    title: str,
    use_raw_masters: bool = False,
):
    """Side-by-side QA strip per asset: Original White | Category Wash | Pure White | Dark Charcoal."""
    manifest, cat_by_id = load_catalog_maps()
    by_id = {m["id"]: m for m in manifest}
    all_pngs = {p.name: p for p in sorted(source_dir.rglob("*.png"))} if source_dir.is_dir() else {}

    title_f, label_f, meta_f = load_fonts()
    cell_w, cell_h = 360, 270
    gap = 14
    outer = 28
    header_h = 64
    row_h = cell_h + 44

    W = outer * 2 + 4 * cell_w + 3 * gap
    H = outer * 2 + header_h + len(ids) * row_h

    sheet = Image.new("RGB", (W, H), (248, 244, 236))
    draw = ImageDraw.Draw(sheet)
    draw.text((outer, outer), title, fill=(10, 10, 10), font=title_f)
    col_labels = ["Original Studio PNG", "Category Wash", "Pure White (#FFFFFF)", "Dark Charcoal (#1C1C1E)"]
    for ci, cl in enumerate(col_labels):
        draw.text((outer + ci * (cell_w + gap), outer + 36), cl, fill=(85, 80, 74), font=label_f)

    for ri, aid in enumerate(ids):
        entry = by_id[aid]
        cat = cat_by_id.get(aid, "everyday")
        y0 = outer + header_h + ri * row_h
        draw.text((outer, y0), f"{entry['name']} ({aid}) — {cat}", fill=(10, 10, 10), font=label_f)
        cy = y0 + 22

        # Locate original studio PNG
        orig_fp = (source_dir / aliases[aid]) if aid in aliases else all_pngs.get(f"{aid}.png")
        proc_fp = (RAW_DIR / entry["source"]) if use_raw_masters else (PUBLIC_DIR / entry["path"].lstrip("/"))

        bgs = [
            (255, 255, 255),
            CATEGORY_WASH.get(cat, (240, 236, 226)),
            (255, 255, 255),
            (28, 28, 30),
        ]
        for ci, bg in enumerate(bgs):
            cx = outer + ci * (cell_w + gap)
            draw.rounded_rectangle([cx, cy, cx + cell_w, cy + cell_h], radius=12, fill=bg, outline=(210, 204, 194), width=1)
            fp = orig_fp if ci == 0 else proc_fp
            if fp and fp.is_file():
                im = Image.open(fp).convert("RGBA")
                im.thumbnail((cell_w, cell_h), Image.Resampling.LANCZOS)
                sheet.paste(im, (cx + (cell_w - im.width) // 2, cy + (cell_h - im.height) // 2), im)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    if out_path.suffix.lower() in (".jpg", ".jpeg"):
        sheet.save(out_path, "JPEG", quality=92)
    else:
        sheet.save(out_path, "PNG", optimize=True)
    print(f"Saved multi-backdrop QA strip: {out_path} ({W}x{H})")


def main() -> None:
    ap = argparse.ArgumentParser(description="Reusable artwork contact-sheet generator.")
    ap.add_argument("--mode", choices=["grid", "strip"], default="grid")
    ap.add_argument("--ids", type=str, default="", help="Comma-separated manifest IDs (empty = all available).")
    ap.add_argument("--backdrop", type=str, default="category", help="'category', 'white', 'charcoal', or #RRGGBB.")
    ap.add_argument("--cols", type=int, default=6)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--title", type=str, default="Spend ₹10,000 Crore — Artwork Contact Sheet")
    ap.add_argument("--source-dir", type=Path, default=ROOT_DIR / "artwork-raw" / "gemini")
    ap.add_argument("--config", type=Path, default=Path(__file__).resolve().parent / "artwork-batch-config.json")
    ap.add_argument("--raw-masters", action="store_true", help="Read transparent PNG masters from artwork-raw/ instead of WebPs.")
    args = ap.parse_args()

    id_list = [s.strip() for s in args.ids.split(",") if s.strip()] if args.ids else None
    if args.mode == "grid":
        render_contact_sheet(id_list, args.backdrop, args.out, args.title, args.cols, args.raw_masters)
    else:
        cfg = json.loads(args.config.read_text("utf-8")) if args.config.exists() else {}
        if not id_list:
            raise SystemExit("--ids is required for --mode strip")
        render_multi_backdrop_strip(
            id_list, args.source_dir, cfg.get("aliases", {}), args.out, args.title, args.raw_masters
        )


if __name__ == "__main__":
    main()
