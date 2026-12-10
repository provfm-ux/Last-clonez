"""Combat and movement animations for the player characters, by puppetry of the clean HD idle pose (no new art).

strike  4 frames: guard, raised (wind-up), swing, follow-through. The weapon arm (the outer flank strip; on the side views
        the front-diagonal arm, as in reach.py) turns about the shoulder while the upper body leans back, then into the
        blow. The game draws the held weapon at the hand point of each frame.
run     8 frames: the walk rig with longer strides, more arm swing and bob, the upper body leaning into the run.
sneak   8 frames: short steps on bent legs (hips lower), the upper body leaning forward, arms close.
hurt    2 frames: the upper body snaps back away from the facing direction (head-on: a squash), then recovers.

Frames are built at HD from tools/pixelforge/sources/clean (idle atlases saved before `readable`) together with a region
image (skin / hair / jacket) that goes through the same transforms, so the recolour masks follow a moved arm. They are then
reduced to the game and mini tiers in the palette of the idle atlas: <id>_<anim>_<tier>.png (+ _mask.png), one row per
frame, 8 direction columns, entries `<anim>` (and recolor `<anim>Mask`) in index.json. Run `readable` afterwards.

Usage: python3 -m pixelforge anim -o ../../game/assets/characters [--only protagonist]
"""
import copy
import json
import math
import os

import numpy as np
from PIL import Image

from .hands import SIDE, hand_point
from .reach import FACING_X, arm_strip
from .recolor import IDS, REGION, classify_cell
from .walk import VIEW, _over, _rot, load_rig, pose_frames, rig_for

DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
SRC = os.path.join(os.path.dirname(__file__), "..", "sources", "clean")
TIERS = ("game", "mini")
BACK = {"N", "NE", "NW"}
# per frame: weapon-arm angle from hanging (degrees, outwards / ahead), upper-body lean (degrees, + = into the facing
# direction), drop (share of the figure height, + = lower). Head-on the arm swings out sideways; on the profile the
# wind-up goes up and behind the head.
STRIKE = {
    "fb":   [(45, 0, 0), (150, 0, -.012), (95, 0, .01), (35, 0, .02)],
    "diag": [(50, 3, 0), (170, -6, -.012), (100, 6, .01), (40, 10, .02)],
    "side": [(55, 3, 0), (200, -7, -.012), (100, 7, .01), (40, 11, .02)],
}
RUN = {"leg_swing": 1.5, "arm_swing": 1.25, "bob": 1.7, "lean": 8}
SNEAK = {"leg_swing": .65, "arm_swing": .35, "bob": .4, "lean": 11, "crouch": .80}
HURT = [(-14, .91), (-6, .96)]                 # lean (away from the facing direction), head-on squash
F = 8


def _ceil4(v):
    return int(math.ceil(v / 4) * 4)


def _codes(cell):
    """Region image: R skin, G hair, B jacket, same alpha as the cell."""
    m = classify_cell(cell)
    c = np.zeros_like(cell)
    c[..., 0] = np.where(m == REGION["skin"], 255, 0)
    c[..., 1] = np.where(m == REGION["hair"], 255, 0)
    c[..., 2] = np.where(m == REGION["jacket"], 255, 0)
    c[..., 3] = cell[..., 3]
    return c


def _pad(arr, left, right, top, bottom=0):
    return np.pad(arr, ((top, bottom), (left, right), (0, 0)))


def _keep(arr, mask):
    out = arr.copy()
    out[~mask] = 0
    return out


def _shear(arr, hip, k):
    """Rows above the hip slide sideways by (hip - y) * k pixels: a lean that keeps the hips joined to the legs."""
    if not k:
        return arr
    out = np.zeros_like(arr)
    for y in range(min(hip, arr.shape[0])):
        d = int(round((hip - y) * k))
        if d > 0:
            out[y, d:] = arr[y, :-d]
        elif d < 0:
            out[y, :d] = arr[y, -d:]
        else:
            out[y] = arr[y]
    out[hip:] = arr[hip:]
    return out


def _shift(arr, dy):
    dy = int(round(dy))
    if not dy:
        return arr
    out = np.zeros_like(arr)
    if dy > 0:
        out[dy:] = arr[:-dy]
    else:
        out[:dy] = arr[-dy:]
    return out


def _squash(arr, bottom, k):
    """Scale the figure vertically by k with the feet row fixed (premultiplied, box filter)."""
    h, w = arr.shape[:2]
    rows = bottom + 1
    nh = max(1, int(round(rows * k)))
    a = arr[:rows].astype(np.float32)
    al = a[..., 3:4] / 255
    pm = np.concatenate([a[..., :3] * al, a[..., 3:4]], -1)
    sm = np.stack([np.array(Image.fromarray(pm[..., c], "F").resize((w, nh), Image.BOX)) for c in range(4)], -1)
    alpha = np.clip(sm[..., 3], 0, 255)
    rgb = np.where(alpha[..., None] > 0, sm[..., :3] / np.maximum(alpha[..., None] / 255, 1e-3), 0)
    out = np.zeros_like(arr)
    out[rows - nh:rows, :, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    out[rows - nh:rows, :, 3] = alpha.astype(np.uint8)
    out[rows:] = arr[rows:]
    return out


def _rot_point(p, pivot, angle):
    t = math.radians(angle)
    dx, dy = p[0] - pivot[0], p[1] - pivot[1]
    return pivot[0] + dx * math.cos(t) + dy * math.sin(t), pivot[1] - dx * math.sin(t) + dy * math.cos(t)


def _layout(arr, bottom, leg_ratio):
    ys = np.where((arr[..., 3] > 0).any(axis=1))[0]
    top = int(ys.min())
    H = bottom - top
    return top, H, int(top + .27 * H), int(top + H * (1 - leg_ratio))


def _flank(alpha, H, shoulder, hand_y, side, frac):
    m = np.zeros_like(alpha)
    for y in range(shoulder, hand_y):
        row = np.where(alpha[y])[0]
        if len(row) < 8:
            continue
        x0, x1 = row.min(), row.max()
        w = max(2, min(int(frac * (x1 - x0 + 1)), int(.10 * H)))
        if side < 0:
            m[y, x0:x0 + w] = True
        else:
            m[y, x1 - w + 1:x1 + 1] = True
    return m & alpha


def strike_frames(cell, code, anchor, dname, side_arm, cfg):
    """Static strike poses from one idle cell. Returns ([rgba], [code], [hand], (mx, mt))."""
    ax, bottom = anchor
    top, H, _, _ = _layout(cell, bottom, cfg["leg_ratio"])
    mx, mt = _ceil4(.34 * H), _ceil4(.16 * H)
    base, bcode = _pad(cell, mx, mx, mt), _pad(code, mx, mx, mt)
    ax, bottom, top = ax + mx, bottom + mt, top + mt
    _, _, shoulder, hip = _layout(base, bottom, cfg["leg_ratio"])
    alpha = base[..., 3] > 0
    yy = np.mgrid[0:base.shape[0], 0:base.shape[1]][0]
    view, side, fx = VIEW[dname], SIDE[dname], FACING_X[dname]
    hand_y = int(hip + .03 * H)
    if view != "side":
        arm_m = _flank(alpha, H, shoulder, hand_y, side, .24 if view == "fb" else .22)
        arm, acode = _keep(base, arm_m), _keep(bcode, arm_m)
    else:                                              # profile: the front-diagonal arm, hanging from the shoulder
        arm_m = np.zeros_like(alpha)
        arm, acode = np.zeros_like(base), np.zeros_like(base)
        if side_arm is not None:
            piece, pcode = side_arm
            cx = int(np.median(np.where(alpha[shoulder + 2])[0])) if alpha[shoulder + 2].any() else ax
            y0, x0 = shoulder + int(.02 * H), cx - piece.shape[1] // 2
            h, w = piece.shape[:2]
            arm[y0:y0 + h, x0:x0 + w] = piece
            acode[y0:y0 + h, x0:x0 + w] = pcode
            arm_m = arm[..., 3] > 0
    py, px = np.where(arm_m)
    if not len(py):
        return None
    pivot = (float(px[py <= py.min() + 4].mean()), float(py.min()))
    end = (float(px[py >= py.max() - 5].mean()), float(py.max() - .015 * H))
    legs = alpha & (yy >= hip)
    body_m = alpha & ~legs & (~arm_m if view != "side" else True)
    frames, codes_, hands = [], [], []
    for ang, lean, drop in STRIKE[view]:
        k = math.tan(math.radians(lean)) * fx
        dy = drop * H
        body = _shift(_shear(_keep(base, body_m), hip, k), dy)
        bcd = _shift(_shear(_keep(bcode, body_m), hip, k), dy)
        a_ang = side * ang
        moved = (pivot[0] + (hip - pivot[1]) * k, pivot[1] + dy)
        tx, ty = moved[0] - pivot[0], moved[1] - pivot[1]
        r_arm = _rot(arm, a_ang, pivot, tx, ty, int(.5 * H))
        r_code = _rot(acode, a_ang, pivot, tx, ty, int(.5 * H))
        lg, lgc = _keep(base, legs), _keep(bcode, legs)
        behind = dname in BACK and ang < 120
        out, oc = lg, lgc
        if behind:
            out, oc = _over(out, r_arm), _over(oc, r_code)
        out, oc = _over(out, body), _over(oc, bcd)
        if not behind:
            out, oc = _over(out, r_arm), _over(oc, r_code)
        hx, hy = _rot_point(end, pivot, a_ang)
        frames.append(out)
        codes_.append(oc)
        hands.append((hx + tx, hy + ty))
    return frames, codes_, hands, (mx, mt)


def cycle_frames(cell, code, anchor, cid, dname, rig, extra):
    """Run / sneak: the walk rig with other settings, then lean (and crouch). Returns ([rgba], [code], [hand], (mx, mt))."""
    ax, bottom = anchor
    cfg = rig_for(rig, cid)
    top, H, _, _ = _layout(cell, bottom, cfg["leg_ratio"])
    room = _ceil4(.10 * H)                              # the lean needs space on one side
    pre_x = room + (-int(.14 * H)) % 4
    pre_t = (-int(.05 * H)) % 4
    c0, k0 = _pad(cell, pre_x, pre_x, pre_t), _pad(code, pre_x, pre_x, pre_t)
    an = (ax + pre_x, bottom + pre_t)
    fr, (mx, mt) = pose_frames(Image.fromarray(c0), an, cid, dname, F, rig)
    fc, _ = pose_frames(Image.fromarray(k0), an, cid, dname, F, rig)
    mx, mt = mx + pre_x, mt + pre_t
    bottom2 = bottom + mt
    top2 = top + mt
    hip = int(top2 + H * (1 - cfg["leg_ratio"]))
    fx = FACING_X[dname]
    k = math.tan(math.radians(extra.get("lean", 0))) * fx
    frames, codes_, hands = [], [], []
    for a, c in zip(fr, fc):
        crouch = extra.get("crouch")
        if crouch:
            legs_rows = bottom2 + 1 - hip
            nh = int(round(legs_rows * crouch))
            drop = legs_rows - nh
            lower_a, lower_c = a.copy(), c.copy()
            lower_a[:hip], lower_c[:hip] = 0, 0
            upper_a, upper_c = a.copy(), c.copy()
            upper_a[hip:], upper_c[hip:] = 0, 0
            lower_a = _squash_rows(lower_a, hip, bottom2, nh)
            lower_c = _squash_rows(lower_c, hip, bottom2, nh)
            upper_a, upper_c = _shift(upper_a, drop), _shift(upper_c, drop)
            a, c = _over(lower_a, upper_a), _over(lower_c, upper_c)
            hip_k = hip + drop
        else:
            hip_k = hip
        a, c = _shear(a, hip_k, k), _shear(c, hip_k, k)
        frames.append(a)
        codes_.append(c)
        hands.append(hand_point(a, ax + mx, dname))
    return frames, codes_, hands, (mx, mt)


def _squash_rows(arr, y0, y1, nh):
    """Rows y0..y1 (inclusive) squeezed into nh rows ending at y1 (premultiplied, box filter)."""
    seg = arr[y0:y1 + 1].astype(np.float32)
    h, w = seg.shape[:2]
    al = seg[..., 3:4] / 255
    pm = np.concatenate([seg[..., :3] * al, seg[..., 3:4]], -1)
    sm = np.stack([np.array(Image.fromarray(pm[..., c], "F").resize((w, nh), Image.BOX)) for c in range(4)], -1)
    alpha = np.clip(sm[..., 3], 0, 255)
    rgb = np.where(alpha[..., None] > 0, sm[..., :3] / np.maximum(alpha[..., None] / 255, 1e-3), 0)
    out = np.zeros_like(arr)
    out[:y0] = arr[:y0]
    out[y1 + 1 - nh:y1 + 1, :, :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    out[y1 + 1 - nh:y1 + 1, :, 3] = alpha.astype(np.uint8)
    out[y1 + 1:] = arr[y1 + 1:]
    return out


def hurt_frames(cell, code, anchor, dname, cfg):
    ax, bottom = anchor
    top, H, _, _ = _layout(cell, bottom, cfg["leg_ratio"])
    mx, mt = _ceil4(.12 * H), _ceil4(.04 * H)
    base, bcode = _pad(cell, mx, mx, mt), _pad(code, mx, mx, mt)
    bottom += mt
    _, _, _, hip = _layout(base, bottom, cfg["leg_ratio"])
    fx = FACING_X[dname]
    frames, codes_, hands = [], [], []
    for lean, squash in HURT:
        if fx:
            k = math.tan(math.radians(lean)) * fx
            a, c = _shear(base, hip, k), _shear(bcode, hip, k)
        else:
            a, c = _squash(base, bottom, squash), _squash(bcode, bottom, squash)
        frames.append(a)
        codes_.append(c)
        hands.append(hand_point(a, ax + mx, dname))
    return frames, codes_, hands, (mx, mt)


def _snap(a, colours):
    flat = a[..., :3].reshape(-1, 3).astype(np.int32)
    d = ((flat[:, None, :] - colours[None, :, :]) ** 2).sum(-1)
    a[..., :3] = colours[d.argmin(1)].reshape(a.shape[:2] + (3,))
    return a


def reduce(frames, codes_, f, colours):
    """HD frames -> tier frames (box filter, hard alpha, idle palette) and masks (majority region)."""
    h0, w0 = frames[0].shape[:2]
    w, h = max(1, round(w0 * f)), max(1, round(h0 * f))
    out, masks = [], []
    for a, c in zip(frames, codes_):
        sm = np.array(Image.fromarray(a).resize((w, h), Image.BOX))
        op = sm[..., 3] >= 128
        sm[..., 3] = np.where(op, 255, 0)
        sm = _snap(sm, colours)
        sm[..., :3][~op] = 0
        al = c[..., 3].astype(np.float32) / 255
        chans = [c[..., i].astype(np.float32) / 255 * al for i in range(3)]
        chans.append(al - sum(chans))
        votes = np.stack([np.array(Image.fromarray(ch, "F").resize((w, h), Image.BOX)) for ch in chans], -1)
        region = votes.argmax(-1)
        mask = np.zeros((h, w), np.uint8)
        for i, val in enumerate((REGION["skin"], REGION["hair"], REGION["jacket"])):
            mask[(region == i) & op] = val
        out.append(sm)
        masks.append(mask)
    return out, masks, (w, h)


AI_SRC = os.path.join(os.path.dirname(__file__), "..", "sources", "ai")
AI_ANCHOR = (88, 168)                                   # feet of the idle cell pasted on the 176 x 176 first frame
MIRROR = {"W": "E", "SW": "SE", "NW": "NE"}
# Drawn strike (8 PixMiniMax frames) -> the game's 4. Player (a jab): guard, pulled back, arm out, pulling back; the third frame
# often carries a drawn swoosh, so it is skipped. Infected (a claw): arms rising, raised high, lunge, claw down.
STRIKE_PICK = (0, 1, 3, 5)
ZOMBIE_STRIKE_PICK = (1, 3, 4, 5)
DRAWN = ("walk", "run", "sneak", "strike", "climb", "death", "struggle", "shove", "search")
# Infected Pixel Lab animations (all 8 frames): death falls flat (death_headless: the same, head already off, first frame cut
# at the neck line of the look table), grab holds on and bites (loops back to the first frame), hurt recoils from a blow,
# run (runner) sprints, knocked (armored) falls on its back and gets up, scream (screamer), feed kneels and eats (frames
# 4-8 loop). The crawler's walk / strike / death are drawn on all fours. Player characters: climb, death (falls on the back),
# struggle (held by an infected), shove (both hands), search (crouch and rummage).
# Per-weapon player animations (Pixel Lab, the weapon drawn in the hand; sources/ai/<id>/<name>): `pick` = the 4 of the 8 drawn
# frames the game shows, `colours` = the weapon's own colours, kept next to the idle palette (they would snap to skin or hair
# otherwise) and kept out of the recolour masks. A gun also stores `tips` (the muzzle: the weapon pixel furthest along the
# facing direction) per frame and direction; the game puts the muzzle flash at the tip of the shot frame (0) and leaves it
# there while the recoil lifts the gun (a flash is instantaneous; the recoil frames' tips are rougher).
#   strike_bat:  guard (bat on the shoulder), raised, swing (contact), follow-through.
#   wield_*: melee swings, same frame order as strike_bat (guard, raised, contact, follow-through); chops use the same four.
#   fire_pistol: aim (the shot: the game draws the flash at the tip), recoil, settling, aim. Drawn flash frame skipped.
WEAPON_ANIMS = {
    "strike_bat": {"pick": (3, 5, 6, 7),   # the drawn timing differs per view: guard, raised, contact, follow-through picked by eye
                   "dirs": {"protagonist": {"N": (1, 2, 6, 7), "NE": (1, 2, 6, 7), "E": (2, 5, 6, 7), "SE": (2, 4, 6, 7), "S": (3, 5, 6, 7)},
                            "survivor_female": {"N": (1, 3, 6, 7), "NE": (1, 2, 4, 5), "E": (2, 5, 6, 7), "SE": (2, 5, 6, 7), "S": (3, 5, 6, 7)}},
                   "colours": ((0x77, 0x52, 0x39), (0xb1, 0x8a, 0x5a), (0x4f, 0x35, 0x24), (0xd0, 0x8a, 0x48))},
    "wield_pipe": {"pick": (3, 5, 6, 7), "colours": ((0x74, 0x7f, 0x80), (0x39, 0x44, 0x46), (0xa6, 0xb0, 0xad))},
    "wield_golfclub": {"pick": (3, 5, 6, 7), "colours": ((0x39, 0x44, 0x46), (0x74, 0x7f, 0x80), (0xa6, 0xb0, 0xad))},
    "wield_crowbar": {"pick": (3, 5, 6, 7), "colours": ((0x87, 0x56, 0x4a), (0xa5, 0x6e, 0x5b), (0xa6, 0xb0, 0xad))},
    "wield_shovel": {"pick": (3, 5, 6, 7), "colours": ((0xb1, 0x8a, 0x5a), (0x74, 0x7f, 0x80), (0xa6, 0xb0, 0xad))},
    "wield_machete": {"pick": (3, 5, 6, 7), "colours": ((0x39, 0x44, 0x46), (0x74, 0x7f, 0x80), (0xa6, 0xb0, 0xad))},
    "wield_axe": {"pick": (3, 5, 6, 7), "colours": ((0x77, 0x52, 0x39), (0x39, 0x44, 0x46), (0xa6, 0xb0, 0xad))},
    "wield_knife": {"pick": (3, 5, 6, 7), "colours": ((0x77, 0x52, 0x39), (0xa6, 0xb0, 0xad), (0x74, 0x7f, 0x80))},
    "wield_spear": {"pick": (3, 5, 6, 7), "colours": ((0xb1, 0x8a, 0x5a), (0x74, 0x7f, 0x80), (0xa6, 0xb0, 0xad))},
    "fire_rifle": {"pick": (1, 3, 6, 7), "colours": ((0x77, 0x52, 0x39), (0xb1, 0x8a, 0x5a), (0x39, 0x44, 0x46), (0x74, 0x7f, 0x80)),
                   "tips": True},
    "fire_shotgun": {"pick": (1, 4, 5, 6), "colours": ((0x77, 0x52, 0x39), (0xb1, 0x8a, 0x5a), (0x74, 0x7f, 0x80), (0x39, 0x44, 0x46)),
                     "tips": True},
    "fire_pistol": {"pick": (3, 7, 5, 4), "dirs": {"protagonist": {"S": (3, 5, 4, 3)}},   # protagonist S: smoke over the recoil
                    "colours": ((0x39, 0x44, 0x46), (0x74, 0x7f, 0x80), (0xa6, 0xb0, 0xad), (0x1e, 0x22, 0x24)),
                    "tips": True},
}
FACING = {"N": (0, -1), "NE": (1, -1), "E": (1, 0), "SE": (1, 1), "S": (0, 1), "SW": (-1, 1), "W": (-1, 0), "NW": (-1, -1)}
INFECTED_DRAWN = ("walk", "strike", "death", "death_headless", "grab", "hurt", "run", "knocked", "scream", "feed", "climb")


def ai_available(cid, name):
    """True when Pixel Lab frames for every drawn direction (N NE E SE S; W SW NW are mirrored) are in sources/ai."""
    base = os.path.join(AI_SRC, cid, name)
    return all(os.path.exists(os.path.join(base, f"{d}_{i}.png")) for d in ("N", "NE", "E", "SE", "S") for i in range(1, F + 1))


def _despeckle(a, colours, far=70):
    """Pixels whose colour is far from every idle colour (stray reds, tints) take the commonest near colour around them;
    loose specks off the body (under 6 px, or under 1.5 % of the body: a spray of drops) are dropped."""
    op = a[..., 3] >= 128
    a[..., 3] = np.where(op, 255, 0)
    uniq, inv = np.unique(a[..., :3].reshape(-1, 3).astype(np.int32), axis=0, return_inverse=True)
    near = np.array([((colours - u) ** 2).sum(-1).min() for u in uniq])   # per distinct colour, not per pixel
    bad = op & (near[inv.reshape(-1)].reshape(op.shape) > far * far)
    r, g, b = (a[..., i].astype(int) for i in range(3))
    splash = bad & (r > 150) & (g < 80) & (b < 90) & (r > 2 * g + 40)
    good = op & ~bad
    h, w = op.shape
    for y, x in zip(*np.nonzero(bad)):
        for r in (1, 2, 3):
            y0, y1, x0, x1 = max(0, y - r), min(h, y + r + 1), max(0, x - r), min(w, x + r + 1)
            pick = a[y0:y1, x0:x1][good[y0:y1, x0:x1]][:, :3]
            if len(pick):
                vals, counts = np.unique(pick, axis=0, return_counts=True)
                a[y, x, :3] = vals[counts.argmax()]
                break
    from .hands import _label
    labels, sizes = _label(op)
    if splash.any():                                    # a drawn blood splash or spray (bright red, not in the idle palette)
        body = op & ~splash                             # ...but a red patch inside the body (a shirt showing) is repainted
        near_body = np.zeros_like(body)
        near_body[1:] |= body[:-1]; near_body[:-1] |= body[1:]; near_body[:, 1:] |= body[:, :-1]; near_body[:, :-1] |= body[:, 1:]
        slab, ssz = _label(splash)
        for i in range(1, len(ssz)):
            blob = slab == i
            edge = blob & ~(np.roll(blob, 1, 0) & np.roll(blob, -1, 0) & np.roll(blob, 1, 1) & np.roll(blob, -1, 1))
            if (near_body & edge).sum() < .6 * edge.sum():
                a[blob] = 0
        labels, sizes = _label(a[..., 3] > 0)
    if len(sizes) > 2:                                  # loose bits: under 6 px, or a spray of drops (under 1.5 % of the body)
        floor = max(6, .015 * max(sizes[1:]))
        keep = np.isin(labels, [i for i in range(1, len(sizes)) if sizes[i] >= floor])
        a[~keep] = 0
    return a


def _safe_hand(frame, ax, d):
    """hand_point, or the anchor when the strip it searches is empty (a lunging infected; infected hold no weapon)."""
    try:
        return hand_point(frame, ax, d)
    except ValueError:
        return [float(ax), float(frame.shape[0] // 2)]


def _weapon_pixels(a, colours, n_extra):
    """Opaque pixels whose nearest palette colour is one of the last `n_extra` (the weapon's own colours)."""
    if not n_extra:
        return np.zeros(a.shape[:2], bool)
    uniq, inv = np.unique(a[..., :3].reshape(-1, 3).astype(np.int32), axis=0, return_inverse=True)
    base, extra = colours[:-n_extra], colours[-n_extra:]
    to_extra = ((uniq[:, None, :] - extra[None]) ** 2).sum(-1).min(1)
    to_base = np.concatenate([((uniq[i:i + 256, None, :] - base[None]) ** 2).sum(-1).min(1)   # per distinct colour, in chunks
                              for i in range(0, len(uniq), 256)])
    return (a[..., 3] > 0) & (to_extra < to_base)[inv.reshape(-1)].reshape(a.shape[:2])


def _gun_pixels(a):
    """A drawn gun: dark, near-grey pixels at arm height (its greys are in the idle palette too, so colour alone cannot tell)."""
    op = a[..., 3] > 0
    ys = np.nonzero(op.any(axis=1))[0]
    if not len(ys):
        return op
    top, h = ys.min(), max(1, ys.max() - ys.min())
    rgb = a[..., :3].astype(np.int32)
    grey = (rgb.max(-1) - rgb.min(-1) <= 24) & (rgb.mean(-1) < 95)
    yy = np.arange(a.shape[0])[:, None]
    return op & grey & (yy > top + .12 * h) & (yy < top + .42 * h)   # shoulder to chest: not the belt


def _keep_body(a):
    """Only the figure: loose bits (a drawn smoke puff, sparks) off the body are dropped."""
    from .hands import _label
    labels, sizes = _label(a[..., 3] > 0)
    if len(sizes) > 2:
        a[labels != int(np.argmax(sizes[1:])) + 1] = 0
    return a


def _tip(frame, weapon, hand, d):
    """Muzzle of a drawn gun: the weapon pixel furthest along the facing direction (the hand when none shows); aimed at the
    camera (S) the middle of the gun; aimed away (N) the gun shows past the right shoulder."""
    ys, xs = np.nonzero(weapon)
    if not len(xs):
        return [float(hand[0]), float(hand[1])]
    fx, fy = (1, -1) if d == "N" else FACING[d]
    if not fx:
        return [float(xs.mean()), float(ys.mean())]
    i = int(np.argmax(xs * fx + ys * fy * .5))          # screen: depth is half as tall as width
    return [float(xs[i]), float(ys[i])]


def ai_cycle(cid, name, colours, strike_pick=STRIKE_PICK, n_extra=0):
    """Pixel Lab frames (PixMiniMax, first frame = the clean HD idle cell) -> per direction ([rgba], [code], [hand], (mx, mt)),
    cropped to one box for all directions so the atlas keeps a single cell and anchor. A strike keeps STRIKE_PICK of its 8."""
    base = os.path.join(AI_SRC, cid, name)
    weapon = WEAPON_ANIMS.get(name)
    pick = [i + 1 for i in strike_pick] if name == "strike" else range(1, F + 1)
    raw = {}
    for d in DIRS:
        src = MIRROR.get(d, d)
        if weapon:
            pick = [i + 1 for i in weapon.get("dirs", {}).get(cid, {}).get(src, weapon["pick"])]
        fr = [np.array(Image.open(os.path.join(base, f"{src}_{i}.png")).convert("RGBA")) for i in pick]
        if d in MIRROR:
            fr = [f[:, ::-1].copy() for f in fr]
        raw[d] = [_despeckle(f, colours) for f in fr]
        if weapon and weapon.get("tips"):
            raw[d] = [_keep_body(f) for f in raw[d]]
    alpha = np.zeros(raw["S"][0].shape[:2], bool)
    for fr in raw.values():
        for f in fr:
            alpha |= f[..., 3] > 0
    ys, xs = np.nonzero(alpha)
    h0, w0 = alpha.shape                                # 176 x 176 (AI_ANCHOR), or larger for the big infected: feet 8 px up
    ax, ay = (w0 // 2, h0 - 8) if (w0, h0) != (176, 176) else AI_ANCHOR
    half = int(max(ax - xs.min(), xs.max() - ax)) + 2   # symmetric about the feet, so mirrored views share the anchor
    y0, y1 = max(0, ys.min() - 1), max(ys.max(), ay) + 2
    pad = max(0, half - ax, ax + half + 1 - w0, y1 - h0)     # a wide claw reaching the canvas edge: pad, never wrap
    if pad:
        raw = {d: [np.pad(f, ((0, pad), (pad, pad), (0, 0))) for f in fr] for d, fr in raw.items()}
        ax += pad
    x0, x1 = ax - half, ax + half + 1
    out = []
    for d in DIRS:
        frames = [f[y0:y1, x0:x1].copy() for f in raw[d]]
        gun = WEAPON_ANIMS.get(name, {}).get("tips")
        weapon = [_gun_pixels(f) if gun else _weapon_pixels(f, colours, n_extra) for f in frames]
        codes_ = [_codes(f) for f in frames]
        for c, w in zip(codes_, weapon):                # the weapon is never recoloured as skin, hair or jacket
            c[..., :3][w] = 0
        hands = [_safe_hand(f, ax - x0, d) for f in frames]
        tips = [_tip(f, w, h, d) for f, w, h in zip(frames, weapon, hands)] if WEAPON_ANIMS.get(name, {}).get("tips") else None
        out.append((frames, codes_, hands, (ax - x0, ay - y0), tips))
    return out


def _clean(cid):
    meta = json.load(open(os.path.join(SRC, "clean.json")))["characters"][cid]
    def cells(tier):
        t = meta[tier]
        a = np.array(Image.open(os.path.join(SRC, t["file"])).convert("RGBA"))
        cw = t["cell"][0]
        return [a[:, d * cw:(d + 1) * cw] for d in range(8)], t
    return cells


def build_character(out_dir, ch, rig, names=None):
    cid = ch["id"]
    cells = _clean(cid)
    hd, hd_t = cells("hd")
    codes = [_codes(c) for c in hd]
    anchor = tuple(hd_t["anchor"])
    cfg = rig_for(rig, cid)
    side_arms = {}
    for d, src, s in (("E", "SE", "R"), ("W", "SW", "L")):
        piece = arm_strip(hd[DIRS.index(src)], src, s)
        pc = arm_strip(codes[DIRS.index(src)], src, s) if piece is not None else None
        side_arms[d] = (piece, pc) if piece is not None else None
    built = {}
    hd_colours = np.unique(np.concatenate([c[..., :3][c[..., 3] > 0] for c in hd]), axis=0).astype(np.int32)
    for name in names or ("walk", "strike", "run", "sneak", "hurt", "climb", "death", "struggle", "shove", "search", *WEAPON_ANIMS):
        if name in WEAPON_ANIMS:
            if ai_available(cid, name):
                extra = np.array(WEAPON_ANIMS[name]["colours"], np.int32)
                built[name] = ai_cycle(cid, name, np.concatenate([hd_colours, extra]), n_extra=len(extra))
            continue
        if name in DRAWN and ai_available(cid, name):
            built[name] = ai_cycle(cid, name, hd_colours)   # drawn motion beats puppetry
            continue
        if name in ("walk", "climb", "death", "struggle", "shove", "search"):
            continue                                        # no drawn walk: keep the rig walk from `sheets`; the rest only drawn
        per_dir = []
        for d, dname in enumerate(DIRS):
            if name == "strike":
                r = strike_frames(hd[d], codes[d], anchor, dname, side_arms.get(dname), cfg)
            elif name == "hurt":
                r = hurt_frames(hd[d], codes[d], anchor, dname, cfg)
            else:
                extra = RUN if name == "run" else SNEAK
                own = copy.deepcopy(rig)
                me = own.setdefault("characters", {}).setdefault(cid, {})
                for key in ("leg_swing", "arm_swing", "bob"):
                    me[key] = cfg[key] * extra[key]
                r = cycle_frames(hd[d], codes[d], anchor, cid, dname, own, extra)
            per_dir.append(r)
        built[name] = per_dir
    rc = ch.setdefault("recolor", {})
    for name, per_dir in built.items():
        frames_n = len(per_dir[0][0])
        mx, mt = per_dir[0][3]
        drawn = (name in DRAWN or name in WEAPON_ANIMS) and ai_available(cid, name)
        if drawn:
            mx, mt = mx - anchor[0], mt - anchor[1]          # ai_cycle returns the anchor in the cropped frame
        for tier in TIERS:
            idle, t = cells(tier)
            f = t["scale"] / hd_t["scale"]
            colours = np.unique(np.concatenate([c[..., :3][c[..., 3] > 0] for c in idle]), axis=0).astype(np.int32)
            if name in WEAPON_ANIMS:
                colours = np.concatenate([colours, np.array(WEAPON_ANIMS[name]["colours"], np.int32)])
            rows, mrows, hands = [[None] * 8 for _ in range(frames_n)], [[None] * 8 for _ in range(frames_n)], \
                [[None] * 8 for _ in range(frames_n)]
            tips = [[None] * 8 for _ in range(frames_n)] if len(per_dir[0]) > 4 and per_dir[0][4] else None
            cell = None
            for d in range(8):
                frames, cds, hd_hands = per_dir[d][:3]
                small, masks, cell = reduce(frames, cds, f, colours)
                for i in range(frames_n):
                    rows[i][d], mrows[i][d] = small[i], masks[i]
                    hands[i][d] = [round(hd_hands[i][0] * f, 1), round(hd_hands[i][1] * f, 1)]
                    if tips:
                        t_ = per_dir[d][4][i]
                        tips[i][d] = [round(t_[0] * f, 1), round(t_[1] * f, 1)]
            atlas = np.concatenate([np.concatenate(r, axis=1) for r in rows], axis=0)
            matlas = np.concatenate([np.concatenate(r, axis=1) for r in mrows], axis=0)
            fn = f"{cid}_{name}_{tier}.png"
            mfn = f"{cid}_{name}_{tier}_mask.png"
            Image.fromarray(atlas, "RGBA").save(os.path.join(out_dir, fn))
            Image.fromarray(matlas, "L").save(os.path.join(out_dir, mfn))
            ch.setdefault(name, {})[tier] = {
                "file": fn, "cell": list(cell), "frames": frames_n, "scale": t["scale"],
                "anchor": [round((anchor[0] + mx) * f), round((anchor[1] + mt) * f)], "hands": hands, **({"tips": tips} if tips else {})}
            rc.setdefault(tier, {})[name + "Mask"] = mfn
    return list(built)


def build(out_dir, only=None, names=None):
    path = os.path.join(out_dir, "index.json")
    index = json.load(open(path))
    rig = load_rig()
    for ch in index["characters"]:
        if ch["id"] not in IDS or (only and ch["id"] not in only):
            continue
        done = build_character(out_dir, ch, rig, names)
        print(ch["id"].ljust(16), ", ".join(done))
    json.dump(index, open(path, "w"), indent=1)


def build_infected_walk(out_dir, only=None, name="walk"):
    """Infected, bosses and Eva (the companion: no masks, drawn like them) with Pixel Lab frames in sources/ai/<id>/<walk|strike> (first frame = the finished, outlined HD idle cell):
    the walk (8 frames) or strike (4: wind-up, raised, claw, follow-through) atlases are rebuilt from them in the final idle
    palette of each tier (already outlined, so `readable` skips them). Run `looks --only <id>` afterwards: the look tables
    are measured on the idle palette, which these atlases use."""
    path = os.path.join(out_dir, "index.json")
    index = json.load(open(path))
    for ch in index["characters"]:
        cid = ch["id"]
        if (ch.get("category") not in ("infected", "boss") and cid != "eva") or (only and cid not in only) or not ai_available(cid, name):
            continue
        def tier_cells(tier):
            t = ch["tiers"][tier]
            a = np.array(Image.open(os.path.join(out_dir, t["file"])).convert("RGBA"))
            return [a[:, d * t["cell"][0]:(d + 1) * t["cell"][0]] for d in range(8)], t
        hd, hd_t = tier_cells("hd")
        palette = lambda cells: np.unique(np.concatenate([c[..., :3][c[..., 3] > 0] for c in cells]), axis=0).astype(np.int32)
        per_dir = ai_cycle(cid, name, palette(hd), ZOMBIE_STRIKE_PICK)
        ax, ay = per_dir[0][3]
        n = len(per_dir[0][0])
        for tier in TIERS:
            idle, t = tier_cells(tier)
            f = t["scale"] / hd_t["scale"]
            rows = [[None] * 8 for _ in range(n)]
            cell = None
            for d in range(8):
                frames = per_dir[d][0]
                small, _, cell = reduce(frames, frames, f, palette(idle))
                for i in range(n):
                    rows[i][d] = small[i]
            atlas = np.concatenate([np.concatenate(r, axis=1) for r in rows], axis=0)
            fn = f"{cid}_{name}_{tier}.png"
            Image.fromarray(atlas, "RGBA").save(os.path.join(out_dir, fn))
            old = ch.get(name, {}).get(tier, {}) or ch.get("walk", {}).get(tier, {})
            ch.setdefault(name, {})[tier] = {"file": fn, "cell": list(cell), "anchor": [round(ax * f), round(ay * f)], "frames": n,
                                             "scale": t["scale"], **({"outline": old["outline"]} if "outline" in old else {})}
        print(cid.ljust(16), name, "(Pixel Lab)")
    with open(path, "w") as f:
        json.dump(index, f, indent=1, ensure_ascii=False)
