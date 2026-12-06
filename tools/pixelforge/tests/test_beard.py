import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import numpy as np
from pixelforge.beard import BEARD, beard_cell
from pixelforge.recolor import REGION


def check(c, m):
    if not c:
        print("FAIL", m); sys.exit(1)


# 20 x 40 cell: hair cap rows 2-6, face rows 6-12 (skin) with hair on the lower face (jaw, rows 10-12), jacket from row 13.
m = np.zeros((40, 20), np.uint8)
m[2:7, 5:15] = REGION["hair"]
m[6:13, 6:14] = REGION["skin"]
m[10:13, 6:14] = REGION["hair"]
m[9:13, 5] = REGION["hair"]                      # nape strand on the left (behind an east-facing head)
m[13:30, 3:17] = REGION["jacket"]

front = beard_cell(m, "S")
check(front[11, 10] and not front[3, 10], "front view: the jaw is beard, the hair cap is not")
check(not beard_cell(m, "N").any() and not beard_cell(m, "NE").any(), "back views have no beard")
east = beard_cell(m, "E")
check(east[11, 12] and not east[11, 5], "east view: the face side is beard, the nape is not")
west = beard_cell(m, "W")
check(west[11, 5], "west view: the face is on the left")
check(not (front & (m != REGION["hair"])).any(), "only hair pixels become beard")
check(BEARD == 128 and round(BEARD / 85) == 2, "a viewer that does not know the beard value still paints it as hair")
print("Tudo OK")
