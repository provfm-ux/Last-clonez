"""Item icons: 16 x 16 pixel art for every item of game/data.js, drawn from short recipes.

A recipe paints materials (shapes or a character grid), then every icon gets the same finish: each material is shaded
(light where its top or left edge is, dark where its bottom or right edge is), detail pixels go on top, and a dark
outline one pixel wide goes around (art style B, like the characters). Writes `items.png` (cells of 16 x 16, COLS per
row) and `items.json` {"cell": 16, "cols": COLS, "icons": {id: index}} next to it. The game shows each icon at 2x in a
slot tinted by the item's group (style.css `.item-icon`).
"""
import json
import math
import os

import numpy as np
from PIL import Image, ImageDraw

from .readable import OUTLINE

S = 16
COLS = 12
LIGHT, DARK = (255, 246, 222), (24, 18, 16)


def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


class Icon:
    """Materials on a 16 x 16 grid. m() registers a colour and returns its id; shapes fill ids; px() adds details."""

    def __init__(self):
        self.mat = np.zeros((S, S), int)
        self.cols, self.flat, self.detail = [None], [True], {}

    def m(self, col, flat=False):
        self.cols.append(hexc(col) if isinstance(col, str) else tuple(col))
        self.flat.append(flat)
        return len(self.cols) - 1

    def rect(self, x0, y0, x1, y1, k):
        self.mat[max(0, y0):y1 + 1, max(0, x0):x1 + 1] = k

    def ell(self, cx, cy, rx, ry, k):
        """Filled ellipse; centre and radii in pixel units (cx 8 = between columns 7 and 8)."""
        ys, xs = np.mgrid[0:S, 0:S]
        self.mat[((xs + .5 - cx) / rx) ** 2 + ((ys + .5 - cy) / ry) ** 2 <= 1] = k

    def poly(self, pts, k):
        img = Image.new("L", (S, S), 0)
        ImageDraw.Draw(img).polygon([tuple(p) for p in pts], fill=1, outline=1)
        self.mat[np.array(img) > 0] = k

    def line(self, x0, y0, x1, y1, k, w=1):
        img = Image.new("L", (S, S), 0)
        ImageDraw.Draw(img).line([(x0, y0), (x1, y1)], fill=1, width=w)
        self.mat[np.array(img) > 0] = k

    def grid(self, rows, key, x=0, y=0):
        """rows: strings, one char per pixel; key: char -> material id ('.' and ' ' leave the pixel)."""
        for dy, row in enumerate(rows):
            for dx, ch in enumerate(row):
                if ch in key:
                    self.mat[y + dy, x + dx] = key[ch]

    def px(self, x, y, col):
        self.detail[(x, y)] = hexc(col) if isinstance(col, str) else col

    def pxs(self, pts, col):
        for x, y in pts:
            self.px(x, y, col)

    def stamp(self, rows, x, y, cols):
        """Detail pixels from a char grid: cols maps char -> colour."""
        for dy, row in enumerate(rows):
            for dx, ch in enumerate(row):
                if ch in cols:
                    self.px(x + dx, y + dy, cols[ch])

    def clear(self, pts):
        for x, y in pts:
            self.mat[y, x] = 0

    def render(self):
        M, img = self.mat.copy(), np.zeros((S, S, 4), np.uint8)
        filled = M > 0
        alone = filled.copy()                             # stray single pixels of thin lines would get a ring of outline
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dy or dx:
                    alone &= ~np.roll(filled, (dy, dx), (0, 1))
        M[alone] = 0
        for y in range(S):
            for x in range(S):
                k = M[y, x]
                if not k:
                    continue
                base = self.cols[k]
                up = y == 0 or M[y - 1, x] != k
                left = x == 0 or M[y, x - 1] != k
                down = y == S - 1 or M[y + 1, x] != k
                right = x == S - 1 or M[y, x + 1] != k
                col = base
                if not self.flat[k]:
                    if (up or left) and not (down or right):
                        col = mix(base, LIGHT, .3)
                    elif (down or right) and not (up or left):
                        col = mix(base, DARK, .35)
                img[y, x] = (*col, 255)
        for (x, y), col in self.detail.items():
            if 0 <= x < S and 0 <= y < S:
                img[y, x] = (*col, 255)
        op = img[..., 3] > 0
        ring = np.zeros_like(op)
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ring |= np.roll(op, (dy, dx), (0, 1))
        img[ring & ~op] = (*OUTLINE, 255)
        return img


# ---------------------------------------------------------------- shared shapes
STEEL, STEEL_D, STEEL_L = "#8d9696", "#59625f", "#bcc4c0"
WOOD, WOOD_L, WOOD_D = "#8a5d3b", "#b48a5a", "#5e3d27"
GOLD, BRASS, PAPER, CREAM = "#d6ad45", "#c39a48", "#d8d0b8", "#e6dcc0"
GLASS = "#a9c6c6"


def bowl(i, food, bits=(), rim="#a8a08c", body="#7f6a55"):
    """A bowl seen from the front-top: food surface with bits (x, y, colour)."""
    i.ell(8, 7.5, 6.5, 2.6, i.m(rim))
    i.ell(8, 7.5, 5.5, 1.8, i.m(food))
    b = i.m(body)
    i.poly([(1.6, 8), (14.4, 8), (12.5, 12.5), (3.5, 12.5)], b)
    i.rect(5, 13, 10, 13, b)
    for x, y, col in bits:
        i.px(x, y, col)
    i.pxs([(4, 10), (5, 11)], mix(hexc(body), LIGHT, .45))


def steam(i):
    i.pxs([(6, 1), (7, 2), (6, 3), (9, 2), (10, 3), (9, 4)], "#d8d6cc")


def can(i, label, mark=None, top="#aeb6b2"):
    t = i.m(top)
    i.ell(8, 3.5, 5.5, 1.6, t)
    i.rect(3, 4, 12, 13, i.m(label))
    i.rect(3, 4, 12, 4, i.m("#868e8b"))
    i.rect(3, 13, 12, 13, i.m("#868e8b"))
    i.ell(8, 3.5, 4, 0.9, i.m("#7d8582", flat=True))
    if mark:
        mark(i)


def bottle(i, glass=GLASS, liquid=None, level=6, cap="#6d5a43", label=None, label_rows=(8, 11)):
    g = i.m(glass)
    i.rect(7, 1, 8, 2, i.m(cap))
    i.rect(7, 3, 8, 4, g)
    i.rect(6, 5, 9, 5, g)
    i.rect(5, 6, 10, 14, g)
    if liquid:
        i.rect(5, 15 - level, 10, 14, i.m(liquid))
    if label:
        i.rect(5, label_rows[0], 10, label_rows[1], i.m(label))
    i.pxs([(6, 7), (6, 8)], mix(hexc(glass), LIGHT, .6))


def jar(i, content, lid="#7a5a3a", label=None):
    i.rect(4, 2, 11, 3, i.m(lid))
    g = i.m(GLASS)
    i.rect(4, 4, 11, 4, g)
    i.ell(8, 9.5, 5.2, 5.2, g)
    i.rect(3, 5, 12, 13, g)
    i.rect(4, 6, 11, 13, i.m(content))
    if label:
        i.rect(5, 8, 10, 10, i.m(label))
    i.pxs([(4, 6), (4, 7)], mix(hexc(GLASS), LIGHT, .6))


def sack(i, cloth, label=None, tie="#6b4a2c", spill=None):
    c = i.m(cloth)
    i.poly([(5, 2), (10, 2), (9, 5), (13, 9), (13, 13), (11, 14), (4, 14), (2, 13), (2, 9), (6, 5)], c)
    i.rect(6, 4, 9, 4, i.m(tie))
    if label:
        i.rect(4, 8, 11, 11, i.m(label))
    if spill:
        i.pxs([(13, 14), (14, 13), (12, 14)], spill)


def packet(i, paper, picture):
    i.rect(3, 1, 12, 14, i.m(paper))
    i.rect(3, 1, 12, 2, i.m(mix(hexc(paper), DARK, .25)))
    i.rect(5, 4, 10, 10, i.m("#e8e2cc", flat=True))
    picture(i)
    i.pxs([(5, 12), (6, 12), (7, 12), (9, 12), (10, 12)], "#5a4e40")


def book(i, cover, emblem):
    i.rect(3, 1, 12, 13, i.m(cover))
    i.rect(3, 1, 4, 13, i.m(mix(hexc(cover), DARK, .3)))
    i.rect(5, 14, 12, 14, i.m("#e4dcc4"))
    i.rect(12, 2, 13, 14, i.m("#d9d0b4"))
    i.rect(6, 11, 10, 11, i.m(mix(hexc(cover), LIGHT, .45), flat=True))
    emblem(i)


def fish(i, body, belly, fin, eye="#1c1c1c"):
    b = i.m(body)
    i.ell(7, 8, 5.6, 3.2, b)
    i.poly([(11, 8), (14, 4.5), (14, 11.5)], i.m(fin))
    i.ell(7, 9.3, 4.6, 1.6, i.m(belly))
    i.rect(5, 5, 7, 5, i.m(fin))
    i.px(4, 7, eye)
    i.px(3, 7, "#e8e4d8")


def key(i, metal, tag):
    k = i.m(metal)
    i.ell(5, 5, 3.4, 3.4, k)
    i.clear([(4, 4), (5, 4), (4, 5), (5, 5)])
    i.line(7, 7, 13, 13, k, 2)
    i.rect(10, 12, 11, 13, k)
    i.rect(12, 10, 13, 11, k)
    tag(i)


def weapon(i, art, extra=None):
    """weaponArt of view.js ([x, y, w, h, colour] along the weapon, y across): drawn diagonally, handle at the bottom left,
    as big as fits inside the outline."""
    ca = sa = math.sqrt(.5)
    turn = lambda u, v: (u * ca + v * sa, -u * sa + v * ca)
    quads = [[turn(px_, py_ + .5) for px_, py_ in ((x, y), (x + w, y), (x + w, y + h), (x, y + h))] for x, y, w, h, c in art]
    xs = [p[0] for q in quads for p in q]
    ys = [p[1] for q in quads for p in q]
    scale = min(2.0, 12.6 / max(max(xs) - min(xs), max(ys) - min(ys)))
    cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2
    flat = len({c for *_, c in art}) > 1                    # the art has its own highlights; a one-colour weapon gets shaded
    for q, (*_, col) in zip(quads, art):
        i.poly([(8 + (px_ - cx) * scale - .5, 8 + (py_ - cy) * scale - .5) for px_, py_ in q], i.m(col, flat=flat))
    if extra:
        extra(i)


WOOD_GRIP, LIGHT_WOOD = "#775239", "#b18a5a"
WSTEEL, WLSTEEL, WDSTEEL = "#747f80", "#a6b0ad", "#394446"
WEAPON_ART = {       # the held-weapon art of game/view.js (weaponArt), so the icon matches the weapon in the hand
    "bat": [[1, 0, 4, 2, WOOD_GRIP], [5, -1, 8, 3, WOOD_GRIP], [6, -1, 6, 1, LIGHT_WOOD]],
    "pipe": [[1, -1, 11, 2, WSTEEL], [10, -2, 3, 4, WDSTEEL], [11, -1, 2, 2, WLSTEEL]],
    "flintknife": [[1, 0, 3, 2, WOOD_GRIP], [4, -1, 3, 2, WDSTEEL], [6, -1, 2, 1, WSTEEL]],
    "carvedspear": [[1, 0, 12, 1, LIGHT_WOOD], [11, -1, 3, 3, LIGHT_WOOD], [14, 0, 2, 1, LIGHT_WOOD]],
    "spear": [[1, 0, 12, 1, LIGHT_WOOD], [12, -1, 3, 3, WSTEEL], [15, 0, 1, 1, WLSTEEL]],
    "axe": [[1, 0, 10, 2, WOOD_GRIP], [8, -3, 4, 4, WDSTEEL], [11, -4, 2, 5, WLSTEEL]],
    "leverrifle": [[-3, -1, 5, 3, WOOD_GRIP], [-2, -1, 3, 1, LIGHT_WOOD], [2, -2, 4, 3, WDSTEEL], [3, 1, 2, 2, WDSTEEL],
                   [6, -1, 6, 2, WOOD_GRIP], [6, -2, 11, 1, WDSTEEL], [16, -3, 1, 1, WSTEEL]],
    "shotgun": [[-4, -1, 6, 3, WOOD_GRIP], [2, -2, 8, 2, WDSTEEL], [2, 0, 8, 1, WSTEEL], [9, -1, 3, 2, LIGHT_WOOD], [-2, -1, 2, 1, LIGHT_WOOD]],
    "knife": [[1, 0, 2, 2, WOOD_GRIP], [3, -1, 4, 2, WLSTEEL], [7, -1, 1, 1, WSTEEL]],
    "machete": [[1, 0, 3, 2, WDSTEEL], [4, -2, 7, 3, WSTEEL], [5, -2, 7, 1, WLSTEEL]],
    "shovel": [[1, 0, 9, 2, LIGHT_WOOD], [9, -2, 4, 5, WSTEEL], [12, -1, 2, 3, WLSTEEL]],
    "golfclub": [[1, 0, 3, 2, WDSTEEL], [4, 0, 9, 1, WSTEEL], [12, 0, 3, 3, WLSTEEL]],
    "crowbar": [[1, 0, 11, 2, "#87564a"], [11, -2, 2, 3, "#a56e5b"], [12, -2, 2, 1, WLSTEEL]],
    "foundrymaul": [[1, 0, 11, 2, WOOD_GRIP], [2, 0, 9, 1, LIGHT_WOOD], [10, -3, 5, 7, WDSTEEL], [11, -3, 3, 1, WLSTEEL], [14, -2, 1, 5, WSTEEL]],
    "hatchet": [[1, 0, 8, 2, WOOD_GRIP], [7, -1, 3, 3, WDSTEEL], [9, -3, 3, 6, WSTEEL], [12, -2, 1, 4, WLSTEEL]],
    "wrench": [[1, 0, 8, 2, WDSTEEL], [2, 0, 6, 1, WSTEEL], [8, -2, 3, 5, WSTEEL], [11, -2, 2, 1, WLSTEEL], [11, 2, 2, 1, WLSTEEL]],
    "fryingpan": [[1, 0, 7, 2, WDSTEEL], [7, -2, 7, 6, WDSTEEL], [8, -3, 5, 1, WSTEEL], [8, 4, 5, 1, WSTEEL], [13, -1, 2, 4, WSTEEL], [9, -1, 3, 3, "#4c5553"]],
    "broom": [[1, 0, 11, 1, LIGHT_WOOD], [11, -2, 2, 5, WOOD_GRIP], [13, -3, 3, 7, "#9e7643"], [14, -2, 2, 1, "#d1ae6a"], [14, 1, 2, 1, "#c79b59"]],
    "harpoon": [[1, 0, 15, 1, LIGHT_WOOD], [14, -1, 3, 3, WDSTEEL], [17, -2, 2, 5, WSTEEL], [18, 0, 2, 1, WLSTEEL], [16, -3, 2, 1, WSTEEL], [16, 3, 2, 1, WSTEEL]],
    "torch": [[1, 0, 8, 2, WOOD_GRIP], [8, -1, 3, 3, "#4a3a2b"], [10, -3, 3, 3, "#d6561f"], [11, -4, 2, 3, "#f2a23a"], [12, -3, 1, 1, "#ffe08a"]],
    "rollingpin": [[1, 0, 13, 1, LIGHT_WOOD], [3, -2, 8, 5, WOOD_GRIP], [4, -2, 6, 1, LIGHT_WOOD], [4, 2, 6, 1, "#825132"]],
}

# ---------------------------------------------------------------- recipes
R = {}


def recipe(fn):
    R[fn.__name__.rstrip("_")] = fn
    return fn


def mush(i, cx, cy, cap, stem="#d9cfb0", w=5, spots=None):
    i.rect(cx - 1, cy, cx, cy + 4, i.m(stem))
    i.ell(cx, cy, w, 3, i.m(cap))
    i.rect(cx - w + 2, cy + 1, cx + w - 3, cy + 1, i.m(mix(hexc(cap), DARK, .45), flat=True))
    for x, y in spots or ():
        i.px(x, y, "#e8dfc4")


@recipe
def pantrycap(i):
    i.rect(6, 8, 9, 14, i.m("#d9cfb0"))
    c = i.m("#8a5a36")
    i.ell(8, 7, 7, 4.6, c)
    i.mat[8:, :] = np.where(i.mat[8:, :] == c, 0, i.mat[8:, :])
    i.rect(6, 8, 9, 14, i.m("#d9cfb0"))
    i.rect(3, 8, 12, 8, i.m("#5e3a22", flat=True))
    i.pxs([(5, 4), (9, 3), (11, 5), (7, 6)], "#e8dfc4")


@recipe
def mushroommeal(i):
    i.ell(8, 11, 7, 3, i.m("#a7a9a0"))
    i.ell(8, 11, 5.5, 1.9, i.m("#8d8f88", flat=True))
    for cx, cy in ((5, 8.5), (10, 8), (8, 10.5)):
        i.rect(int(cx) - 1, int(cy), int(cx), int(cy) + 1, i.m("#c2a77e"))
        i.ell(cx, cy, 2.8, 1.9, i.m("#5e3a22"))
    i.pxs([(4, 7), (9, 7)], "#8a6040")


@recipe
def bitterfold(i):
    i.rect(7, 8, 8, 13, i.m("#cfc8b8"))
    c = i.m("#6f5f7d")
    i.poly([(2, 8), (5, 3), (8, 5), (11, 3), (14, 8), (11, 9), (8, 8), (5, 9)], c)
    i.pxs([(5, 5), (11, 5)], "#9a8aa8")
    i.pxs([(6, 8), (9, 8), (10, 8)], "#3e3448")


@recipe
def eyeballchocs(i):
    foil = i.m("#c9a440")
    i.poly([(8, 10), (13, 7), (14, 12), (10, 14)], foil)
    i.pxs([(11, 10), (13, 9)], "#f0d78a")
    w = i.m("#e8e2d4")
    i.ell(6.5, 7.5, 4.6, 4.6, w)
    i.ell(7.5, 7.5, 2.2, 2.2, i.m("#3e7a8a", flat=True))
    i.pxs([(7, 7), (8, 7), (7, 8)], "#16202a")
    i.pxs([(3, 6), (4, 9), (5, 11)], "#b84040")
    i.px(6, 6, "#ffffff")


@recipe
def gummyfingers(i):
    for (x0, y0, x1, y1), col in (((3, 12, 9, 3), "#8fbf5a"), ((7, 13, 13, 5), "#e08a4a")):
        g = i.m(col)
        i.line(x0, y0, x1, y1, g, 3)
        i.pxs([(x1, y1), (x1 - 1, y1 + 1)], "#f2d0d0")
        i.pxs([(x0, y0), (x0 + 1, y0)], "#b02a2a")
    i.pxs([(5, 9), (10, 10)], "#d8f0b0")


@recipe
def brainjelly(i):
    i.ell(8, 12, 6.5, 2, i.m("#a9aaa2"))
    b = i.m("#d88aa0")
    i.ell(8, 8, 6, 4.6, b)
    i.line(8, 4, 8, 11, i.m("#a85a74", flat=True))
    i.pxs([(4, 6), (5, 7), (4, 8), (11, 6), (12, 7), (10, 8), (5, 10), (11, 10), (6, 5), (10, 5)], "#b8607c")
    i.pxs([(5, 5), (4, 7)], "#f4c0cc")


@recipe
def food(i):
    can(i, "#b0543a", lambda i: (i.rect(3, 7, 12, 9, i.m("#e0d2b0")), i.pxs([(5, 8), (6, 8), (8, 8), (10, 8)], "#6a3a2a")))


@recipe
def fresh(i):
    i.line(6, 6, 4, 1, i.m("#5f8f3a"), 2)
    i.line(8, 6, 9, 1, i.m("#6fa040"), 2)
    i.line(10, 6, 13, 2, i.m("#5f8f3a"), 2)
    i.ell(6, 5.5, 2, 2.2, i.m("#c8622e"))
    bag = i.m("#b79466")
    i.poly([(2, 6), (14, 6), (13, 14), (3, 14)], bag)
    i.rect(2, 6, 14, 7, i.m("#9b7a50"))
    i.pxs([(6, 10), (7, 10), (9, 11)], "#8a6a40")


@recipe
def berries(i):
    i.poly([(8, 2), (13, 1), (11, 5)], i.m("#4f7a34"))
    for cx, cy in ((6, 8), (10, 8), (8, 11), (5, 12), (11, 12)):
        i.ell(cx, cy, 2.6, 2.6, i.m("#3b2a4a"))
        i.px(int(cx) - 1, int(cy) - 1, "#8a6aa8")
    i.line(8, 4, 8, 7, i.m("#5e4a2a"))


@recipe
def strawberry(i):
    s = i.m("#c23a3a")
    i.poly([(3, 6), (8, 4), (13, 6), (12, 10), (8, 14), (4, 10)], s)
    i.ell(8, 7, 5, 3, s)
    i.poly([(5, 4), (8, 2), (11, 4), (8, 5)], i.m("#4f8a34"))
    i.pxs([(6, 7), (9, 7), (11, 8), (7, 9), (10, 10), (8, 11), (5, 8)], "#e8d060")
    i.px(5, 6, "#f08a7a")


@recipe
def apple(i):
    a = i.m("#b33a32")
    i.ell(6, 9, 4.5, 4.6, a)
    i.ell(10, 9, 4.5, 4.6, a)
    i.line(8, 5, 9, 2, i.m("#5e3d27"))
    i.poly([(9, 3), (13, 1), (12, 4)], i.m("#5f9a3a"))
    i.pxs([(4, 7), (4, 8), (5, 6)], "#e88a7a")


@recipe
def rawfish(i):
    fish(i, "#8fa4ac", "#d8b4b4", "#6f8490")


@recipe
def grilledfish(i):
    fish(i, "#a8743a", "#c99a5a", "#7a5228")
    i.pxs([(5, 6), (6, 7), (8, 6), (9, 7), (10, 8), (7, 9), (8, 10)], "#4a2e1a")


@recipe
def radish(i):
    i.line(7, 5, 4, 2, i.m("#5f9a3a"), 2)
    i.line(9, 5, 11, 2, i.m("#4f8a34"), 2)
    r = i.m("#c23a4a")
    i.ell(8, 9, 4.6, 4.2, r)
    i.rect(7, 13, 8, 13, i.m("#e8e0d0"))
    i.px(8, 14, "#e8e0d0")
    i.pxs([(6, 7), (5, 8)], "#f08a9a")


@recipe
def potato(i):
    p = i.m("#a8804a")
    i.ell(8, 8.5, 6.2, 4.4, p)
    i.ell(5, 7, 3, 3, p)
    i.pxs([(5, 6), (9, 7), (11, 9), (7, 10)], "#6a4a24")
    i.pxs([(4, 6), (6, 5)], "#d4b07a")


@recipe
def stew(i):
    bowl(i, "#b8692e", bits=[(5, 7, "#e8cf8a"), (8, 6, "#e8cf8a"), (10, 8, "#e8cf8a"), (7, 8, "#7a3a1e")])
    steam(i)


@recipe
def dried(i):
    for cx, cy in ((5, 6), (10, 7), (7, 11)):
        i.ell(cx, cy, 3.4, 3.2, i.m("#a8626a"))
        i.ell(cx, cy, 2.2, 2, i.m("#d8b4a0", flat=True))
        i.px(int(cx) - 1, int(cy) - 1, "#c4887a")
    i.line(1, 3, 14, 13, i.m("#c2a46a", flat=True))


@recipe
def oats(i):
    b = i.m("#c9b48a")
    i.rect(3, 3, 12, 14, b)
    i.rect(3, 2, 12, 3, i.m("#4a6684"))
    i.ell(8, 9, 3.6, 3.2, i.m("#e8dcc0", flat=True))
    i.pxs([(7, 8), (9, 9), (8, 10), (6, 10), (9, 7)], "#b89a5a")


@recipe
def flour(i):
    sack(i, "#d8d2c2", label="#4a6684")
    i.pxs([(6, 9), (7, 9), (8, 9), (9, 9)], "#e8e4d8")
    i.pxs([(13, 3), (14, 2), (12, 2)], "#ece8dc")


@recipe
def cannedbeans(i):
    can(i, "#5f7f3a", lambda i: (i.ell(8, 8.5, 3.2, 2.4, i.m("#e0d2b0", flat=True)),
                                  i.pxs([(7, 8), (9, 8), (8, 9)], "#8a3a2a")))


@recipe
def lentils(i):
    sack(i, "#a68b5b")
    i.ell(8, 4.5, 3.5, 1.5, i.m("#c2702e", flat=True))
    i.pxs([(6, 4), (9, 4), (8, 5), (12, 14), (13, 13), (14, 14)], "#e08a40")


@recipe
def herbs(i):
    for x0, y0, x1, y1 in ((5, 14, 4, 3), (7, 14, 8, 2), (9, 14, 12, 3)):
        i.line(x0, y0, x1, y1, i.m("#556b2f"))
    for cx, cy in ((4, 4), (8, 3), (12, 4), (5, 7), (11, 7), (8, 6)):
        i.ell(cx, cy, 1.8, 1.4, i.m("#7f9a46"))
    i.rect(5, 10, 10, 11, i.m("#c2a46a"))


@recipe
def honey(i):
    jar(i, "#d8a032", lid="#7a5a3a", label="#e8dcc0")
    i.pxs([(6, 9), (7, 9), (8, 9), (9, 9)], "#a8742a")


@recipe
def oatporridge(i):
    bowl(i, "#e0cfa0", bits=[(6, 7, "#b33a32"), (9, 6, "#b33a32"), (10, 8, "#c88a40"), (7, 8, "#c4ad7a")])
    steam(i)


@recipe
def flatbread(i):
    i.ell(8, 8.5, 7, 5.8, i.m("#c08a4a"))
    i.ell(8, 8.5, 5.8, 4.6, i.m("#e2c487", flat=True))
    i.pxs([(5, 7), (9, 6), (11, 10), (7, 11), (6, 9), (10, 8), (8, 9)], "#8a5a2a")
    i.pxs([(4, 6), (6, 5)], "#f4dca8")


@recipe
def lentilstew(i):
    bowl(i, "#b5622a", bits=[(5, 7, "#d8443a"), (9, 6, "#e88a5a"), (10, 8, "#d8443a"), (7, 7, "#7a3a1e")])
    steam(i)


@recipe
def beanstew(i):
    bowl(i, "#8a3e2a", bits=[(5, 7, "#4a2018"), (8, 6, "#e8cf8a"), (10, 8, "#4a2018"), (7, 8, "#e8cf8a")])
    steam(i)


@recipe
def herbfish(i):
    fish(i, "#a8743a", "#c99a5a", "#7a5228")
    for x, y in ((6, 6), (8, 7), (10, 7)):
        i.px(x, y, "#5f9a3a")
        i.px(x + 1, y - 1, "#7fba4a")


@recipe
def berrycompote(i):
    jar(i, "#7a2a4a", lid="#b33a32")
    i.pxs([(6, 8), (9, 9), (7, 11), (10, 12), (8, 7)], "#c04a7a")


@recipe
def driedapple(i):
    for cx, cy in ((5.5, 6), (10.5, 7.5), (7, 11)):
        i.ell(cx, cy, 3.6, 3.2, i.m("#a8443a"))
        i.ell(cx, cy, 2.8, 2.4, i.m("#e0cf94", flat=True))
        i.px(int(cx), int(cy), "#6a4a2a")


@recipe
def cappotatoes(i):
    i.line(11, 9, 14, 7, i.m("#2e3236"), 2)
    i.ell(7, 9, 6.5, 4, i.m("#3a3f44"))
    i.ell(7, 9, 5, 2.8, i.m("#2a2d31", flat=True))
    for x, y in ((4, 8), (7, 10), (9, 8)):
        i.pxs([(x, y), (x + 1, y)], "#e0c070")
    for x, y in ((5, 10), (8, 8), (10, 10)):
        i.pxs([(x, y), (x + 1, y), (x, y - 1)], "#6b4024")


@recipe
def fishchowder(i):
    bowl(i, "#e8e0c8", bits=[(5, 7, "#e8a090"), (9, 6, "#e0c070"), (10, 8, "#e8a090"), (7, 8, "#e0c070")])
    steam(i)


@recipe
def water(i):
    bottle(i, "#9fc4d8", liquid="#4f8fc0", level=8, cap="#3a6aa8", label="#e8e4d8", label_rows=(9, 11))
    i.pxs([(7, 10), (8, 10)], "#3a6aa8")


@recipe
def emptybottle(i):
    bottle(i, "#a9c3c8", cap="#5a6a6a")


@recipe
def rainwater(i):
    b = i.m("#7d8582")
    i.poly([(2, 5), (14, 5), (12, 14), (4, 14)], b)
    i.ell(8, 5.5, 6, 1.8, i.m("#5d7f7a"))
    i.line(3, 4, 8, 1, i.m("#59625f", flat=True))
    i.line(8, 1, 13, 4, i.m("#59625f", flat=True))
    i.pxs([(6, 5), (10, 6)], "#8ab0a8")
    i.pxs([(4, 8), (4, 9)], "#a8b0ac")


@recipe
def byteplush(i):
    i.line(8, 1, 8, 3, i.m("#3a3c41"))
    i.px(8, 1, "#d8443a")
    t = i.m("#4f8f8a")
    i.ell(8, 8, 6, 5, t)
    i.rect(4, 12, 6, 14, t)
    i.rect(10, 12, 12, 14, t)
    i.ell(5.8, 7.5, 1.8, 1.8, i.m("#e8e8e0", flat=True))
    i.ell(10.2, 7.5, 1.8, 1.8, i.m("#e8e8e0", flat=True))
    i.pxs([(6, 8), (10, 8)], "#1a1e22")
    i.pxs([(7, 10), (8, 10), (9, 10)], "#2a4a48")
    i.pxs([(11, 4), (12, 5), (13, 6)], "#e0d8b0")


@recipe
def evadiary(i):
    book(i, "#7a2f35", lambda i: (i.rect(10, 6, 13, 8, i.m("#4a2a22")), i.px(12, 7, GOLD),
                                  i.pxs([(7, 5), (9, 5), (6, 6), (8, 6), (10, 6), (7, 7), (9, 7), (8, 8)], "#c48a8a")))


@recipe
def goldstatue(i):
    g = i.m(GOLD)
    i.ell(8, 3.5, 2.2, 2.2, g)
    i.poly([(5, 6), (11, 6), (12, 11), (4, 11)], g)
    i.line(4, 7, 2, 10, g)
    i.line(12, 7, 14, 10, g)
    i.rect(3, 12, 12, 14, i.m("#4a3a2b"))
    i.pxs([(7, 3), (9, 3)], "#6a4a1a")
    i.pxs([(6, 7), (6, 8)], "#f6e0a0")


@recipe
def cinematicket(i):
    t = i.m("#a8403a")
    i.rect(1, 4, 14, 11, t)
    i.clear([(1, 7), (1, 8), (14, 7), (14, 8)])
    i.rect(3, 5, 9, 10, i.m("#e6dcc0", flat=True))
    i.pxs([(11, 4), (11, 6), (11, 8), (11, 10)], "#6a2420")
    i.pxs([(4, 6), (5, 6), (6, 6), (7, 6), (4, 8), (5, 8), (7, 8), (8, 8), (5, 9), (6, 9)], "#6a2a24")
    i.pxs([(12, 6), (13, 7), (12, 9)], "#e6c060")


@recipe
def slashedtee(i):
    i.grid(["   ##    ##   ",
            " ############ ",
            "##############",
            "##############",
            " ###########  ",
            "   ########   ",
            "   ########   ",
            "   ########   ",
            "   ########   ",
            "   ########   ",
            "   ########   "], {"#": i.m("#3a3c41")}, 1, 2)
    i.pxs([(6, 6), (7, 6), (8, 7), (9, 7)], "#d6561f")
    for x0 in (5, 7, 9):
        for k in range(4):
            i.px(x0 + k // 2, 8 + k, "#c23a3a")


@recipe
def raffletrophy(i):
    g = i.m(GOLD)
    i.poly([(4, 2), (12, 2), (11, 7), (9, 9), (7, 9), (5, 7)], g)
    i.rect(2, 3, 3, 3, g)
    i.rect(12, 3, 13, 3, g)
    i.line(2, 3, 4, 6, g)
    i.line(13, 3, 11, 6, g)
    i.rect(7, 9, 8, 11, g)
    i.rect(4, 12, 11, 14, i.m("#5e3d27"))
    i.pxs([(6, 3), (6, 4), (6, 5)], "#f6e0a0")
    i.pxs([(7, 13), (8, 13)], GOLD)


@recipe
def sleepingbag(i):
    b = i.m("#4d6b3a")
    i.rect(3, 4, 12, 12, b)
    i.ell(3.5, 8.5, 2.5, 4.5, b)
    i.ell(12.5, 8.5, 2.5, 4.5, i.m("#6a8a4a"))
    i.ell(12.5, 8.5, 1.2, 2.4, i.m("#3a5230", flat=True))
    i.rect(5, 3, 6, 13, i.m("#2e3236"))
    i.rect(9, 3, 10, 13, i.m("#2e3236"))


@recipe
def rowboat(i):
    i.line(3, 1, 12, 10, i.m(WOOD_L), 1)
    i.rect(2, 1, 4, 3, i.m(WOOD_L))
    h = i.m(WOOD)
    i.poly([(1, 6), (3, 8), (12, 8), (14, 6), (12, 12), (4, 12)], h)
    i.line(1, 6, 3, 8, i.m(WOOD_D, flat=True))
    i.rect(3, 8, 12, 8, i.m(WOOD_D, flat=True))
    i.line(12, 8, 14, 6, i.m(WOOD_D, flat=True))
    i.pxs([(5, 10), (7, 10), (9, 10), (11, 10)], "#6e4a2e")


@recipe
def molotov(i):
    bottle(i, "#5f7a4a", liquid="#b8862e", level=7, cap="#c9b48a")
    i.mat[0:3, 6:10] = 0
    i.rect(7, 1, 8, 4, i.m("#c9b48a"))
    i.mat[1, 7:9] = 0
    i.pxs([(6, 1), (9, 1), (7, 2), (8, 1)], "#f2a23a")
    i.pxs([(7, 1)], "#ffe08a")


@recipe
def rod(i):
    i.line(2, 13, 13, 2, i.m("#3a3c41"))
    i.line(2, 13, 4, 11, i.m("#c2a46a"), 2)
    i.ell(5.5, 11.5, 1.8, 1.8, i.m(STEEL))
    i.line(13, 2, 13, 9, i.m("#d8d6cc", flat=True))
    i.pxs([(13, 10), (12, 11), (13, 12)], STEEL_L)


@recipe
def hammer(i):
    i.rect(7, 5, 8, 14, i.m(WOOD))
    i.rect(7, 11, 8, 14, i.m("#3a3c41"))
    h = i.m(STEEL)
    i.rect(2, 2, 9, 5, h)
    i.rect(10, 2, 13, 3, h)
    i.rect(12, 4, 14, 5, h)
    i.rect(1, 2, 1, 5, i.m(STEEL_L))


@recipe
def fortressmap(i):
    p = i.m("#cbbd94")
    i.poly([(1, 3), (5, 2), (10, 3), (14, 2), (14, 13), (10, 14), (5, 13), (1, 14)], p)
    i.line(5, 2, 5, 13, i.m("#a8996e", flat=True))
    i.line(10, 3, 10, 14, i.m("#a8996e", flat=True))
    i.pxs([(3, 11), (4, 10), (6, 9), (7, 8), (8, 8), (9, 7), (11, 6)], "#6a4a2a")
    i.pxs([(11, 4), (13, 6), (12, 5), (13, 4), (11, 6)], "#b8302a")


@recipe
def violin(i):
    i.line(10, 5, 14, 1, i.m("#3a2418"), 2)
    v = i.m("#9a5a2a")
    i.ell(5, 11, 3.6, 3.4, v)
    i.ell(8.5, 7.5, 3, 2.8, v)
    i.ell(6.8, 9.3, 2.2, 2.2, v)
    i.line(4, 12, 11, 5, i.m("#e0d0a0", flat=True))
    i.pxs([(6, 12), (8, 7)], "#3a2418")


@recipe
def flashlight(i):
    b = i.m("#3a3c41")
    i.rect(1, 6, 8, 10, b)
    i.rect(9, 4, 11, 12, i.m("#59625f"))
    i.rect(12, 5, 12, 11, i.m("#f2d27a", flat=True))
    i.rect(3, 6, 4, 6, i.m("#d6561f"))
    i.pxs([(14, 3), (14, 8), (14, 13), (13, 1)], "#f2e2a0")


@recipe
def housekey(i):
    key(i, BRASS, lambda i: (i.rect(10, 1, 14, 5, i.m("#e0d6b8")), i.line(8, 3, 10, 3, i.m("#8a7a5a", flat=True))))


@recipe
def policekey(i):
    key(i, STEEL, lambda i: (i.rect(10, 1, 14, 5, i.m("#34425c")), i.line(8, 3, 10, 3, i.m("#5a6a6a", flat=True)),
                             i.pxs([(12, 2), (11, 3), (12, 3), (13, 3), (12, 4)], GOLD)))


@recipe
def backpack(i):
    p = i.m("#5d6b3a")
    i.rect(3, 3, 12, 14, p)
    i.ell(7.5, 3.5, 4.5, 2.5, p)
    i.rect(3, 2, 12, 6, i.m("#4c5830"))
    i.rect(5, 9, 10, 13, i.m("#6f7d46"))
    i.pxs([(7, 6), (8, 6)], "#c2a46a")
    i.rect(1, 6, 2, 12, i.m("#3f4a28"))
    i.rect(13, 6, 14, 12, i.m("#3f4a28"))
    i.pxs([(7, 9), (8, 9)], STEEL)


@recipe
def watch(i):
    s = i.m("#5e3d27")
    i.rect(6, 1, 9, 14, s)
    i.ell(8, 8, 4.6, 4.6, i.m(STEEL))
    i.ell(8, 8, 3.4, 3.4, i.m("#e8e4d8", flat=True))
    i.pxs([(8, 6), (8, 7), (9, 8), (10, 8)], "#1c1c1c")
    i.pxs([(8, 5), (11, 8), (8, 11), (5, 8)], "#7a7a7a")


@recipe
def raincoat(i):
    i.grid(["    ####    ",
            "   ######   ",
            "  ###  ###  ",
            " ########## ",
            "############",
            "############",
            "### #### ###",
            "### #### ###",
            "### #### ###",
            "##  ####  ##",
            "    ####    ",
            "    ####    "], {"#": i.m("#c9a83a")}, 2, 2)
    i.mat[4:6, 7:9] = i.m("#7a6a3a")
    i.pxs([(8, 7), (8, 9), (8, 11)], "#5a4a24")


@recipe
def armguards(i):
    for x in (1, 8):
        a = i.m("#7a5a3a")
        i.poly([(x, 2), (x + 6, 2), (x + 5, 14), (x + 1, 14)], a)
        i.rect(x, 2, x + 6, 3, i.m("#5a4028"))
        i.pxs([(x + 2, 5), (x + 4, 6), (x + 2, 7), (x + 4, 8), (x + 2, 9), (x + 4, 10), (x + 2, 11)], "#d8c8a0")
        i.pxs([(x + 3, 6), (x + 3, 8), (x + 3, 10)], "#5a4028")


@recipe
def beanie(i):
    b = i.m("#8a3b33")
    i.ell(8, 9, 6, 6, b)
    i.mat[12:, :] = 0
    i.rect(2, 10, 13, 13, i.m("#6b2a24"))
    i.pxs([(3, 11), (5, 11), (7, 11), (9, 11), (11, 11), (3, 12), (5, 12), (7, 12), (9, 12), (11, 12)], "#8a3b33")
    i.ell(8, 2.5, 2, 2, i.m("#d8d0c0"))


@recipe
def gloves(i):
    i.grid(["  # # #     ",
            "  # # # #   ",
            "  # # # #   ",
            "  #######   ",
            "  ####### ##",
            "  ######### ",
            "  ########  ",
            "  #######   ",
            "   #####    ",
            "   #####    ",
            "   ######   "], {"#": i.m("#b0904e")}, 2, 2)
    i.rect(5, 11, 10, 12, i.m("#7a5a30"))


@recipe
def wintercoat(i):
    i.grid(["  ##    ##  ",
            " ########## ",
            "############",
            "############",
            "############",
            "### #### ###",
            "### #### ###",
            "### #### ###",
            "### #### ###",
            "##  ####  ##",
            "    ####    "], {"#": i.m("#34425c")}, 2, 3)
    i.rect(4, 3, 11, 3, i.m("#d8d0c0"))
    for y in (6, 9, 12):
        i.pxs([(x, y) for x in range(5, 11)], "#283248")
    i.pxs([(8, y) for y in range(4, 14)], "#a6b0ad")


@recipe
def jeans(i):
    i.grid(["##########",
            "##########",
            "##########",
            "####  ####",
            "####  ####",
            "####  ####",
            "####  ####",
            "####  ####",
            "####  ####",
            "####  ####",
            "####  ####",
            "#### ##### "], {"#": i.m("#3e5274")}, 3, 2)
    i.rect(3, 2, 12, 2, i.m("#2c3a54"))
    i.pxs([(8, 3), (8, 4), (5, 6), (10, 6)], "#c9a24a")


@recipe
def boots(i):
    i.grid(["######    ",
            "######    ",
            "######    ",
            "######    ",
            "#######   ",
            "########  ",
            "##########",
            "##########",
            "##########"], {"#": i.m("#6d4f37")}, 3, 3)
    i.rect(3, 2, 8, 3, i.m("#8a6a4a"))
    i.rect(2, 12, 13, 13, i.m("#2a2523"))
    i.pxs([(8, 5), (7, 6), (8, 7), (7, 8), (8, 9)], "#d8c8a0")


@recipe
def bandage(i):
    i.line(2, 13, 13, 2, i.m("#d6b088"), 5)
    i.line(6, 9, 9, 6, i.m("#efe4cc", flat=True), 3)
    i.pxs([(3, 11), (4, 10), (12, 3), (11, 4), (5, 13), (13, 5)], "#b48a64")


@recipe
def disinfectant(i):
    bottle(i, "#e0ddd2", cap="#2e5a8a", label="#e0ddd2")
    i.rect(5, 8, 10, 12, i.m("#e8e6dc", flat=True))
    i.pxs([(7, 9), (8, 9), (6, 10), (7, 10), (8, 10), (9, 10), (7, 11), (8, 11)], "#c23a3a")


@recipe
def splint(i):
    i.line(2, 12, 12, 2, i.m(WOOD_L), 2)
    i.line(4, 13, 13, 4, i.m(WOOD_L), 2)
    for x, y in ((4, 9), (9, 4)):
        i.line(x - 1, y - 1, x + 3, y + 3, i.m("#e0dccf"), 3)
    i.pxs([(5, 12), (10, 7)], "#c23a3a")


@recipe
def painkiller(i):
    o = i.m("#c8762e")
    i.rect(2, 4, 9, 13, o)
    i.rect(2, 1, 9, 3, i.m("#e8e4d8"))
    i.rect(3, 7, 8, 10, i.m("#e8e4d8", flat=True))
    i.pxs([(4, 8), (5, 8), (6, 9)], "#8a4a20")
    i.ell(12.5, 11, 1.8, 3, i.m("#e8e4d8"))
    i.rect(11, 11, 13, 13, i.m("#c23a3a"))


@recipe
def serum(i):
    # syringe of green antiviral: glass barrel on a diagonal, plunger top left, needle bottom right
    i.line(4, 4, 10, 10, i.m("#d8e2dc"), 4)
    i.line(5, 5, 9, 9, i.m("#7fbf5a", flat=True), 2)
    i.line(2, 2, 4, 4, i.m("#8a8f8c"), 2)
    i.line(1, 4, 4, 1, i.m("#6d726f"), 1)
    i.line(11, 11, 14, 14, i.m("#b8c0bc"), 1)
    i.pxs([(6, 8), (8, 10)], "#3f5a3a")


@recipe
def bait(i):
    i.rect(3, 7, 12, 13, i.m("#868e8b"))
    i.ell(7.5, 7, 4.5, 1.5, i.m("#4a3a2b"))
    w = i.m("#c48080")
    i.line(5, 6, 3, 2, w, 2)
    i.line(9, 6, 11, 1, w, 2)
    i.line(7, 6, 7, 3, w, 1)
    i.pxs([(3, 2), (11, 1)], "#e0a0a0")


def seeds_pic(colour, leaf):
    def draw(i):
        i.ell(8, 8, 2.4, 2.4, i.m(colour, flat=True))
        i.pxs([(7, 5), (8, 5), (9, 5), (8, 4)], leaf)
    return draw


@recipe
def radishseed(i):
    packet(i, "#b0543a", seeds_pic("#c23a4a", "#5f9a3a"))


@recipe
def strawberryseed(i):
    packet(i, "#5f7f3a", seeds_pic("#d03a3a", "#4f8a34"))
    i.pxs([(7, 8), (9, 8)], "#e8d060")


@recipe
def seedpotato(i):
    potato(i)
    i.pxs([(5, 5), (5, 4), (6, 3), (9, 6), (10, 5), (11, 8), (12, 7)], "#7fba4a")


@recipe
def cloth(i):
    for y, col in ((9, "#8a6a4a"), (6, "#4a6684"), (3, "#b2aa92")):
        i.rect(2, y, 13, y + 3, i.m(col))
        i.px(13, y + 1, mix(hexc(col), DARK, .4))


@recipe
def wood(i):
    w = i.m(WOOD_L)
    i.poly([(1, 11), (11, 1), (14, 4), (4, 14)], w)
    i.line(4, 10, 10, 4, i.m("#8a6a40", flat=True))
    i.pxs([(6, 11), (11, 6), (3, 11)], "#6a4a2a")


@recipe
def nails(i):
    for x0, y0 in ((2, 1), (6, 3), (10, 1)):
        i.line(x0 + 1, y0 + 2, x0 + 1, y0 + 10, i.m(STEEL))
        i.rect(x0, y0, x0 + 2, y0 + 1, i.m(STEEL_D))
        i.px(x0 + 1, y0 + 11, STEEL_L)


@recipe
def flint(i):
    f = i.m("#4a5058")
    i.poly([(2, 9), (5, 3), (10, 2), (14, 6), (13, 12), (8, 14), (3, 13)], f)
    i.poly([(9, 3), (13, 6), (10, 8)], i.m("#6a7078"))
    i.pxs([(3, 10), (4, 11), (6, 13), (7, 13)], "#d8d0c0")
    i.pxs([(6, 5), (7, 4)], "#8a9098")


@recipe
def rubble(i):
    top, side, front = i.m("#bab4a6"), i.m("#8a857a"), i.m("#9f998c")
    i.poly([(2, 5), (8, 2), (14, 5), (8, 8)], top)
    i.poly([(2, 5), (8, 8), (8, 14), (2, 11)], front)
    i.poly([(8, 8), (14, 5), (14, 11), (8, 14)], side)


@recipe
def mortar(i):
    sack(i, "#8f8c84", label="#d8d0b8")
    i.pxs([(6, 9), (7, 9), (8, 9), (9, 9), (6, 10), (9, 10)], "#4a4a4a")


@recipe
def scrap(i):
    i.poly([(1, 9), (8, 7), (9, 10), (6, 14), (2, 13)], i.m("#8a6a4a"))
    i.pxs([(3, 10), (5, 12), (7, 9)], "#b08a5a")
    g = i.m(STEEL)
    i.ell(10.5, 5.5, 3.4, 3.4, g)
    for x, y in ((10, 1), (11, 1), (14, 5), (14, 6), (10, 9), (11, 9), (6, 5), (6, 6), (13, 2), (8, 2), (13, 8), (8, 8)):
        i.mat[y, x] = g
    i.ell(10.5, 5.5, 1.2, 1.2, i.m("#2a2d31", flat=True))
    b = i.m("#6b737a")
    i.rect(10, 11, 14, 12, b)
    i.rect(13, 10, 14, 13, b)


@recipe
def tape(i):
    t = i.m("#9aa0a0")
    i.poly([(6, 11), (14, 11), (14, 14), (9, 14)], t)
    i.ell(7.5, 7, 6, 5.4, t)
    i.ell(7.5, 7, 3, 2.6, i.m("#b89a64", flat=True))
    i.ell(7.5, 7, 2, 1.6, i.m("#3a3632", flat=True))
    i.pxs([(13, 12), (14, 13)], "#c4caca")


@recipe
def ammo(i):
    for x in (3, 7, 11):
        i.rect(x, 6, x + 2, 13, i.m("#c39a48"))
        i.rect(x, 3, x + 2, 5, i.m("#b0703a"))
        i.px(x + 1, 2, "#b0703a")
        i.rect(x, 13, x + 2, 13, i.m("#8a6a30"))


@recipe
def vinyl(i):
    """A black record with a red label, half out of its paper sleeve."""
    i.rect(1, 2, 9, 13, i.m("#d8cfb4"))
    i.ell(9, 8, 6, 6, i.m("#1e1e22"))
    i.ell(9, 8, 4.4, 4.4, i.m("#2c2c32", flat=True))
    i.ell(9, 8, 2.2, 2.2, i.m("#c0392e", flat=True))
    i.px(9, 8, "#101012")
    i.pxs([(6, 5), (7, 4), (12, 11)], "#5a5a66")


@recipe
def cd(i):
    """A silver compact disc with a rainbow sheen and a clear centre."""
    i.ell(7.5, 7.5, 6.2, 6.2, i.m("#b8c0c8"))
    i.ell(7.5, 7.5, 4.5, 4.5, i.m("#d8dee4", flat=True))
    i.pxs([(4, 5), (5, 4), (6, 4)], "#e0a0d8")
    i.pxs([(10, 10), (11, 9), (9, 11)], "#90d0e8")
    i.ell(7.5, 7.5, 1.6, 1.6, i.m("#3a4048", flat=True))


@recipe
def rifleammo(i):
    """Rifle cartridges: taller than the 9 mm rounds, with a bottleneck and a pointed copper bullet."""
    for x in (2, 7, 12):
        i.rect(x, 7, x + 2, 14, i.m("#c9a24e"))
        i.px(x + 1, 6, "#c9a24e")
        i.rect(x + 1, 3, x + 1, 5, i.m("#a0643a"))
        i.px(x + 1, 2, "#c98a5a")
        i.rect(x, 14, x + 2, 14, i.m("#7a5a28"))


@recipe
def shells(i):
    """Shotgun shells: three red hulls with brass heads, side by side."""
    for x in (2, 6, 10):
        i.rect(x, 5, x + 2, 13, i.m("#b5382c"))
        i.rect(x, 12, x + 2, 14, i.m("#c9a24e"))
        i.px(x + 1, 4, "#d9573f")


@recipe
def fuel(i):
    f = i.m("#9a3b2e")
    i.rect(2, 4, 12, 14, f)
    i.rect(3, 1, 8, 3, i.m("#7a2a20"))
    i.clear([(5, 2), (6, 2)])
    i.rect(11, 2, 13, 4, i.m("#3a3c41"))
    i.line(4, 6, 10, 12, i.m("#7a2a20", flat=True))
    i.line(10, 6, 4, 12, i.m("#7a2a20", flat=True))


@recipe
def part(i):
    i.rect(1, 4, 14, 12, i.m("#3d6a4a"))
    i.rect(3, 6, 6, 9, i.m("#2a2d31"))
    i.ell(10.5, 7.5, 2, 2, i.m("#b08a5a"))
    i.pxs([(2, 11), (4, 11), (6, 11), (8, 11), (10, 11), (12, 11)], GOLD)
    i.pxs([(7, 5), (8, 6), (9, 10), (12, 5)], "#8ac0a0")


@recipe
def battery(i):
    i.rect(7, 1, 8, 2, i.m("#c39a48"))
    i.rect(5, 3, 10, 14, i.m("#2e3236"))
    i.rect(5, 3, 10, 6, i.m("#c39a48"))
    i.pxs([(7, 9), (8, 9), (7, 8), (7, 10), (6, 9)], "#e8e4d8")


def emblem(rows, col):
    return lambda i: i.stamp(rows, 6, 4, {"#": col})


@recipe
def diyguide(i):
    book(i, "#b06a2a", emblem(["#  # ", "#### ", " ##  ", " ##  ", " ##  "], "#e8e4d8"))


@recipe
def aidguide(i):
    book(i, "#a33a3a", emblem([" ##  ", "#### ", "#### ", " ##  ", "     "], "#f0ece0"))


@recipe
def gardenguide(i):
    book(i, "#4d7a3a", emblem(["  ## ", " ### ", " #   ", "##   ", " #   "], "#d8e8b0"))


@recipe
def cookguide(i):
    book(i, "#8a5a2a", emblem([" # # ", "     ", "#####", " ### ", " ### "], "#e8e4d8"))


@recipe
def forageguide(i):
    book(i, "#6b5a3a", emblem([" ### ", "#####", "  #  ", "  #  ", "     "], "#e0c890"))


@recipe
def fishguide(i):
    book(i, "#3d6a7a", emblem(["     ", " ## #", "#####", " ## #", "     "], "#d8e8f0"))


@recipe
def combatguide(i):
    book(i, "#5a2f2f", emblem(["#####", "#####", "#####", " ### ", "  #  "], "#c9c4b8"))


@recipe
def strengthguide(i):
    book(i, "#4a4a5a", emblem(["     ", "#   #", "#####", "#   #", "     "], "#d8d4cc"))


@recipe
def fitnessguide(i):
    book(i, "#3a6a8a", emblem([" # # ", "#####", "#####", " ### ", "  #  "], "#e8a0a0"))


@recipe
def quietguide(i):
    book(i, "#2e3440", emblem([" #   ", "##   ", "##  #", "#  ##", "   ##"], "#b8c0c8"))


@recipe
def campguide(i):
    book(i, "#5a6a3a", emblem(["  #  ", " # # ", " ### ", "#####", "#   #"], "#e8dcb0"))


for _wid, _art in WEAPON_ART.items():
    R[_wid] = (lambda art: lambda i: weapon(i, art))(_art)


@recipe
def pistol(i):
    s = i.m(WDSTEEL, flat=True)
    i.rect(2, 4, 13, 7, s)
    i.rect(3, 3, 12, 3, i.m(WSTEEL, flat=True))
    i.rect(3, 8, 6, 13, i.m("#4a3a2b", flat=True))
    i.rect(7, 8, 9, 9, s)
    i.px(8, 10, WDSTEEL)
    i.pxs([(4, 4), (5, 4), (6, 4)], WLSTEEL)


@recipe
def overduetape(i):
    i.rect(1, 4, 14, 12, i.m("#2a2b30"))
    i.rect(3, 5, 12, 7, i.m("#e2dccb"))
    i.rect(4, 8, 11, 10, i.m("#4b4f57", flat=True))
    i.pxs([(5, 9), (10, 9)], "#d9d3c1")
    i.rect(8, 5, 12, 6, i.m("#c0392f", flat=True))   # the LATE stamp


# ---------------------------------------------------------------- build
def item_ids(data_js):
    """Item ids of the game, in Data.items order (read by node from game/data.js, so the list is always the game's own)."""
    import subprocess
    script = ("const fs=require('fs'),vm=require('vm'),c={};c.globalThis=c;vm.createContext(c);"
              "vm.runInContext(fs.readFileSync(process.argv[1],'utf8').replace(/^\"use strict\";/,'')+';globalThis.Data=Data;',c);"
              "process.stdout.write(JSON.stringify(Object.keys(c.Data.items)))")
    out = subprocess.run(["node", "-e", script, os.path.abspath(data_js)], capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def build(out_dir, data_js, verbose=True):
    ids = item_ids(data_js)
    missing = [k for k in ids if k not in R]
    if missing:
        raise SystemExit("no icon recipe for: " + ", ".join(missing))
    rows = -(-len(ids) // COLS)
    atlas = np.zeros((rows * S, COLS * S, 4), np.uint8)
    index = {}
    for n, item in enumerate(ids):
        icon = Icon()
        R[item](icon)
        r, c = divmod(n, COLS)
        atlas[r * S:(r + 1) * S, c * S:(c + 1) * S] = icon.render()
        index[item] = n
    os.makedirs(out_dir, exist_ok=True)
    Image.fromarray(atlas).save(os.path.join(out_dir, "items.png"))
    json.dump({"cell": S, "cols": COLS, "icons": index}, open(os.path.join(out_dir, "items.json"), "w"), indent=1)
    if verbose:
        print(len(ids), "icons ->", os.path.join(out_dir, "items.png"), atlas.shape[1], "x", atlas.shape[0])
    return index


def sheet(out_dir, path, zoom=4, groups=None):
    """Check sheet: every icon at `zoom` on a dark slot, in atlas order."""
    atlas = Image.open(os.path.join(out_dir, "items.png"))
    w, h = atlas.size
    bg = Image.new("RGBA", (w + w // S * 4, h + h // S * 4), (38, 42, 38, 255))
    for r in range(h // S):
        for c in range(w // S):
            cell = atlas.crop((c * S, r * S, (c + 1) * S, (r + 1) * S))
            slot = Image.new("RGBA", (S + 2, S + 2), (64, 70, 62, 255))
            slot.alpha_composite(cell, (1, 1))
            bg.alpha_composite(slot, (c * (S + 4) + 1, r * (S + 4) + 1))
    bg.resize((bg.size[0] * zoom, bg.size[1] * zoom), Image.NEAREST).save(path)
    return path
