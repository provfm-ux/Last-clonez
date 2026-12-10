import json, os, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import numpy as np
from PIL import Image
from pixelforge import anim


def check(c, m):
    if not c:
        print("FAIL", m); sys.exit(1)


tmp = tempfile.mkdtemp()
json.dump({"characters": [{"id": "protagonist", "tiers": {}, "recolor": {"mini": {}, "game": {}}}]}, open(f"{tmp}/index.json", "w"))
anim.build(tmp)
ch = json.load(open(f"{tmp}/index.json"))["characters"][0]
for name, frames in (("strike", 4), ("run", 8), ("sneak", 8), ("hurt", 2)):
    for tier in ("mini", "game"):
        e = ch[name][tier]
        img = Image.open(f"{tmp}/{e['file']}")
        mask = Image.open(f"{tmp}/{ch['recolor'][tier][name + 'Mask']}")
        check(e["frames"] == frames and img.size == (e["cell"][0] * 8, e["cell"][1] * frames), f"{name} {tier}: atlas size")
        check(mask.size == img.size, f"{name} {tier}: mask has the atlas size")
        check(len(e["hands"]) == frames and all(len(r) == 8 for r in e["hands"]), f"{name} {tier}: a weapon hand per frame and direction")
        check(0 <= e["anchor"][0] < e["cell"][0] and 0 < e["anchor"][1] <= e["cell"][1], f"{name} {tier}: anchor inside the cell")

s = ch["strike"]["mini"]
S = anim.DIRS.index("S")
if anim.ai_available("protagonist", "strike"):   # drawn jab (Pixel Lab): the arm reaches out in the swing frame (E and W)
    img = np.array(Image.open(f"{tmp}/{s['file']}").convert("RGBA"))
    cw, chh = s["cell"]
    def width(frame, d):
        cols = np.nonzero(img[frame * chh:(frame + 1) * chh, d * cw:(d + 1) * cw, 3].any(0))[0]
        return cols.max() - cols.min()
    for d in ("E", "W"):
        i = anim.DIRS.index(d)
        check(width(2, i) > width(0, i) + 4, f"strike {d}: the arm reaches out in the swing frame")
else:
    check(s["hands"][1][S][1] < s["hands"][0][S][1] - 4, "strike: the raised hand is well above the guard hand")
check(s["hands"][3][S][1] > s["hands"][1][S][1], "strike: the follow-through brings the hand down again")
m = np.array(Image.open(f"{tmp}/{ch['recolor']['mini']['strikeMask']}"))
cw, chh = s["cell"]
raised = m[chh:2 * chh, S * cw:(S + 1) * cw]                 # frame 1, S column
hx, hy = s["hands"][1][S]
near = raised[max(0, int(hy) - 2):int(hy) + 8, max(0, int(hx) - 6):int(hx) + 3]
check((near == 255).any() or (near == 85).any(), "strike: the raised sleeve and hand keep their recolour regions")
r = ch["run"]["mini"]
check(r["cell"][1] >= ch["strike"]["mini"]["cell"][1] * .5, "run: cell height sane")
# Drawn walk (Pixel Lab frames in sources/ai): replaces the rig walk, one cell for all 8 views, feet on the anchor row.
check(anim.ai_available("protagonist", "walk"), "walk: Pixel Lab frames present for N NE E SE S")
for tier in ("mini", "game"):
    e = ch["walk"][tier]
    img = np.array(Image.open(f"{tmp}/{e['file']}"))
    cw, chh = e["cell"]
    check(e["frames"] == 8 and img.shape[:2] == (chh * 8, cw * 8), f"walk {tier}: 8 x 8 atlas")
    check(len(e["hands"]) == 8 and all(len(r) == 8 for r in e["hands"]), f"walk {tier}: a hand per frame and view")
    for f in range(8):
        for d in range(8):
            cell = img[f * chh:(f + 1) * chh, d * cw:(d + 1) * cw, 3]
            rows = np.nonzero(cell.any(axis=1))[0]
            check(len(rows) and abs(rows.max() - e["anchor"][1]) <= max(2, chh // 12), f"walk {tier} f{f} {anim.DIRS[d]}: feet near the anchor")
    w, east = img[:chh, anim.DIRS.index("W") * cw:(anim.DIRS.index("W") + 1) * cw], img[:chh, anim.DIRS.index("E") * cw:(anim.DIRS.index("E") + 1) * cw]
    a, b = (w[..., 3] > 0).sum(), (east[..., 3] > 0).sum()
    check(abs(int(a) - int(b)) <= .08 * b, f"walk {tier}: west is the mirrored east ({a} vs {b} px)")
# Drawn infected walks (zwalk): the real atlases use only the idle palette, so the zombie look tables cover every frame.
real = os.path.join(os.path.dirname(__file__), "..", "..", "..", "game", "assets", "characters")
idx = {c["id"]: c for c in json.load(open(os.path.join(real, "index.json")))["characters"]}
for cid in ("walker", "runner"):
    check(anim.ai_available(cid, "walk"), f"{cid}: Pixel Lab walk frames present")
    for tier in ("mini", "game"):
        w, t = idx[cid]["walk"][tier], idx[cid]["tiers"][tier]
        wa = np.array(Image.open(os.path.join(real, w["file"])).convert("RGBA"))
        ia = np.array(Image.open(os.path.join(real, t["file"])).convert("RGBA"))
        walk_cols = {tuple(c) for c in wa[..., :3][wa[..., 3] > 0]}
        idle_cols = {tuple(c) for c in ia[..., :3][ia[..., 3] > 0]}
        check(walk_cols <= idle_cols, f"{cid} {tier}: walk colours all in the idle palette ({len(walk_cols - idle_cols)} extra)")
        check(w["frames"] == 8 and w.get("outline") and wa.shape[:2] == (w["cell"][1] * 8, w["cell"][0] * 8), f"{cid} {tier}: 8-frame outlined atlas")

# A drawn blood splash beside the body (bright red, not in the idle palette) is dropped; the body keeps its colours.
body_col = np.array([[90, 80, 60], [40, 35, 30]], np.int32)
f = np.zeros((40, 40, 4), np.uint8)
f[5:35, 5:15] = (90, 80, 60, 255)
f[10:20, 22:32] = (230, 20, 30, 255)                     # the splash, apart from the body
f[12:14, 14:16] = (235, 15, 25, 255)                     # and a splash pixel touching it
out = anim._despeckle(f.copy(), body_col)
check((out[10:20, 22:32, 3] == 0).all() and (out[12:14, 14:16, 3] == 0).all(), "despeckle drops a drawn blood splash")
check((out[5:35, 5:14, 3] == 255).all() and (out[5:35, 5:14, :3] == (90, 80, 60)).all(), "despeckle keeps the body")
print("splash OK")
f = np.zeros((40, 40, 4), np.uint8)
f[5:35, 5:25] = (90, 80, 60, 255)
f[15:20, 12:18] = (230, 20, 30, 255)                     # a red shirt showing inside the body: repainted, never a hole
out = anim._despeckle(f.copy(), body_col)
check((out[15:20, 12:18, 3] == 255).all() and not (out[15:20, 12:18, 0] > 200).any(), "despeckle repaints a red patch inside the body")
f = np.zeros((200, 200, 4), np.uint8)
f[20:180, 60:140] = (90, 80, 60, 255)                    # a big body, a detached hand and a spray of drops in its colour
f[100:118, 150:166] = (90, 80, 60, 255)
for x in range(10, 50, 8): f[30:33, x:x + 3] = (90, 80, 60, 255)
out = anim._despeckle(f.copy(), body_col)
check(out[100:118, 150:166, 3].all() and not out[30:33, 10:50, 3].any(), "despeckle drops a spray of drops, keeps a detached hand")
# Per-weapon sheets: the weapon keeps its own colours and is never in the recolour mask; a gun's muzzle is the weapon pixel
# furthest along the facing direction.
pal = np.array([[90, 80, 60], [40, 35, 30], [119, 82, 57]], np.int32)      # body, body, the bat colour (n_extra = 1)
f = np.zeros((40, 40, 4), np.uint8)
f[5:35, 5:15] = (90, 80, 60, 255)
f[18:20, 15:35] = (125, 85, 55, 255)                     # a bat held out to the right
w = anim._weapon_pixels(f, pal, 1)
check(w[18:20, 15:35].all() and not w[5:35, 5:15].any(), "weapon pixels: the bat, not the body")
check(anim._tip(f, w, (14, 19), "E")[0] == 34 and anim._tip(f, w, (14, 19), "W")[0] == 15, "gun tip: furthest along the facing")
for cid in ("protagonist", "survivor_female"):
    for name, spec in anim.WEAPON_ANIMS.items():
        for tier in ("game", "mini"):
            e = idx[cid].get(name, {}).get(tier)
            check(e and e["frames"] == 4 and e.get("outline"), f"{cid} {name} {tier}: 4-frame outlined atlas")
            check(bool(e.get("tips")) == bool(spec.get("tips")), f"{cid} {name} {tier}: muzzle tips only for guns")
            a = np.array(Image.open(os.path.join(real, e["file"])).convert("RGBA"))
            m = np.array(Image.open(os.path.join(real, idx[cid]["recolor"][tier][name + "Mask"])))
            loose = (a[..., 3] > 0) & (m == 0) & (np.abs(a[..., :3].astype(np.int32) - (20, 16, 14)).sum(-1) > 0)   # not the outline
            check(loose.sum() > 8 * 4 * 6, f"{cid} {name} {tier}: the weapon stays out of the recolour mask ({loose.sum()} px)")
print("Tudo OK")
