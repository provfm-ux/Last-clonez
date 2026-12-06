import json, os, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import numpy as np
from PIL import Image
from pixelforge import icons
from pixelforge.readable import OUTLINE


def check(c, m):
    if not c:
        print("FAIL", m); sys.exit(1)


# The finish: a material gets a light top-left edge and a dark bottom-right edge, details sit on top, an outline goes round.
i = icons.Icon()
i.rect(4, 4, 11, 11, i.m("#808080"))
i.px(8, 8, "#ff0000")
img = i.render()
check(tuple(img[4, 6, :3]) == icons.mix((128, 128, 128), icons.LIGHT, .3), "top edge is lit")
check(tuple(img[11, 6, :3]) == icons.mix((128, 128, 128), icons.DARK, .35), "bottom edge is shaded")
check(tuple(img[7, 7, :3]) == (128, 128, 128) and tuple(img[8, 8, :3]) == (255, 0, 0), "flat inside, details on top")
check(tuple(img[3, 6, :3]) == OUTLINE and img[3, 6, 3] == 255 and img[3, 3, 3] == 0, "4-neighbour outline, clear corners")
check(img[0, 0, 3] == 0, "outside stays clear")
j = icons.Icon()
j.rect(4, 4, 6, 6, j.m("#808080"))
j.mat[12, 12] = j.m("#808080")
check(j.render()[12, 12, 3] == 0 and j.render()[11, 12, 3] == 0, "a stray single pixel is dropped, not outlined")
d = icons.Icon()
d.line(2, 2, 12, 12, d.m("#808080"))
check(all(d.render()[k, k, 3] == 255 and tuple(d.render()[k, k, :3]) != OUTLINE for k in range(2, 13)), "a diagonal line one pixel wide stays")

# Every item of the game gets its own icon; the committed atlas is up to date.
data = os.path.join(os.path.dirname(__file__), "..", "..", "..", "game", "data.js")
game_icons = os.path.join(os.path.dirname(data), "assets", "icons")
if os.path.exists(data):
    tmp = tempfile.mkdtemp()
    index = icons.build(tmp, data, verbose=False)
    ids = icons.item_ids(data)
    check(len(ids) > 100 and list(index) == ids, f"one icon per item, in Data.items order ({len(ids)} items)")
    atlas = np.array(Image.open(os.path.join(tmp, "items.png")))
    rows = -(-len(ids) // icons.COLS)
    check(atlas.shape[:2] == (rows * 16, icons.COLS * 16), f"atlas size {atlas.shape[:2]}")
    seen = {}
    for item, n in index.items():
        r, c = divmod(n, icons.COLS)
        cell = atlas[r * 16:(r + 1) * 16, c * 16:(c + 1) * 16]
        op = cell[..., 3] > 0
        check(op.sum() >= 40, f"{item}: icon has a body ({op.sum()} px)")
        body = op & ~np.all(cell[..., :3] == OUTLINE, axis=-1)
        check(body.sum() >= 20 and len({tuple(p) for p in cell[body][:, :3]}) >= 2, f"{item}: at least 2 colours")
        check(not (body[0].any() or body[-1].any() or body[:, 0].any() or body[:, -1].any()), f"{item}: fits the cell with its outline")
        key = cell.tobytes()
        check(key not in seen, f"{item} looks exactly like {seen.get(key)}")
        seen[key] = item
    if os.path.exists(os.path.join(game_icons, "items.json")):
        check(json.load(open(os.path.join(game_icons, "items.json")))["icons"] == index and
              np.array_equal(np.array(Image.open(os.path.join(game_icons, "items.png"))), atlas),
              "game/assets/icons is up to date (run python3 -m pixelforge icons)")
print("Tudo OK")
