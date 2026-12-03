"""Single-file copy of the sprite viewer: embeds index.json and the atlases of the chosen tiers as data URIs.

Usage (repo root): python3 tools/sprite-viewer/build.py [-o sprites.html] [--tiers game mini]
The default (game tier only, no masks, no hd) stays under ~11 MB, small enough to share as one page.
"""
import argparse
import base64
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
CHARS = os.path.join(HERE, "..", "..", "game", "assets", "characters")
ANIMS = ("walk", "run", "sneak", "strike", "hurt", "reach")


def files(index, tiers):
    out = set()
    for c in index["characters"]:
        for t in tiers:
            if t in c["tiers"]:
                out.add(c["tiers"][t]["file"])
            for a in ANIMS:
                e = c.get(a, {}).get(t)
                if e:
                    out.add(e["file"])
    for k, p in (index.get("poses") or {}).items():
        if isinstance(p, dict) and "file" in p:
            out.add(p["file"])
    return sorted(out)


def build(out, tiers):
    index = json.load(open(os.path.join(CHARS, "index.json")))
    images = {}
    for f in files(index, tiers):
        data = open(os.path.join(CHARS, f), "rb").read()
        images[f] = "data:image/png;base64," + base64.b64encode(data).decode()
    embed = json.dumps({"index": index, "tiers": list(tiers), "images": images}, separators=(",", ":"))
    page = open(os.path.join(HERE, "index.html"), encoding="utf-8").read()
    marker = "const EMBED = null;"
    assert marker in page, "index.html lost its EMBED marker"
    page = page.replace(marker, "const EMBED = " + embed + ";", 1)
    open(out, "w", encoding="utf-8").write(page)
    print(f"{out}: {len(images)} atlases, {len(page) / 1e6:.1f} MB")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("-o", "--out", default="sprites.html")
    ap.add_argument("--tiers", nargs="+", default=["game"])
    a = ap.parse_args()
    build(a.out, a.tiers)
