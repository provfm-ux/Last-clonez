"""Reaching poses for the infected: arms stretched towards the victim, one frame per direction.

Built after `sheets` from the finished idle atlases (zombified, palette-reduced), so the body stays exactly as it is in the
idle pose and only the arms change. Per view, at HD (the figure is 160 px tall):

1. Arm geometry: a root (the shoulder), a hand point and a width for the near and the far arm. `auto_arms` reads them off the
   silhouette; `reach.json` overrides them per character and view (HD cell pixels) for figures that are not a plain human.
2. The hanging arm is lifted off the body whole, hand included: everything on its line, the pixels beside it that look more
   like the arm than like the torso, and the hand. On the flank views the cut follows the seam between arm and torso; in
   profile the flank behind the arm is repainted from the torso beside it.
3. The arm, with its own sleeve, skin and glove, is turned about the shoulder to point at the victim (forward and a little
   down, shorter on the diagonals). The far arm is a darker copy, a little higher in profile; where arms overlap the body a
   darker line is drawn between them.
4. The HD result is averaged down to the game and mini tiers and pasted over each tier's own idle cell where it changed, in
   the palette of that tier: a reach frame never adds a colour (looks.py and the recolouring rely on that).

Arms marked "none" in rigs.json stay missing ("none" also in reach.json: `"near": null`); "upper" stumps reach to the elbow.
The game shows this frame while an infected winds up, swings or holds the player; facing straight at the camera or away
(S, N) it shows the nearest diagonal towards the victim instead, where outstretched arms read clearly.

Usage: python3 -m pixelforge reach -o ../../game/assets/characters [--only id ...]
"""
import json
import math
import os

import numpy as np
from PIL import Image

from .walk import FRONT, load_rig, rig_for
from .zombify import _label

DIRS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
FACING_X = {"N": 0, "S": 0, "E": 1, "NE": 1, "SE": 1, "W": -1, "NW": -1, "SW": -1}
DEPTH = {"E": 0, "W": 0, "NE": -1, "NW": -1, "SE": 1, "SW": 1}     # towards (+) or away from (-) the camera
BACK = {"N", "NE", "NW"}
SKIP = {"crawler"}
CFG_FILE = os.path.join(os.path.dirname(__file__), "..", "reach.json")
PARAMS = {"arm_w": 1.0,         # automatic geometry: arm width (x .085 of the figure height) ...
          "arm_s": .25,         # ... shoulder height and hand height, as shares of the figure height from the top
          "arm_h": .63,
          "droop": 12,          # degrees below the horizontal the arms point
          "drop": .02,          # the arms start this share of the figure height below the hanging shoulder
          "elev": .30,          # screen height of one unit of ground depth (foreshortening of arms on the diagonals)
          "far_dark": .72,      # brightness of the far arm
          "far_off": [0, .06],  # far arm in profile: further back (x) and higher (y), share of the figure height
          "contour": 2,         # width of the darker line where an arm crosses the body or the other arm
          "contour_dark": .62}


def load_cfg(path=None):
    path = path or CFG_FILE
    return json.load(open(path)) if os.path.exists(path) else {"default": {}, "characters": {}}


def arm_strip(cell, dname, side):
    """The arm strip on one screen side of a (front-diagonal) pose, cropped, hand at the bottom (anim.py puppetry)."""
    a = cell[..., 3] > 0
    ys, xs = np.where(a)
    top, bottom = ys.min(), ys.max()
    H = bottom - top + 1
    shoulder, hand = int(top + .27 * H), int(top + .56 * H)
    piece = np.zeros_like(cell)
    for y in range(shoulder, hand):
        row = np.where(a[y])[0]
        if len(row) < 6:
            continue
        x0, x1 = row.min(), row.max()
        w = max(1, min(int(.22 * (x1 - x0 + 1)), int(.10 * H)))
        c0, c1 = (x0, x0 + w) if side == "L" else (x1 - w + 1, x1 + 1)
        piece[y, c0:c1] = cell[y, c0:c1]
    py, px = np.where(piece[..., 3] > 0)
    return piece[py.min():py.max() + 1, px.min():px.max() + 1] if len(py) else None


# ---------------------------------------------------------------- arm geometry

def facing(dname, droop, elev):
    """Unit screen direction of an arm stretched forward in this view, and how much shorter it looks."""
    fx, dz = FACING_X[dname], DEPTH[dname]
    n = math.hypot(fx, dz)
    d = math.radians(droop)
    x, y = fx / n * math.cos(d), dz / n * math.cos(d) * elev + math.sin(d)
    length = math.hypot(x, y)
    return (x / length, y / length), length


def figure_box(cell):
    ys = np.where((cell[..., 3] > 0).any(axis=1))[0]
    return int(ys.min()), int(ys.max()), int(ys.max() - ys.min() + 1)


def auto_arms(cell, dname, prm=PARAMS):
    """Near and far arm of a plain human figure: {"s": shoulder, "h": hand, "w": width, "side": screen side -1 | 1 | 0}."""
    a = cell[..., 3] > 0
    top, _, H = figure_box(cell)
    fx = FACING_X[dname]
    s_y, h_y, w = top + prm["arm_s"] * H, top + prm["arm_h"] * H, .085 * H * prm["arm_w"]
    if dname in ("E", "W"):
        row = np.where(a[int(top + .33 * H)])[0]
        cx = (row.min() + row.max()) / 2
        return {"near": {"s": [cx, s_y], "h": [cx - fx * .01 * H, h_y], "w": w, "side": 0}, "far": None}
    front = dname in FRONT
    out = {}
    for key, side in (("near", -fx if front else fx), ("far", fx if front else -fx)):
        ww = w if key == "near" else .65 * w
        edge = []
        for y in range(int(top + .30 * H), int(top + .55 * H)):
            r = np.where(a[y])[0]
            if len(r):
                edge.append(r.min() if side < 0 else r.max())
        e = float(np.median(edge)) if edge else float(np.where(a.any(axis=0))[0][0 if side < 0 else -1])
        row = np.where(a[int(s_y + .06 * H)])[0]
        es = (row.min() if side < 0 else row.max()) if len(row) else e
        shift = ww / 2 if side < 0 else -ww / 2
        out[key] = {"s": [es + shift, s_y], "h": [e + shift, h_y], "w": ww, "side": side}
    return out


def arms_of(cell, dname, over, prm=PARAMS):
    """auto_arms merged with the per-view overrides of reach.json. `null` (False here) = no such arm; in profile the far
    arm is derived from the near one unless it is null or gives its own root `s`."""
    g = auto_arms(cell, dname, prm)
    for key, v in over.items():
        if v is None:
            g[key] = False
        else:
            g[key] = {**(g.get(key) or {"side": 0 if dname in ("E", "W") else (-1 if key == "near" else 1)}), **v}
    return g


# ---------------------------------------------------------------- small image helpers

def grow(mask, steps):
    """4-neighbour dilation, `steps` times."""
    m = mask.copy()
    for _ in range(steps):
        n = m.copy()
        n[1:] |= m[:-1]; n[:-1] |= m[1:]; n[:, 1:] |= m[:, :-1]; n[:, :-1] |= m[:, 1:]
        m = n
    return m


def capsule(shape, s, h, w):
    """Boolean mask of the points within w/2 of the segment s-h."""
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    dx, dy = h[0] - s[0], h[1] - s[1]
    t = np.clip(((xx - s[0]) * dx + (yy - s[1]) * dy) / max(dx * dx + dy * dy, 1e-6), 0, 1)
    return (xx - (s[0] + t * dx)) ** 2 + (yy - (s[1] + t * dy)) ** 2 <= (w / 2) ** 2


def path_of(arm):
    """Points of the hanging arm: shoulder, elbow (optional), hand."""
    return [arm["s"]] + ([arm["e"]] if arm.get("e") else []) + [arm["h"]]


def path_mask(shape, pts, w):
    m = capsule(shape, pts[0], pts[1], w)
    for a, b in zip(pts[1:], pts[2:]):
        m |= capsule(shape, a, b, w)
    return m


def disc(shape, c, r):
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
    return (xx - c[0]) ** 2 + (yy - c[1]) ** 2 <= r * r


def min_dist(px, ref):
    """Distance of each colour of `px` (n, 3) to the nearest colour of `ref` (m, 3)."""
    if not len(ref):
        return np.full(len(px), 1e9)
    ref = np.unique(ref, axis=0).astype(np.int32)
    out = np.empty(len(px))
    for i in range(0, len(px), 256):
        d = ((px[i:i + 256].astype(np.int32)[:, None, :] - ref[None, :, :]) ** 2).sum(-1)
        out[i:i + 256] = np.sqrt(d.min(1))
    return out


def over(dst, src):
    """alpha-composite src over dst (float RGBA, alpha 0..255)"""
    a, b = src[..., 3:4] / 255.0, dst[..., 3:4] / 255.0
    oa = a + b * (1 - a)
    rgb = (src[..., :3] * a + dst[..., :3] * b * (1 - a)) / np.maximum(oa, 1e-6)
    return np.dstack([rgb, oa * 255])


def sample(src, mx, my):
    """Bilinear lookup in premultiplied RGBA at float pixel coordinates."""
    h, w = src.shape[:2]
    pm = src.astype(np.float32)
    pm[..., :3] *= pm[..., 3:4] / 255.0
    x0, y0 = np.floor(mx).astype(int), np.floor(my).astype(int)
    fx, fy = mx - x0, my - y0
    out = np.zeros(mx.shape + (4,), np.float32)
    for dy in (0, 1):
        for dx in (0, 1):
            xi, yi = x0 + dx, y0 + dy
            ok = (xi >= 0) & (xi < w) & (yi >= 0) & (yi < h)
            v = np.zeros(mx.shape + (4,), np.float32)
            v[ok] = pm[yi[ok], xi[ok]]
            out += v * ((fx if dx else 1 - fx) * (fy if dy else 1 - fy))[..., None]
    a = out[..., 3:4]
    rgb = np.where(a > 0, out[..., :3] / np.maximum(a / 255.0, 1e-4), 0)
    return np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 255)])


def place_arm(shape, tex, pts, s_new, direction, factor, width, blend=3.0):
    """The arm texture (a path of 2 or 3 points: shoulder, elbow, hand) as a straight arm rooted at s_new, pointing along
    `direction`, its length x factor. A bent arm is unbent: each segment is mapped on its own, within `width` of its
    axis, and the two overlap by `blend` px at the elbow so the joint has no gap."""
    P = [np.array(p, float) for p in pts]
    segs, t0 = [], 0.0
    for a, b in zip(P, P[1:]):
        d = b - a
        length = max(np.hypot(*d), 1e-6)
        u0 = d / length
        segs.append((a, u0, np.array([-u0[1], u0[0]]), t0, length))
        t0 += length
    u = np.array(direction, float)
    v = np.array([-u[1], u[0]])
    yy, xx = np.mgrid[0:shape[0], 0:shape[1]].astype(np.float32)
    dx, dy = xx + .5 - s_new[0], yy + .5 - s_new[1]
    t, q = (dx * u[0] + dy * u[1]) / factor, dx * v[0] + dy * v[1]
    out = np.zeros(shape + (4,), np.float32)
    for i, (a, u0, v0, start, length) in enumerate(segs):
        use = (t >= (-1e9 if i == 0 else start - blend)) & (t < (1e9 if i == len(segs) - 1 else start + length + blend))
        if len(segs) > 1:
            use &= np.abs(q) <= .6 * width + 1
        lay = sample(tex, a[0] + (t - start) * u0[0] + q * v0[0] - .5, a[1] + (t - start) * u0[1] + q * v0[1] - .5)
        lay[~use] = 0
        out = over(out, lay)
    return out


# ---------------------------------------------------------------- lifting the hanging arm off the body

def edge_strength(cell, y, xa, xb):
    """Colour step between two pixels of a row: 1 = opaque against transparent, small = the same material."""
    w = cell.shape[1]
    if not (0 <= xa < w and 0 <= xb < w):
        return 1.0
    pa, pb = cell[y, xa], cell[y, xb]
    oa, ob = pa[3] > 0, pb[3] > 0
    if not oa and not ob:
        return 1.2
    if oa != ob:
        return 1.0
    d = np.abs(pa[:3].astype(int) - pb[:3].astype(int)).sum() / (3 * 255)
    return min(1.0, d * 3) + (min(pa[:3].astype(int).sum(), pb[:3].astype(int).sum()) < 150) * .15


def seam(cell, ys, guess, side, m=3, beta=.04, lam=.12):
    """Boundary between arm and torso near `guess` (smooth from row to row). side -1: arm is x <= b; +1: arm is x >= b."""
    K, n = 2 * m + 1, len(ys)
    score, back = np.full((n, K), -1e9), np.zeros((n, K), int)
    for i, (y, g) in enumerate(zip(ys, guess)):
        for k in range(K):
            b = int(round(g)) + k - m
            e = edge_strength(cell, y, b, b + 1) if side < 0 else edge_strength(cell, y, b - 1, b)
            v = e - beta * abs(k - m)
            if i == 0:
                score[i, k] = v
                continue
            best, arg = -1e9, k
            for dk in (-1, 0, 1):
                kk = k + dk
                if 0 <= kk < K and score[i - 1, kk] - lam * abs(dk) > best:
                    best, arg = score[i - 1, kk] - lam * abs(dk), kk
            score[i, k], back[i, k] = best + v, arg
    k, out = int(np.argmax(score[-1])), np.zeros(n, int)
    for i in range(n - 1, -1, -1):
        out[i] = int(round(guess[i])) + k - m
        k = back[i, k]
    return out


def flank_cut(cell, arm, H):
    """The outer side of the seam along the inner edge of an arm hanging at the flank (diagonal views)."""
    op = cell[..., 3] > 0
    pts, w, side = path_of(arm), arm["w"], arm["side"]
    py = [p[1] for p in pts]
    if arm.get("cut") is False or any(b <= a for a, b in zip(py, py[1:])):      # an arm that doubles back has no flank seam
        return np.zeros(op.shape, bool)
    ys = np.arange(int(round(py[0])), min(int(round(py[-1] + w / 2 + .015 * H)) + 1, cell.shape[0]))
    guess = np.interp(ys, py, [p[0] for p in pts]) - side * w / 2
    b = seam(cell, ys, guess, side)
    mask = np.zeros(op.shape, bool)
    for y, bx in zip(ys, b):
        if side < 0:
            mask[y, :max(0, bx + 1)] = True
        else:
            mask[y, max(0, bx):] = True
    return mask & op


def light(px):
    """Reference colours without the outline-like darks: a dark glove beside a dark seam is still a glove, not the trousers."""
    lum = px @ np.array([.299, .587, .114])
    keep = lum >= .55 * np.median(lum)
    return px[keep] if keep.sum() >= 4 else px


def arm_pixels(cell, arm, hand=True, wide=1.35, legs_tol=24, torso_tol=14, arm_tol=40):
    """The hanging arm: everything on its line (a capsule of width w), the pixels beside it that look more like the arm than
    like the torso, and around the hand the pixels that look like the hand and are clearly neither legs nor torso. One piece,
    touching the line."""
    op = cell[..., 3] > 0
    shape = op.shape
    pts, w = path_of(arm), arm["w"]
    h = pts[-1]
    ax = np.array(h, float) - np.array(pts[-2], float)
    u = ax / max(np.hypot(*ax), 1e-6)
    inside = path_mask(shape, pts, w) & op
    upper = path_mask(shape, pts, w * arm.get("wide", wide)) & op & ~inside
    tip = (h[0] + u[0] * w * .8, h[1] + u[1] * w * .8)       # the hand zone reaches a little past the hand point: the fingertips
    hz = capsule(shape, h, tip, 2 * w * arm.get("hand", 1)) & op & ~inside if hand else upper & False
    rows = np.zeros(shape, bool)
    rows[max(0, int(min(p[1] for p in pts))):min(shape[0], int(max(p[1] for p in pts)))] = True
    zone = inside | upper | hz
    torso = op & ~grow(zone, 1) & rows
    legs_rows = np.zeros(shape, bool)
    legs_rows[max(0, int(h[1] + w * .9)):min(shape[0], int(h[1] + w * 2.4))] = True
    legs = op & ~grow(zone, 1) & legs_rows
    m = inside.copy()
    if upper.any():
        zy, zx = np.where(upper)
        px = cell[zy, zx, :3]
        ok = min_dist(px, cell[inside][:, :3]) + 6 < min_dist(px, cell[torso][:, :3])
        m[zy[ok], zx[ok]] = True
    if hz.any():
        zy, zx = np.where(hz)
        px = cell[zy, zx, :3]
        near = torso & disc(shape, h, w * 2.5)                  # the torso colours next to the hand (a pale shirt far away is no reason to keep a pale hand)
        da, dl = min_dist(px, cell[inside][:, :3]), min_dist(px, light(cell[legs][:, :3]))
        dt = min_dist(px, light(cell[near if near.any() else torso][:, :3]))
        ok = (da + 6 < np.minimum(dl, dt)) | ((dl > legs_tol) & (dt > torso_tol) & (da < arm_tol))
        m[zy[ok], zx[ok]] = True
    labels, _ = _label(m)
    keep = np.zeros(shape, bool)
    for lab in np.unique(labels[inside]):
        if lab:
            keep |= labels == lab
    return keep


def enclosed(remaining, removed, reach):
    """Removed pixels with figure on both sides in their row within `reach` px: an arm in front of the body, not at its edge."""
    idx = np.arange(removed.shape[1])[None, :]
    left = np.maximum.accumulate(np.where(remaining, idx, -10 ** 6), axis=1)
    right = np.minimum.accumulate(np.where(remaining, idx, 10 ** 6)[:, ::-1], axis=1)[:, ::-1]
    return removed & (idx - left <= reach) & (right - idx <= reach)


def drop_specks(op_after, removed, small=.02, neck=2):
    """Loose bits the cut left behind: small pieces of the figure that touch the cut, also those held by a thin neck
    (the lump of a fingertip joined to the coat by its outline only)."""
    core = ~grow(~op_after, neck)                       # erosion: a neck of up to 2 x neck px disappears
    labels, sizes = _label(core)
    if len(sizes) <= 2:
        return op_after
    main = int(np.argmax(sizes[1:])) + 1
    near_cut, total = grow(removed, neck + 2), sum(sizes[1:])
    loose = np.zeros(op_after.shape, bool)
    for lab in range(1, len(sizes)):
        if lab != main and sizes[lab] < small * total and ((labels == lab) & near_cut).any():
            loose |= labels == lab
    if not loose.any():
        return op_after
    rest, _ = _label(op_after & ~grow(labels == main, neck + 1))    # what is left once the main body has taken back its own
    gone = np.isin(rest, np.unique(rest[loose & (rest > 0)]))
    return op_after & ~(gone & (rest > 0))


def drop_slivers(op_after, removed, steps=2):
    """Next to the cut, strips thinner than `steps` px go (an opening, only there)."""
    er = op_after.copy()
    for _ in range(steps):
        n = er.copy()
        n[1:] &= er[:-1]; n[:-1] &= er[1:]; n[:, 1:] &= er[:, :-1]; n[:, :-1] &= er[:, 1:]
        er = n
    opened = grow(er, steps)
    return np.where(grow(removed, steps + 1), op_after & opened, op_after)


def expected_extent(cell, band):
    """Per row, left and right edge of the figure without the arm (where the arm made the edge: from the rows around)."""
    op = cell[..., 3] > 0
    rest = op & ~band
    h = op.shape[0]
    L, R = np.full(h, -1.0), np.full(h, -1.0)
    okL, okR = np.zeros(h, bool), np.zeros(h, bool)
    for y in range(h):
        xs, rx = np.where(op[y])[0], np.where(rest[y])[0]
        if len(xs) and len(rx):
            L[y], R[y] = rx.min(), rx.max()
            okL[y], okR[y] = not band[y, xs.min()], not band[y, xs.max()]
    for arr, ok in ((L, okL), (R, okR)):
        good = np.where(ok)[0]
        for y in range(h):
            if ok[y] or arr[y] < 0 or not len(good):
                continue
            above, below = good[good < y], good[good > y]
            if len(above) and len(below):
                a, b = above.max(), below.min()
                arr[y] = arr[a] + (arr[b] - arr[a]) * (y - a) / (b - a)
            else:
                arr[y] = arr[above.max()] if len(above) else arr[below.min()]
    return L, R


def fill_vertical(cell, out, pending, donors, reach=16):
    """What the sides could not paint (an arm that covered the whole width, a hand over the hips): per column a blend between
    the nearest figure pixels above and below, ignoring outline-like darks."""
    op = cell[..., 3] > 0
    lum = cell[..., :3].astype(np.float32) @ np.array([.299, .587, .114])
    donors = donors & (lum >= .55 * np.median(lum[op]))
    for x in np.unique(np.where(pending)[1]):
        col = np.where(donors[:, x])[0]
        for y in np.where(pending[:, x])[0]:
            up, down = col[(col < y) & (col >= y - reach)], col[(col > y) & (col <= y + reach)]
            if len(up) and len(down):
                a, b = up.max(), down.min()
                t = (y - a) / (b - a)
                out[y, x, :3], out[y, x, 3] = cell[a, x, :3] * (1 - t) + cell[b, x, :3] * t, 255
            elif len(up) or len(down):
                src = up.max() if len(up) else down.min()
                out[y, x, :3], out[y, x, 3] = cell[src, x, :3], 255


def smooth_rows(colours, reach=2):
    """Running median of per-row colours (None = no colour) over `reach` rows each way: no stripes from one row to the next."""
    out = list(colours)
    for y, c in enumerate(colours):
        if c is None:
            continue
        near = [colours[yy] for yy in range(max(0, y - reach), min(len(colours), y + reach + 1)) if colours[yy] is not None]
        out[y] = np.median(np.array(near), axis=0)
    return out


def fill_flank(cell, band, skip=None, side=7, gap=2, win=1):
    """Paint the flank back where the arm hung (profile views): per row a blend from the median colour of the torso just
    left of the band to the one just right of it, ignoring the outline and the silhouette fringe. Both colours are smoothed
    over a few rows, so the fill has no stripes."""
    op = cell[..., 3] > 0
    h, w = band.shape
    EL, ER = expected_extent(cell, band)
    donors = op & ~grow(band, gap) & ~grow(~op, 2) & (~skip if skip is not None else True)
    out = cell.astype(np.float32).copy()
    pending = np.zeros(band.shape, bool)

    def pool(y, x0, x1):
        px = []
        for yy in range(max(0, y - win), min(h, y + win + 1)):
            cols = np.arange(max(0, x0), min(w, x1 + 1))
            px.append(cell[yy, cols[donors[yy, cols]], :3])
        px = np.concatenate(px) if px else np.zeros((0, 3), np.uint8)
        if len(px) > 3:                                         # drop outline-dark pixels
            lm = .299 * px[:, 0] + .587 * px[:, 1] + .114 * px[:, 2]
            keep = lm > np.percentile(lm, 25) * .75
            px = px[keep] if keep.sum() >= 2 else px
        return np.median(px, axis=0) if len(px) else None

    spans, left, right = {}, [None] * h, [None] * h
    for y in range(h):
        xs = np.where(band[y])[0]
        if not len(xs):
            continue
        inside = (xs >= EL[y] - .5) & (xs <= ER[y] + .5)
        out[y, xs[~inside]] = 0
        xs = xs[inside]
        if not len(xs):
            continue
        bl, br = xs.min(), xs.max()
        left[y], right[y] = pool(y, bl - gap - side, bl - gap - 1), pool(y, br + gap + 1, br + gap + side)
        if left[y] is None and right[y] is None:
            out[y, xs] = 0
            pending[y, xs] = True
            continue
        left[y], right[y] = (right[y] if left[y] is None else left[y]), (left[y] if right[y] is None else right[y])
        spans[y] = (xs, bl, br)
    left, right = smooth_rows(left), smooth_rows(right)
    for y, (xs, bl, br) in spans.items():
        for x in xs:
            t = (x - bl) / max(br - bl, 1)
            out[y, x, :3], out[y, x, 3] = left[y] * (1 - t) + right[y] * t, 255
    if pending.any():
        fill_vertical(cell, out, pending, donors)
    return out


# ---------------------------------------------------------------- one view at HD

def kinds_of(arms_cfg, dname, g):
    """Kind (full | upper | none) of the near and the far arm. Facing the camera the right arm is on the screen's left, facing
    away on its right; in profile the near arm is the right one facing east and the left one facing west."""
    front = dname in FRONT
    if dname in ("E", "W"):
        east = FACING_X[dname] > 0
        return {"near": arms_cfg["right" if east else "left"], "far": arms_cfg["left" if east else "right"]}
    screen = {-1: arms_cfg["right" if front else "left"], 1: arms_cfg["left" if front else "right"]}
    return {key: screen[g[key]["side"]] for key in ("near", "far") if g.get(key)}


def mirrored_arm(cell, arm):
    """(texture, arm) of a hanging arm turned around (x -> width - x), to stand in for the missing near arm of the opposite profile."""
    m = arm_pixels(cell, arm)
    tex = cell.copy()
    tex[~(m & path_mask(cell.shape[:2], path_of(arm), arm["w"] + 2))] = 0
    width = cell.shape[1]
    flip = {k: [width - arm[k][0], arm[k][1]] for k in ("s", "e", "h") if arm.get(k)}
    return tex[:, ::-1].copy(), {**arm, **flip}


def reach_hd(cell, dname, g, arms_cfg, prm, donor=None):
    """cell: RGBA uint8 HD idle cell (padded sideways), g: arm geometry in the same coordinates. `donor`: (texture, arm) of the
    opposite profile's near arm, mirrored, for a profile view whose own near arm is the missing one. -> (float RGBA, changed mask)"""
    op = cell[..., 3] > 0
    shape = op.shape
    _, _, H = figure_box(cell)
    kind = kinds_of(arms_cfg, dname, g)
    profile = dname in ("E", "W")
    direction, factor = facing(dname, prm["droop"], prm["elev"])
    drop = prm["drop"] * H
    arms = {}
    for key in ("near", "far"):
        arm = g.get(key)
        if not arm or (profile and key == "far"):
            continue
        k = kind[key]
        if k == "none":
            continue
        arm = dict(arm)
        if k == "upper":                                    # a stump: only the upper half is there
            arm["h"], arm["e"] = [arm["s"][0] + .5 * (arm["h"][0] - arm["s"][0]), arm["s"][1] + .5 * (arm["h"][1] - arm["s"][1])], None
        arms[key] = (arm, k)
    if dname in BACK and kind.get("near") == "none":      # from behind, the far arm of a figure without the near one only peeks out as a stub
        arms.pop("far", None)
    removed, masks = np.zeros(shape, bool), {}
    if profile:
        if "near" in arms:
            masks["near"] = arm_pixels(cell, arms["near"][0], hand=arms["near"][1] != "upper")
            removed = masks["near"]
        body = fill_flank(cell, removed, win=1 + int(arms["near"][0]["w"] / 16)) if removed.any() else cell.astype(np.float32)
        keep = drop_specks(body[..., 3] > 0, removed)
        body[~keep] = 0
    else:
        for key, (arm, k) in arms.items():
            masks[key] = flank_cut(cell, arm, H) | arm_pixels(cell, arm, hand=k != "upper")
            removed |= masks[key]
        holes = enclosed(op & ~removed, removed, int(.2 * H))
        keep = drop_slivers(drop_specks(op & ~removed | holes, removed), removed)
        body = fill_flank(cell, holes, skip=removed, win=1 + int(max(a["w"] for a, _ in arms.values()) / 16)) if holes.any() else cell.astype(np.float32).copy()
        body[~keep] = 0
        removed = op & ~keep
    layers, roots, texs, widths = {}, {}, {}, {}
    for key, (arm, k) in arms.items():
        m = masks.get(key)
        if m is None or not m.any():
            continue
        texs[key] = cell.copy()
        texs[key][~(m & (path_mask(shape, path_of(arm), arm["w"] + 2) | (not profile)))] = 0
        roots[key], widths[key] = (arm["s"][0], arm["s"][1] + drop), arm["w"]
        layers[key] = place_arm(shape, texs[key], path_of(arm), roots[key], direction, factor, arm["w"], .3 * arm["w"])
    src = (texs["near"], arms["near"][0]) if "near" in layers else donor
    if profile and src and g.get("far") is not False and kind["far"] != "none":
        tex, arm = src                                      # the far arm: a darker copy, further back and higher
        fx, own = FACING_X[dname], (g.get("far") or {}).get("s")
        base = roots["near"] if "near" in roots else (arm["s"][0], arm["s"][1] + drop)
        roots["far"] = (own[0], own[1] + drop) if own else (base[0] - fx * prm["far_off"][0] * H, base[1] - prm["far_off"][1] * H)
        widths["far"] = arm["w"]
        layers["far"] = place_arm(shape, tex, path_of(arm), roots["far"], direction, factor, arm["w"], .3 * arm["w"])
    if "far" in layers:
        layers["far"][..., :3] *= prm["far_dark"]
    zero = np.zeros(shape + (4,), np.float32)
    if dname in FRONT or profile:
        order = [("far", layers.get("far", zero)), ("body", body), ("near", layers.get("near", zero))]
    else:
        order = [("far", layers.get("far", zero)), ("near", layers.get("near", zero)), ("body", body)]
    out, top = np.zeros(shape + (4,), np.float32), np.full(shape, -1)
    for i, (_, lay) in enumerate(order):
        out = over(out, lay)
        top[lay[..., 3] >= 128] = i
    if prm["contour"]:
        yy, xx = np.mgrid[0:shape[0], 0:shape[1]]
        dark = np.zeros(shape, bool)
        for i, (name, _) in enumerate(order):
            edge = (top == i) & grow((top >= 0) & (top < i), prm["contour"])
            if name in roots:                               # the arm grows out of the shoulder: no line at its root
                edge &= (xx - roots[name][0]) ** 2 + (yy - roots[name][1]) ** 2 > (widths[name] * .75) ** 2
            dark |= edge
        out[dark, :3] *= prm["contour_dark"]
    changed = removed.copy()
    for lay in layers.values():
        changed |= lay[..., 3] > 8
    if prm["contour"]:
        changed |= grow(changed, prm["contour"] + 1)
    return out, changed


# ---------------------------------------------------------------- tiers

def snap(a, colours):
    """Repaint every pixel of `a` in the nearest colour of `colours` (n, 3)."""
    flat = a[..., :3].reshape(-1, 3).astype(np.int32)
    out = np.empty(len(flat), int)
    for i in range(0, len(flat), 4096):
        out[i:i + 4096] = ((flat[i:i + 4096, None, :] - colours[None, :, :]) ** 2).sum(-1).argmin(1)
    a[..., :3] = colours[out].reshape(a.shape[:2] + (3,))
    return a


def window(arr, k, ox, oy, shape):
    """arr (HD) cut to the block grid of a tier: tier pixel (x, y) covers HD pixels (ox + x k .. ox + x k + k - 1, ...)."""
    h, w = shape
    big = np.zeros((h * k, w * k) + arr.shape[2:], arr.dtype)
    y0, x0, y1, x1 = max(0, oy), max(0, ox), min(arr.shape[0], oy + h * k), min(arr.shape[1], ox + w * k)
    big[y0 - oy:y1 - oy, x0 - ox:x1 - ox] = arr[y0:y1, x0:x1]
    return big


def down(hd, k, ox, oy, shape):
    """Area average (premultiplied) of HD RGBA down to a tier grid."""
    pm = hd.astype(np.float32).copy()
    pm[..., :3] *= pm[..., 3:4] / 255.0
    h, w = shape
    blk = window(pm, k, ox, oy, shape).reshape(h, k, w, k, 4).mean(axis=(1, 3))
    a = blk[..., 3:4]
    return np.dstack([np.clip(np.where(a > 0, blk[..., :3] / np.maximum(a / 255.0, 1e-4), 0), 0, 255), a])


def calibrate(hd_cells, tier_cells, k):
    """Integer HD offset (ox, oy) at which the downscaled HD idle cells best match the tier's own idle cells."""
    th, tw = tier_cells[0].shape[:2]
    best = None
    for oy in range(-k - 1, k + 2):
        for ox in range(-k - 1, k + 2):
            score = sum(((down(h, k, ox, oy, (th, tw))[..., 3] >= 128) == (t[..., 3] > 0)).sum() for h, t in zip(hd_cells, tier_cells))
            if best is None or score > best[0]:
                best = (score, ox, oy)
    return best[1], best[2]


def split(path, entry):
    a = np.array(Image.open(path).convert("RGBA"))
    cw = entry["cell"][0]
    return [a[:, d * cw:(d + 1) * cw] for d in range(8)]


def build_character(out_dir, ch, rig, cfg):
    cid = ch["id"]
    tiers = ch["tiers"]
    if any(t.get("outline") for t in tiers.values()):
        raise SystemExit(cid + ": the atlases already have their outline (readable). Re-run sheets first, then reach, then readable.")
    own = cfg.get("characters", {}).get(cid, {})
    prm = {**PARAMS, **cfg.get("default", {}).get("params", {}), **own.get("params", {})}
    # Arms: only the characters that really miss one keep it missing (the walk rig also turns arms off for big bellies).
    arms_cfg = rig_for(rig, cid)["arms"] if cid.startswith("missing_") else {"left": "full", "right": "full"}
    hd_cells = split(os.path.join(out_dir, tiers["hd"]["file"]), tiers["hd"])
    hcw, hch = tiers["hd"]["cell"]
    pad_hd = 4 * round(.32 * hch / 4)                    # a multiple of 4: whole pixels at every tier
    cells = []
    for d in range(8):
        cell = np.zeros((hch, hcw + 2 * pad_hd, 4), np.uint8)
        cell[:, pad_hd:pad_hd + hcw] = hd_cells[d]
        cells.append(cell)

    def geometry(d):                                     # the arms of a view, in the padded cell
        g = arms_of(hd_cells[d], DIRS[d], own.get(DIRS[d]) or {}, prm)
        for arm in g.values():
            if arm:
                for pt in ("s", "e", "h"):
                    if arm.get(pt):
                        arm[pt] = [arm[pt][0] + pad_hd, arm[pt][1]]
        return g

    results = []
    for d, dname in enumerate(DIRS):
        idle = own.get("idle")                           # views that keep the idle pose (arms already out in front)
        if dname in ("N", "S") or idle is True or (idle and dname in idle):   # straight on, reaching does not read: the game uses a diagonal
            results.append((cells[d].astype(np.float32), np.zeros(cells[d].shape[:2], bool)))
            continue
        g, donor = geometry(d), None
        if dname in ("E", "W") and g.get("near") and kinds_of(arms_cfg, dname, g)["near"] == "none":
            opp = "W" if dname == "E" else "E"                           # the near arm is the missing one: lend the other profile's
            og = geometry(DIRS.index(opp))
            if og.get("near") and kinds_of(arms_cfg, opp, og)["near"] == "full":
                donor = mirrored_arm(cells[DIRS.index(opp)], og["near"])
        results.append(reach_hd(cells[d], dname, g, arms_cfg, prm, donor))
    reach = {}
    for name, k in (("game", 2), ("mini", 4)):
        t = tiers.get(name)
        if not t:
            continue
        idle = split(os.path.join(out_dir, t["file"]), t)
        atlas = np.concatenate(idle, axis=1)
        colours = np.unique(atlas[..., :3][atlas[..., 3] > 0].reshape(-1, 3), axis=0).astype(np.int32)
        ox, oy = calibrate(hd_cells, idle, k)
        pad, (tcw, tch) = pad_hd // k, t["cell"]
        cells = []
        for d, (res, changed) in enumerate(results):
            base = np.zeros((tch, tcw + 2 * pad, 4), np.uint8)
            base[:, pad:pad + tcw] = idle[d]
            if changed.any():
                new = down(res, k, ox, oy, base.shape[:2])
                new[..., 3] = np.where(new[..., 3] >= 128, 255, 0)
                new = snap(new.astype(np.uint8), colours)
                new[..., :3][new[..., 3] == 0] = 0
                hit = window(changed, k, ox, oy, base.shape[:2]).reshape(tch, k, tcw + 2 * pad, k).any(axis=(1, 3))
                base[hit] = new[hit]
            cells.append(base)
        file = f"{cid}_reach_{name}.png"
        Image.fromarray(np.concatenate(cells, axis=1), "RGBA").save(os.path.join(out_dir, file))
        reach[name] = {"file": file, "cell": [tcw + 2 * pad, tch], "anchor": [t["anchor"][0] + pad, t["anchor"][1]]}
    ch["reach"] = reach


def build(out_dir, only=None):
    path = os.path.join(out_dir, "index.json")
    index = json.load(open(path))
    rig, cfg = load_rig(), load_cfg()
    for ch in index["characters"]:
        if ch.get("category") not in ("infected", "boss") or ch["id"] in SKIP or (only and ch["id"] not in only):
            continue
        build_character(out_dir, ch, rig, cfg)
        print(ch["id"].ljust(22), ch["reach"]["game"]["cell"], ch["reach"].get("mini", {}).get("cell"))
    json.dump(index, open(path, "w"), indent=1)
