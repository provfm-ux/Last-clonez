import json, os, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import numpy as np
from PIL import Image
from pixelforge import reach
from pixelforge.walk import load_rig


def check(c, m):
    if not c:
        print("FAIL", m); sys.exit(1)


# A synthetic figure on a 4 px grid (so every tier is an exact reduction of the HD cell): 64 x 128 HD cell, 112 px tall.
SKIN, JACKET, SLEEVE, TROUSERS, SHOES = (200, 160, 130), (60, 90, 140), (140, 60, 60), (50, 50, 60), (30, 25, 20)
D = reach.DIRS


def cell_of(view, arms=("L", "R")):
    c = np.zeros((128, 64, 4), np.uint8)

    def rect(x0, y0, x1, y1, col):
        c[y0 * 4:y1 * 4, x0 * 4:x1 * 4] = (*col, 255)
    if view in ("E", "W"):                      # profile: the near arm hangs in front of the torso and the hips
        rect(6, 6, 10, 18, JACKET); rect(6, 18, 10, 28, TROUSERS); rect(6, 2, 10, 5, SKIN); rect(6, 28, 10, 30, SHOES)
        rect(7, 6, 9, 17, SLEEVE); rect(7, 17, 9, 20, SKIN)
    else:                                       # three-quarter views: an arm on each side of the body
        rect(5, 6, 11, 18, JACKET); rect(5, 18, 11, 28, TROUSERS); rect(6, 2, 10, 5, SKIN); rect(5, 28, 11, 30, SHOES)
        for side, x in (("L", 3), ("R", 11)):
            if side in arms:
                rect(x, 6, x + 2, 17, SLEEVE); rect(x, 17, x + 2, 20, SKIN)
    return c


def reduced(cells, k):
    return np.concatenate([c[::k, ::k] for c in cells], axis=1)


def make(tmp, cid, arms=("L", "R"), outline=None):
    cells = [cell_of(v, arms) for v in D]
    files = {}
    for tier, k in (("hd", 1), ("game", 2), ("mini", 4)):
        Image.fromarray(reduced(cells, k), "RGBA").save(f"{tmp}/{cid}_{tier}.png")
        t = {"file": f"{cid}_{tier}.png", "cell": [64 // k, 128 // k], "anchor": [32 // k, 120 // k]}
        files[tier] = {**t, "outline": outline} if outline else t
    entry = {"id": cid, "category": "infected", "tiers": files}
    json.dump({"characters": [entry]}, open(f"{tmp}/index.json", "w"))
    return entry


def atlas_cells(tmp, e):
    a = np.array(Image.open(f"{tmp}/{e['file']}").convert("RGBA"))
    return [a[:, d * e["cell"][0]:(d + 1) * e["cell"][0]] for d in range(8)]


def paint(cell, col):
    return (cell[..., 3] > 0) & (cell[..., :3] == col).all(axis=-1)


def span(mask):
    xs = np.where(mask.any(axis=0))[0]
    return (xs.min(), xs.max()) if len(xs) else (None, None)


# Whole characters through reach.build -----------------------------------------------------------------------------------
tmp = tempfile.mkdtemp()
make(tmp, "x")
reach.build(tmp)
e = json.load(open(f"{tmp}/index.json"))["characters"][0]["reach"]
idle = {t: atlas_cells(tmp, json.load(open(f"{tmp}/index.json"))["characters"][0]["tiers"][t]) for t in ("game", "mini")}
pad = {"game": 20, "mini": 10}
for tier, k in (("game", 2), ("mini", 4)):
    r, i = e[tier], json.load(open(f"{tmp}/index.json"))["characters"][0]["tiers"][tier]
    check(r["cell"] == [i["cell"][0] + 2 * pad[tier], i["cell"][1]], f"{tier}: the cell is padded so outstretched arms fit")
    check(r["anchor"] == [i["anchor"][0] + pad[tier], i["anchor"][1]], f"{tier}: the anchor moves with the padding")
    cells = atlas_cells(tmp, r)
    check(len(cells) == 8 and cells[0].shape[1] == r["cell"][0], f"{tier}: one row of 8 cells")
    colours = {tuple(p) for p in np.concatenate(idle[tier])[..., :3][np.concatenate(idle[tier])[..., 3] > 0]}
    got = {tuple(p) for c in cells for p in c[..., :3][c[..., 3] > 0]}
    check(got <= colours, f"{tier}: a reach frame never adds a colour ({sorted(got - colours)[:3]})")
    for v in ("N", "S"):                                # straight on, reaching does not read: the idle pose, padded
        base = np.zeros_like(cells[0]); base[:, pad[tier]:pad[tier] + i["cell"][0]] = idle[tier][D.index(v)]
        check((cells[D.index(v)] == base).all(), f"{tier} {v}: unchanged")
    for v in ("E", "SE", "NE"):                         # the arms stretch out on the side the figure faces
        c, b = cells[D.index(v)], idle[tier][D.index(v)]
        ox = pad[tier]
        right = span(c[..., 3] > 0)[1] - (span(b[..., 3] > 0)[1] + ox)
        check(right >= 4, f"{tier} {v}: stretched towards the right ({right} px past the idle figure)")
    for v in ("W", "SW", "NW"):
        c, b = cells[D.index(v)], idle[tier][D.index(v)]
        left = (span(b[..., 3] > 0)[0] + pad[tier]) - span(c[..., 3] > 0)[0]
        check(left >= 4, f"{tier} {v}: stretched towards the left ({left} px past the idle figure)")
    # the hanging hands are gone: in profile no skin below the neck, at the diagonals none beside the hips
    for v in ("E", "W", "SE", "SW"):
        c = cells[D.index(v)]
        hips = paint(c, SKIN).copy(); hips[:int(5.5 * 4 / k) + 1] = False                  # below the head
        hanging = hips & (np.arange(c.shape[0])[:, None] > 17 * 4 // k) & (np.arange(c.shape[0])[:, None] < 21 * 4 // k)
        check(hanging.sum() <= 2, f"{tier} {v}: the hanging hands left the hips ({int(hanging.sum())} skin px)")
    # the arms keep their own sleeve and hand: nothing is simply deleted
    for v in ("E", "SE", "SW", "W"):
        c, b = cells[D.index(v)], idle[tier][D.index(v)]
        check(paint(c, SLEEVE).sum() >= .6 * paint(b, SLEEVE).sum(), f"{tier} {v}: the sleeve is still there")
        check(paint(c, SKIN).sum() >= .5 * paint(b, SKIN).sum(), f"{tier} {v}: the hands are still there")   # the far hand is darker: another palette colour

# running again is safe, and an atlas that already has its outline is refused (readable runs after reach) -------------------
before = open(f"{tmp}/x_reach_game.png", "rb").read()
reach.build(tmp)
check(open(f"{tmp}/x_reach_game.png", "rb").read() == before, "running twice gives the same atlas")
tmp2 = tempfile.mkdtemp()
make(tmp2, "x", outline=2)
try:
    reach.build(tmp2)
    check(False, "an outlined atlas is refused")
except SystemExit as ex:
    check("outline" in str(ex), "the refusal says why")

# Arms that are missing stay missing; reach.json can keep chosen views as they are --------------------------------------
tmp3 = tempfile.mkdtemp()
make(tmp3, "missing_left_arm", arms=("R",))             # the rig of this id has no arm on the screen's left facing the camera
ch = json.load(open(f"{tmp3}/index.json"))["characters"][0]
reach.build_character(tmp3, ch, load_rig(), {"default": {}, "characters": {}})
g = atlas_cells(tmp3, ch["reach"]["game"])[D.index("SE")]
left_of_body = g[:, :pad["game"] + 10 * 0 + 5 * 4 // 2 - 1]                              # everything left of the torso
check(not paint(left_of_body, SLEEVE).any() and not paint(left_of_body, SKIN).any(), "a missing arm is not drawn")
check(span(g[..., 3] > 0)[1] > pad["game"] + 11 * 4 // 2 + 4, "the arm that is there still reaches")

tmp4 = tempfile.mkdtemp()
make(tmp4, "y")
ch = json.load(open(f"{tmp4}/index.json"))["characters"][0]
reach.build_character(tmp4, ch, load_rig(), {"default": {}, "characters": {"y": {"idle": ["E"]}}})
c = atlas_cells(tmp4, ch["reach"]["game"])
i = atlas_cells(tmp4, ch["tiers"]["game"])
base = np.zeros_like(c[2]); base[:, 20:20 + 32] = i[2]
check((c[2] == base).all(), "a view listed under idle keeps the idle pose")
check((c[3][..., 3] > 0).sum() != (i[3][..., 3] > 0).sum(), "the other views still reach")

# Geometry and image helpers ----------------------------------------------------------------------------------------------
(dx, dy), length = reach.facing("E", 12, .30)
check(abs(dx - np.cos(np.radians(12))) < 1e-6 and abs(dy - np.sin(np.radians(12))) < 1e-6 and abs(length - 1) < 1e-6,
      "profile: forward and a little down, full length")
(dx, dy), length = reach.facing("SE", 12, .30)
check(dx > 0 and dy > 0 and length < 1, "towards the camera the arm points down the screen and looks shorter")
(dx, dy), _ = reach.facing("NW", 12, .30)
check(dx < 0 and dy < 0.1, "away from the camera and to the left")
m = np.zeros((20, 20), bool); m[5, 5] = m[6, 5] = True
check(reach.grow(m, 1).sum() == 8, "dilation by one step (4 neighbours)")
fig = np.zeros((40, 50), bool); fig[5:35, 10:30] = True; fig[15:25, 33:43] = True; fig[19:21, 30:33] = True     # body + a lump on a 2 px neck
cut = np.zeros_like(fig); cut[10:30, 30:50] = True                                                       # where an arm was lifted
out = reach.drop_specks(fig, cut, small=.2)
check(not out[15:25, 36:43].any() and out[5:35, 10:30].all(), "a lump hanging by a thin neck next to the cut goes, the body stays")
check(reach.drop_specks(fig, np.zeros_like(fig), small=.2).sum() == fig.sum(), "nothing is dropped away from a cut")
print("Tudo OK")
