"""Combat effects atlas for game/view.js (gore and gunfire), from the Pixel Lab sprites in sources/ai/fx (manifest.jsonl).

One PNG of 64 x 48 cells, each sprite pasted with its anchor at the cell centre (32, 24). Rows (in `rows()` order):
muzzle  4 frames, muzzle flash pointing right (Pixel Lab /vfx), anchor = the barrel end
smoke   8 frames, gun smoke puff drifting up (/vfx)
spray   8 frames, blood spray thrown to the right (/vfx), recoloured to the game's blood ramp
head    3 severed infected heads (pixflux), drawn small and spinning in flight, then left on the ground
pool    4 blood pools (pixflux, isometric), recoloured to the blood ramp
"""
import json
import os

import numpy as np
from PIL import Image

SRC = os.path.join(os.path.dirname(__file__), "..", "sources", "ai", "fx")
CW, CH = 64, 48
BLOOD = [(0x2c, 0x07, 0x0a), (0x4a, 0x0c, 0x0f), (0x6a, 0x12, 0x16), (0x8c, 0x1a, 0x1c)]   # = view.js BLOOD, dark to light


def vfx_frames(name):
    meta = json.load(open(os.path.join(SRC, f"lastclonez-{name}.json")))
    sheet = Image.open(os.path.join(SRC, f"lastclonez-{name}.png")).convert("RGBA")
    ax, ay = meta["meta"]["anchor"]["x"], meta["meta"]["anchor"]["y"]
    out = []
    for f in meta["frames"]:
        r = f["frame"]
        out.append((sheet.crop((r["x"], r["y"], r["x"] + r["w"], r["y"] + r["h"])), (ax, ay)))
    return out


def centred(name):
    im = Image.open(os.path.join(SRC, name + ".png")).convert("RGBA")
    return im, (im.width // 2, im.height // 2)


def blood(im):
    """Every opaque pixel to the 4-step blood ramp by its brightness rank (keeps the shading, drops the magenta)."""
    a = np.array(im)
    op = a[..., 3] > 0
    if not op.any():
        return im
    lum = a[..., :3].astype(float) @ [.299, .587, .114]
    qs = np.quantile(lum[op], [.25, .5, .75])
    step = np.digitize(lum, qs)
    ramp = np.array(BLOOD, np.uint8)
    a[..., :3] = np.where(op[..., None], ramp[step], a[..., :3])
    a[..., 3] = np.where(op, 255, 0)
    return Image.fromarray(a, "RGBA")


def rows():
    return (
        ("muzzle", vfx_frames("muzzle-flash")),
        ("smoke", vfx_frames("gun-smoke")),
        ("spray", [(blood(f), anc) for f, anc in vfx_frames("blood-spray")]),
        ("head", [centred(f"head_{i}") for i in (1, 2, 3)]),
        ("pool", [(blood(im), anc) for im, anc in (centred(f"blood_pool_{i}") for i in (1, 2, 3, 4))]),
    )


def build(out_path):
    data = rows()
    atlas = Image.new("RGBA", (CW * max(len(f) for _, f in data), CH * len(data)), (0, 0, 0, 0))
    for r, (_, frames) in enumerate(data):
        for c, (im, (ax, ay)) in enumerate(frames):
            cell = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
            cell.alpha_composite(im, (CW // 2 - ax, CH // 2 - ay))
            atlas.alpha_composite(cell, (c * CW, r * CH))
    atlas.save(out_path, optimize=True)
    print("fx".ljust(16), out_path, f"{atlas.width}x{atlas.height}", ", ".join(f"{n} {len(f)}" for n, f in data))
    return atlas
