"""Ground atlas for game/view.js tileArt, from the Pixel Lab tiles in sources/ai/ground (see its manifest.json).

One PNG, 64 x 32 cells (one isometric ground tile each), rows in GROUND_ROWS order:
grass    16 cells: the short / tall dry grass corner tileset turned into a light/dark DETAIL overlay (black or white at
         low alpha around the mean brightness of the short grass), so the game keeps its own grass colour (t.color) and
         only gains texture; tall grass reads darker. Cell = corner mask (1 bottom, 2 left, 4 right, 8 top = tall).
asphalt  4 cracked asphalt + 4 puddles on asphalt (full colour)
path     4 cement slab pavers + 4 gravel (full colour)
dirt     4 packed dirt + 4 mud (full colour)

The variations are drawn on a 64 x 64 canvas (diamond rows 16..47); the tileset cells are already 64 x 32. The outer
two pixel rings of every diamond are repainted from further in, so tiles join without a visible grid line.
"""
import os

import numpy as np
from PIL import Image

SRC = os.path.join(os.path.dirname(__file__), "..", "sources", "ai", "ground")
W, H = 64, 32
GROUND_ROWS = (
    ("grass", [f"relva_alta_{m}" for m in range(16)]),
    ("asphalt", [f"asfalto_rachado_{i}" for i in range(1, 5)] + [f"poca_asfalto_{i}" for i in range(1, 5)]),
    ("path", [f"passeio_lajes_{i}" for i in range(1, 5)] + [f"gravilha_{i}" for i in range(1, 5)]),
    ("dirt", [f"terra_batida_{i}" for i in range(1, 5)] + [f"lama_{i}" for i in range(1, 5)]),
)


def diamond():
    """Opaque mask of a 64 x 32 isometric tile (the shape the game's poly() fills)."""
    y, x = np.mgrid[0:H, 0:W] + .5
    return np.abs(x - W / 2) / (W / 2) + np.abs(y - H / 2) / (H / 2) <= 1


def load(name):
    a = np.array(Image.open(os.path.join(SRC, name + ".png")).convert("RGBA"))
    if a.shape[0] == 64:
        a = a[16:48]
    return a


def heal_rim(a, inside, rings=2):
    """Repaint the outer `rings` pixel rings of the diamond with the first pixel further in, towards the centre."""
    out = a.copy()
    core = inside.copy()
    for _ in range(rings):
        shrunk = core.copy()
        shrunk[1:] &= core[:-1]; shrunk[:-1] &= core[1:]; shrunk[:, 1:] &= core[:, :-1]; shrunk[:, :-1] &= core[:, 1:]
        core = shrunk
    for y, x in zip(*np.nonzero(inside & ~core)):
        dx, dy = W / 2 - x, H / 2 - y
        n = max(abs(dx) / 2, abs(dy), 1)
        sx, sy = x, y
        for k in range(1, 9):
            sx, sy = int(round(x + dx / n * k)), int(round(y + dy / n * k))
            if core[sy, sx]:
                break
        out[y, x] = a[sy, sx]
    out[..., 3] = np.where(inside, 255, 0)
    return out


def detail(a, inside, mean, k=1.6):
    """Full colour tile -> black/white overlay: darker than `mean` = black, lighter = white, alpha by the difference."""
    lum = a[..., :3].astype(float) @ [.299, .587, .114]
    d = (lum - mean) / mean
    out = np.zeros_like(a)
    dark = d < 0
    out[..., :3] = np.where(dark[..., None], 0, 255)
    alpha = np.where(dark, np.minimum(.55, -d * k), np.minimum(.3, d * k))
    out[..., 3] = np.where(inside, np.round(alpha * 255), 0).astype(np.uint8)
    return out


def build(out_path):
    inside = diamond()
    short = heal_rim(load("relva_alta_0"), inside)
    mean = (short[..., :3].astype(float) @ [.299, .587, .114])[inside].mean()
    cols = max(len(names) for _, names in GROUND_ROWS)
    atlas = np.zeros((H * len(GROUND_ROWS), W * cols, 4), np.uint8)
    for r, (row, names) in enumerate(GROUND_ROWS):
        for c, name in enumerate(names):
            cell = heal_rim(load(name), inside)
            if row == "grass":
                cell = detail(cell, inside, mean)
            atlas[r * H:(r + 1) * H, c * W:(c + 1) * W] = cell
    Image.fromarray(atlas, "RGBA").save(out_path, optimize=True)
    print("ground".ljust(16), out_path, f"{atlas.shape[1]}x{atlas.shape[0]}")
    return atlas
