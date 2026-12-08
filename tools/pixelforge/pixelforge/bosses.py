"""Boss variants: the same boss atlases with the protection off (or locked on), so the fight shows its state.

The story bosses wear what keeps them alive (docs/HISTORIA.md): the woman on the pier her coat, David his life vest,
Pip a scorched firefighter's coat, and Vic locks his motorbike helmet. Once the player breaks that guard the game
draws a variant atlas instead (view.js bossVariant): coat or vest gone, the mutation underneath; Vic's visor lit.

A variant is the finished atlas (idle, walk, reach; game and mini) with some colours repainted. bosses.json lists per
boss and variant ordered rules: an HSV box (as looks.json), a zone (share of the figure height above the feet, so the
head or the boots stay out) and a target colour. A matched pixel takes the target colour at its own brightness relative
to the mean of all pixels that rule matched, so folds, shading and the 1 px dark outline of art style B stay.
Optional `streaks`: every few pixels along a diagonal the target darkens (scorch lines, wet flesh).

Run it last, after `readable` and `looks` (it reads the finished atlases):
    python3 -m pixelforge bosses -o ../../game/assets/characters [--only david] [--sheet /tmp/bosses.png]
It writes <id>_<variant>[_walk|_reach]_<tier>.png and `variants` in each boss entry of index.json:
{variant: {original file: variant file}}. Cells and anchors are the original ones.
"""
import colorsys
import json
import os

import numpy as np
from PIL import Image

CFG_FILE = os.path.join(os.path.dirname(__file__), "..", "bosses.json")
TIERS = ("game", "mini")
KINDS = ("tiers", "walk", "reach", "strike", "death", "grab", "hurt", "death_headless")   # the drawn Pixel Lab ones too (zwalk)


def load_cfg(path=None):
    return json.load(open(path or CFG_FILE))


def hexrgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


def hsv_arrays(rgb):
    """rgb: (..., 3) floats 0..255 -> hue degrees, saturation, value."""
    flat = rgb.reshape(-1, 3) / 255
    out = np.array([colorsys.rgb_to_hsv(*p) for p in flat]) if len(flat) else np.zeros((0, 3))
    out = out.reshape(rgb.shape)
    return out[..., 0] * 360, out[..., 1], out[..., 2]


def in_box(h, s, v, box):
    h0, h1, s0, s1, v0, v1 = box
    hue = (h >= h0) & (h <= h1) if h0 <= h1 else (h >= h0) | (h <= h1)
    return hue & (s >= s0) & (s <= s1) & (v >= v0) & (v <= v1)


def lum(rgb):
    return rgb[..., 0] * .299 + rgb[..., 1] * .587 + rgb[..., 2] * .114


def heights(shape, cell, anchor, figure):
    """Share of the figure height above the feet for every pixel of an atlas made of cells (rows x 8)."""
    rows = np.arange(shape[0]) % cell[1]
    frac = (anchor[1] - rows) / figure
    return np.repeat(frac[:, None], shape[1], axis=1)


def apply_rules(px, frac, rules):
    """px: (h, w, 4) uint8. Returns a repainted copy; every pixel is repainted by at most one rule (the first match)."""
    out = px.astype(float)
    rgb = out[..., :3]
    opaque = px[..., 3] > 0
    h, s, v = hsv_arrays(rgb)
    taken = ~opaque
    for rule in rules:
        lo, hi = rule.get("zone", [-1, 2])
        m = ~taken & (frac >= lo) & (frac <= hi) & np.any([in_box(h, s, v, b) for b in rule["boxes"]], axis=0)
        taken |= m
        if not m.any():
            continue
        L = lum(rgb)
        ref = max(1.0, float(L[m].mean()))
        k = np.clip(L / ref, rule.get("min", .35), rule.get("max", 1.6))
        target = hexrgb(rule["to"])
        new = target[None, None, :] * k[..., None]
        if rule.get("streaks"):
            every, dark = rule["streaks"]
            yy, xx = np.indices(m.shape)
            lines = ((xx + yy * 2) % every) == 0
            new = np.where(lines[..., None], new * dark, new)
        rgb[m] = np.clip(new[m], 0, 255)
    out[..., :3] = rgb
    return out.round().astype(np.uint8)


def variant_name(file, cid, variant):
    assert file.startswith(cid + "_"), file
    return cid + "_" + variant + file[len(cid):]


def sources(entry):
    """(file, cell, anchor, figure height) of every game / mini atlas of an entry."""
    for kind in KINDS:
        for tier in TIERS:
            src = (entry.get(kind) or {}).get(tier)
            if src:
                yield src["file"], src["cell"], src["anchor"], {"game": 80, "mini": 40}[tier]


def build(out_dir, only=None, cfg=None):
    cfg = cfg or load_cfg()
    index_file = os.path.join(out_dir, "index.json")
    index = json.load(open(index_file))
    done = []
    for entry in index["characters"]:
        cid = entry["id"]
        if cid not in cfg["variants"] or (only and cid not in only):
            continue
        entry["variants"] = {}
        for variant, spec in cfg["variants"][cid].items():
            files = {}
            for file, cell, anchor, figure in sources(entry):
                px = np.array(Image.open(os.path.join(out_dir, file)).convert("RGBA"))
                frac = heights(px.shape, cell, anchor, figure)
                new = variant_name(file, cid, variant)
                Image.fromarray(apply_rules(px, frac, spec["rules"])).save(os.path.join(out_dir, new), optimize=True)
                files[file] = new
            entry["variants"][variant] = files
            done.append(cid + ":" + variant)
    with open(index_file, "w") as f:
        json.dump(index, f, indent=1, ensure_ascii=False)
    print("bosses:", ", ".join(done) or "nothing")
    return done


def sheet(out_dir, path, only=None, tier="game", zoom=3):
    """Check sheet: per boss and variant, the 8 idle views of the original above the variant."""
    index = json.load(open(os.path.join(out_dir, "index.json")))
    strips = []
    for entry in index["characters"]:
        if not entry.get("variants") or (only and entry["id"] not in only):
            continue
        orig = entry["tiers"][tier]["file"]
        strips.append(Image.open(os.path.join(out_dir, orig)).convert("RGBA"))
        for files in entry["variants"].values():
            strips.append(Image.open(os.path.join(out_dir, files[orig])).convert("RGBA"))
    if not strips:
        return None
    w, h = max(s.width for s in strips), sum(s.height for s in strips)
    out = Image.new("RGBA", (w, h), (92, 108, 92, 255))
    y = 0
    for s in strips:
        out.alpha_composite(s, (0, y))
        y += s.height
    out = out.resize((w * zoom, h * zoom), Image.NEAREST)
    out.save(path)
    return path
