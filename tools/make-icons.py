#!/usr/bin/env python3
"""Generate Chroma's PNG icons and logo.svg with no external dependencies.

The mark is a dark squircle containing a spectrum-filled pipette. It is drawn
with a small supersampled rasterizer so every size (16-128 px) stays crisp
without ImageMagick, Pillow or a headless browser.
"""
import math
import os
import struct
import zlib

OUT = os.path.join(os.path.dirname(__file__), "..", "icons")

# --------------------------------------------------------------------------- #
# small math / color helpers
# --------------------------------------------------------------------------- #

def clamp(value, low=0.0, high=1.0):
    return max(low, min(high, value))


def mix(a, b, t):
    t = clamp(t)
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def hex_rgb(value):
    value = value.lstrip("#")
    return tuple(int(value[i : i + 2], 16) for i in (0, 2, 4))


def sd_round_box(x, y, half_w, half_h, radius):
    qx = abs(x) - half_w + radius
    qy = abs(y) - half_h + radius
    return math.hypot(max(qx, 0.0), max(qy, 0.0)) + min(max(qx, qy), 0.0) - radius


def point_in_polygon(x, y, points):
    inside = False
    j = len(points) - 1
    for i, (xi, yi) in enumerate(points):
        xj, yj = points[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


# --------------------------------------------------------------------------- #
# palette & geometry (normalized 0..1 coordinates)
# --------------------------------------------------------------------------- #

BG_TOP = hex_rgb("#1b1b22")
BG_MID = hex_rgb("#0b0b0d")
BG_BOTTOM = hex_rgb("#08080a")
BORDER = (255, 255, 255, 0.16)
GLOW = hex_rgb("#a78bfa")

CORAL = hex_rgb("#f87171")
AMBER = hex_rgb("#fbbf24")
GREEN = hex_rgb("#4ade80")
CYAN = hex_rgb("#22d3ee")
BLUE = hex_rgb("#60a5fa")
VIOLET = hex_rgb("#a78bfa")
PINK = hex_rgb("#f472b6")

# Conic stops: position (0..1, clockwise from 12 o'clock) and color.
STOPS = [
    (0.00, CORAL),
    (0.14, AMBER),
    (0.29, GREEN),
    (0.43, CYAN),
    (0.57, BLUE),
    (0.71, VIOLET),
    (0.86, PINK),
    (1.00, CORAL),
]

# Pipette proportions, in local (unrotated) coordinates.
BULB = (0.5, 0.328, 0.1406)
COLLAR = (0.4609, 0.5312, 0.1094, 0.03125)  # top, bottom, half-width, radius
STEM = (0.5156, 0.6953, 0.0625)
TIP = [
    (0.4375, 0.6797),
    (0.5625, 0.6797),
    (0.5430, 0.7460),
    (0.5000, 0.8125),
    (0.4570, 0.7460),
]
TIP_ROUND = (0.5, 0.8035, 0.0125)

# Final position of the bulb after the -45 deg rotation (for the soft glow).
_ROT = math.radians(-45)
_dx, _dy = 0.0, BULB[1] - 0.5
GLOW_CENTER = (
    0.5 + _dx * math.cos(_ROT) - _dy * math.sin(_ROT),
    0.5 + _dx * math.sin(_ROT) + _dy * math.cos(_ROT),
)


def conic_color(angle):
    t = ((angle + math.pi / 2) % (2 * math.pi)) / (2 * math.pi)
    for i in range(len(STOPS) - 1):
        p0, c0 = STOPS[i]
        p1, c1 = STOPS[i + 1]
        if p0 <= t <= p1:
            local = (t - p0) / max(1e-9, p1 - p0)
            return mix(c0, c1, local)
    return STOPS[-1][1]


def background(x, y):
    # Squircle base.
    sd = sd_round_box(x - 0.5, y - 0.5, 0.5 - 0.015, 0.5 - 0.015, 0.225)
    if sd > 0:
        return None

    # Very soft radial light from the top-left.
    d = math.hypot(x - 0.28, y - 0.02)
    t = clamp(d / 0.95)
    col = mix(BG_TOP, BG_MID, clamp(t * 1.9))
    if t > 0.55:
        col = mix(col, BG_BOTTOM, clamp((t - 0.55) / 0.45))

    # Colored glow around the bulb.
    gd = math.hypot(x - GLOW_CENTER[0], y - GLOW_CENTER[1])
    if gd < 0.36:
        col = mix(col, GLOW, 0.10 * (1 - gd / 0.36) ** 2)

    # Hairline border.
    if sd > -0.012:
        col = mix(col, BORDER[:3], BORDER[3])

    return col


def pipette(x, y):
    """Return (r, g, b, alpha) for the pipette at final coordinate (x, y)."""
    dx = x - 0.5
    dy = y - 0.5
    # Inverse of the -45 deg rotation used for the mark.
    lx = 0.5 + dx * math.cos(math.radians(45)) - dy * math.sin(math.radians(45))
    ly = 0.5 + dx * math.sin(math.radians(45)) + dy * math.cos(math.radians(45))

    cx, cy, radius = BULB
    dist = math.hypot(lx - cx, ly - cy)

    # Bulb: conic spectrum with a spherical highlight and a thin rim.
    if dist <= radius:
        col = conic_color(math.atan2(ly - cy, lx - cx))
        nx = (lx - cx) / radius
        ny = (ly - cy) / radius

        # Gentle volume: lighter top-left, darker bottom-right.
        col = mix(col, (255, 255, 255), 0.10 * clamp(0.55 - nx * 0.35 - ny * 0.45))
        col = mix(col, (0, 0, 0), 0.12 * clamp(ny))

        # Rim highlight.
        if dist > radius - 0.011:
            col = mix(col, (255, 255, 255), 0.22)

        # Specular blob.
        hx, hy = cx - 0.046, cy - 0.052
        hd = math.hypot((lx - hx) / 1.0, (ly - hy) / 0.72)
        if hd < 0.062:
            col = mix(col, (255, 255, 255), 0.50 * (1 - hd / 0.062) ** 1.6)

        return (*col, 1.0)

    # White body: collar, stem and tapered tip. Draw order mirrors the CSS.
    top, bottom, half_w, rad = COLLAR
    if sd_round_box(lx - 0.5, ly - (top + bottom) / 2, half_w, (bottom - top) / 2, rad) <= 0:
        shade = clamp((ly - top) / 0.08)
        col = mix((255, 255, 255), (235, 235, 239), shade)
        return (*col, 1.0)

    top, bottom, half_w = STEM
    if sd_round_box(lx - 0.5, ly - (top + bottom) / 2, half_w, (bottom - top) / 2, 0.012) <= 0:
        shade = clamp((ly - top) / (bottom - top))
        col = mix((250, 250, 250), (222, 222, 226), shade)
        return (*col, 1.0)

    if point_in_polygon(lx, ly, TIP):
        shade = clamp((ly - 0.68) / 0.13)
        col = mix((222, 222, 226), (201, 201, 207), shade)
        return (*col, 1.0)

    tx, ty, tr = TIP_ROUND
    if math.hypot(lx - tx, ly - ty) <= tr:
        return (201, 201, 207, 1.0)

    return None


def sample(x, y):
    base = background(x, y)
    if base is None:
        return (0, 0, 0, 0.0)

    body = pipette(x, y)
    if body is not None:
        return body
    return (*base, 1.0)


# --------------------------------------------------------------------------- #
# PNG writer
# --------------------------------------------------------------------------- #

def write_png(path, size):
    super_sample = 6 if size <= 48 else 4
    raw = bytearray()
    samples = super_sample * super_sample

    for py in range(size):
        raw.append(0)
        for px in range(size):
            ar = ag = ab = aa = 0.0
            for sy in range(super_sample):
                for sx in range(super_sample):
                    x = (px + (sx + 0.5) / super_sample) / size
                    y = (py + (sy + 0.5) / super_sample) / size
                    r, g, b, a = sample(x, y)
                    ar += r * a
                    ag += g * a
                    ab += b * a
                    aa += a
            if aa > 0:
                rr = int(round(ar / aa))
                gg = int(round(ag / aa))
                bb = int(round(ab / aa))
            else:
                rr = gg = bb = 0
            alpha = int(round(255 * aa / samples))
            raw += bytes((rr, gg, bb, alpha))

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")
    with open(path, "wb") as fh:
        fh.write(png)
    print("wrote", path)


# --------------------------------------------------------------------------- #
# logo.svg (conic gradient approximated with wedges)
# --------------------------------------------------------------------------- #

def logo_svg():
    size = 128
    cx = cy = 64
    r = 18.0  # 0.1406 * 128
    wedge_count = 72
    wedges = []
    for i in range(wedge_count):
        a0 = -math.pi / 2 + (i / wedge_count) * 2 * math.pi
        a1 = -math.pi / 2 + ((i + 1) / wedge_count) * 2 * math.pi
        col = conic_color((a0 + a1) / 2)
        x0 = cx + r * math.cos(a0)
        y0 = cy + r * math.sin(a0)
        x1 = cx + r * math.cos(a1)
        y1 = cy + r * math.sin(a1)
        wedges.append(
            f'<path d="M{cx} {cy} L{x0:.3f} {y0:.3f} A{r:.3f} {r:.3f} 0 0 1 {x1:.3f} {y1:.3f} Z" '
            f'fill="rgb({round(col[0])},{round(col[1])},{round(col[2])})"/>'
        )

    # Local pipette geometry scaled to the 128 px artboard.
    collar_top, collar_bottom, collar_hw, collar_r = COLLAR
    stem_top, stem_bottom, stem_hw = STEM

    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <defs>
    <radialGradient id="bg" cx="28%" cy="0%" r="100%">
      <stop offset="0%" stop-color="#1b1b22"/>
      <stop offset="55%" stop-color="#0b0b0d"/>
      <stop offset="100%" stop-color="#08080a"/>
    </radialGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#a78bfa" stop-opacity=".22"/>
      <stop offset="100%" stop-color="#a78bfa" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="shine" cx="32%" cy="24%" r="75%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity=".38"/>
      <stop offset="55%" stop-color="#ffffff" stop-opacity=".06"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sphere" cx="34%" cy="26%" r="80%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity=".14"/>
      <stop offset="55%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity=".22"/>
    </radialGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/>
      <stop offset="1" stop-color="#d2d2d8"/>
    </linearGradient>
  </defs>

  <rect x="1.5" y="1.5" width="125" height="125" rx="28" fill="url(#bg)" stroke="rgba(255,255,255,.16)" stroke-width="1.5"/>
  <circle cx="48.4" cy="48.4" r="42" fill="url(#glow)"/>

  <g transform="rotate(-45 64 64)">
    {"".join(wedges)}
    <circle cx="64" cy="42" r="{r}" fill="url(#sphere)"/>
    <circle cx="64" cy="42" r="{r}" fill="url(#shine)"/>
    <circle cx="64" cy="42" r="{r}" fill="none" stroke="rgba(255,255,255,.24)" stroke-width="1.4"/>

    <rect x="{64 - collar_hw * 128:.2f}" y="{collar_top * 128:.2f}" width="{collar_hw * 2 * 128:.2f}" height="{(collar_bottom - collar_top) * 128:.2f}" rx="4" fill="url(#metal)"/>
    <rect x="{64 - stem_hw * 128:.2f}" y="{stem_top * 128:.2f}" width="{stem_hw * 2 * 128:.2f}" height="{(stem_bottom - stem_top) * 128:.2f}" fill="url(#metal)"/>
    <path d="M{64 - stem_hw * 128:.2f} 86.8 L{64 + stem_hw * 128:.2f} 86.8 L69.5 95.5 L64 104 L58.5 95.5 Z" fill="#d2d2d8"/>
    <circle cx="64" cy="102.8" r="1.6" fill="#d2d2d8"/>
  </g>
</svg>
'''


def main():
    os.makedirs(OUT, exist_ok=True)
    for size in (16, 32, 48, 128):
        write_png(os.path.join(OUT, f"icon{size}.png"), size)
    with open(os.path.join(OUT, "logo.svg"), "w", encoding="utf-8") as fh:
        fh.write(logo_svg())
    print("wrote logo.svg")


if __name__ == "__main__":
    main()
