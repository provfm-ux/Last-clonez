import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import numpy as np
from pixelforge import bosses


def check(c, m):
    if not c:
        print("FAIL", m); sys.exit(1)


# One 10 x 20 cell, feet on row 19: grey head, orange vest on the torso, an orange shoe, dark outline pixel, clear corner.
ORANGE, DARK, GREY = (226, 118, 85), (20, 16, 14), (120, 120, 120)
px = np.zeros((20, 10, 4), np.uint8)
px[2:6, 3:7] = (*GREY, 255)
px[7:13, 2:8] = (*ORANGE, 255)
px[9, 4] = (180, 94, 68, 255)                                     # a darker fold of the vest
px[18, 3:7] = (*ORANGE, 255)                                      # same colour below the zone: kept
px[7, 1] = (*DARK, 255)
frac = bosses.heights(px.shape, [10, 20], [5, 19], 18)
rules = [{"boxes": [[0, 30, .4, 1, .5, 1]], "zone": [.3, .8], "to": "#6e6673"}]
out = bosses.apply_rules(px, frac, rules)
check(tuple(out[10, 4, :3]) != ORANGE and abs(int(out[10, 4, 0]) - int(out[10, 4, 2])) < 20, "vest pixel repainted grey " + str(out[10, 4]))
check(out[9, 4, :3].sum() < out[10, 4, :3].sum(), "the fold stays darker than the vest")
check(tuple(out[18, 4, :3]) == ORANGE, "colour outside the zone kept")
check(tuple(out[7, 1, :3]) == DARK and tuple(out[3, 4, :3]) == GREY, "outline and head kept")
check(out[0, 0, 3] == 0 and (out[..., 3] == px[..., 3]).all(), "alpha unchanged")
check(bosses.variant_name("david_walk_game.png", "david", "bare") == "david_bare_walk_game.png", "variant file name")
cfg = bosses.load_cfg()
check({"woman", "david", "pip", "friend"} <= set(cfg["variants"]), "every story boss has a variant")
print("Tudo OK")
