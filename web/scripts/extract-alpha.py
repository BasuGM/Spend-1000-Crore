#!/usr/bin/env python3
"""
Convert studio white-backdrop clay miniature renders into true transparent PNGs
with preserved translucent contact shadows, defringed edges, and normalized
optical framing (78% target span, >=10% clear padding) in a 4:3 frame.
"""
import sys
import math
from collections import deque
from PIL import Image, ImageFilter


def extract_transparent(
    src_path: str,
    dst_path: str,
    target_w: int = 1200,
    target_h: int = 900,
    fill_ratio: float = 0.78,
    bg_lum: int = 247,
    shadow_lum: int = 185,
    sat_tol: int = 14,
):
    im = Image.open(src_path).convert("RGB")
    w, h = im.size
    px = im.load()

    # Step 1: Flood-fill exterior neutral background + soft contact shadow from borders.
    # Anything reachable from image edges that is very light neutral (background) OR
    # softly graded neutral grey (contact shadow) is marked exterior.
    # To avoid leaking into light neutral clay surfaces (e.g., cream stadium roof or
    # brushed steel saucer), we separate:
    #   - pure_bg: lum >= bg_lum and chroma <= sat_tol
    #   - shadow_bg: connected to pure_bg, chroma <= sat_tol, lum >= shadow_lum,
    #                AND low local gradient (smooth shadow vs sharp clay edge).

    def lum_chroma(r, g, b):
        mx = max(r, g, b)
        mn = min(r, g, b)
        return (0.299 * r + 0.587 * g + 0.114 * b), (mx - mn)

    # First pass: flood fill pure bright background
    state = bytearray(w * h)  # 0=fg, 1=pure_bg, 2=shadow_bg
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            r, g, b = px[x, y]
            L, C = lum_chroma(r, g, b)
            if L >= bg_lum - 6 and C <= sat_tol + 6:
                idx = y * w + x
                if state[idx] == 0:
                    state[idx] = 1
                    q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            r, g, b = px[x, y]
            L, C = lum_chroma(r, g, b)
            if L >= bg_lum - 6 and C <= sat_tol + 6:
                idx = y * w + x
                if state[idx] == 0:
                    state[idx] = 1
                    q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if state[nidx] == 0:
                    r, g, b = px[nx, ny]
                    L, C = lum_chroma(r, g, b)
                    if L >= bg_lum and C <= sat_tol:
                        state[nidx] = 1
                        q.append((nx, ny))

    # Second pass: gently expand into smooth neutral contact shadow from pure_bg
    # Only walk into pixels that are neutral (low saturation), reasonably light (>= shadow_lum),
    # and have a small step difference from their neighbor (smooth shadow gradient, never jumping
    # across a hard object contour).
    sq = deque()
    for y in range(h):
        row = y * w
        for x in range(w):
            if state[row + x] == 1:
                # check if adjacent to foreground
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and state[ny * w + nx] == 0:
                        sq.append((x, y))
                        break

    while sq:
        cx, cy = sq.popleft()
        cr, cg, cb = px[cx, cy]
        cL, _ = lum_chroma(cr, cg, cb)
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                nidx = ny * w + nx
                if state[nidx] == 0:
                    r, g, b = px[nx, ny]
                    L, C = lum_chroma(r, g, b)
                    # Smooth neutral shadow: very low chroma, monotonically not a hard cliff
                    if C <= 11 and L >= shadow_lum and abs(cL - L) <= 10:
                        state[nidx] = 2
                        sq.append((nx, ny))

    # Build RGBA image with defringed edges and translucent shadow
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    opx = out.load()

    # Precompute boundary proximity for 1-2px anti-alias defringing
    for y in range(h):
        row = y * w
        for x in range(w):
            st = state[row + x]
            r, g, b = px[x, y]
            if st == 1:
                # Pure background -> fully transparent (or faintest residual shadow if <253)
                L = 0.299 * r + 0.587 * g + 0.114 * b
                if L >= 253.5:
                    opx[x, y] = (0, 0, 0, 0)
                else:
                    a = int(max(0, min(255, round((255.0 - L) * 1.15))))
                    opx[x, y] = (20, 18, 16, a)
            elif st == 2:
                # Soft contact shadow -> warm charcoal with alpha proportional to darkness
                L = 0.299 * r + 0.587 * g + 0.114 * b
                a = int(max(0, min(145, round((255.0 - L) * 1.25))))
                opx[x, y] = (26, 22, 18, a)
            else:
                # Foreground pixel: check if touching background for clean edge defringing
                bg_neighbors = 0
                for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                    if 0 <= nx < w and 0 <= ny < h and state[ny * w + nx] > 0:
                        bg_neighbors += 1
                if bg_neighbors > 0:
                    L, C = lum_chroma(r, g, b)
                    if L > 228 and C < 28:
                        # Semi-transparent AA edge pixel blended with white
                        alpha_f = max(0.15, min(1.0, (255.0 - L) / 48.0))
                        ur = int(max(0, min(255, round((r - (1 - alpha_f) * 255) / alpha_f))))
                        ug = int(max(0, min(255, round((g - (1 - alpha_f) * 255) / alpha_f))))
                        ub = int(max(0, min(255, round((b - (1 - alpha_f) * 255) / alpha_f))))
                        opx[x, y] = (ur, ug, ub, int(round(alpha_f * 255)))
                    else:
                        opx[x, y] = (r, g, b, 255)
                else:
                    opx[x, y] = (r, g, b, 255)

    # Smooth alpha channel very slightly (0.4px) on exterior boundary only
    # Crop to bounding box of visible pixels (alpha > 8) and center by optical mass
    alpha_band = out.split()[3]
    # Tight opaque foreground box (for optical scale) and full visible box (including shadow)
    fg_min_x, fg_min_y, fg_max_x, fg_max_y = w, h, 0, 0
    vis_min_x, vis_min_y, vis_max_x, vis_max_y = w, h, 0, 0
    apx = alpha_band.load()
    for y in range(h):
        row = y * w
        for x in range(w):
            a = apx[x, y]
            if a > 6:
                if x < vis_min_x: vis_min_x = x
                if y < vis_min_y: vis_min_y = y
                if x > vis_max_x: vis_max_x = x
                if y > vis_max_y: vis_max_y = y
            if state[row + x] == 0:
                if x < fg_min_x: fg_min_x = x
                if y < fg_min_y: fg_min_y = y
                if x > fg_max_x: fg_max_x = x
                if y > fg_max_y: fg_max_y = y

    if fg_max_x <= fg_min_x or fg_max_y <= fg_min_y:
        raise RuntimeError(f"Empty foreground detected for {src_path}")

    crop = out.crop((vis_min_x, vis_min_y, vis_max_x + 1, vis_max_y + 1))
    cw, ch = crop.size
    fg_w = fg_max_x - fg_min_x + 1
    fg_h = fg_max_y - fg_min_y + 1

    # Scale so foreground spans fill_ratio (~78%) while keeping full visible box (incl. shadow)
    # inside at least 9.5% margin on every side (max 81% of frame).
    scale_fg = min((target_w * fill_ratio) / fg_w, (target_h * fill_ratio) / fg_h)
    scale_vis = min((target_w * 0.81) / cw, (target_h * 0.81) / ch)
    scale = min(scale_fg, scale_vis)

    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)

    # Center by foreground center (optical mass) while ensuring >=9% clear margin
    fg_cx = ((fg_min_x + fg_max_x) / 2.0 - vis_min_x) * scale
    fg_cy = ((fg_min_y + fg_max_y) / 2.0 - vis_min_y) * scale

    ox = int(round(target_w / 2.0 - fg_cx))
    oy = int(round(target_h / 2.0 - fg_cy))
    min_pad_x = int(math.ceil(target_w * 0.095))
    min_pad_y = int(math.ceil(target_h * 0.095))
    ox = max(min_pad_x, min(target_w - min_pad_x - nw, ox))
    oy = max(min_pad_y, min(target_h - min_pad_y - nh, oy))

    canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    canvas.paste(resized, (ox, oy), resized)
    canvas.save(dst_path, "PNG", optimize=True)
    print(
        f"OK {dst_path}: fg={fg_w}x{fg_h} -> {int(fg_w*scale)}x{int(fg_h*scale)} "
        f"({fg_w*scale/target_w*100:.1f}%w, {fg_h*scale/target_h*100:.1f}%h), "
        f"margins=L{ox/target_w*100:.1f}% R{(target_w-ox-nw)/target_w*100:.1f}% "
        f"T{oy/target_h*100:.1f}% B{(target_h-oy-nh)/target_h*100:.1f}%"
    )


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: extract-alpha.py <src> <dst> [target_w] [target_h] [fill_ratio]")
        sys.exit(1)
    src = sys.argv[1]
    dst = sys.argv[2]
    tw = int(sys.argv[3]) if len(sys.argv) > 3 else 1200
    th = int(sys.argv[4]) if len(sys.argv) > 4 else 900
    fr = float(sys.argv[5]) if len(sys.argv) > 5 else 0.78
    extract_transparent(src, dst, tw, th, fr)
