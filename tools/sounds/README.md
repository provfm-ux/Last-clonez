# Sounds in game/audio/

Every file in `game/audio/` is made in code by `generate.js`: no recordings or outside sound packs. They are our own
work, released as CC0 like the rest of the generated audio. The versions are the ones approved in the listening review
of December 2026 (5 rounds). The game only loads the MP3 files; these scripts are not loaded by the game.

## Rebuild the files

Needs Node and ffmpeg (with libmp3lame). Run from the repository root:

```bash
out=/tmp/lcz-sounds && mkdir -p $out/renders $out/wav $out/zombies
node tools/sounds/render-game.js game/soundscape.js $out/renders/new 1     # the game's own synth cues (horde footsteps)
for f in game/assets/audio/zombies/*.ogg; do ffmpeg -loglevel error -y -i "$f" -ac 1 -ar 44100 "$out/zombies/$(basename "${f%.ogg}").wav"; done
node tools/sounds/generate.js $out/wav $out/renders/new $out/zombies
loops="rain-light rain-heavy rain-indoor wind-breeze wind-gusts wind-storm night fire engine generator-run drip"
for f in $out/wav/*.wav; do n=$(basename $f .wav)
  if echo " $loops " | grep -q " $n "; then af=anull; else af="areverse,silenceremove=start_periods=1:start_threshold=-62dB,areverse"; fi
  ffmpeg -loglevel error -y -i $f -af "$af" -ac 1 -ar 32000 -b:a 56k game/audio/$n.mp3; done
```

## How the game uses them

- `game/recordings.js` maps each cue id to its file; `scripts/build.js` embeds them in `single.html`.
- `game/soundscape.js` has one config per cue (gain, `loop`, `lazy`, `single`, `flat`, `room`). Short one-shots load
  at start; loops and music load the first time they are needed.
- Loops (rain, wind, night, fire, engine, generator, drip) play on the ambience channel: `game.js` sets their levels
  every frame from the weather, the time of day, being indoors, nearby fires and generators, and the car's speed.
  Copies overlap by 1.5 s so the seam never shows; the engine loops natively and its pitch follows the speed.
- `sim.js` only queues cues with `hear()` (pain, bite, grab, eat, drink, bandage, craft, car start and skid, generator,
  tap, molotov, violin, horde warning, cough, breathlessness, level up). It never touches audio.
- Room reverb: `Soundscape.setRoom` picks small room, house, cinema hall, cave or outdoors from where the player stands;
  shots, doors, impacts and (at half) footsteps send to it.
- The infected death voices (CC0 recordings) fade and darken over their length at run time.

## Sound packs (listening round 9)

The menus, the horde warning, the cinema trap pulse, opening doors and the footsteps on concrete and indoor floors use two
packs: Interface SFX Pack 1 (ObsydianX, CC0) for the menus, and CC0 OpenGameArt recordings for the alerts, doors and
footsteps (`import-cc0.js`; they replaced "horror_sfx_vol_1", which had no licence). Credits: `docs/ORIGEM_LICENCA.md`. The synth scream (`pain-hard`) and the generated night theme are gone. Run this after
`generate.js` (they overwrite the UI, danger, tension, door and footstep files):

    node tools/sounds/import-packs.js <interface pack>/Ogg
    node tools/sounds/import-cc0.js <folder with zuujis-cc0 checkouts se-3, se-8, se-9>

## Real recordings (listening rounds 7 and 8)

Some cues now use real recordings instead of the generated ones: CC0 recordings from OpenGameArt and the author's own
takes. `import.js` cuts them, sets each to the loudness of the generated file it replaces and writes them to
`game/audio/` (and the user's zombie takes to `game/assets/audio/zombies/lcz_zombie_25` to `30`, added to
`catalogo/eventos.json`). Sources and credits: `docs/ORIGEM_LICENCA.md`. A cue may list several files in
`recordings.js` (eating has two); the game plays a different one each time it can.

    node tools/sounds/import.js <OpenGameArt downloads> <cleaned user takes> <previous game/audio mp3 copies>
