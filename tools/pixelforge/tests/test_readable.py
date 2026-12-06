import json, os, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import numpy as np
from PIL import Image
from pixelforge import readable


def check(c, m):
    if not c:
        print("FAIL", m); sys.exit(1)


tmp = tempfile.mkdtemp()
cw, ch = 6, 10
atlas = np.zeros((ch, cw * 8, 4), np.uint8)
mask = np.zeros((ch, cw * 8), np.uint8)
for d in range(8):                                   # a 2x6 figure per cell: head = skin (85), body = jacket (255)
    atlas[2:8, d * cw + 2:d * cw + 4] = (120, 110, 90, 255)
    mask[2:4, d * cw + 2:d * cw + 4] = 85
    mask[4:8, d * cw + 2:d * cw + 4] = 255
Image.fromarray(atlas, "RGBA").save(f"{tmp}/x_mini.png")
Image.fromarray(mask, "L").save(f"{tmp}/x_mini_mask.png")
Image.fromarray(np.concatenate([atlas, atlas]), "RGBA").save(f"{tmp}/x_walk_mini.png")
entry = {"id": "x", "category": "human",
         "tiers": {"mini": {"file": "x_mini.png", "cell": [cw, ch], "anchor": [3, 9], "hands": [[4, 5]] * 8}},
         "walk": {"mini": {"file": "x_walk_mini.png", "cell": [cw, ch], "anchor": [3, 9], "frames": 2,
                           "hands": [[[4, 5]] * 8] * 2}},
         "recolor": {"mini": {"mask": "x_mini_mask.png", "refs": {"skin": [1, 1, 1], "hair": [2, 2, 2], "jacket": [3, 3, 3]}}}}
json.dump({"characters": [entry]}, open(f"{tmp}/index.json", "w"))

readable.build(tmp)
idx = json.load(open(f"{tmp}/index.json"))["characters"][0]
t = idx["tiers"]["mini"]
out = np.array(Image.open(f"{tmp}/x_mini.png"))
check(t["cell"] == [cw + 2, ch + 2] and out.shape[:2] == (ch + 2, (cw + 2) * 8), "cells padded by the outline width")
check(t["anchor"] == [4, 10] and t["hands"][0] == [5, 6], "anchor and weapon hand move with the padding")
check(idx["walk"]["mini"]["hands"][1][7] == [5, 6] and idx["walk"]["mini"]["cell"] == [cw + 2, ch + 2], "walk atlas too")
check(tuple(out[2, 3, :3]) == readable.OUTLINE and out[2, 3, 3] == 255, "outline above the head")
check(out[2, 2, 3] == 0, "4-neighbour outline: corners stay clear")
check(tuple(out[3, 3, :3]) != readable.OUTLINE, "figure itself is not painted over")
m = np.array(Image.open(f"{tmp}/x_mini_mask.png"))
check(m.shape == out.shape[:2] and m[2, 3] == 0 and m[3, 3] == 85, "mask padded the same way, outline never recoloured")
check(idx["recolor"]["mini"]["refs"]["jacket"] != [3, 3, 3], "recolour references re-measured")
check(11 <= readable.shade(np.array([[[20, 20, 20, 255]]], np.uint8), 100)[0, 0, 0] <= 12, "darkening is capped at 60 %")
check(199 <= readable.shade(np.array([[[180, 180, 180, 255]]], np.uint8), 100)[0, 0, 0] <= 200, "light parts get lighter")

before = open(f"{tmp}/x_mini.png", "rb").read()
readable.build(tmp)                                  # second run: nothing changes
check(open(f"{tmp}/x_mini.png", "rb").read() == before and json.load(open(f"{tmp}/index.json"))["characters"][0] == idx,
      "running twice is safe")
print("Tudo OK")
