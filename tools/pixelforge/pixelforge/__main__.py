import argparse
import json
import os
import sys

from PIL import Image

from . import generate
from .fetch import fetch
from .pipeline import make, save
from .styles import DEFAULT, STYLES


def load_source(src, prompt):
    if src and src.startswith(("http://", "https://")):
        return Image.open(fetch(src))
    if src:
        return Image.open(src)
    if prompt:
        return generate.make(prompt)
    sys.exit("give an image path/URL or --prompt")


def main(argv=None):
    p = argparse.ArgumentParser(prog="pixelforge")
    sub = p.add_subparsers(dest="cmd", required=True)

    f = sub.add_parser("fetch", help="download reference image(s) into refs/")
    f.add_argument("urls", nargs="+")

    sub.add_parser("styles", help="list style presets")

    m = sub.add_parser("make", help="reference (path|URL) or prompt -> pixel art")
    m.add_argument("source", nargs="?", help="image path or http(s) URL")
    m.add_argument("-p", "--prompt", help="fallback base image when no source")
    m.add_argument("-o", "--out", default="out/art", help="output prefix, e.g. out/knight")
    m.add_argument("-s", "--style", default=DEFAULT, choices=list(STYLES))
    m.add_argument("-w", "--width", type=int)
    m.add_argument("--palette")
    m.add_argument("-c", "--colors", type=int)
    m.add_argument("--dither", choices=["none", "bayer", "floyd"])
    m.add_argument("--no-outline", action="store_true", default=None)
    m.add_argument("--keep-bg", action="store_true", help="do not remove background")
    m.add_argument("--dirs", action="store_true", help="also write direction sheet (S,SE,E,SW,W)")
    m.add_argument("--scale", type=int, default=8)
    d = sub.add_parser("model", help="render a built-in 3D box model in 8 true directions")
    d.add_argument("name", help="model name (see pixelforge/models)")
    d.add_argument("-o", "--out", default="out/model")
    d.add_argument("--ppu", type=float, help="pixels per model unit (size); default 3.5 organic, 2 blocky")
    d.add_argument("--colors", type=int, default=20, help="blocky models only")
    c = sub.add_parser("sheets", help="8-direction magenta sheets -> transparent foot-aligned atlases")
    c.add_argument("package", help="folder with manifesto_8_direcoes.json and the PNG sheets")
    c.add_argument("-o", "--out", default="out/chars")
    c.add_argument("--only", nargs="*", help="character ids")
    c.add_argument("--rig", help="rig settings JSON (default: tools/pixelforge/rigs.json)")
    r = sub.add_parser("poses", help="rest poses and camping props from the Pixel Lab sheet")
    r.add_argument("sheet", nargs="?", default=os.path.join(os.path.dirname(__file__), "..", "sources", "rest_poses_sheet.png"))
    r.add_argument("-o", "--out", default="out/chars")
    rc = sub.add_parser("reach", help="reaching poses (arms forward) for the infected, from the game-tier atlases")
    rc.add_argument("-o", "--out", default="out/chars")
    rc.add_argument("--only", nargs="*")
    an = sub.add_parser("anim", help="strike / run / sneak / hurt for the player characters, from sources/clean (then run readable)")
    an.add_argument("-o", "--out", default="out/chars")
    an.add_argument("--only", nargs="*")
    an.add_argument("--names", nargs="*", help="only these animations (e.g. strike_bat fire_pistol); default: all")
    rd = sub.add_parser("readable", help="outline + contrast on the finished atlases (sheets -> reach -> poses -> anim -> readable -> looks)")
    rd.add_argument("-o", "--out", default="out/chars")
    rd.add_argument("--only", nargs="*")
    zw = sub.add_parser("zwalk", help="infected walk atlases from Pixel Lab frames in sources/ai/<id>/walk (then looks)")
    zw.add_argument("-o", "--out", default="out/chars")
    zw.add_argument("--only", nargs="*")
    zw.add_argument("--name", default="walk", choices=list(__import__("pixelforge.anim", fromlist=["x"]).INFECTED_DRAWN),
                    help="which Pixel Lab frames in sources/ai/<id>/<name>: walk, strike (attack), death, death_headless, grab")
    gr = sub.add_parser("ground", help="ground texture atlas from the Pixel Lab tiles in sources/ai/ground")
    gr.add_argument("-o", "--out", default="../../game/assets/ground/ground.png")
    fxp = sub.add_parser("fx", help="combat effects atlas (muzzle flash, smoke, blood, heads) from sources/ai/fx")
    fxp.add_argument("-o", "--out", default="../../game/assets/fx/fx.png")
    bd = sub.add_parser("beard", help="beard region (mask value 128) for the bearded player character (run last, after looks)")
    bd.add_argument("-o", "--out", default="out/chars")
    bd.add_argument("--only", nargs="*")
    ic = sub.add_parser("icons", help="16 x 16 item icons for every item of game/data.js (recipes in pixelforge/icons.py)")
    ic.add_argument("-o", "--out", default=os.path.join(os.path.dirname(__file__), "..", "..", "..", "game", "assets", "icons"))
    ic.add_argument("--data", default=os.path.join(os.path.dirname(__file__), "..", "..", "..", "game", "data.js"))
    ic.add_argument("--sheet", help="also write a check sheet (every icon at 4x) to this PNG")
    bs = sub.add_parser("bosses", help="boss variants: protection off (coat, vest) or locked on (helmet); run after looks")
    bs.add_argument("-o", "--out", default="out/chars")
    bs.add_argument("--only", nargs="*")
    bs.add_argument("--sheet", help="also write a check sheet (original above each variant) to this PNG")
    lk = sub.add_parser("looks", help="zombie looks: palette colour -> skin / hair / top / bottom / blood tables (run after readable)")
    lk.add_argument("-o", "--out", default="out/chars")
    lk.add_argument("--only", nargs="*")
    lk.add_argument("--sheet", help="also write a check sheet (each view next to its regions) to this PNG")
    lk.add_argument("--tier", default="mini", choices=["mini", "game"])
    a = p.parse_args(argv)

    if a.cmd == "styles":
        for k, v in STYLES.items():
            print(k, json.dumps(v))
        return
    if a.cmd == "fetch":
        for u in a.urls:
            print(fetch(u))
        return
    if a.cmd == "zwalk":
        from .anim import build_infected_walk
        build_infected_walk(a.out, a.only, a.name)
        return
    if a.cmd == "ground":
        from .ground import build as build_ground
        os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
        build_ground(a.out)
        return
    if a.cmd == "fx":
        from .fx import build as build_fx
        os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
        build_fx(a.out)
        return
    if a.cmd == "beard":
        from .beard import build as build_beard
        build_beard(a.out, a.only)
        return
    if a.cmd == "anim":
        from .anim import build as build_anim
        build_anim(a.out, a.only, a.names)
        return
    if a.cmd == "icons":
        from .icons import build as build_icons, sheet as icons_sheet
        build_icons(a.out, a.data)
        if a.sheet:
            print(icons_sheet(a.out, a.sheet))
        return
    if a.cmd == "bosses":
        from .bosses import build as build_bosses, sheet as bosses_sheet
        build_bosses(a.out, a.only)
        if a.sheet:
            print(bosses_sheet(a.out, a.sheet, a.only))
        return
    if a.cmd == "looks":
        from .looks import build as build_looks, sheet as looks_sheet
        build_looks(a.out, a.only)
        if a.sheet:
            print(looks_sheet(a.out, a.sheet, a.only, a.tier))
        return
    if a.cmd == "readable":
        from .readable import build as build_readable
        build_readable(a.out, a.only)
        return
    if a.cmd == "reach":
        from .reach import build as build_reach
        build_reach(a.out, a.only)
        return
    if a.cmd == "poses":
        from .poses import build, write_index
        write_index(a.out, build(a.sheet, a.out))
        return
    if a.cmd == "sheets":
        from .sheets import build
        build(a.package, a.out, a.only, a.rig)
        return
    if a.cmd == "model":
        from .models import MODELS, ORGANIC
        from .voxel import sheet_image
        if a.name in ORGANIC:
            from .organic import render_sheet
            sp = render_sheet(ORGANIC[a.name](), a.ppu or 3.5)
        elif a.name in MODELS:
            from .voxel import render_sheet
            sp = render_sheet(MODELS[a.name], a.ppu or 2, colors=a.colors)
        else:
            sys.exit(f"unknown model; have: {', '.join([*ORGANIC, *MODELS])}")
        os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
        for k, im in sp.items():
            im.save(f"{a.out}_{k}.png")
        sheet_image(sp, scale=2 if a.ppu is None or a.ppu >= 3 else 4).save(f"{a.out}_sheet.png")
        print(f"{a.out}_sheet.png  8 dirs, sprite size {next(iter(sp.values())).size}")
        return
    img = load_source(a.source, a.prompt)
    art, warns, cfg = make(
        img, a.style, width=a.width, palette=a.palette, colors=a.colors, dither=a.dither,
        outline=False if a.no_outline else None, remove_bg=False if a.keep_bg else None)
    os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
    for path in save(art, a.out, a.scale, a.dirs):
        print(path)
    print(f"size={art.size} style={a.style}")
    for w in warns:
        print("WARN:", w)


if __name__ == "__main__":
    main()
