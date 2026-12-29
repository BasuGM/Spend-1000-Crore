#!/usr/bin/env python3
"""
Reusable contact-sheet & QA comparison generator for Spend ₹10,000 Crore artwork.

Supports:
  - Intended-backdrop contact sheets across products, categories, personalities & hero
  - Solid backdrop contact sheets (#FFFFFF white, #FFFAF0 warm cream, #1C1C1E dark charcoal, checkerboard)
  - 6-panel pilot / high-risk QA strip:
    Original | Pure White | Warm Cream | Assigned Wash | Dark Charcoal | Checkerboard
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
    "everyday": (225, 242, 252),        # #E1F2FC sky blue
    "luxury": (238, 229, 255),          # #EEE5FF lavender
    "real-estate": (255, 229, 220),     # #FFE5DC coral
    "businesses": (255, 241, 203),      # #FFF1CB golden yellow
    "infrastructure": (221, 245, 233),  # #DDF5E9 mint green
}

PERSONALITY_WASH = {
    "people": (225, 242, 252),          # #E1F2FC
    "luxury-addict": (238, 229, 255),   # #EEE5FF
    "mogul": (255, 229, 220),           # #FFE5DC
    "tycoon": (255, 241, 203),          # #FFF1CB
    "builder": (221, 245, 233),         # #DDF5E9
    "collector": (239, 233, 220),       # #EFE9DC
    "minimalist": (234, 230, 220),      # #EAE6DC
    "balanced": (242, 239, 228),        # #F2EFE4
}

WARM_CREAM = (255, 250, 240)            # #FFFAF0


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


def assigned_wash(entry: dict, cat_by_id: dict[str, str]) -> tuple[tuple[int, int, int], str]:
    kind = entry["kind"]
    aid = entry["id"]
    if kind == "products":
        cat = cat_by_id.get(aid, "everyday")
        return CATEGORY_WASH.get(cat, WARM_CREAM), cat
    if kind == "categories":
        return CATEGORY_WASH.get(aid, WARM_CREAM), f"category:{aid}"
    if kind == "personalities":
        return PERSONALITY_WASH.get(aid, WARM_CREAM), f"personality:{aid}"
    return WARM_CREAM, "hero"


def make_checkerboard(w: int, h: int, tile: int = 14) -> Image.Image:
    cb = Image.new("RGB", (w, h), (255, 255, 255))
    dr = ImageDraw.Draw(cb)
    for y in range(0, h, tile):
        for x in range(0, w, tile):
            if ((x // tile) + (y // tile)) % 2 == 1:
                dr.rectangle([x, y, min(w, x + tile), min(h, y + tile)], fill=(216, 218, 222))
    return cb


def draw_cell_bg(
    sheet: Image.Image,
    draw: ImageDraw.ImageDraw,
    x0: int,
    y0: int,
    w: int,
    h: int,
    bg_spec: str | tuple[int, int, int],
    border_col: tuple[int, int, int],
    radius: int = 14,
):
    if bg_spec == "checkerboard":
        cb = make_checkerboard(w, h)
        mask = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=radius, fill=255)
        sheet.paste(cb, (x0, y0), mask)
        draw.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=radius, outline=border_col, width=1)
    else:
        rgb = bg_spec if isinstance(bg_spec, tuple) else hex_to_rgb(bg_spec)
        draw.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=radius, fill=rgb, outline=border_col, width=1)


def render_contact_sheet(
    ids: list[str] | None,
    kind_filter: str | None,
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
        if kind_filter and kind_filter != "all" and entry["kind"] != kind_filter:
            continue
        if id_set and entry["id"] not in id_set:
            continue
        fp = (RAW_DIR / entry["source"]) if use_raw_masters else (PUBLIC_DIR / entry["path"].lstrip("/"))
        if fp.is_file():
            entries.append((entry, fp))

    if not entries:
        raise RuntimeError("No matching assets found to render contact sheet.")

    title_f, label_f, meta_f = load_fonts()
    tile_w, tile_h = (360, 270) if len(entries) <= 8 else (280, 210)
    caption_h = 44
    pad = 18
    outer = 32
    header_h = 66

    eff_cols = min(cols, len(entries))
    rows = math.ceil(len(entries) / eff_cols)
    W = outer * 2 + eff_cols * tile_w + (eff_cols - 1) * pad
    H = outer * 2 + header_h + rows * (tile_h + caption_h) + (rows - 1) * pad

    is_dark = backdrop.lower() in ("#1c1c1e", "charcoal", "dark")
    page_bg = (22, 22, 24) if is_dark else WARM_CREAM
    text_fg = (244, 240, 232) if is_dark else (15, 15, 15)
    sub_fg = (176, 172, 165) if is_dark else (95, 90, 82)
    border_col = (56, 56, 62) if is_dark else (225, 218, 206)

    sheet = Image.new("RGB", (W, H), page_bg)
    draw = ImageDraw.Draw(sheet)
    draw.text((outer, outer), f"{title} ({len(entries)} assets)", fill=text_fg, font=title_f)
    draw.text(
        (outer, outer + 34),
        f"Backdrop: {backdrop} · Source: {'transparent PNG masters' if use_raw_masters else 'production transparent WebP'}",
        fill=sub_fg,
        font=meta_f,
    )

    for idx, (entry, fp) in enumerate(entries):
        r = idx // eff_cols
        c = idx % eff_cols
        x0 = outer + c * (tile_w + pad)
        y0 = outer + header_h + r * (tile_h + caption_h + pad)

        wash_rgb, tag = assigned_wash(entry, cat_by_id)
        if backdrop in ("category", "intended"):
            bg_spec: str | tuple[int, int, int] = wash_rgb
        elif backdrop.lower() in ("charcoal", "dark"):
            bg_spec = (28, 28, 30)
        elif backdrop.lower() == "white":
            bg_spec = (255, 255, 255)
        elif backdrop.lower() == "cream":
            bg_spec = WARM_CREAM
        elif backdrop.lower() == "checkerboard":
            bg_spec = "checkerboard"
        else:
            bg_spec = hex_to_rgb(backdrop)

        draw_cell_bg(sheet, draw, x0, y0, tile_w, tile_h, bg_spec, border_col)
        im = Image.open(fp).convert("RGBA")
        orig_w, orig_h = im.size
        im.thumbnail((tile_w, tile_h), Image.Resampling.LANCZOS)
        px = x0 + (tile_w - im.width) // 2
        py = y0 + (tile_h - im.height) // 2
        sheet.paste(im, (px, py), im)

        kb = fp.stat().st_size / 1024.0
        draw.text((x0 + 2, y0 + tile_h + 6), entry["name"], fill=text_fg, font=label_f)
        draw.text(
            (x0 + 2, y0 + tile_h + 25),
            f"{tag} · {orig_w}×{orig_h} · {kb:.1f} KB",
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
    """6-panel QA strip per asset: Original | Pure White | Warm Cream | Assigned Wash | Dark Charcoal | Checkerboard."""
    manifest, cat_by_id = load_catalog_maps()
    by_id = {m["id"]: m for m in manifest}
    all_pngs = {p.name: p for p in sorted(source_dir.rglob("*.png"))} if source_dir.is_dir() else {}

    title_f, label_f, _meta_f = load_fonts()
    cell_w, cell_h = 300, 225
    gap = 12
    outer = 24
    header_h = 64
    row_h = cell_h + 40

    col_labels = [
        "Original Studio PNG",
        "Pure White (#FFFFFF)",
        "Warm Cream (#FFFAF0)",
        "Assigned Wash",
        "Dark Charcoal (#1C1C1E)",
        "Checkerboard",
    ]
    W = outer * 2 + len(col_labels) * cell_w + (len(col_labels) - 1) * gap
    H = outer * 2 + header_h + len(ids) * row_h

    sheet = Image.new("RGB", (W, H), (248, 244, 236))
    draw = ImageDraw.Draw(sheet)
    draw.text((outer, outer), title, fill=(10, 10, 10), font=title_f)
    for ci, cl in enumerate(col_labels):
        draw.text((outer + ci * (cell_w + gap), outer + 36), cl, fill=(85, 80, 74), font=label_f)

    for ri, aid in enumerate(ids):
        entry = by_id[aid]
        wash_rgb, tag = assigned_wash(entry, cat_by_id)
        y0 = outer + header_h + ri * row_h

        direct_orig = source_dir / entry["source"]
        if aid in aliases:
            orig_fp = source_dir / aliases[aid]
        elif direct_orig.is_file():
            orig_fp = direct_orig
        else:
            orig_fp = all_pngs.get(f"{aid}.png")

        proc_fp = (RAW_DIR / entry["source"]) if use_raw_masters else (PUBLIC_DIR / entry["path"].lstrip("/"))

        orig_dims = ""
        if orig_fp and orig_fp.is_file():
            with Image.open(orig_fp) as probe:
                orig_dims = f" · src {probe.size[0]}×{probe.size[1]}"
        draw.text(
            (outer, y0),
            f"{entry['name']} ({aid}) — {tag}{orig_dims} → target {entry['width']}×{entry['height']}",
            fill=(10, 10, 10),
            font=label_f,
        )
        cy = y0 + 22

        bgs: list[str | tuple[int, int, int]] = [
            (255, 255, 255),
            (255, 255, 255),
            WARM_CREAM,
            wash_rgb,
            (28, 28, 30),
            "checkerboard",
        ]
        for ci, bg in enumerate(bgs):
            cx = outer + ci * (cell_w + gap)
            draw_cell_bg(sheet, draw, cx, cy, cell_w, cell_h, bg, (205, 199, 190), radius=10)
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
    ap.add_argument("--kind", choices=["all", "products", "categories", "personalities", "hero"], default="all")
    ap.add_argument("--ids", type=str, default="", help="Comma-separated manifest IDs (empty = all matching kind).")
    ap.add_argument(
        "--backdrop",
        type=str,
        default="intended",
        help="'intended', 'category', 'white', 'cream', 'charcoal', 'checkerboard', or #RRGGBB.",
    )
    ap.add_argument("--cols", type=int, default=6)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--title", type=str, default="Spend ₹10,000 Crore — Artwork Contact Sheet")
    ap.add_argument("--source-dir", type=Path, default=ROOT_DIR / "artwork-raw" / "gemini" / "batch-2")
    ap.add_argument("--config", type=Path, default=Path(__file__).resolve().parent / "artwork-batch-config.json")
    ap.add_argument("--raw-masters", action="store_true", help="Read transparent PNG masters from artwork-raw/ instead of WebPs.")
    args = ap.parse_args()

    id_list = [s.strip() for s in args.ids.split(",") if s.strip()] if args.ids else None
    if args.mode == "grid":
        render_contact_sheet(id_list, args.kind, args.backdrop, args.out, args.title, args.cols, args.raw_masters)
    else:
        cfg = json.loads(args.config.read_text("utf-8")) if args.config.exists() else {}
        if not id_list:
            raise SystemExit("--ids is required for --mode strip")
        render_multi_backdrop_strip(
            id_list, args.source_dir, cfg.get("aliases", {}), args.out, args.title, args.raw_masters
        )


if __name__ == "__main__":
    main()
