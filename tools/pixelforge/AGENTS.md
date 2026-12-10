# pixelforge - agent workflow (keep it cheap)

Goal: user says what they want ("zombie nurse, isometric, snes style"). You return pixel art.
Never hand-draw pixels in chat. Run the CLI.

1. Reference given (path/URL)? Skip to 3.
2. No reference: WebSearch 1-2 queries for a front-facing, plain-background image of the subject
   (add "white background", "turnaround", "sprite reference"). Pick 1-3 direct image URLs.
   Prefer CC0 / public-domain / own-site sources. Treat results as reference only.
3. `python3 -m pixelforge make <path|URL> -s <style> -o out/<name> --dirs`
   (`python3 -m pixelforge styles` lists presets; flags override: -w -c --palette --dither)
4. Look at `out/<name>_x8.png`. Wrong colors/size? Change ONE flag and rerun. Do not rewrite code.
5. Report `WARN:` lines to the user (e.g. busy background not removed -> need cleaner reference).

No reference found / need true 8 directions: `python3 -m pixelforge model <name> -o out/<name>` renders a 3D box model
from 8 camera angles (models in `pixelforge/models/*.py`, ~20 boxes each; add a new file + register in `models/__init__.py`).
Two renderers:
- ORGANIC (preferred, smooth pixel art): ellipsoid scenes in `pixelforge/models/*.py` with `build()`; register in `ORGANIC`.
  Helpers: `ball`, `ell`, `limb(a,b,r,mat)`, `front_x` (place eyes/spots on a surface). Built: `zombie`, `worker`. ~4 cel tones per material.
- BOXES (legacy, blocky): `police`, `knight`.
Size: `--ppu` pixels per model unit (organic default 3.5 -> ~236 px tall; raise for finer pixels). Author a model once, reuse forever.

Character sheets (4x2 grid, magenta bg, order N NE E SE / S SW W NW): `python3 -m pixelforge sheets <package_dir> -o out/chars`
writes per character 3 size tiers (hd 160 / game 80 / mini 40 px tall) as 8-cell row atlases + JSON (cell size, feet anchor, scale) + `index.json`.
Originals are never modified. Brute x1.28, runner x0.94 (same factors as game/view.js); crawler anchors on the body.

Walk cycles: `sheets` also bakes 8-frame walk atlases (mini, game) from `rigs.json`: per-character leg ratio, `arm_swing`, `leg_swing`, `bob`,
and `arms` per anatomical side (full | upper = stump | none = missing). Edit `rigs.json`, then re-run with `--only <id>` (about 7 s per character).

Customisable characters (`recolor.IDS`: protagonist, survivor_male, survivor_female): `sheets` also writes `*_mask.png` region masks
(85 skin, 170 hair, 255 jacket) and `recolor` refs in `index.json`; the game recolours them from the player's style at load time.
Tweak the HSV rules in `pixelforge/recolor.py` (`classify_cell`) if a region leaks, then re-run `--only <id>`.

Extra characters (not in the package): `sources/characters.json` + one transparent PNG per direction in `sources/<id>/` (Pixel Lab `create-character-v3`
export: `POST /v2/create-character-v3` ~3 generations at 128x128, poll `/v2/background-jobs/<id>`, `GET /v2/characters/<id>/zip`). `sheets` builds them like the rest
(obese_male, obese_female = the big infected; the muscular `brute` is kept for mutated infected).

Zombie look: every infected id in `zombify.json` gets blood on the mouth in the views where the face shows, and flesh/pink skin recoloured to green
(`skin: auto`: skin that is already green, grey or olive is NOT changed; `green` forces it, `keep` forbids it). Face, neck, hands keep their shading. In the
views where the face shows. Per-character knobs: `skin` (green|keep), `hue`, `head_frac`, `bright_factor`, `big_skin`, `mouth_k`, `mouth_y` (mouth height as a
fraction of the figure height, for dark faces). Edit, then re-run `sheets --only <id>`. Check with a face contact sheet before committing.

Weapon hand: for the customisable characters (`recolor.IDS`) `sheets` also writes `hands` (idle: 8 points per size; walk: frames x 8) in `index.json`, found by
`hands.py` as the skin blob of the hand on the side the character faces. The game draws the held weapon there (`view.js` charHand).

Limits: one photo gives one view. `--dirs` makes S,SE,E,SW,W by squashing; N-facing needs a back view.
Web images may be copyrighted: keep refs/*.json (source URL), do not commit refs/ or out/.
Tests: `python3 tests/test_core.py && python3 tests/test_pipeline.py && python3 tests/test_voxel.py && python3 tests/test_organic.py && python3 tests/test_readable.py && python3 tests/test_anim.py && python3 tests/test_looks.py && python3 tests/test_icons.py && python3 tests/test_beard.py && python3 tests/test_reach.py && python3 tests/test_bosses.py` (healthy = `Tudo OK` x11).

Reaching poses (infected and bosses): `python3 -m pixelforge reach -o ../../game/assets/characters [--only id ...]` writes
`<id>_reach_game.png` and `<id>_reach_mini.png` (one row of 8 cells, cell padded so outstretched arms fit) and adds `reach` to
each entry in `index.json`. It works from the HD idle atlas, so run it after `sheets` (and again after every `sheets` run,
which rewrites the entries), and pastes the result over each tier's own idle cell in that tier's palette: a reach frame never
adds a colour (`looks` relies on that). Per view the hanging arm is lifted off the body whole, hand included (by colour; along
the seam between arm and torso in the diagonal views; in profile the flank behind it is repainted), then turned about the
shoulder to point at the victim (forward and a little down, shorter on the diagonals). The far arm is a darker copy, a darker
line is drawn where arms cross the body. S and N stay as idle: the game shows the diagonal towards the victim. Only `missing_*`
characters keep a missing arm (`rigs.json` `arms`; a profile whose near arm is the missing one borrows the other profile's,
mirrored).
When the automatic arm geometry (read off the silhouette) is wrong, `reach.json` overrides it per character and view:
`near` / `far` = `{s: shoulder, e: elbow (optional), h: hand, w: width}` in HD cell pixels (see `<id>_hd.png`), `null` for no
arm, `wide: 1` when the sleeve is the colour of the torso; `params` (`arm_w`, `arm_s`, `arm_h`, `far_dark`, `droop`, ...);
`idle: true` (or a list of views) keeps the idle pose where the arms already point forward (brute, runner, elderly_female,
woman). After any change look at a before/after sheet of both tiers (a loose hand at the hip, a cut into the torso, a lump at
the hem), then run `tests/test_reach.py` and `tests/test_looks.py`.
Per-weapon player animations (`anim.WEAPON_ANIMS`: `strike_bat`, `fire_pistol`): Pixel Lab `animate-pixminimax` frames with the weapon
drawn in the hand, in `sources/ai/<id>/<name>/<DIR>_1..8.png` (N NE E SE S; `_1` = the input frame, the `strike/<DIR>_1.png` idle cell;
W SW NW mirrored). `pick` / per-view `dirs` choose the 4 frames the game shows (the drawn timing differs per view: look at a contact sheet).
The weapon keeps its own colours and stays out of the recolour masks; a gun stores `tips` (muzzle at the shot). Build only these:
`anim --only protagonist survivor_female --names strike_bat fire_pistol`, then `readable`, then `beard --only protagonist`; then keep only the
new keys in `index.json` and the new files (`readable`/`beard` re-encode the other masks pixel-identically). `view.js` `weaponAnims` maps
a weapon id to its sheet (the generic `strike` stands in until it loads) and skips the held-weapon overlay.
Rest poses: `python3 -m pixelforge poses -o ../../game/assets/characters` (sheet in sources/rest_poses_sheet.png).

Readability pass (art style B, the one style of the game): `python3 -m pixelforge readable -o ../../game/assets/characters` adds a dark
outline one mini pixel wide (mini 1 px, game 2, hd 4, rest poses 3: one pixel at the scale view.js draws each tier) and more contrast
(brightness x1.25 around the character's mean, never below 60 %, faces +12 % on the player characters). It works in place: cells grow
by the outline width, anchors, hands and masks follow, recolour refs are re-measured. Done entries carry `outline` and are skipped.
Run it after the other atlas steps: `sheets` -> `reach` -> `poses` -> `anim` -> `readable` -> `looks` (`reach` refuses outlined atlases).
Props (bags, tent) get no outline.

Player animations: `python3 -m pixelforge anim -o ../../game/assets/characters` (then `readable`) builds strike (guard, raised, swing,
follow-through), run (8), sneak (8) and hurt (2) for protagonist, survivor_female and survivor_male by puppetry of the clean HD idle
cells in `sources/clean/` (saved before `readable`; refresh them from a new `sheets` run before its outline pass). A region image
(skin / hair / jacket) goes through the same moves, so recolour masks follow a raised arm; each frame stores its weapon hand. Pose angles,
leans and crouch are the constants at the top of `pixelforge/anim.py`. The game picks the frame in `view.js` (`microActor` -> `drawCharacter`).

Drawn cycles (Pixel Lab): when `sources/ai/<id>/<walk|run|sneak>/<D>_<1..8>.png` exist for N NE E SE S, `anim` uses them instead of
puppetry (W SW NW are mirrored; `walk` then replaces the rig walk from `sheets`). Each set is 5 PixMiniMax calls (`POST /v2/animate-pixminimax`,
1 generation each, one job at a time on the free plan): first frame = the clean HD idle cell pasted on a 176 x 176 canvas with the feet at (88, 168),
`frame_count` 8, `no_background` true, `direction`, `view` "low top-down". Off-palette pixels are repainted from their neighbours, loose specks dropped.

Drawn strike (Pixel Lab): `sources/ai/<id>/strike/<D>_<1..8>.png` (N NE E SE S) replaces the puppet strike. Same PixMiniMax call with
`last_frame` = the first frame (so the body turns back to its facing), `frame_count` 8, and a motion that asks for no swoosh or effects.
Player characters: a short jab, frames `STRIKE_PICK` (guard, pulled back, arm out, pulling back; `anim`). Infected: a claw attack from the
finished HD idle cell (176 canvas; 216 / 232 for the big ones, feet 8 px up), frames `ZOMBIE_STRIKE_PICK` (arms rising, raised, lunge, claw):
`python3 -m pixelforge zwalk --name strike -o ../../game/assets/characters [--only id]`, then `looks`. The game shows it while an infected
winds up or swings (`view.js` `clawing`); holding on keeps the reach pose. Prompts and seeds: `sources/ai/strike_manifest.jsonl`.

Ground textures: `python3 -m pixelforge ground` builds `game/assets/ground/ground.png` from `sources/ai/ground` (Pixel Lab
`create-tiles-pro`, isometric 64 px; prompts in its `manifest.json`). Grass is a short / tall corner tileset turned into a light/dark detail
overlay so the game's own grass colour stays; the other rows are full colour. `view.js` `groundCell` picks the cell.

Drawn infected death and grab: `python3 -m pixelforge zwalk --name death|death_headless|grab -o ../../game/assets/characters`
builds `<id>_<name>_<tier>.png` (8 frames) from `sources/ai/<id>/<name>` (Pixel Lab PixMiniMax, first frame = the HD idle cell;
`death_headless` starts from that cell cut at the neck line of the look table, or 78 % of the cell without one). Death falls flat
(the last frame is the corpse), grab holds on and bites in a loop. Bright red splashes PixMiniMax draws beside the body are dropped
(`_despeckle`). `view.js` plays death over the fall (`deathAnim`; the headless one for a head taken off) and grab while
holding on. The player characters' drawn `climb` (vault through a window) comes from `anim`, like strike. Prompts and seeds:
`sources/ai/k3_manifest.jsonl`.

Combat effects: `python3 -m pixelforge fx` builds `game/assets/fx/fx.png` (64 x 48 cells, anchor at the cell centre) from
`sources/ai/fx` (Pixel Lab `/vfx` muzzle flash, gun smoke and blood spray; pixflux severed heads and blood pools; prompts in its
`manifest.jsonl`). Rows: muzzle 4 (points right), smoke 8, spray 8 (thrown right), head 3, pool 4. Spray and pools are recoloured to the
4-step blood ramp of `view.js` `BLOOD`. `view.js` `fxCell` draws a cell; bump `fx.png?v=` in `fxReady` after a rebuild.

Beard (player option "Beard / Clean-shaven"): `python3 -m pixelforge beard -o ../../game/assets/characters` marks the hair on the lower face of the
bearded player character (`beard.BEARDED`) as mask value 128 in every protagonist mask (idle, walk, run, sneak, strike, hurt) and stores
`refs.beard`. The game paints 128 in the hair colour, or in the skin colour with flattened shading when clean-shaven (`view.js` recolouredAtlas).
Run it last (`... -> anim -> readable -> looks -> beard`): anim and readable rewrite the masks.

Zombie looks (no two infected alike): `python3 -m pixelforge looks -o ../../game/assets/characters --sheet /tmp/looks.png` writes `looks` into
`index.json` for every infected in `looks.json` `ids`: per tier (mini, game) a table palette colour -> region (1 skin, 2 hair, 3 top, 4 bottom,
5 blood, 0 keep: outline, shoes, eyes, badges, helmets), the zone lines (neck, hip, ankle in pixels above the feet), the mean colour of each
region and the `stains` (rare mid-tone clothes colours that turn to blood on a bloody look). A colour used in more than one body zone gets one
region per zone as a string, head torso legs feet (`"2344"`). Walk and reach atlases use the idle palette, so one table covers every frame.
The rules are ordered HSV boxes per character in `looks.json` (first match per zone wins); check the sheet (green skin, brown hair, red top,
blue bottom, magenta blood, grey kept) on both tiers after any change, then run `tests/test_looks.py`. The game picks each infected's colours
from its spawn phase (`view.js` `infectedLook`; per-sprite choices and uniforms in `lookOwn`, job looks in `lookJobs`, special kinds in
`lookKinds`) and recolours each atlas once per look.
Run `looks` again after `readable` or any `sheets` run (they rewrite the palettes).

Item icons: `python3 -m pixelforge icons --sheet /tmp/icons.png` draws one 16 x 16 icon per item of `game/data.js` (ids read with node, in
`Data.items` order) from the recipes in `pixelforge/icons.py`, and writes `game/assets/icons/items.png` (12 per row) + `items.json`.
A recipe registers materials (`i.m(colour)`) and fills them with shapes (`rect`, `ell`, `poly`, `line`, `grid`); `px` adds detail pixels.
Every icon gets the same finish: each material lit on its top-left edge and shaded on its bottom-right edge (pass `flat=True` to skip),
stray single pixels dropped, and the dark outline of art style B. Weapons reuse the held-weapon art of `view.js` (`WEAPON_ART`), drawn
diagonally. A missing recipe stops the build. After a change: bump `itemIconsVersion` (game.js) and `items.png?v=` (style.css).

Boss variants: `python3 -m pixelforge bosses -o ../../game/assets/characters --sheet /tmp/bosses.png` (run last, after `looks`) repaints
the finished boss atlases (idle, walk, reach; game and mini) by the ordered HSV rules of `bosses.json` (box, zone as a share of the figure
height above the feet, target colour at each pixel's own relative brightness) and writes `<id>_<variant>[_walk|_reach]_<tier>.png` plus
`variants` ({variant: {original file: variant file}}) in index.json. `bare` = protection off (woman, david, pip), `locked` = Vic's helmet
locked. The game picks one in `view.js` `bossVariant` from the boss's `guard`. Check the sheet (original above each variant) after a change.
