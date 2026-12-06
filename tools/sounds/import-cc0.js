"use strict";
// December 2026: alerts, door creaks and footsteps from CC0 recordings (OpenGameArt, via the zuujis-cc0 GitHub mirror),
// replacing "horror_sfx_vol_1", which came without a licence or author. Sources and credits: docs/ORIGEM_LICENCA.md.
// Each file keeps the loudness of the file it replaces. Needs ffmpeg.
// Usage: node tools/sounds/import-cc0.js <folder with the zuujis-cc0 opengameart-sound-effect-3, -8 and -9 checkouts> [game dir]
//   (folders se-3, se-8, se-9; e.g. git clone --depth 1 https://github.com/zuujis-cc0/opengameart-sound-effect-9 se-9)
const fs = require("fs"), path = require("path"), {execFileSync} = require("child_process");
const [src, game = path.join(__dirname, "../../game")] = process.argv.slice(2);
if (!src) { console.error("Usage: node tools/sounds/import-cc0.js <cc0 mirror folder> [game dir]"); process.exit(1); }
const R = 32000, audio = path.join(game, "audio"), done = [];
const file = rel => path.join(src, rel);

function decode(f, filter = "anull") {
  const out = execFileSync("ffmpeg", ["-loglevel", "error", "-i", f, "-af", filter, "-ac", "1", "-ar", String(R), "-f", "f32le", "-"], {maxBuffer: 1 << 28});
  return new Float32Array(out.buffer, out.byteOffset, out.length / 4).slice();
}
function loudness(x) {                     // RMS of the part above -40 dB of the peak (silence does not count)
  let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
  let sum = 0, n = 0; for (const v of x) if (Math.abs(v) > peak * .01) { sum += v * v; n++; }
  return {peak, rms: n ? Math.sqrt(sum / n) : 0};
}
function trim(x, tail = .05) {
  const {peak} = loudness(x); let a = 0, b = x.length - 1;
  while (a < b && Math.abs(x[a]) < peak * .02) a++; while (b > a && Math.abs(x[b]) < peak * .01) b--;
  return x.slice(Math.max(0, a - 64), Math.min(x.length, b + Math.floor(tail * R)));
}
const fade = (x, inSec, outSec) => x.map((v, i) => v * Math.min(1, (i + 1) / Math.max(1, inSec * R), (x.length - i) / Math.max(1, outSec * R)));
const cut = (x, from, to) => x.slice(Math.floor(from * R), Math.min(x.length, Math.floor(to * R)));
function match(x, rms, ceiling = .95) {
  const now = loudness(x); let gain = now.rms ? rms / now.rms : 1;
  if (now.peak * gain > ceiling) gain = ceiling / now.peak;
  return x.map(v => v * gain);
}
function write(name, x) {
  const out = path.join(audio, name + ".mp3"), tmp = out + ".f32";
  fs.writeFileSync(tmp, Buffer.from(x.buffer, x.byteOffset, x.byteLength));
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "f32le", "-ar", String(R), "-ac", "1", "-i", tmp, "-b:a", "56k", out]);
  fs.rmSync(tmp); done.push(name);
}

// Alerts (horde warning, cinema trap): a distant growl, low, muffled and echoing. 16 Monster Growls, StarNinjas, CC0.
const growl = n => file("se-9/16-monster-growls/monster_-_starninjas/monster." + n + ".ogg");
write("danger", fade(match(trim(decode(growl(11), "asetrate=32000*0.85,aresample=32000,lowpass=f=1200,aecho=0.8:0.6:60|110:0.3|0.2"), .3), .136), .01, .4));
write("tension", fade(match(trim(decode(growl(8), "asetrate=32000*0.75,aresample=32000,lowpass=f=900,aecho=0.8:0.7:90|160|260:0.35|0.25|0.18"), .8), .144), .05, .9));

// Doors: short creaks, a different one each time. Creaky door hinge (spooky) and Various sound effects (door creak), CC0.
const doorRms = .054, hinge = decode(file("se-3/creaky-door-hinge-spooky/creaky_door_hinge.wav"));
const creak = decode(file("se-8/various-sound-effects/sounds_8/door_creak_open.wav"));
const door = (x, name) => write(name, fade(match(trim(x, .08), doorRms), .003, .1));
door(cut(creak, 0, 1.2), "door-open");
door(cut(hinge, 0, 1.1), "door-open-2");
door(cut(hinge, 1.6, 2.7), "door-open-3");
door(cut(decode(file("se-8/various-sound-effects/sounds_8/door_creak_open.wav"), "asetrate=32000*0.88,aresample=32000"), 0, 1.25), "door-open-4");

// Footsteps: Footsteps (6 takes) for roads and pavements; 100 CC0 SFX #2 (rubberduck) wooden and plain steps indoors.
const step = (f, rms, name) => write(name, fade(match(cut(trim(decode(f), .02), 0, .32), rms, .6), .002, .12));
for (let n = 1; n <= 6; n++) step(file("se-9/footsteps-0/0" + n + "-footstep" + (n === 1 ? "_0" : "") + ".ogg"), .061, "step-concrete-" + n);
const indoor = ["wood_01", "wood_02", "wood_03", "wood_04", "01", "02"];
indoor.forEach((id, k) => step(file("se-9/100-cc0-sfx-2/sfx_100_v2/sfx100v2_footstep_" + id + ".ogg"), .095, "step-floor-" + (k + 1)));
console.log(done.join("\n"));
