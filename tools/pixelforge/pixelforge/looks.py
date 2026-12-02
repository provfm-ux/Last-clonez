"""Zombie looks: region tables so the game can give every infected its own clothes, skin, hair and blood.

Every infected atlas (idle, walk, reach; mini and game) uses one palette per character and tier, so a table
palette colour -> region is enough to recolour any frame at load time (view.js infectedAtlas). Regions: 1 skin,
2 hair, 3 top, 4 bottom, 5 blood (0 = keep: outline, shoes, eyes, props).

A colour used in more than one body zone gets one region per zone [head, torso, legs, feet]. The zones are cut by
three lines measured in pixels above the feet anchor (neck, hip, ankle), so they hold in walk and reach frames too.
Rules live in looks.json: HSV boxes for skin and blood, optional HSV windows for hair / top / bottom (a colour outside
the window keeps its colour: an inner shirt, a hood), and explicit per-colour overrides.

Run it after `readable` (it reads the final, outlined palettes): sheets -> reach -> poses -> anim -> readable -> looks.
"""
import colorsys
import json
import os

import numpy as np
from PIL import Image

from .readable import OUTLINE

REGIONS = {"skin": 1, "hair": 2, "top": 3, "bottom": 4, "blood": 5}
NAMES = {v: k for k, v in REGIONS.items()}
TIERS = ("mini", "game")
STAIN_SHARE = .03                                            # bloody looks: about 3 % of the figure turns to blood
CFG_FILE = os.path.join(os.path.dirname(__file__), "..", "looks.json")


def load_cfg(path=None):
    return json.load(open(path or CFG_FILE))


def cfg_for(cfg, cid):
    c = {k: v for k, v in cfg["default"].items() if not k.startswith("_")}
    c.update({k: v for k, v in cfg["characters"].get(cid, {}).items() if not k.startswith("_")})
    return c


def hsv(col):
    h, s, v = colorsys.rgb_to_hsv(*(x / 255 for x in col))
    return h * 360, s, v


def inside(boxes, col):
    """boxes: [[h0, h1, s0, s1, v0, v1], ...] (hue in degrees; h0 > h1 wraps through red)."""
    h, s, v = hsv(col)
    for h0, h1, s0, s1, v0, v1 in boxes or ():
        hue = h0 <= h <= h1 if h0 <= h1 else h >= h0 or h <= h1
        if hue and s0 <= s <= s1 and v0 <= v <= v1:
            return True
    return False


def hexcol(col):
    return "%02x%02x%02x" % tuple(int(x) for x in col)


def zone_lines(img, cell, anchor, c):
    """Neck, hip and ankle heights above the feet anchor, in atlas pixels (median figure height of the 8 views)."""
    cw, ch = cell
    heights = []
    for d in range(8):
        alpha = img[:ch, d * cw:(d + 1) * cw, 3] > 0
        ys = np.where(alpha.any(axis=1))[0]
        if len(ys):
            heights.append(anchor[1] - ys.min())
    H = float(np.median(heights))
    return [round(H * c["neck"]), round(H * c["hip"]), round(H * c["ankle"])]


def zone(height, lines):
    return 0 if height >= lines[0] else 1 if height >= lines[1] else 2 if height >= lines[2] else 3


def pixels(img, cell, anchor, lines, rows=1):
    """Yield (colour tuple, zone) for every opaque, non-outline pixel of an atlas."""
    cw, ch = cell
    op = img[..., 3] > 0
    for y, x in zip(*np.nonzero(op)):
        col = tuple(int(v) for v in img[y, x, :3])
        if col == OUTLINE:
            continue
        yield col, zone(anchor[1] - (y % ch), lines)


def classify(img, cell, anchor, c):
    """-> (table {hex: region | [region per zone]}, zone lines). img: idle atlas (RGBA array).

    c["rules"]: [region, zones, box, box...] in order; the first rule whose zones hold the zone and whose boxes hold the
    colour wins, per zone. A colour no rule takes keeps its colour (outline, shoes, eyes, props)."""
    lines = zone_lines(img, cell, anchor, c)
    rules = ([["blood", "0123", *c["blood_hsv"]]] if c["blood"] else []) + c["rules"]
    fixed = {k.lower().lstrip("#"): v for k, v in c.get("colors", {}).items()}
    counts = {}
    for col, z in pixels(img, cell, anchor, lines):
        counts.setdefault(col, [0, 0, 0, 0])[z] += 1
    table = {}
    for col, n in counts.items():
        key = hexcol(col)
        if key in fixed:
            v = fixed[key]
            table[key] = "".join(str(REGIONS.get(r, 0)) for r in v) if isinstance(v, list) else REGIONS.get(v, 0)
            continue
        per = [next((REGIONS[r[0]] for r in rules if str(z) in r[1] and inside(r[2:], col)), 0) for z in range(4)]
        main = per[int(np.argmax(n))]
        per = [r if n[z] else main for z, r in enumerate(per)]    # a zone the colour never reaches follows its main zone
        table[key] = per[0] if len(set(per)) == 1 else "".join(map(str, per))
    return table, lines


def region_map(img, cell, anchor, table, lines):
    """Region of every pixel of an atlas (uint8 array), as the game resolves it."""
    cw, ch = cell
    out = np.zeros(img.shape[:2], dtype=np.uint8)
    for y, x in zip(*np.nonzero(img[..., 3] > 0)):
        r = table.get(hexcol(img[y, x, :3]), 0)
        out[y, x] = int(r[zone(anchor[1] - (y % ch), lines)]) if isinstance(r, str) else r
    return out


def refs(img, regions):
    """Mean colour of each region (the game keeps each pixel's brightness relative to it)."""
    out = {}
    for name, v in REGIONS.items():
        px = img[..., :3][regions == v]
        if len(px):
            out[name] = [int(x) for x in px.mean(axis=0)]
    return out


def stains(img, regions, means, share=STAIN_SHARE, most=3):
    """Colours that turn to blood on a bloody look: the rarest mid-tone clothes colours (scattered shading pixels, so
    they read as splashes; not highlights or deep shadows), adding up to about `share` of the figure. Picked by colour,
    so they stay put in every frame."""
    op = img[..., 3] > 0
    counts = {}
    for name in ("top", "bottom"):
        if name not in means:
            continue
        mean = .299 * means[name][0] + .587 * means[name][1] + .114 * means[name][2]
        for y, x in zip(*np.nonzero(op & (regions == REGIONS[name]))):
            col = img[y, x, :3].astype(float)
            if .6 <= (.299 * col[0] + .587 * col[1] + .114 * col[2]) / max(mean, 1) <= 1.25:
                key = hexcol(col)
                counts[key] = counts.get(key, 0) + 1
    out, total = [], 0
    for key, n in sorted(counts.items(), key=lambda kv: (kv[1], kv[0])):
        if n < 6:                                            # a lone pixel or two would not show
            continue
        if total >= share * op.sum() or len(out) >= most:
            break
        out.append(key)
        total += n
    return sorted(out)


def build_character(out_dir, ch, c):
    looks = {}
    for tier in TIERS:
        t = ch["tiers"][tier]
        img = np.array(Image.open(os.path.join(out_dir, t["file"])).convert("RGBA"))
        table, lines = classify(img, t["cell"], t["anchor"], c)
        regions = region_map(img, t["cell"], t["anchor"], table, lines)
        means = refs(img, regions)
        looks[tier] = {"lines": lines, "colors": dict(sorted(table.items())), "refs": means,
                       "stains": stains(img, regions, means) if c.get("stains", True) else []}
    ch["looks"] = looks


def build(out_dir, only=None, cfg_path=None, verbose=True):
    cfg = load_cfg(cfg_path)
    idx_path = os.path.join(out_dir, "index.json")
    index = json.load(open(idx_path))
    for ch in index["characters"]:
        if ch["id"] not in cfg["ids"] or (only and ch["id"] not in only):
            continue
        build_character(out_dir, ch, cfg_for(cfg, ch["id"]))
        if verbose:
            print(ch["id"].ljust(22), {t: len(ch["looks"][t]["colors"]) for t in TIERS})
    json.dump(index, open(idx_path, "w"), indent=1)
    return index


SHOW = {0: (96, 96, 96), 1: (120, 200, 90), 2: (150, 95, 40), 3: (220, 60, 50), 4: (60, 110, 230), 5: (230, 40, 200)}


def sheet(out_dir, path, ids=None, tier="mini", zoom=5):
    """Contact sheet for checking the tables: each view next to its region map (green skin, brown hair, red top,
    blue bottom, magenta blood, grey kept)."""
    index = json.load(open(os.path.join(out_dir, "index.json")))
    rows = []
    for ch in index["characters"]:
        if "looks" not in ch or (ids and ch["id"] not in ids):
            continue
        lk = ch["looks"][tier]
        picks = [("tiers", 0, d) for d in (4, 3, 2, 0)] + [("walk", 2, 4), ("walk", 6, 2), ("reach", 0, 3)]
        tiles = []
        for kind, frame, d in picks:
            e = ch.get(kind, {}).get(tier) if kind != "tiers" else ch["tiers"][tier]
            if not e:
                continue
            img = np.array(Image.open(os.path.join(out_dir, e["file"])).convert("RGBA"))
            cw, chh = e["cell"]
            cut = img[frame * chh:(frame + 1) * chh, d * cw:(d + 1) * cw]
            reg = region_map(cut, (cw, chh), e["anchor"], {k: v for k, v in lk["colors"].items()}, lk["lines"])
            vis = np.zeros_like(cut)
            for r, col in SHOW.items():
                vis[reg == r] = (*col, 255)
            vis[..., 3] = cut[..., 3]
            outl = np.all(cut[..., :3] == OUTLINE, axis=-1) & (cut[..., 3] > 0)
            vis[outl] = (20, 16, 14, 255)
            tiles += [cut, vis]
        H = max(t.shape[0] for t in tiles)
        W = sum(t.shape[1] + 3 for t in tiles)
        row = Image.new("RGBA", (W, H), (70, 76, 70, 255))
        x = 0
        for i, t in enumerate(tiles):
            row.alpha_composite(Image.fromarray(t), (x, H - t.shape[0]))
            x += t.shape[1] + (3 if i % 2 else 1)
        rows.append(row)
    W = max(r.size[0] for r in rows)
    H = sum(r.size[1] + 4 for r in rows)
    out = Image.new("RGBA", (W, H), (40, 44, 40, 255))
    y = 0
    for r in rows:
        out.alpha_composite(r, (0, y))
        y += r.size[1] + 4
    out.resize((W * zoom, H * zoom), Image.NEAREST).save(path)
    return path
