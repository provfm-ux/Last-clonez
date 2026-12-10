"""Readability pass for the finished character atlases (art style B): a dark outline one art pixel wide and more contrast,
so the 40 px figures stand out from any floor, day or night.

Works in place on the atlases `sheets`, `reach` and `poses` wrote, and updates index.json: every cell grows by the
outline width on each side, anchors and weapon-hand points move with it, and recolour masks are padded the same way
(the outline is never recoloured). The width is per tier, so the outline is one mini pixel at the scale the game draws
each tier (charTiers in view.js: mini 1, game .5, hd .25; rest poses ~.36).

Contrast: brightness is stretched around the character's mean (x1.25, a pixel never drops below 60 % of its brightness),
skin is lifted a little so faces read (player characters only: they have skin masks), and the recolour reference colours
are re-measured so a chosen jacket colour still matches its swatch on average.

Entries already done carry "outline" and are skipped, so running it twice is safe. Order: sheets -> reach -> poses -> anim -> readable
(reach reads the game atlas and refuses one that is already outlined).
"""
import json
import os

import numpy as np
from PIL import Image

OUTLINE = (20, 16, 14)                      # near black, a touch warm: darker than any sprite colour and any floor
WIDTH = {"mini": 1, "game": 2, "hd": 4}     # outline width in atlas pixels = 1 / draw scale of the tier
POSE_WIDTH = 3                              # rest poses: hd scale x poses.scale = ~.36
CONTRAST = 1.25
FLOOR = .6                                  # darkest a pixel may get, as a share of its own brightness
SKIN = 1.12                                 # faces: brightest part of the figure
REGIONS = {"skin": 1, "hair": 2, "jacket": 3}   # mask value / 85
ANIMS = ("walk", "run", "sneak", "strike", "hurt", "climb", "death", "struggle", "shove", "search", "strike_bat", "fire_pistol", "fire_shotgun", "fire_rifle", "wield_pipe", "wield_golfclub", "wield_crowbar", "wield_shovel", "wield_machete", "wield_axe", "wield_knife", "wield_spear")   # multi-frame atlases (rows = frames); masks: recolor[tier][anim + "Mask"]


def lum(rgb):
    rgb = rgb.astype(np.float32)
    return .299 * rgb[..., 0] + .587 * rgb[..., 1] + .114 * rgb[..., 2]


def shade(cell, pivot, skin=None):
    """More contrast around `pivot` (mean brightness of the character). `skin`: bool array of skin pixels, or None."""
    out = cell.copy()
    op = cell[..., 3] > 0
    L = lum(cell)
    target = np.maximum(L * FLOOR, pivot + (L - pivot) * CONTRAST)
    if skin is not None:
        target = np.where(skin, target * SKIN, target)
    ratio = np.where(op & (L > 0), target / np.maximum(L, 1e-3), 1)
    out[..., :3] = np.clip(cell[..., :3].astype(np.float32) * ratio[..., None], 0, 255).astype(np.uint8)
    return out


def grow(mask, steps):
    """4-neighbour dilation, `steps` times (a diamond: clean pixel-art corners)."""
    m = mask.copy()
    for _ in range(steps):
        n = m.copy()
        n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]
        m = n
    return m


def outline(cell, w):
    """cell: RGBA uint8 already padded by w. Paints the ring around the opaque pixels."""
    op = cell[..., 3] > 0
    ring = grow(op, w) & ~op
    out = cell.copy()
    out[ring] = (*OUTLINE, 255)
    return out


def pad(a, w):
    widths = ((w, w), (w, w)) + (((0, 0),) if a.ndim == 3 else ())
    return np.pad(a, widths)


def cells_of(a, cw, ch, rows):
    return [[a[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw] for c in range(8)] for r in range(rows)]


def assemble(grid):
    return np.concatenate([np.concatenate(row, axis=1) for row in grid], axis=0)


def process(out_dir, entry, rows, w, pivot, mask_file=None, skin=False):
    """Pads, shades and outlines one atlas (and pads its mask) in place; updates cell, anchor and hands of `entry`.
    Returns the shaded (unpadded-by-outline) pixels per region for re-measuring recolour references."""
    path = os.path.join(out_dir, entry["file"])
    a = np.array(Image.open(path).convert("RGBA"))
    cw, ch = entry["cell"]
    m = np.array(Image.open(os.path.join(out_dir, mask_file)).convert("L")) if mask_file else None
    grid, mgrid, regions = [], [], {k: [] for k in REGIONS}
    for r, row in enumerate(cells_of(a, cw, ch, rows)):
        out_row, mrow = [], []
        for c, cell in enumerate(row):
            mc = m[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw] if m is not None else None
            region = np.rint(mc / 85).astype(int) if mc is not None else None
            shaded = shade(cell, pivot, (region == REGIONS["skin"]) if (skin and region is not None) else None)
            if region is not None:
                op = shaded[..., 3] > 0
                for name, val in REGIONS.items():
                    px = shaded[..., :3][(region == val) & op].astype(np.float32)
                    if name == "skin" and skin:
                        px = px / SKIN                      # keep the face lift after recolouring
                    regions[name].append(px)
            out_row.append(outline(pad(shaded, w), w))
            if mc is not None:
                mrow.append(pad(mc, w))
        grid.append(out_row)
        mgrid.append(mrow)
    Image.fromarray(assemble(grid), "RGBA").save(path)
    if m is not None:
        Image.fromarray(assemble(mgrid), "L").save(os.path.join(out_dir, mask_file))
    entry["cell"] = [cw + 2 * w, ch + 2 * w]
    entry["anchor"] = [entry["anchor"][0] + w, entry["anchor"][1] + w]
    if "hands" in entry:
        entry["hands"] = shift(entry["hands"], w)
    if "tips" in entry:
        entry["tips"] = shift(entry["tips"], w)
    entry["outline"] = w
    return {k: np.concatenate(v) if v else np.zeros((0, 3), np.float32) for k, v in regions.items()}


def shift(points, w):
    if points and isinstance(points[0], (int, float)):
        return [round(points[0] + w, 1), round(points[1] + w, 1)]
    return [shift(p, w) for p in points]


def refs_from(px, old):
    return {k: ([int(round(x)) for x in v.mean(axis=0)] if len(v) else old[k]) for k, v in px.items()}


def character_pivot(out_dir, ch):
    if "shade_pivot" in ch:
        return ch["shade_pivot"]
    t = ch["tiers"].get("mini") or ch["tiers"]["game"]
    a = np.array(Image.open(os.path.join(out_dir, t["file"])).convert("RGBA"))
    ch["shade_pivot"] = round(float(lum(a)[a[..., 3] > 0].mean()), 1)
    return ch["shade_pivot"]


def build_character(out_dir, ch):
    done = []
    pivot = character_pivot(out_dir, ch)
    rc = ch.get("recolor", {})
    for tier, t in ch["tiers"].items():
        if t.get("outline") or tier not in WIDTH:
            continue
        mask = rc.get(tier, {}).get("mask")
        px = process(out_dir, t, 1, WIDTH[tier], pivot, mask, skin=bool(mask))
        if mask:
            rc[tier]["refs"] = refs_from(px, rc[tier]["refs"])
        done.append(tier)
    for anim in ANIMS:                                  # walk cycles and the player's combat / movement animations
        for tier, t in ch.get(anim, {}).items():
            if t.get("outline") or tier not in WIDTH:
                continue
            mask = rc.get(tier, {}).get(anim + "Mask")
            process(out_dir, t, t["frames"], WIDTH[tier], pivot, mask, skin=bool(mask))
            done.append(anim + "-" + tier)
    for tier, t in ch.get("reach", {}).items():
        if t.get("outline") or tier not in WIDTH:
            continue
        process(out_dir, t, 1, WIDTH[tier], pivot)
        done.append("reach-" + tier)
    return done


def build_poses(out_dir, poses, w=POSE_WIDTH):
    """Rest poses: every sprite of a sheet is cut out, padded, shaded and outlined, and the sheet is re-packed in a row
    (sprites sit 2 px apart in the source sheets, closer than an outline is wide)."""
    done = []
    for key, s in poses.items():
        if not isinstance(s, dict) or not s.get("mask") or s.get("outline"):
            continue                                            # props (bags, tent) belong to the scenery: no outline
        a = np.array(Image.open(os.path.join(out_dir, s["file"])).convert("RGBA"))
        m = np.array(Image.open(os.path.join(out_dir, s["mask"])).convert("L"))
        op = a[..., 3] > 0
        pivot = float(lum(a)[op].mean())
        parts, mparts, regions, x = [], [], {k: [] for k in REGIONS}, 0
        for name, sp in s["sprites"].items():
            rx, ry, rw, rh = sp["rect"]
            cell, mc = a[ry:ry + rh, rx:rx + rw], m[ry:ry + rh, rx:rx + rw]
            region = np.rint(mc / 85).astype(int)
            shaded = shade(cell, pivot, region == REGIONS["skin"])
            sop = shaded[..., 3] > 0
            for rname, val in REGIONS.items():
                px = shaded[..., :3][(region == val) & sop].astype(np.float32)
                regions[rname].append(px / SKIN if rname == "skin" else px)
            parts.append(outline(pad(shaded, w), w))
            mparts.append(pad(mc, w))
            sp["rect"] = [x, 0, rw + 2 * w, rh + 2 * w]
            sp["anchor"] = [sp["anchor"][0] + w, sp["anchor"][1] + w]
            x += rw + 2 * w + 1
        H = max(p.shape[0] for p in parts)
        sheet, msheet = np.zeros((H, x, 4), np.uint8), np.zeros((H, x), np.uint8)
        for p, mp, sp in zip(parts, mparts, s["sprites"].values()):
            px0 = sp["rect"][0]
            sheet[:p.shape[0], px0:px0 + p.shape[1]] = p
            msheet[:mp.shape[0], px0:px0 + mp.shape[1]] = mp
        Image.fromarray(sheet, "RGBA").save(os.path.join(out_dir, s["file"]))
        Image.fromarray(msheet, "L").save(os.path.join(out_dir, s["mask"]))
        s["refs"] = refs_from({k: np.concatenate(v) for k, v in regions.items()}, s["refs"])
        s["outline"] = w
        done.append(key)
    return done


def build(out_dir, only=None):
    path = os.path.join(out_dir, "index.json")
    index = json.load(open(path))
    for ch in index["characters"]:
        if only and ch["id"] not in only:
            continue
        done = build_character(out_dir, ch)
        print(ch["id"].ljust(22), ", ".join(done) or "already done")
    if index.get("poses") and not only:
        print("poses".ljust(22), ", ".join(build_poses(out_dir, index["poses"])) or "already done")
    json.dump(index, open(path, "w"), indent=1)
