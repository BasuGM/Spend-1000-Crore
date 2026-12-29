#!/usr/bin/env python3
"""
Reusable, manifest-driven studio background removal & optical framing pipeline
for Spend ₹10,000 Crore miniature clay illustrations.

Key stages:
  1. Corner-calibrated pure studio backdrop flood-fill (strict chroma + luminance)
  2. Optional per-asset enclosed studio-white hole removal (spokes, handles, fronds)
  3. Gradient-barrier smooth neutral contact shadow absorption -> translucent warm charcoal
  4. Foreground pinhole repair (eliminates 1-4px specular speckles)
  5. Multi-ring edge color decontamination (removes white anti-aliasing halos)
  6. Baseline-matched optical mass centering & framing per manifest kind
"""

from __future__ import annotations

import argparse
import concurrent.futures
import json
import math
import os
import statistics
from collections import deque
from pathlib import Path
from typing import Any

from PIL import Image


ROOT_DIR = Path(__file__).resolve().parents[2]
DEFAULT_MANIFEST = ROOT_DIR / "kit" / "artwork" / "Asset-Manifest.json"
DEFAULT_CONFIG = Path(__file__).resolve().parent / "artwork-batch-config.json"
DEFAULT_RAW_OUT = ROOT_DIR / "artwork-raw"

MASTER_SCALE_BY_KIND = {
    "products": 1.5,       # 800x600 -> up to 1200x900 transparent PNG master (capped at src size)
    "categories": 1.25,    # 1200x900 -> capped at src size (single-pass Lanczos if src < 1200)
    "personalities": 1.25, # 1024x768 -> up to 1280x960 master (capped at src size)
    "hero": 1.25,          # 1600x1200 -> capped at src size (single-pass Lanczos if src < 1600)
}

DEFAULT_PARAMS: dict[str, Any] = {
    "bg_lum": 251.0,          # Strict luminance for pure studio white backdrop
    "sat_tol": 5,             # Tight chroma so warm white/ivory clay is untouched
    "edge_step": 8.0,         # Max step during pure backdrop flood
    "shadow_enabled": True,
    "shadow_lum": 162.0,      # Absorb smooth neutral floor shadow down to dark contact core
    "shadow_sat": 9,          # Max RGB spread for neutral grey shadow (warm clay is >=13)
    "shadow_warm_max": 9,     # Max (R - B) warmth for neutral shadow (protects warm cream clay)
    "shadow_grad_max": 7.0,   # Max local pixel gradient inside smooth shadow (calibrated at 2336px)
    "auto_scale_grad": True,  # Scale gradient tolerance inversely for lower-res sources (1152px)
    "shadow_y_min": 0.36,     # Ground shadow envelope start (fraction of height)
    "shadow_exclude_boxes": [],  # Optional list of normalized [x0, y0, x1, y1] boxes protected from shadow flood
    "shadow_max_alpha": 135,  # Cap contact shadow alpha
    "shadow_gain": 1.15,      # Shadow opacity curve gain
    "remove_holes": False,    # Opt-in enclosed white cutout clearing (spokes, handles, fronds)
    "hole_lum": 240.0,        # Min luminance for enclosed studio-white pockets
    "hole_sat": 7,            # Tight chroma to protect warm white walls/bodywork
    "hole_warm_max": 7,       # Max (R - B) for enclosed pockets
    "hole_min_area": 8,       # Ignore micro-sparkles (calibrated at 2336px, scaled quadratically)
    "hole_max_area": 250000,  # Safety cap (calibrated at 2336px, scaled quadratically)
    "hole_box": None,         # Optional single normalized [x0, y0, x1, y1] bounding region
    "hole_boxes": None,       # Optional list of normalized [x0, y0, x1, y1] bounding regions
    "defringe_radius": 3,     # Boundary edge decontamination width (calibrated at 2336px, scaled linearly)
    "preserve_framing": False,# When True, keep exact native composition & negative space (e.g. Minimalist)
    "fill_ratio": 0.76,       # Target opaque foreground span relative to frame
    "max_vis_ratio": 0.84,    # Visible envelope cap (at alpha > 24)
    "min_margin": 0.085,      # Minimum clear whitespace margin on all 4 sides
}


def sample_corner_bg(px, w: int, h: int) -> tuple[float, float, float]:
    rs, gs, bs = [], [], []
    boxes = [
        (2, 2, 16, 16),
        (w - 16, 2, w - 2, 16),
        (2, h - 16, 16, h - 2),
        (w - 16, h - 16, w - 2, h - 2),
    ]
    for x0, y0, x1, y1 in boxes:
        for y in range(max(0, y0), min(h, y1), 2):
            for x in range(max(0, x0), min(w, x1), 2):
                r, g, b = px[x, y]
                rs.append(r)
                gs.append(g)
                bs.append(b)
    return (
        float(statistics.median(rs)),
        float(statistics.median(gs)),
        float(statistics.median(bs)),
    )


def extract_transparent_asset(
    src_path: Path,
    dst_path: Path,
    target_w: int,
    target_h: int,
    params: dict[str, Any],
) -> dict[str, Any]:
    im = Image.open(src_path).convert("RGB")
    w, h = im.size
    px = im.load()

    bg_r, bg_g, bg_b = sample_corner_bg(px, w, h)
    bg_L = 0.299 * bg_r + 0.587 * bg_g + 0.114 * bg_b

    # Resolution-adaptive scaling relative to 2336px reference:
    # linear distances scale proportionally; pixel-area thresholds scale quadratically.
    res_scale = w / 2336.0
    area_scale = res_scale * res_scale

    bg_lum = float(params["bg_lum"])
    sat_tol = int(params["sat_tol"])
    edge_step = float(params["edge_step"])
    shadow_enabled = bool(params["shadow_enabled"])
    shadow_lum = float(params["shadow_lum"])
    shadow_sat = int(params["shadow_sat"])
    shadow_warm_max = int(params["shadow_warm_max"])
    raw_shadow_grad = float(params["shadow_grad_max"])
    auto_scale_grad = bool(params.get("auto_scale_grad", True))
    shadow_grad_max = (
        raw_shadow_grad / max(0.58, res_scale)
        if auto_scale_grad and res_scale < 0.95
        else raw_shadow_grad
    )
    shadow_y_min = int(h * float(params["shadow_y_min"]))
    shadow_excl = [
        (int(w * b[0]), int(h * b[1]), int(w * b[2]), int(h * b[3]))
        for b in (params.get("shadow_exclude_boxes") or [])
    ]
    shadow_max_alpha = int(params["shadow_max_alpha"])
    shadow_gain = float(params["shadow_gain"])
    remove_holes = bool(params["remove_holes"])
    hole_lum = float(params["hole_lum"])
    hole_sat = int(params["hole_sat"])
    hole_warm_max = int(params["hole_warm_max"])
    hole_min_area = max(3, int(round(int(params["hole_min_area"]) * area_scale)))
    hole_max_area = max(hole_min_area, int(round(int(params["hole_max_area"]) * area_scale)))
    hole_boxes_param = params.get("hole_boxes")
    hole_box = params.get("hole_box")
    if hole_boxes_param:
        hole_regions = [
            (int(w * b[0]), int(h * b[1]), int(w * b[2]), int(h * b[3]))
            for b in hole_boxes_param
        ]
    elif hole_box:
        hole_regions = [(int(w * hole_box[0]), int(h * hole_box[1]), int(w * hole_box[2]), int(h * hole_box[3]))]
    else:
        hole_regions = [(0, 0, w, h)]
    defringe_radius = max(1, int(math.ceil(int(params["defringe_radius"]) * res_scale)))
    sample_rad = max(2, int(round(4 * res_scale)))
    preserve_framing = bool(params.get("preserve_framing", False))
    fill_ratio = float(params["fill_ratio"])
    max_vis_ratio = float(params["max_vis_ratio"])
    min_margin = float(params["min_margin"])

    total = w * h
    raw_bytes = im.tobytes()
    lum = [0.0] * total
    chroma = bytearray(total)
    warmth = [0] * total  # R - B (warm clay whites are >= +12, neutral studio shadow is -2..+8)

    for i in range(total):
        j = i * 3
        r = raw_bytes[j]
        g = raw_bytes[j + 1]
        b = raw_bytes[j + 2]
        lum[i] = 0.299 * r + 0.587 * g + 0.114 * b
        mx = r if r >= g else g
        if b > mx:
            mx = b
        mn = r if r <= g else g
        if b < mn:
            mn = b
        chroma[i] = mx - mn
        warmth[i] = r - b

    # state: 0=fg, 1=pure_bg, 2=contact_shadow
    state = bytearray(total)
    q = deque()

    # Pass 1: Border-seeded strict pure studio backdrop flood-fill
    seed_lum = bg_lum - 4.0
    seed_sat = sat_tol + 4
    for x in range(w):
        for y in (0, h - 1):
            idx = y * w + x
            if state[idx] == 0 and lum[idx] >= seed_lum and chroma[idx] <= seed_sat:
                state[idx] = 1
                q.append(idx)
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if state[idx] == 0 and lum[idx] >= seed_lum and chroma[idx] <= seed_sat:
                state[idx] = 1
                q.append(idx)

    while q:
        idx = q.popleft()
        cL = lum[idx]
        x = idx % w
        y = idx // w
        if x > 0:
            n = idx - 1
            if state[n] == 0 and lum[n] >= bg_lum and chroma[n] <= sat_tol and abs(cL - lum[n]) <= edge_step:
                state[n] = 1
                q.append(n)
        if x + 1 < w:
            n = idx + 1
            if state[n] == 0 and lum[n] >= bg_lum and chroma[n] <= sat_tol and abs(cL - lum[n]) <= edge_step:
                state[n] = 1
                q.append(n)
        if y > 0:
            n = idx - w
            if state[n] == 0 and lum[n] >= bg_lum and chroma[n] <= sat_tol and abs(cL - lum[n]) <= edge_step:
                state[n] = 1
                q.append(n)
        if y + 1 < h:
            n = idx + w
            if state[n] == 0 and lum[n] >= bg_lum and chroma[n] <= sat_tol and abs(cL - lum[n]) <= edge_step:
                state[n] = 1
                q.append(n)

    # Pass 2 (optional per asset): Selective enclosed studio-white hole removal
    # Runs BEFORE smooth shadow BFS so newly opened interior gaps (viaduct arches,
    # wheel spokes, kettle handles, key rings) also get soft shadow transitions!
    holes_cleared = 0
    if remove_holes:
        visited = bytearray(total)
        for hx0, hy0, hx1, hy1 in hole_regions:
            for y in range(hy0, hy1):
                row = y * w
                for x in range(hx0, hx1):
                    idx = row + x
                    if (
                        state[idx] == 0
                        and visited[idx] == 0
                        and lum[idx] >= hole_lum
                        and chroma[idx] <= hole_sat
                        and warmth[idx] <= hole_warm_max
                    ):
                        comp = [idx]
                        visited[idx] = 1
                        hq = deque([idx])
                        while hq:
                            ci = hq.popleft()
                            cx = ci % w
                            cy = ci // w
                            for ni in (
                                ci - 1 if cx > hx0 else -1,
                                ci + 1 if cx + 1 < hx1 else -1,
                                ci - w if cy > hy0 else -1,
                                ci + w if cy + 1 < hy1 else -1,
                            ):
                                if (
                                    ni >= 0
                                    and state[ni] == 0
                                    and visited[ni] == 0
                                    and lum[ni] >= hole_lum
                                    and chroma[ni] <= hole_sat
                                    and warmth[ni] <= hole_warm_max
                                ):
                                    visited[ni] = 1
                                    comp.append(ni)
                                    hq.append(ni)
                        if hole_min_area <= len(comp) <= hole_max_area:
                            for ci in comp:
                                state[ci] = 1
                            holes_cleared += 1

    # Pass 3: Gradient-barrier smooth neutral contact shadow BFS
    # Absorbs soft floor shadow all the way to the object's physical contour without
    # crossing sharp edges or warm ivory/white clay bodywork.
    if shadow_enabled:
        sq = deque()
        for y in range(shadow_y_min, h):
            row = y * w
            for x in range(w):
                idx = row + x
                if state[idx] == 1:
                    if (
                        (x > 0 and state[idx - 1] == 0)
                        or (x + 1 < w and state[idx + 1] == 0)
                        or (y > 0 and state[idx - w] == 0)
                        or (y + 1 < h and state[idx + w] == 0)
                    ):
                        sq.append(idx)

        while sq:
            idx = sq.popleft()
            cL = lum[idx]
            x = idx % w
            y = idx // w
            for ni, nx, ny in (
                (idx - 1, x - 1, y) if x > 0 else (-1, -1, -1),
                (idx + 1, x + 1, y) if x + 1 < w else (-1, -1, -1),
                (idx - w, x, y - 1) if y > shadow_y_min else (-1, -1, -1),
                (idx + w, x, y + 1) if y + 1 < h else (-1, -1, -1),
            ):
                if ni >= 0 and state[ni] == 0 and ny >= shadow_y_min:
                    if shadow_excl and any(bx0 <= nx < bx1 and by0 <= ny < by1 for bx0, by0, bx1, by1 in shadow_excl):
                        continue
                    nL = lum[ni]
                    if (
                        nL >= shadow_lum
                        and chroma[ni] <= shadow_sat
                        and warmth[ni] <= shadow_warm_max
                        and abs(cL - nL) <= shadow_grad_max
                    ):
                        # Check 4-neighbor local gradient at candidate pixel to stop at hard edges
                        g_max = 0.0
                        if nx > 0:
                            d = abs(nL - lum[ni - 1])
                            if d > g_max: g_max = d
                        if nx + 1 < w:
                            d = abs(nL - lum[ni + 1])
                            if d > g_max: g_max = d
                        if ny > 0:
                            d = abs(nL - lum[ni - w])
                            if d > g_max: g_max = d
                        if ny + 1 < h:
                            d = abs(nL - lum[ni + w])
                            if d > g_max: g_max = d
                        if g_max <= shadow_grad_max:
                            state[ni] = 2
                            sq.append(ni)

        # Clean 1px soft transition layer where shadow touches object (only if bright neutral)
        edge_shadow = []
        for y in range(shadow_y_min, h):
            row = y * w
            for x in range(w):
                idx = row + x
                if state[idx] == 0 and lum[idx] >= 220.0 and chroma[idx] <= shadow_sat and warmth[idx] <= shadow_warm_max:
                    sh_n = 0
                    if x > 0 and state[idx - 1] == 2: sh_n += 1
                    if x + 1 < w and state[idx + 1] == 2: sh_n += 1
                    if y > 0 and state[idx - w] == 2: sh_n += 1
                    if y + 1 < h and state[idx + w] == 2: sh_n += 1
                    if sh_n >= 2:
                        edge_shadow.append(idx)
        for idx in edge_shadow:
            state[idx] = 2

    # Pass 4: Foreground pinhole repair (fill tiny isolated 1-4px background speckles inside fg)
    pinholes = []
    for y in range(1, h - 1):
        row = y * w
        for x in range(1, w - 1):
            idx = row + x
            if state[idx] != 0:
                fg_n = (
                    (state[idx - 1] == 0)
                    + (state[idx + 1] == 0)
                    + (state[idx - w] == 0)
                    + (state[idx + w] == 0)
                )
                if fg_n >= 3:
                    pinholes.append(idx)
    for idx in pinholes:
        state[idx] = 0

    # Pass 5: Compute boundary distance from fg to exterior (state > 0) for halo decontamination
    dist = bytearray(total)
    bq = deque()
    for y in range(h):
        row = y * w
        for x in range(w):
            idx = row + x
            if state[idx] == 0:
                if (
                    (x > 0 and state[idx - 1] > 0)
                    or (x + 1 < w and state[idx + 1] > 0)
                    or (y > 0 and state[idx - w] > 0)
                    or (y + 1 < h and state[idx + w] > 0)
                ):
                    dist[idx] = 1
                    bq.append(idx)
                else:
                    dist[idx] = 255

    while bq:
        idx = bq.popleft()
        d = dist[idx]
        if d >= defringe_radius:
            continue
        nd = d + 1
        x = idx % w
        y = idx // w
        for ni in (
            idx - 1 if x > 0 else -1,
            idx + 1 if x + 1 < w else -1,
            idx - w if y > 0 else -1,
            idx + w if y + 1 < h else -1,
        ):
            if ni >= 0 and state[ni] == 0 and dist[ni] > nd:
                dist[ni] = nd
                bq.append(ni)

    # Pass 6: Compose RGBA with translucent charcoal shadows & decontaminated edges
    out_bytes = bytearray(total * 4)
    for y in range(h):
        row = y * w
        for x in range(w):
            idx = row + x
            j = idx * 3
            k = idx * 4
            r = raw_bytes[j]
            g = raw_bytes[j + 1]
            b = raw_bytes[j + 2]
            st = state[idx]

            if st == 1:
                out_bytes[k + 3] = 0
            elif st == 2:
                L = lum[idx]
                diff = bg_L - L - 3.0  # smooth zero floor for faintest near-white haze
                if diff <= 0.0:
                    out_bytes[k + 3] = 0
                else:
                    a = int(max(0, min(shadow_max_alpha, round(diff * shadow_gain))))
                    out_bytes[k] = 24
                    out_bytes[k + 1] = 20
                    out_bytes[k + 2] = 16
                    out_bytes[k + 3] = a
            else:
                d = dist[idx]
                if d == 255:
                    out_bytes[k] = r
                    out_bytes[k + 1] = g
                    out_bytes[k + 2] = b
                    out_bytes[k + 3] = 255
                else:
                    # Estimate true unblended interior foreground RGB from deeper neighbors
                    sr = sg = sb = cnt = 0
                    rad = sample_rad
                    y0 = max(0, y - rad)
                    y1 = min(h, y + rad + 1)
                    x0 = max(0, x - rad)
                    x1 = min(w, x + rad + 1)
                    for sy in range(y0, y1):
                        srow = sy * w
                        for sx in range(x0, x1):
                            si = srow + sx
                            if state[si] == 0 and dist[si] > d:
                                sj = si * 3
                                sr += raw_bytes[sj]
                                sg += raw_bytes[sj + 1]
                                sb += raw_bytes[sj + 2]
                                cnt += 1
                    if cnt == 0:
                        # Ultra-thin feature (1-2px spoke/antenna): defringe only near-white haze
                        L = lum[idx]
                        if L > 236.0 and chroma[idx] <= 10:
                            af = max(0.0, min(1.0, (bg_L - L) / max(12.0, bg_L - 212.0)))
                            out_bytes[k] = max(0, int(round(r * 0.65)))
                            out_bytes[k + 1] = max(0, int(round(g * 0.65)))
                            out_bytes[k + 2] = max(0, int(round(b * 0.65)))
                            out_bytes[k + 3] = int(round(af * 255))
                        else:
                            out_bytes[k] = r
                            out_bytes[k + 1] = g
                            out_bytes[k + 2] = b
                            out_bytes[k + 3] = 255
                    else:
                        fr = sr / cnt
                        fg = sg / cnt
                        fb = sb / cnt
                        vx = fr - bg_r
                        vy = fg - bg_g
                        vz = fb - bg_b
                        vlen2 = vx * vx + vy * vy + vz * vz
                        fL = 0.299 * fr + 0.587 * fg + 0.114 * fb
                        if vlen2 > 225.0:
                            alpha_f = ((r - bg_r) * vx + (g - bg_g) * vy + (b - bg_b) * vz) / vlen2
                            if d == 1 and alpha_f < 0.95:
                                af = max(0.0, min(1.0, alpha_f))
                                out_bytes[k] = max(0, min(255, int(round(fr))))
                                out_bytes[k + 1] = max(0, min(255, int(round(fg))))
                                out_bytes[k + 2] = max(0, min(255, int(round(fb))))
                                out_bytes[k + 3] = int(round(af * 255))
                            elif d > 1 and alpha_f < 0.86 and lum[idx] > fL + 16.0:
                                af = max(0.0, min(1.0, alpha_f))
                                out_bytes[k] = max(0, min(255, int(round(fr))))
                                out_bytes[k + 1] = max(0, min(255, int(round(fg))))
                                out_bytes[k + 2] = max(0, min(255, int(round(fb))))
                                out_bytes[k + 3] = int(round(af * 255))
                            else:
                                out_bytes[k] = r
                                out_bytes[k + 1] = g
                                out_bytes[k + 2] = b
                                out_bytes[k + 3] = 255
                        else:
                            # Interior itself is bright white/ivory: keep solid contour
                            out_bytes[k] = r
                            out_bytes[k + 1] = g
                            out_bytes[k + 2] = b
                            out_bytes[k + 3] = 255

    out = Image.frombytes("RGBA", (w, h), bytes(out_bytes))

    # Measure opaque foreground box & meaningful visible box (alpha > 20 excludes invisible shadow wisps)
    fg_min_x, fg_min_y, fg_max_x, fg_max_y = w, h, 0, 0
    vis_min_x, vis_min_y, vis_max_x, vis_max_y = w, h, 0, 0
    crop_min_x, crop_min_y, crop_max_x, crop_max_y = w, h, 0, 0
    for y in range(h):
        row = y * w
        for x in range(w):
            idx = row + x
            a = out_bytes[idx * 4 + 3]
            if a > 4:
                if x < crop_min_x: crop_min_x = x
                if y < crop_min_y: crop_min_y = y
                if x > crop_max_x: crop_max_x = x
                if y > crop_max_y: crop_max_y = y
            if a > 22:
                if x < vis_min_x: vis_min_x = x
                if y < vis_min_y: vis_min_y = y
                if x > vis_max_x: vis_max_x = x
                if y > vis_max_y: vis_max_y = y
            if state[idx] == 0 and a > 120:
                if x < fg_min_x: fg_min_x = x
                if y < fg_min_y: fg_min_y = y
                if x > fg_max_x: fg_max_x = x
                if y > fg_max_y: fg_max_y = y

    if fg_max_x <= fg_min_x or fg_max_y <= fg_min_y:
        raise RuntimeError(f"Empty foreground detected for {src_path}")

    fg_w = fg_max_x - fg_min_x + 1
    fg_h = fg_max_y - fg_min_y + 1

    if preserve_framing:
        canvas = out if (w == target_w and h == target_h) else out.resize((target_w, target_h), Image.Resampling.LANCZOS)
        scale_x = target_w / w
        scale_y = target_h / h
        dst_path.parent.mkdir(parents=True, exist_ok=True)
        canvas.save(dst_path, "PNG", optimize=True)
        return {
            "src": str(src_path),
            "dst": str(dst_path),
            "src_size": f"{w}x{h}",
            "out_size": f"{target_w}x{target_h}",
            "fg_pct_w": round((fg_w / w) * 100, 1),
            "fg_pct_h": round((fg_h / h) * 100, 1),
            "margins_pct": {
                "L": round((fg_min_x / w) * 100, 1),
                "R": round(((w - 1 - fg_max_x) / w) * 100, 1),
                "T": round((fg_min_y / h) * 100, 1),
                "B": round(((h - 1 - fg_max_y) / h) * 100, 1),
            },
            "holes_cleared": holes_cleared,
        }

    crop = out.crop((crop_min_x, crop_min_y, crop_max_x + 1, crop_max_y + 1))
    cw, ch = crop.size
    vis_w = max(fg_w, vis_max_x - vis_min_x + 1)
    vis_h = max(fg_h, vis_max_y - vis_min_y + 1)

    scale_fg = min((target_w * fill_ratio) / fg_w, (target_h * fill_ratio) / fg_h)
    scale_vis = min((target_w * max_vis_ratio) / vis_w, (target_h * max_vis_ratio) / vis_h)
    scale = min(scale_fg, scale_vis)

    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)

    # Center optically by opaque foreground center; keep opaque foreground strictly inside >= min_margin
    fg_cx = ((fg_min_x + fg_max_x) / 2.0 - crop_min_x) * scale
    fg_cy = ((fg_min_y + fg_max_y) / 2.0 - crop_min_y) * scale
    ox = int(round(target_w / 2.0 - fg_cx))
    oy = int(round(target_h / 2.0 - fg_cy))

    fg_left_rel = (fg_min_x - crop_min_x) * scale
    fg_right_rel = (fg_max_x - crop_min_x) * scale
    fg_top_rel = (fg_min_y - crop_min_y) * scale
    fg_bot_rel = (fg_max_y - crop_min_y) * scale

    min_px = int(math.ceil(target_w * min_margin))
    min_py = int(math.ceil(target_h * min_margin))
    if ox + fg_left_rel < min_px:
        ox = int(math.ceil(min_px - fg_left_rel))
    if ox + fg_right_rel > target_w - min_px:
        ox = int(math.floor(target_w - min_px - fg_right_rel))
    if oy + fg_top_rel < min_py:
        oy = int(math.ceil(min_py - fg_top_rel))
    if oy + fg_bot_rel > target_h - min_py:
        oy = int(math.floor(target_h - min_py - fg_bot_rel))

    canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    canvas.paste(resized, (ox, oy), resized)
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(dst_path, "PNG", optimize=True)

    return {
        "src": str(src_path),
        "dst": str(dst_path),
        "src_size": f"{w}x{h}",
        "out_size": f"{target_w}x{target_h}",
        "fg_pct_w": round((fg_w * scale / target_w) * 100, 1),
        "fg_pct_h": round((fg_h * scale / target_h) * 100, 1),
        "margins_pct": {
            "L": round(((ox + fg_left_rel) / target_w) * 100, 1),
            "R": round(((target_w - (ox + fg_right_rel)) / target_w) * 100, 1),
            "T": round(((oy + fg_top_rel) / target_h) * 100, 1),
            "B": round(((target_h - (oy + fg_bot_rel)) / target_h) * 100, 1),
        },
        "holes_cleared": holes_cleared,
    }


def resolve_source_file(
    entry: dict[str, Any],
    source_dir: Path,
    aliases: dict[str, str],
    all_pngs: dict[str, Path],
) -> Path | None:
    asset_id = entry["id"]
    if asset_id in aliases:
        candidate = source_dir / aliases[asset_id]
        if candidate.is_file():
            return candidate
        raise FileNotFoundError(f"Configured alias for {asset_id} not found: {candidate}")
    direct = source_dir / entry["source"]
    if direct.is_file():
        return direct
    return all_pngs.get(f"{asset_id}.png")


def _worker(task: tuple[str, str, str, int, int, dict[str, Any]]) -> tuple[str, dict[str, Any]]:
    asset_id, src_s, dst_s, tw, th, params = task
    info = extract_transparent_asset(Path(src_s), Path(dst_s), tw, th, params)
    return asset_id, info


def main() -> None:
    ap = argparse.ArgumentParser(description="Manifest-driven Clay artwork background removal pipeline.")
    ap.add_argument("--source-dir", type=Path, default=ROOT_DIR / "artwork-raw" / "gemini")
    ap.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    ap.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    ap.add_argument("--out-root", type=Path, default=DEFAULT_RAW_OUT)
    ap.add_argument("--only", type=str, default="")
    ap.add_argument("--skip-existing", action="store_true")
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--workers", type=int, default=min(6, os.cpu_count() or 4))
    args = ap.parse_args()

    manifest = json.loads(args.manifest.read_text("utf-8"))
    cfg = json.loads(args.config.read_text("utf-8")) if args.config.exists() else {}
    aliases: dict[str, str] = cfg.get("aliases", {})
    global_defaults: dict[str, Any] = {**DEFAULT_PARAMS, **cfg.get("defaults", {})}
    overrides: dict[str, dict[str, Any]] = cfg.get("overrides", {})

    only_set = {s.strip() for s in args.only.split(",") if s.strip()} if args.only else None

    all_pngs: dict[str, Path] = {}
    if args.source_dir.is_dir():
        for p in sorted(args.source_dir.rglob("*.png")):
            all_pngs.setdefault(p.name, p)

    tasks: list[tuple[str, str, str, int, int, dict[str, Any]]] = []
    skipped = 0
    missing = 0

    for entry in manifest:
        aid = entry["id"]
        if only_set and aid not in only_set:
            continue
        dst = args.out_root / entry["source"]
        if args.skip_existing and not args.force and dst.exists():
            skipped += 1
            continue
        src = resolve_source_file(entry, args.source_dir, aliases, all_pngs)
        if src is None:
            missing += 1
            continue
        with Image.open(src) as probe:
            src_w, _src_h = probe.size
        scale = MASTER_SCALE_BY_KIND.get(entry["kind"], 1.25)
        desired_w = int(round(entry["width"] * scale))
        # Avoid unnecessary intermediate upscaling beyond source resolution
        # while always meeting or exceeding the Asset-Manifest target contract.
        tw = max(entry["width"], min(src_w, desired_w))
        th = int(round(tw * entry["height"] / entry["width"]))
        params = {**global_defaults, **overrides.get(aid, {})}
        tasks.append((aid, str(src), str(dst), tw, th, params))

    if not tasks:
        print(f"Nothing to process (skipped={skipped}, unmatched={missing}).")
        return

    print(f"Processing {len(tasks)} assets (workers={args.workers}, skipped={skipped})...")
    with concurrent.futures.ProcessPoolExecutor(max_workers=max(1, args.workers)) as pool:
        for aid, info in pool.map(_worker, tasks):
            m = info["margins_pct"]
            print(
                f"  OK {aid:30s} fg={info['fg_pct_w']:4.1f}%w x {info['fg_pct_h']:4.1f}%h "
                f"margins=L{m['L']:.1f}% R{m['R']:.1f}% T{m['T']:.1f}% B{m['B']:.1f}% "
                f"holes={info['holes_cleared']}"
            )


if __name__ == "__main__":
    main()
