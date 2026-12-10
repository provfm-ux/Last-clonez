"""Beard region for the bearded player character: hair pixels on the lower face become their own mask value (BEARD = 128),
so the game can paint them in the hair colour (beard) or in the skin colour (clean-shaven).

Works on the finished masks (run it last: ... -> anim -> readable -> looks -> beard). For every atlas of the character (idle,
walk, run, sneak, strike, hurt, climb; game and mini) and every cell: the head is the hair + skin above the jacket; beard = hair below
55 % of the head height, on the face side of the head (profile and diagonal views) or anywhere across it (front). Back views
(N, NE, NW) have no beard. `refs.beard` (mean colour of the beard pixels in the idle atlas) goes next to the other recolour refs.

Usage: python3 -m pixelforge beard -o ../../game/assets/characters [--only protagonist]
"""
import json
import os

import numpy as np
from PIL import Image

from .recolor import REGION

BEARD = 128
BEARDED = ("protagonist",)
DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
FACING = {"E": 1, "SE": 1, "S": 0, "SW": -1, "W": -1}      # side of the head the face is on (0 = front)
LOW = .55                                                   # beard starts this far down the head


def beard_cell(mask, dname):
    """mask: (h, w) uint8 region mask of one cell. Returns a bool array of the beard pixels."""
    out = np.zeros(mask.shape, bool)
    if dname not in FACING:
        return out
    hair, skin, jacket = mask == REGION["hair"], mask == REGION["skin"], mask == REGION["jacket"]
    rows = np.nonzero(hair.any(axis=1))[0]
    if not len(rows):
        return out
    top = rows.min()
    jrows = np.nonzero(jacket.any(axis=1))[0]
    jrows = jrows[jrows > top]
    bottom = jrows.min() if len(jrows) else top + max(4, mask.shape[0] // 6)
    head = hair | skin
    head[:top] = False
    head[bottom:] = False
    ys, xs = np.nonzero(head)
    if not len(xs):
        return out
    h = max(1, bottom - top)
    cx, half = (xs.min() + xs.max()) / 2, max(1, (xs.max() - xs.min()) / 2)
    yy, xx = np.mgrid[:mask.shape[0], :mask.shape[1]]
    out = hair & (yy >= top + LOW * h) & (yy <= bottom)
    side = FACING[dname]
    if side:
        out &= (xx - cx) * side >= -.15 * half                # the jaw on the face side, not the nape
    return out


def apply(mask_path, frames, cell):
    m = np.array(Image.open(mask_path).convert("L"))
    cw, ch = cell
    for f in range(frames):
        for d, dname in enumerate(DIRS):
            sub = m[f * ch:(f + 1) * ch, d * cw:(d + 1) * cw]
            sub[sub == BEARD] = REGION["hair"]                  # idempotent: start from hair again
            sub[beard_cell(sub, dname)] = BEARD
    Image.fromarray(m, "L").save(mask_path)
    return m


def build(out_dir, only=None):
    path = os.path.join(out_dir, "index.json")
    index = json.load(open(path))
    for ch in index["characters"]:
        if ch["id"] not in BEARDED or (only and ch["id"] not in only):
            continue
        rc = ch.get("recolor", {})
        done = []
        for tier, r in rc.items():
            t = ch["tiers"][tier]
            m = apply(os.path.join(out_dir, r["mask"]), 1, t["cell"])
            img = np.array(Image.open(os.path.join(out_dir, t["file"])).convert("RGBA"))
            px = img[..., :3][(m == BEARD) & (img[..., 3] > 0)]
            if len(px):
                r.setdefault("refs", {})["beard"] = [int(v) for v in px.mean(0).round()]
            done.append(tier)
            for anim in ("walk", "run", "sneak", "strike", "hurt", "climb", "death", "struggle", "shove", "search", "strike_bat", "fire_pistol", "fire_shotgun", "fire_rifle", "wield_pipe", "wield_golfclub", "wield_crowbar", "wield_shovel", "wield_machete", "wield_axe", "wield_knife", "wield_spear"):
                e, key = ch.get(anim, {}).get(tier), anim + "Mask"
                if e and r.get(key):
                    apply(os.path.join(out_dir, r[key]), e.get("frames", 1), e["cell"])
                    done.append(anim + "-" + tier)
        print(ch["id"].ljust(16), ", ".join(done))
    json.dump(index, open(path, "w"), indent=1)
