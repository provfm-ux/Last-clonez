import json, os, shutil, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import numpy as np
from PIL import Image
from pixelforge import looks
from pixelforge.readable import OUTLINE


def check(c, m):
    if not c:
        print("FAIL", m); sys.exit(1)


# Synthetic figure, 8 identical cells 12 x 24, feet on row 22: hair and face on top, jacket, trousers, shoes, outline.
SKIN, HAIR, TOP, LEGS, SHOE, DARK = (120, 150, 100), (60, 45, 35), (70, 120, 160), (110, 90, 60), (60, 40, 30), (30, 28, 34)
cell = np.zeros((24, 12, 4), dtype=np.uint8)
def paint(rows, cols, col):
    cell[rows, cols] = (*col, 255)
paint(slice(2, 4), slice(3, 9), HAIR)
paint(slice(4, 7), slice(3, 9), SKIN)
paint(slice(7, 14), slice(2, 10), TOP)
paint(slice(10, 12), slice(4, 6), DARK)              # a dark fold on the jacket...
paint(2, slice(4, 6), DARK)                          # ...the same colour in the hair...
paint(slice(14, 21), slice(3, 9), LEGS)
paint(slice(16, 19), slice(5, 7), DARK)              # ...and on the trousers (most of it)
paint(slice(21, 23), slice(3, 9), SHOE)
paint(9, 3, (74, 126, 168))                          # rare mid-tone jacket colours: stain candidates (blood on a bloody look)
paint(slice(8, 12), 8, (66, 112, 150))               # rare jacket colour, 4 px here and 4 on the other side: a stain
paint(slice(8, 12), 2, (66, 112, 150))
ring = looks.np.zeros(cell.shape[:2], bool)
op = cell[..., 3] > 0
for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
    ring |= np.roll(op, (dy, dx), (0, 1))
cell[ring & ~op] = (*OUTLINE, 255)
atlas = np.concatenate([cell] * 8, axis=1)
anchor = [6, 23]
cfg = {"neck": .78, "hip": .45, "ankle": .1, "blood": True, "blood_hsv": [[340, 12, .5, 1, .1, .85]], "rules": [
    ["skin", "0123", [80, 120, .2, .5, .4, 1]],
    ["hair", "0", [0, 360, 0, .5, .1, .3]],
    ["top", "12", [190, 220, .4, .7, .5, .7]],
    ["top", "1", [240, 280, .1, .3, .1, .2]],
    ["bottom", "23", [20, 50, .3, .6, .3, .5], [240, 280, .1, .3, .1, .2]],
]}
table, lines = looks.classify(atlas, (12, 24), anchor, cfg)
check(lines[0] > lines[1] > lines[2] > 0, f"zone lines go down the figure: {lines}")
check(table[looks.hexcol(SKIN)] == 1 and table[looks.hexcol(HAIR)] == 2, "skin and hair")
check(table[looks.hexcol(TOP)] == 3 and table[looks.hexcol(LEGS)] == 4, "jacket and trousers")
check(looks.hexcol(SHOE) in table and table[looks.hexcol(SHOE)] == 0, "shoes keep their colour")
check(looks.hexcol(OUTLINE) not in table, "the outline is never recoloured")
check(table[looks.hexcol(DARK)] == "2344", f"a shared colour gets one region per zone: {table[looks.hexcol(DARK)]}")
reg = looks.region_map(atlas, (12, 24), anchor, table, lines)
check(reg[2, 4] == 2 and reg[11, 4] == 3 and reg[17, 5] == 4, "the shared colour follows the zone of each pixel")
means = looks.refs(atlas, reg)
check(means["skin"] == list(SKIN) and "blood" not in means, f"region means: {means}")
st = looks.stains(atlas, reg, means)
check(st == sorted([looks.hexcol((66, 112, 150)), looks.hexcol((74, 126, 168))]) and looks.hexcol(TOP) not in st,
      f"stains: the rare mid-tone jacket colours, not the jacket itself: {st}")

# Real atlases: every pixel colour of every infected atlas (idle, walk, reach) is in its table, and the tables are sane.
chars = os.path.join(os.path.dirname(__file__), "..", "..", "..", "game", "assets", "characters")
if os.path.exists(os.path.join(chars, "index.json")):
    tmp = tempfile.mkdtemp()
    idx = json.load(open(os.path.join(chars, "index.json")))
    keep = [c for c in idx["characters"] if c["id"] in looks.load_cfg()["ids"]]
    for c in keep:
        for e in [c["tiers"]["mini"], c["tiers"]["game"], *c.get("walk", {}).values(), *c.get("reach", {}).values()]:
            shutil.copy(os.path.join(chars, e["file"]), tmp)
    json.dump({**idx, "characters": keep}, open(os.path.join(tmp, "index.json"), "w"))
    built = {c["id"]: c for c in looks.build(tmp, verbose=False)["characters"]}
    for cid, c in built.items():
        for tier in looks.TIERS:
            lk = c["looks"][tier]
            check(lk == {c2["id"]: c2 for c2 in idx["characters"]}[cid].get("looks", {}).get(tier),
                  f"{cid} {tier}: index.json is up to date (run python3 -m pixelforge looks)")
            check("skin" in lk["refs"] and ("top" in lk["refs"] or "bottom" in lk["refs"]), f"{cid} {tier}: skin and clothes found")
            check(all(set(str(lk["colors"].get(s))) & set("34") for s in lk["stains"]), f"{cid} {tier}: stains are clothes colours")
            for kind in ("tiers", "walk", "reach"):
                e = c["tiers"][tier] if kind == "tiers" else c.get(kind, {}).get(tier)
                if not e:
                    continue
                img = np.array(Image.open(os.path.join(tmp, e["file"])).convert("RGBA"))
                cols = {looks.hexcol(px) for px in np.unique(img[img[..., 3] > 0][:, :3], axis=0)} - {looks.hexcol(OUTLINE)}
                check(cols <= set(lk["colors"]), f"{cid} {tier} {kind}: colours missing from the table: {sorted(cols - set(lk['colors']))[:4]}")
print("Tudo OK")
