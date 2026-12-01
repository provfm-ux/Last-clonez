"use strict";
// Imports the real recordings chosen in listening rounds 7 and 8 into game/audio (and the infected voice bank).
// Each new file is set to the loudness (RMS over its active part) of the generated file it replaces, so the mix
// approved in the review stays the same. Needs ffmpeg. Not loaded by the game.
// Usage: node tools/sounds/import.js <OpenGameArt raw dir> <user recordings dir> <reference mp3 dir> [game dir]
const fs = require("fs"), path = require("path"), {execFileSync} = require("child_process");
const [raw, mine, ref, game = path.join(__dirname, "../../game")] = process.argv.slice(2);
const R = 32000, audio = path.join(game, "audio"), zombies = path.join(game, "assets/audio/zombies");

function decode(file, filter = "anull") {
  const out = execFileSync("ffmpeg", ["-loglevel", "error", "-i", file, "-af", filter, "-ac", "1", "-ar", String(R), "-f", "f32le", "-"], {maxBuffer: 1 << 28});
  return new Float32Array(out.buffer, out.byteOffset, out.length / 4).slice();
}
function loudness(x) {                     // RMS of the part above -40 dB of the peak (silence does not count)
  let peak = 0; for (const v of x) peak = Math.max(peak, Math.abs(v));
  let sum = 0, n = 0; for (const v of x) if (Math.abs(v) > peak * .01) { sum += v * v; n++; }
  return {peak, rms: n ? Math.sqrt(sum / n) : 0};
}
function trim(x) {
  const {peak} = loudness(x); let a = 0, b = x.length - 1;
  while (a < b && Math.abs(x[a]) < peak * .02) a++; while (b > a && Math.abs(x[b]) < peak * .02) b--;
  return x.slice(Math.max(0, a - 160), Math.min(x.length, b + 1600));
}
const fade = (x, inSec, outSec) => x.map((v, i) => v * Math.min(1, (i + 1) / Math.max(1, inSec * R), (x.length - i) / Math.max(1, outSec * R)));
const segment = (x, from, length) => x.slice(Math.floor(from * R), Math.min(x.length, Math.floor((from + length) * R)));
function match(x, reference, ceiling = .95) {   // same loudness as the reference; never above the ceiling
  const want = reference.rms, now = loudness(x);
  let gain = now.rms ? want / now.rms : 1;
  if (now.peak * gain > ceiling) gain = ceiling / now.peak;
  return x.map(v => v * gain);
}
function write(file, x, codec = "mp3") {
  const tmp = file + ".f32";
  fs.writeFileSync(tmp, Buffer.from(x.buffer, x.byteOffset, x.byteLength));
  const args = codec === "ogg" ? ["-c:a", "libvorbis", "-q:a", "3"] : ["-b:a", "56k"];
  execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "f32le", "-ar", String(R), "-ac", "1", "-i", tmp, ...args, file]);
  fs.rmSync(tmp);
}
const refOf = name => loudness(decode(path.join(ref, name + ".mp3")));
const rawFile = (dir, end) => { const f = fs.readdirSync(path.join(raw, dir)).find(n => n.endsWith(end)); if (!f) throw new Error("missing " + dir + "/" + end); return path.join(raw, dir, f); };
const mineFile = name => path.join(mine, name + ".mp3");
const done = [];
const put = (name, x, reference) => { write(path.join(audio, name + ".mp3"), match(x, reference)); done.push(name); };

// Loops: a long stretch from the body of the recording, no fades (the game crossfades copies).
put("rain-light", segment(decode(rawFile("rain-light", "amb_rain2.ogg")), 1, 16), refOf("rain-light"));
put("rain-heavy", segment(decode(rawFile("rain-heavy", "rain-thunder.ogg")), 2, 16), refOf("rain-heavy"));
put("rain-indoor", segment(decode(rawFile("rain-indoor", "rain_on_window_loop.wav")), .5, 14), refOf("rain-indoor"));
put("night", segment(decode(rawFile("night", "crickets_1.mp3")), .5, 14), refOf("night"));
put("wind-breeze", segment(decode(rawFile("wind", "wind_background_noise_2.wav")), 1, 16), refOf("wind-breeze"));
put("fire", segment(decode(rawFile("fire", "fire.wav")), 1, 14), refOf("fire"));
put("engine", decode(rawFile("engine", "Car_Engine_Loop_2.ogg")), refOf("engine"));
put("generator-run", decode(rawFile("generator", "loop_machine_01.ogg")), refOf("generator-run"));
// One-shots.
put("thunder-near", fade(trim(decode(rawFile("thunder", "thunder_01.ogg"))), .002, .4), refOf("thunder-near"));
put("thunder-far", fade(trim(decode(rawFile("thunder", "thunder_01.ogg"), "lowpass=f=500,lowpass=f=500")), .05, .6), refOf("thunder-far"));
put("wind-howl", fade(trim(decode(rawFile("wind-storm", "howl.ogg"))), .05, .3), refOf("wind-storm"));
put("car-start", fade(trim(decode(rawFile("car-start", "Car_Engine_Start_Up.ogg"))), .002, .2), refOf("car-start"));
put("tap-run", fade(segment(decode(rawFile("tap", "kitchensink03.wav")), .3, 3.2), .15, .35), refOf("tap-run"));
put("bandage", fade(trim(decode(rawFile("bandage", "cloth1.ogg"))), .002, .03), refOf("bandage"));
put("flashlight", fade(trim(decode(rawFile("flashlight", "click.1.ogg"))), .001, .01), refOf("flashlight"));
put("door-close", fade(trim(decode(rawFile("door", "door.2.ogg"))), .001, .05), {rms: .12, peak: .55});
{ // Molotov: a real bottle breaking, then a real fire catching and roaring before it settles.
  const glass = trim(decode(rawFile("molotov", "glass-break1.wav"))), flames = segment(decode(rawFile("fire", "fire.wav")), 3, 4.5);
  const out = new Float32Array(Math.floor(5 * R));
  glass.forEach((v, i) => { if (i < out.length) out[i] += v; });
  const start = Math.floor(.22 * R);
  flames.forEach((v, i) => { const t = i / R, swell = Math.min(1, t / .25) * (t < 1.2 ? 1.6 - .5 * t / 1.2 : 1.1) * Math.min(1, (flames.length - i) / (1.5 * R));
    if (start + i < out.length) out[start + i] += v * swell; });
  put("molotov", fade(out, .001, .4), refOf("molotov"));
}
// Eating: the real crunch and the user's own recording, picked at random by the game.
put("eat", fade(trim(decode(rawFile("eat", "crunch.3.ogg"))), .001, .05), refOf("eat"));
put("eat-2", fade(segment(trim(decode(mineFile("p-eat-1"))), 0, 3), .002, .4), refOf("eat"));   // the first bite and a little chewing
// The user's own recordings (cleaned in round 8).
put("pain-light", decode(mineFile("p-light-1")), refOf("pain-light"));
put("pain-heavy", decode(mineFile("p-heavy-1")), refOf("pain-heavy"));
put("cough", decode(mineFile("p-cough-1")), refOf("cough"));
put("breathless", decode(mineFile("p-breath-1"), "atempo=0.8"), refOf("breathless"));   // "limpo, mais lento"
put("drink", decode(mineFile("p-drink-1")), refOf("drink"));
put("effort", decode(mineFile("p-effort-1")), refOf("pain-light"));
put("bitten", decode(mineFile("z-bite-1-z")), refOf("bitten"));
// Infected voice bank: the user's zombified takes join the CC0 pack, one role each (ogg plus mp3, like the pack).
const bank = [["z-moan", "idle"], ["z-snarl", "notice"], ["z-scream", "chase"], ["z-growl", "attack"], ["z-gurgle", "hit"], ["z-death", "death"]];
const events = JSON.parse(fs.readFileSync(path.join(game, "catalogo/eventos.json"), "utf8"));
bank.forEach(([take, role], k) => {
  const id = String(25 + k).padStart(2, "0"), base = "lcz_zombie_" + id, event = events.events["zombie.common." + role];
  const pack = event.files_mp3.filter(f => /lcz_zombie_(0\d|1\d|2[0-4])\./.test(f)).map(f => loudness(decode(path.join(game, f))));
  const reference = {rms: pack.reduce((n, l) => n + l.rms, 0) / pack.length};
  const x = match(decode(mineFile(take + "-1-z")), reference);
  write(path.join(zombies, base + ".ogg"), x, "ogg"); write(path.join(zombies, base + ".mp3"), x);
  for (const [list, ext] of [["files_ogg", "ogg"], ["files_mp3", "mp3"]]) {
    const file = "assets/audio/zombies/" + base + "." + ext;
    if (!event[list].includes(file)) event[list].push(file);
  }
  done.push(base + " (" + role + ")");
});
fs.writeFileSync(path.join(game, "catalogo/eventos.json"), JSON.stringify(events, null, 2) + "\n");
console.log(done.join("\n"));
