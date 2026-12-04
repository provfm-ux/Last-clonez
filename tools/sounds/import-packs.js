"use strict";
// Listening round 9 (December 2026): the menus, alerts, doors and footsteps use two sound packs the author chose instead of
// synthesised cues. Interface SFX Pack 1 (ObsydianX, CC0) for the menus (doors, steps and alerts: import-cc0.js).
// Every UI tone is pitched down and darkened so it sits in a grim survival game instead of ringing like a phone.
// Each file is set to the loudness of the file or synth cue it replaces. Needs ffmpeg.
// Usage: node tools/sounds/import-packs.js <interface pack Ogg dir> [game dir]
const fs = require("fs"), path = require("path"), {execFileSync} = require("child_process");
const [ui, game = path.join(__dirname, "../../game")] = process.argv.slice(2);
if (!ui) { console.error("Usage: node tools/sounds/import-packs.js <Ogg dir> [game dir]"); process.exit(1); }
const R = 32000, audio = path.join(game, "audio");

function decode(file, filter = "anull") {
  const out = execFileSync("ffmpeg", ["-loglevel", "error", "-i", file, "-af", filter, "-ac", "1", "-ar", String(R), "-f", "f32le", "-"], {maxBuffer: 1 << 28});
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
function match(x, reference, ceiling = .95) {
  const now = loudness(x); let gain = now.rms ? reference.rms / now.rms : 1;
  if (now.peak * gain > ceiling) gain = ceiling / now.peak;
  return x.map(v => v * gain);
}
function write(name, x) {
  const file = path.join(audio, name + ".mp3"), tmp = file + ".f32";
  fs.writeFileSync(tmp, Buffer.from(x.buffer, x.byteOffset, x.byteLength));
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "f32le", "-ar", String(R), "-ac", "1", "-i", tmp, "-b:a", "56k", file]);
  fs.rmSync(tmp); done.push(name);
}
const done = [];
// Loudness (RMS of the active part) of the files these replace, measured once so the script can be run again.
const before = {"ui-click": .126, "ui-confirm": .116, "ui-open": .106, "ui-close": .16, "ui-error": .12, "ui-notify": .096,
  "ui-level-up": .099, danger: .136, tension: .144};
const refOf = name => ({rms: before[name]});
const uiFile = rel => path.join(ui, rel);
// Darker and lower: down about two semitones, the top end rolled off.
// Menu sounds stay dry and short; only the two achievement cues get the room.
const grim = (cut, room) => "asetrate=44100*0.89,aresample=44100,lowpass=f=" + cut + ",lowpass=f=" + cut + (room ? ",aecho=0.8:0.5:23|41:0.18|0.1" : "");

// Menus. Every routine tap (button, confirm, opening and closing a menu such as a door's) is one of the pack's short cursor
// clicks, never a tone (mestre: "um clique é mais gratificante"). Refusal is the low "style 4" error tone.
// Objective done and skill level up are the only longer tones (the "achievements"), still low and muffled.
// ui-click, ui-open, ui-close and ui-confirm are no longer taken from the pack (playtest: its cursor tones were still too
// sharp for menus): they are the low mouse click made by generate.js.
const uiCues = [["ui-error", "Error_tones/style4/error_style_4_001.ogg", 2000], ["ui-notify", "Confirm_tones/style6/confirm_style_6_001.ogg", 2200],
  ["ui-level-up", "Confirm_tones/style6/confirm_style_6_004.ogg", 2600]];
for (const [name, file, cut] of uiCues) {
  const bell = name === "ui-notify" || name === "ui-level-up", tap = name !== "ui-error";
  const x = trim(decode(uiFile(file), grim(cut, bell)), bell ? .12 : .02), keep = bell ? x.length : Math.floor((tap ? .16 : .32) * R);
  write(name, fade(match(x.slice(0, keep), refOf(name)), .002, bell ? .06 : .05));
}

// Alerts, doors and footsteps came from "horror_sfx_vol_1" (no licence). Since December 2026 they come from CC0 recordings:
// tools/sounds/import-cc0.js. This script now only makes the remaining interface-pack sounds.
console.log(done.join("\n"));
