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
print("Tudo OK")
