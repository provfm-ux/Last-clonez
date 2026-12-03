"use strict";
// Generates the recorded-cue files in game/audio/ (all sound is made here in code; the output is our own work, CC0).
// Not loaded by the game. Recipes are the versions approved in the listening review of December 2026.
// Usage: see tools/sounds/README.md (node generate.js <out wav dir> <game renders dir> <zombie wav dir>)
const fs = require("fs"), path = require("path");
const [outDir, gameRenders, zwav] = process.argv.slice(2);
const currentPack = path.dirname(gameRenders); // readWav(path.join(currentPack, "new", ...))
const R = 44100, TAU = 2 * Math.PI;

// ---------- basics ----------
let seed = 12345;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const white = () => 2 * rnd() - 1;
const reseed = s => { seed = s; };
const buf = sec => new Float32Array(Math.ceil(sec * R));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const lerp = (a, b, u) => a + (b - a) * u;
const env = (t, attack, decay) => t < 0 ? 0 : t < attack ? t / attack : Math.exp(-(t - attack) * decay);
const hz = note => 440 * 2 ** ((note - 69) / 12); // MIDI note to Hz

function pink() {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  return () => {
    const w = white();
    b0 = .99886 * b0 + w * .0555179; b1 = .99332 * b1 + w * .0750759; b2 = .969 * b2 + w * .153852;
    b3 = .8665 * b3 + w * .3104856; b4 = .55 * b4 + w * .5329522; b5 = -.7616 * b5 - w * .016898;
    const o = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362; b6 = w * .115926; return o * .11;
  };
}
function brown() { let l = 0; return () => (l = (l + .02 * white()) / 1.02) * 3.5; }
function biquad(type, f, q = .707) {
  let b0, b1, b2, a1, a2, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  const set = (f, q2 = q) => {
    const w = TAU * clamp(f, 10, R * .45) / R, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q2);
    if (type === "lp") { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
    else if (type === "hp") { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
    else { b0 = al; b1 = 0; b2 = -al; }
    const a0 = 1 + al; a1 = -2 * c / a0; a2 = (1 - al) / a0; b0 /= a0; b1 /= a0; b2 /= a0;
  };
  set(f, q);
  const p = x => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
  p.set = set; return p;
}
function onePole(f) { let y = 0, a = 1 - Math.exp(-TAU * f / R); const p = x => (y += (x - y) * a); p.set = f2 => { a = 1 - Math.exp(-TAU * f2 / R); }; return p; }
function smooth(sec, step, lo, hi) {
  const k = Array.from({length: Math.ceil(sec / step) + 3}, () => lerp(lo, hi, rnd()));
  return t => { const x = Math.max(0, t) / step, i = Math.floor(x), u = (1 - Math.cos(Math.PI * (x - i))) / 2; return lerp(k[i], k[i + 1], u); };
}
const blep = (t, dt) => t < dt ? (t /= dt, t + t - t * t - 1) : t > 1 - dt ? (t = (t - 1) / dt, t * t + t + t + 1) : 0;
function saw() { let ph = 0; return f => { const dt = f / R; ph = (ph + dt) % 1; return 2 * ph - 1 - blep(ph, dt); }; }
// Add a short event into a buffer.
function add(out, at, sec, fn) { const s = Math.floor(at * R), n = Math.ceil(sec * R); for (let i = 0; i < n && s + i < out.length; i++) if (s + i >= 0) out[s + i] += fn(i / R); }
function mixInto(out, src, at = 0, gain = 1) { const s = Math.floor(at * R); for (let i = 0; i < src.length && s + i < out.length; i++) out[s + i] += src[i] * gain; return out; }
function fades(out, a = .05, b = .05) { for (let i = 0; i < out.length; i++) { const t = i / R, e = (out.length - i) / R; out[i] *= Math.min(1, t / a, e / b); } return out; }
// Struck resonances [Hz, level, decay/s]
const modes = {
  wood: [[190, 1, 24], [431, .62, 31], [707, .41, 42], [1183, .24, 58]],
  metal: [[523, 1, 5], [1372, .72, 6.5], [2251, .5, 8], [3483, .34, 10], [4912, .2, 13]],
  smallMetal: [[2810, 1, 60], [4330, .7, 80], [6120, .5, 110]],
  plastic: [[3200, 1, 260], [5100, .6, 340]],
  bell: [[1, 1, 1.6], [2.76, .55, 2.6], [5.4, .3, 4], [8.93, .18, 6]]
};
const ring = (list, t, scale = 1, detune = 1) => { let s = 0; for (const [f, a, d] of list) s += a * Math.exp(-d * t) * Math.sin(TAU * f * scale * detune * t); return s; };

// ---------- FFT convolution (for reverb) ----------
function fft(re, im, inv) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = TAU / len * (inv ? 1 : -1), wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0;
      for (let j = 0; j < len / 2; j++) {
        const ar = re[i + j], ai = im[i + j], br = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, bi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr;
        re[i + j] = ar + br; im[i + j] = ai + bi; re[i + j + len / 2] = ar - br; im[i + j + len / 2] = ai - bi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
function convolve(x, h) {
  let n = 1; while (n < x.length + h.length) n <<= 1;
  const ar = new Float64Array(n), ai = new Float64Array(n), br = new Float64Array(n), bi = new Float64Array(n);
  ar.set(x); br.set(h); fft(ar, ai, false); fft(br, bi, false);
  for (let i = 0; i < n; i++) { const r = ar[i] * br[i] - ai[i] * bi[i]; ai[i] = ar[i] * bi[i] + ai[i] * br[i]; ar[i] = r; }
  fft(ar, ai, true); return Float32Array.from(ar.subarray(0, x.length + h.length));
}
// Generated impulse response: early reflections + noise tail that darkens as it decays.
function impulse(rt60, {early = [], bright = 7000, dark = 900, predelay = .01, slap = []} = {}) {
  const h = buf(Math.max(rt60 * 1.1, .4)); h[0] = 1;
  for (const [t, g] of early) h[Math.floor(t * R)] += g * (rnd() < .5 ? -1 : 1);
  const lp = onePole(bright);
  for (let i = Math.floor(predelay * R); i < h.length; i++) {
    const t = i / R; lp.set(lerp(bright, dark, Math.min(1, t / rt60)));
    if (rt60 > .2) h[i] += lp(white()) * .5 * Math.exp(-6.9 * t / rt60);
  }
  for (const [t, g] of slap) { const s = Math.floor(t * R), f = onePole(2500); for (let i = 0; i < 300; i++) h[s + i] += g * f(i === 0 ? 1 : 0) * 8; }
  return h;
}
function reverb(x, ir, wet) {
  const y = convolve(x, ir); let px = 0, py = 0;
  for (const v of x) px = Math.max(px, Math.abs(v)); for (const v of y) py = Math.max(py, Math.abs(v));
  const out = new Float32Array(y.length); for (let i = 0; i < y.length; i++) out[i] = (i < x.length ? x[i] * (1 - wet) : 0) + y[i] * wet * px / py * 1.4;
  return out;
}
const halls = {
  "small-room": impulse(.35, {early: [[.004, .5], [.009, .4], [.013, .3]], bright: 6000, dark: 1500}),
  house: impulse(.75, {early: [[.007, .5], [.012, .45], [.019, .35], [.027, .25]], bright: 5000, dark: 900}),
  "cinema-hall": impulse(2.2, {early: [[.021, .4], [.034, .35], [.052, .3], [.071, .2]], bright: 4500, dark: 700, predelay: .02}),
  cave: impulse(3.4, {early: [[.031, .5], [.063, .45], [.094, .4], [.141, .3], [.188, .25]], bright: 8000, dark: 2200, predelay: .03}),
  outdoors: impulse(.15, {slap: [[.13, .25], [.29, .12]], bright: 3000, dark: 800})
};

// ---------- WAV ----------
const written = [];
function wav(rel, samples, peak = .89, note = "") {
  let p = 0; for (const v of samples) p = Math.max(p, Math.abs(v));
  const g = p > 0 ? peak / p : 1, b = Buffer.alloc(44 + samples.length * 2);
  for (let i = 0; i < samples.length; i++) b.writeInt16LE(Math.round(clamp(samples[i] * g, -1, 1) * 32767), 44 + i * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + samples.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(R, 24); b.writeUInt32LE(R * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(samples.length * 2, 40);
  const file = path.join(outDir, rel + ".wav"); fs.mkdirSync(path.dirname(file), {recursive: true}); fs.writeFileSync(file, b);
  written.push([rel, (samples.length / R).toFixed(1), note]);
}
function readWav(file) {
  const b = fs.readFileSync(file), rate = b.readUInt32LE(24), n = (b.length - 44) / 2, src = new Float32Array(n);
  for (let i = 0; i < n; i++) src[i] = b.readInt16LE(44 + i * 2) / 32768;
  const out = new Float32Array(Math.ceil(n * R / rate)); for (let i = 0; i < out.length; i++) { const x = i * rate / R, j = Math.floor(x); out[i] = lerp(src[j] ?? 0, src[j + 1] ?? 0, x - j); }
  return out;
}

// ---------- 01 ambience ----------
function rain(sec, intensity, indoor) {
  reseed(101 + intensity * 7 + (indoor ? 3 : 0));
  const out = buf(sec), bed = pink(), hp = biquad("hp", 400), lp = biquad("lp", indoor ? 1100 : 3500 + 3500 * intensity), swell = smooth(sec, 2.5, .75, 1);
  for (let i = 0; i < out.length; i++) out[i] = lp(hp(bed())) * (.35 + .4 * intensity) * swell(i / R);
  const rate = (indoor ? 120 : 60) + 400 * intensity; // drops per second
  for (let t = 0; t < sec; t += -Math.log(1 - rnd()) / rate) {
    const f = 2000 + 4000 * rnd(), q = biquad("bp", indoor ? f * .3 : f, 2), a = (.1 + .9 * rnd() ** 3) * (indoor ? .5 : 1);
    add(out, t, .006, u => q(white()) * a * env(u, .0005, 900));
    if (rnd() < .18 && !indoor) { const b = 900 + 1800 * rnd(), a2 = .25 * rnd(); add(out, t + .002, .03, u => a2 * Math.exp(-u * 120) * Math.sin(TAU * b * (u + 12 * u * u))); }
  }
  if (indoor) for (let t = .4; t < sec; t += .5 + rnd() * 1.1) { const d = .9 + rnd() * .2, a = .25 + .3 * rnd(); add(out, t, .3, u => a * ring(modes.wood, u, 2.2, d)); }
  return fades(out, .8, .8);
}
function wind(sec, gusts, whistle) {
  reseed(202 + gusts * 10 + (whistle ? 5 : 0));
  const out = buf(sec), nb = brown(), np = pink(), bp = biquad("bp", 500, 1.2), wh = biquad("bp", 1000, 35), wh2 = biquad("bp", 1500, 40);
  const centre = smooth(sec, 1.6, 250, 750 + 500 * gusts), level = smooth(sec, gusts ? 1.3 : 3, gusts ? .15 : .55, 1), pitch = smooth(sec, 2, 800, 1350);
  for (let i = 0; i < out.length; i++) {
    const t = i / R; if (i % 32 === 0) { bp.set(centre(t), 1.2); if (whistle) { wh.set(pitch(t), 35); wh2.set(pitch(t) * 1.48, 40); } }
    const g = level(t) ** 1.6, n = .6 * nb() + .4 * np();
    out[i] = bp(n) * g * 1.4 + .25 * n * g * .3 + (whistle ? (wh(white()) * 1.4 + wh2(white())) * clamp((g - .45) * 2, 0, 1) : 0);
  }
  return fades(out, 1, 1);
}
function thunder(near) {
  reseed(near ? 303 : 304);
  const sec = near ? 9 : 10, out = buf(sec), nb = brown(), lp = biquad("lp", near ? 260 : 140), crack = biquad("hp", 1200);
  const rolls = Array.from({length: 7}, (_, k) => [(near ? .15 : 1.2) + k * (.5 + rnd() * .8), .4 + .6 * rnd()]);
  for (let i = 0; i < out.length; i++) {
    const t = i / R; let g = 0; for (const [at, a] of rolls) g += a * env(t - at, .25, 1.1);
    out[i] = lp(nb()) * g * 2.2 + (near ? crack(white()) * 1.2 * env(t - .05, .004, 9) : 0);
  }
  return fades(out, .02, 1);
}
function nightInsects(sec) {
  reseed(404);
  const out = buf(sec), bed = pink(), lp = biquad("lp", 500);
  for (let i = 0; i < out.length; i++) out[i] = lp(bed()) * .12;
  for (const cricket of [{f: 4400, every: .62, g: 1}, {f: 4750, every: .81, g: .6}, {f: 4100, every: .55, g: .35}]) {
    for (let t = rnd() * .5; t < sec; t += cricket.every * (.95 + .1 * rnd())) for (let p = 0; p < 3; p++)
      add(out, t + p * .045, .03, u => cricket.g * .3 * Math.sin(TAU * cricket.f * u) * Math.sin(Math.PI * u / .03));
  }
  for (const at of [3.2, 11.5]) for (const [d, f] of [[0, 380], [.45, 350], [.62, 360]]) // owl, far
    add(out, at + d, .35, u => .08 * Math.sin(TAU * f * (1 - .08 * u) * u) * Math.sin(Math.PI * u / .35));
  return fades(out, 1, 1);
}

// ---------- 02 fire ----------
function fire(sec, big) {
  reseed(big ? 505 : 506);
  const out = buf(sec), roar = brown(), lp = biquad("lp", big ? 700 : 380), hiss = biquad("hp", 3500), flick = smooth(sec, .25, .6, 1);
  for (let i = 0; i < out.length; i++) out[i] = lp(roar()) * (big ? 1.4 : .7) * flick(i / R) + hiss(white()) * (big ? .05 : .025);
  for (let t = 0; t < sec; t += -Math.log(1 - rnd()) / (big ? 18 : 9)) {
    const a = .15 + .85 * rnd() ** 4, f = biquad("hp", 1200 + 2500 * rnd()); add(out, t, .01, u => f(white()) * a * env(u, .0003, 500));
    if (rnd() < .12) { const b = biquad("lp", 900); add(out, t, .08, u => b(white()) * a * 1.6 * env(u, .001, 50)); } // pop
  }
  return fades(out, .5, .5);
}
function molotov() {
  reseed(607);
  const out = buf(6);
  // bottle shatters
  add(out, .1, .5, u => white() * 1.2 * env(u, .0005, 60) + (.4 * Math.sin(TAU * 2311 * u) + .3 * Math.sin(TAU * 3289 * u)) * env(u, .002, 22));
  for (let k = 0; k < 9; k++) { const at = .12 + rnd() * .3, f = 2500 + 3000 * rnd(), a = .3 * rnd(); add(out, at, .08, u => a * Math.sin(TAU * f * u) * env(u, .001, 70)); }
  // whoomp of ignition
  const nb = brown(), lp = biquad("lp", 200);
  add(out, .22, 1.2, u => { lp.set(u < .12 ? lerp(150, 2200, u / .12) : lerp(2200, 500, Math.min(1, (u - .12) / .9))); return lp(nb() + .3 * white()) * 2.5 * env(u, .06, 2.2); });
  mixInto(out, fire(5, true).map((v, i) => v * Math.min(1, i / R / .6) * .7), .5);
  return fades(out, .01, 1.2);
}

// ---------- 03 machines ----------
// Combustion engine: each firing pulse rings three body resonances; a saw adds the tonal hum.
function engine(sec, rpm, {cyl = 4, stroke = 4, misfire = 0, roughness = .1, intake = 1, starter = null, body = [110, 330, 950]} = {}) {
  const out = buf(sec), res = body.map((f, k) => biquad("bp", f, 2.5 + k)), ex = brown(), exLp = biquad("lp", 180), hum = saw(), humLp = onePole(400), inLp = biquad("bp", 1500, .8), noise = pink();
  let ph = 0, e = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / R, [r, throttle] = rpm(t), f = r / 60 * cyl / (stroke / 2);
    let hit = 0;
    if (r > 30) { ph += f / R * (1 + roughness * white() * .5); if (ph >= 1) { ph -= 1; hit = rnd() < misfire ? 0 : (.6 + .4 * throttle) * (1 + roughness * white()); } }
    e = e * .965 + hit;
    const x = e * (.55 + .45 * white());
    let s = res[0](x) * 1.2 + res[1](x) * .8 + res[2](x) * .5;
    s += exLp(ex()) * .4 * e;
    if (r > 30) { humLp.set(Math.min(4000, f * 5)); s += humLp(hum(f)) * .18 * (.5 + throttle); }
    s += inLp(noise()) * .25 * throttle * intake;
    if (starter) s += starter(t);
    out[i] = s;
  }
  return out;
}
function carStart() {
  reseed(701);
  const whine = saw(), lp = onePole(900);
  const starter = t => t < 1.25 ? lp(whine(170 + 25 * Math.sin(TAU * 3 * t))) * .35 * (.55 + .45 * Math.max(0, Math.sin(TAU * 3.2 * t))) * Math.min(1, t * 20) : 0;
  return fades(engine(4.5, t => t < 1.2 ? [0, 0] : t < 1.6 ? [lerp(300, 1600, (t - 1.2) / .4), .8] : [lerp(1600, 820, Math.min(1, (t - 1.6) / 1.2)), .2], {starter}), .01, .6);
}
const carIdle = (old) => { reseed(old ? 703 : 702); return fades(engine(6, t => [old ? 700 + 40 * Math.sin(t * 1.3) : 820, .15], old ? {misfire: .09, roughness: .35, body: [95, 280, 760]} : {}), .3, .3); };
const carRev = () => { reseed(704); return fades(engine(5.5, t => t < .5 ? [820, .15] : t < 1.6 ? [lerp(820, 4200, (t - .5) / 1.1) , 1] : [lerp(4200, 820, Math.min(1, (t - 1.6) / 2)), .05]), .2, .4); };
function carDrive() {
  reseed(705);
  const curve = t => {
    const gears = [[0, 1000, 3800, 2.2], [2.4, 2100, 3900, 2.6], [5.2, 2300, 3700, 3]];
    for (let g = gears.length - 1; g >= 0; g--) { const [at, lo, hi, len] = gears[g]; if (t >= at) return t < at + .2 ? [lerp(hi, lo, (t - at) / .2), .1] : [lerp(lo, hi, Math.min(1, (t - at - .2) / len)), .9]; }
  };
  return fades(engine(8.5, curve), .2, .6);
}
function skid() {
  reseed(706);
  const out = buf(2.2), bp = biquad("bp", 1100, 7), grit = biquad("bp", 3000, 1);
  for (let i = 0; i < out.length; i++) { const t = i / R, g = Math.min(1, t / .05) * Math.max(0, 1 - t / 1.9);
    bp.set(1100 - 250 * t / 2, 7); out[i] = (bp(white()) * 1.6 + .5 * Math.sin(TAU * (950 - 120 * t) * t * (1 + .004 * Math.sin(TAU * 7 * t))) + grit(white()) * .3) * g; }
  return fades(out, .01, .2);
}
function generator() {
  reseed(801);
  const sec = 12, out = buf(sec);
  for (const at of [.3, 1.6]) { const bp = biquad("bp", 2500, 1.5); add(out, at, .7, u => bp(white()) * (u < .55 ? 1 : 0) * (.5 + .5 * Math.sin(TAU * lerp(40, 90, u) * u)) * env(u, .3, 4)); } // cord pulls
  const rpm = t => t < 1.8 ? [0, 0] : t < 2.3 ? [rnd() < .5 ? 900 : 0, .6] : t < 2.7 ? [lerp(900, 3600, (t - 2.3) / .4), 1] : t < 9.5 ? [3600 + 60 * Math.sin(t * 2), .5] : [lerp(3600, 0, Math.min(1, (t - 9.5) / 1.8)), 0];
  const hum = engine(sec, rpm, {cyl: 1, stroke: 2, roughness: .15, body: [160, 520, 1600], intake: .4});
  const whine = saw(), lp = onePole(1500);
  for (let i = 0; i < out.length; i++) { const t = i / R, r = rpm(t)[0]; out[i] += hum[i] * 1.2 + (r > 2000 ? lp(whine(r / 60 * 4)) * .06 * Math.min(1, (r - 2000) / 1000) : 0); }
  return fades(out, .01, .3);
}
function tap() {
  reseed(901);
  const out = buf(6), n = pink(), bp = biquad("bp", 1500, .9), gur = smooth(6, .07, .4, 1);
  add(out, .2, .5, u => .4 * Math.sin(TAU * (180 + 30 * Math.sin(TAU * 9 * u)) * u) * Math.sin(Math.PI * u / .5)); // pipe groan
  for (let i = Math.floor(.6 * R); i < out.length; i++) { const t = i / R, g = Math.min(1, (t - .6) / .15) * (t > 4.8 ? Math.max(0, 1 - (t - 4.8) / .3) : 1); out[i] += bp(n()) * g * gur(t) * 1.6; }
  for (let t = .7; t < 4.9; t += -Math.log(1 - rnd()) / 35) { const f = 300 + 1200 * rnd(), a = .15 * rnd(); add(out, t, .04, u => a * Math.sin(TAU * f * (u + 15 * u * u)) * Math.exp(-u * 90)); }
  for (let t = 5.3; t < 6; t += .35) { const f = 1300 + 300 * rnd(); add(out, t, .1, u => .3 * Math.sin(TAU * f * (u + 8 * u * u)) * Math.exp(-u * 60)); } // last drips
  return fades(out, .01, .1);
}
function drip() {
  reseed(902);
  const out = buf(8);
  for (let t = .3; t < 7.6; t += .85 + .3 * rnd()) { const f = 1100 + 500 * rnd(); add(out, t, .15, u => .5 * Math.sin(TAU * f * (u + 10 * u * u)) * Math.exp(-u * 45) + .15 * white() * env(u, .0005, 400)); }
  return reverb(out, halls["small-room"], .35);
}

// ---------- 04 player ----------
// Voice: glottal saw with jitter through three vowel formants, plus breath noise.
function voice(sec, f0, formants, envelope, breath = .2, qScale = 1) {
  const out = buf(sec), src = saw(), tilt = onePole(2500), fs2 = formants.map(([f, q]) => biquad("bp", f, q * qScale)), bn = biquad("bp", 1500, .7), jit = smooth(sec, .03, .97, 1.03);
  for (let i = 0; i < out.length; i++) { const t = i / R, g = envelope(t), x = tilt(src(f0(t) * jit(t))) * g + bn(white()) * breath * g;
    let s = 0; fs2.forEach((fl, k) => { s += fl(x) * formants[k][2]; }); out[i] = s; }
  return out;
}
const UH = [[620, 6, 1], [1150, 9, .6], [2450, 14, .3]], AH = [[800, 7, 1], [1200, 9, .7], [2700, 14, .3]], NG = [[300, 5, 1], [1000, 8, .25], [2400, 14, .15]];
const painGrunt = () => { reseed(1001); return fades(voice(.5, t => lerp(150, 100, t / .4), UH, t => env(t, .02, 9), .35)); };
const painAgh = () => { reseed(1002); return fades(voice(.8, t => lerp(200, 125, t / .7), AH, t => env(t, .03, 4.5), .4)); };
function painHeavy() {
  reseed(1003); const out = buf(1.9);
  mixInto(out, voice(.5, t => lerp(230, 170, t / .4), AH, t => env(t, .01, 7), .5));
  mixInto(out, voice(1.3, t => lerp(120, 70, t / 1.2) * (1 + .15 * white() * Math.min(1, t)), NG, t => env(t, .15, 2.2) * .7, .3), .45);
  return fades(out);
}
function breathing() {
  reseed(1004); const out = buf(7.5), n = pink();
  const inF = biquad("bp", 1700, 1.2), outF = biquad("bp", 900, .9);
  for (let i = 0; i < out.length; i++) { const t = i / R, c = t % 1.5, inhale = c < .6 ? Math.sin(Math.PI * c / .6) : 0, exhale = c >= .65 ? Math.sin(Math.PI * (c - .65) / .8) : 0;
    const x = n(); out[i] = inF(x) * inhale * .9 + outF(x) * exhale * 1.2; }
  return fades(out, .1, .3);
}
function cough() {
  reseed(1005); const out = buf(1.8);
  for (const [at, a] of [[.05, 1], [.42, .8], [.75, .6]]) { mixInto(out, voice(.25, () => 130, AH, t => env(t, .004, 14), 1.6), at, a); }
  return fades(out);
}
function bite() {
  reseed(1101); const out = buf(1.2);
  for (let k = 0; k < 26; k++) { const at = .05 + .15 * rnd(), a = .4 + .6 * rnd(), bp = biquad("bp", 2500, 1.5); add(out, at, .004, u => bp(white()) * a * env(u, .0002, 1200)); }
  const sq = biquad("lp", 800); add(out, .08, .45, u => sq(white()) * 1.6 * (.5 + .5 * Math.sin(TAU * 25 * u)) * env(u, .02, 7));
  const tr = biquad("bp", 3000, 2); add(out, .25, .45, u => { tr.set(lerp(3000, 700, u / .45), 2); return tr(white()) * (rnd() < .6 ? 1 : .2) * 1.3 * env(u, .03, 5); });
  add(out, .06, .2, u => .6 * Math.sin(TAU * 90 * u) * env(u, .003, 25));
  return fades(out);
}
function rustle(out, at, sec, level, centre = 3500) { const bp = biquad("bp", centre, .8), g = smooth(sec, .06, 0, 1); add(out, at, sec, u => bp(white()) * level * clamp(g(u) * 2 - .6, 0, 1)); }
function struggle() {
  reseed(1102); const out = buf(2.6);
  rustle(out, 0, 2.5, 1.1);
  mixInto(out, voice(.4, t => lerp(170, 130, t / .35), UH, t => env(t, .02, 8), .4), .3, .7);
  mixInto(out, voice(.5, t => lerp(190, 120, t / .45), AH, t => env(t, .02, 6), .4), 1.3, .8);
  const sc = biquad("bp", 900, 1); add(out, .9, .25, u => sc(white()) * env(u, .01, 14)); add(out, 1.9, .25, u => sc(white()) * env(u, .01, 14));
  return fades(out);
}
function eat() {
  reseed(1201); const out = buf(3);
  for (const at of [.1, .9, 1.8]) { const bp = biquad("bp", 3200, 1); for (let k = 0; k < 40; k++) { const a = rnd(), d = .12 * rnd(); add(out, at + d, .004, u => bp(white()) * a * env(u, .0002, 900) * Math.exp(-d * 12)); } }
  for (let t = .35; t < 2.9; t += .22) { const lp = biquad("lp", 600); add(out, t, .15, u => lp(white()) * .7 * Math.sin(Math.PI * u / .15)); }
  return fades(out);
}
function drink() {
  reseed(1202); const out = buf(3.4);
  for (const at of [.1, .65, 1.2, 1.75]) { const f = biquad("bp", 420, 3); add(out, at, .22, u => f(Math.sin(TAU * lerp(230, 110, u / .12) * u) * (u < .12 ? 1 : 0) + white() * .2) * 2.5 * env(u, .005, 14)); }
  mixInto(out, voice(.8, () => 110, AH, t => env(t, .1, 4) * .5, 2.5), 2.4, .6); // "ahh"
  return fades(out);
}
function bandage() {
  reseed(1203); const out = buf(1.4), bp = biquad("bp", 2200, .7);
  for (let i = Math.floor(.1 * R); i < Math.floor(.95 * R); i++) { const t = i / R; out[i] = bp(white()) * (rnd() < .25 ? 1 : .1) * Math.sin(Math.PI * (t - .1) / .85) * 1.6; }
  rustle(out, .95, .4, .5, 2800);
  return fades(out);
}
function crafting() {
  reseed(1204); const out = buf(4);
  rustle(out, 0, 2, .7, 3000);
  for (let k = 0; k < 7; k++) { const at = .1 + 1.8 * rnd(), list = rnd() < .5 ? modes.wood : modes.metal, sc = 1.4 + rnd(), a = .25 * rnd() + .1; add(out, at, .6, u => a * ring(list, u, sc) * Math.exp(-u * 6)); }
  for (const at of [2.3, 2.75, 3.2]) add(out, at, .7, u => .6 * ring(modes.metal, u, .9) + .5 * white() * env(u, .0005, 200));
  return fades(out);
}
function zipper() {
  reseed(1205); const out = buf(1), bp = biquad("bp", 4000, 2);
  let t = .05; while (t < .6) { const rate = lerp(90, 260, (t - .05) / .55); add(out, t, .002, u => bp(white()) * env(u, .0001, 3000) * 2); t += 1 / rate; }
  rustle(out, .6, .35, .4, 2500);
  return fades(out);
}
function flashlight() {
  reseed(1206); const out = buf(1.2);
  for (const at of [.1, .75]) add(out, at, .1, u => .9 * white() * env(u, .0002, 1500) + .5 * ring(modes.plastic, u));
  return fades(out);
}
function dryFire() { reseed(1207); const out = buf(.6); add(out, .05, .3, u => .7 * ring(modes.smallMetal, u) + .6 * white() * env(u, .0002, 2000)); add(out, .12, .2, u => .4 * ring(modes.smallMetal, u, .8)); return fades(out); }

// ---------- 05 interface (dark, quiet) ----------
function ui(name) {
  reseed(1300 + name.length); const out = buf(name === "level-up" ? 2.5 : 1);
  // Click and confirm are tactile, not tonal (playtest: the old 1700 Hz tick and two-note chime rang like a bell on every
  // tap): a soft noise snap plus a short low body, like a switch. Only notify (story goal) and level-up keep a bell.
  if (name === "click" || name === "confirm") {
    const press = (at, level, body, bright) => { const bp = biquad("bp", bright, 1.2), lp = onePole(4200);
      add(out, at, .09, u => lp(.9 * bp(white()) * env(u, .0003, 700) + ring(body, u) * env(u, .0008, 1)) * level); };
    if (name === "click") { press(.01, 1, [[540, .55, 120], [1260, .25, 190], [260, .35, 80]], 3000); press(.034, .3, [[700, .3, 170]], 3800); }
    else { press(.01, 1, [[190, .7, 48], [430, .5, 70], [980, .22, 130]], 2400); press(.052, .45, [[520, .35, 110], [240, .3, 70]], 3200); }
    return out.subarray(0, Math.ceil((name === "click" ? .1 : .16) * R));
  }
  if (name === "open" || name === "close") { const bp = biquad("bp", 300, 2); add(out, .02, .25, u => { bp.set(name === "open" ? lerp(300, 1400, u / .25) : lerp(1400, 300, u / .25), 2); return bp(white()) * 1.4 * Math.sin(Math.PI * u / .25); });
    add(out, name === "open" ? .2 : .02, .2, u => .7 * Math.sin(TAU * 120 * u) * env(u, .003, 25)); }
  if (name === "error") { const s1 = saw(), s2 = saw(), lp = onePole(600); for (const at of [.02, .3]) add(out, at, .22, u => lp(s1(110) + s2(116.5)) * .5 * env(u, .005, 10)); }
  if (name === "notify") add(out, .02, .95, u => .7 * ring(modes.bell, u, hz(64)));
  if (name === "level-up") [57, 60, 64, 69].forEach((n, k) => add(out, .02 + k * .17, 2, u => .5 * ring(modes.bell, u, hz(n))));
  return name === "level-up" || name === "notify" ? reverb(out, halls.house, .3) : out;
}

// ---------- 07 music ----------
function pad(out, notes, at, sec, level = .2) {
  for (const n of notes) for (const d of [-.07, 0, .06]) {
    const s = saw(), lp = biquad("lp", 700, .8), f = hz(n + d), lfo = rnd() * TAU;
    add(out, at, sec + 2, u => { if (u * R % 64 < 1) lp.set(600 + 300 * Math.sin(TAU * .1 * u + lfo), .8); return lp(s(f)) * level * Math.min(1, u / 2) * (u > sec ? Math.max(0, 1 - (u - sec) / 2) : 1); });
  }
}
function tension2() {
  reseed(1401); const out = buf(27);
  [[45, 48, 52], [41, 45, 48], [38, 41, 45], [40, 44, 47]].forEach((chord, k) => pad(out, chord, k * 6, 6, .12));
  pad(out, [33], 0, 24, .15);
  for (let t = .5; t < 24; t += 1) add(out, t, .5, u => .5 * Math.sin(TAU * 52 * u) * (env(u, .01, 12) + .6 * env(u - .22, .01, 14)));
  return fades(reverb(out, halls["cinema-hall"], .35), 1, 2);
}
function nightTheme() {
  reseed(1402); const out = buf(32), scale = [45, 48, 50, 52, 55, 57, 60, 62, 64, 67];
  pad(out, [33, 40], 0, 29, .08);
  for (let t = 1; t < 29; t += .8 + rnd() * 1.6) { const f = hz(scale[Math.floor(rnd() * scale.length)]), a = .2 + .2 * rnd();
    add(out, t, 3.5, u => a * (Math.sin(TAU * f * u) * Math.exp(-u * 1.3) + .3 * Math.sin(TAU * 2 * f * u) * Math.exp(-u * 2.5) + .1 * Math.sin(TAU * 3.01 * f * u) * Math.exp(-u * 4)) * Math.min(1, u / .004)); }
  return fades(reverb(out, halls["cinema-hall"], .45), 1, 2);
}
function dangerRising() {
  reseed(1403); const out = buf(22);
  let t = 0, beat = 0;
  while (t < 20) { const bpm = lerp(100, 160, t / 20), step = 60 / bpm / 2, n = [33, 33, 33, 34][beat % 4], f = hz(n), s = saw(), lp = biquad("lp", lerp(400, 1400, t / 20), 1.5);
    add(out, t, step * .95, u => lp(s(f) + .5 * s(f * 2)) * .3 * env(u, .005, 8)); if (beat % 2 === 0) add(out, t, .3, u => .6 * Math.sin(TAU * lerp(90, 45, u / .1) * u) * env(u, .002, 18)); t += step; beat++; }
  for (const n of [57, 58, 59]) { const s = saw(), lp = biquad("lp", 1500); add(out, 8, 12, u => lp(s(hz(n) * (1 + .01 * u))) * .07 * (u / 12) ** 2); }
  add(out, 20, 2, u => .8 * white() * env(u, .001, 4)); // cut-off hit
  return fades(reverb(out, halls.house, .25), .01, .5);
}
function violin() {
  reseed(1404); const out = buf(13), melody = [[62, .9], [65, .9], [69, 1.6], [67, .8], [65, .8], [64, 1.2], [62, 2.6]];
  const src = saw(), body = [[280, 2, 1], [520, 3, .7], [1500, 3, .6], [3000, 2, .35]].map(([f, q, g]) => [biquad("bp", f, q), g]), bow = biquad("bp", 3500, .8), tilt = onePole(6000);
  let t = .3; const notes = melody.map(([n, d]) => { const r = [t, d, hz(n)]; t += d; return r; });
  for (let i = 0; i < out.length; i++) {
    const tt = i / R, cur = notes.find(([at, d]) => tt >= at && tt < at + d + (d > 2 ? 1.5 : .05)); if (!cur) { out[i] = 0; continue; }
    const [at, d, f] = cur, u = tt - at, vib = 1 + .006 * Math.sin(TAU * 5.6 * u) * Math.min(1, u / .35);
    const g = Math.min(1, u / .08) * (u > d ? Math.max(0, 1 - (u - d) / 1.5) : 1) * (.8 + .2 * Math.sin(TAU * .7 * u));
    const x = tilt(src(f * vib)) * g + bow(white()) * .08 * g; let s = x * .2; for (const [bp, gg] of body) s += bp(x) * gg; out[i] = s;
  }
  return fades(reverb(out, halls.cave, .4), .05, 2);
}

// ================= v2: changes asked in the first listening review =================
const DRY = .45; // formant Q scale: lower = less ringing ("menos eco")
function rain2(sec, intensity, indoor, drops) {
  reseed(111 + intensity * 7 + (indoor ? 3 : 0));
  const out = buf(sec), bed = pink(), hp = biquad("hp", 400), lp = biquad("lp", indoor ? 1000 : 3000 + 3000 * intensity), swell = smooth(sec, 2.5, .8, 1);
  for (let i = 0; i < out.length; i++) out[i] = lp(hp(bed())) * (.35 + .4 * intensity) * swell(i / R);
  const rate = ((indoor ? 120 : 60) + 400 * intensity) * drops;
  for (let t = 0; t < sec; t += -Math.log(1 - rnd()) / rate) {
    const f = 2000 + 3000 * rnd(), q = biquad("bp", indoor ? f * .3 : f, 2), a = (.1 + .9 * rnd() ** 3) * (indoor ? .18 : .6);
    add(out, t, .006, u => q(white()) * a * env(u, .0005, 900));
    if (rnd() < .1 && !indoor) { const b = 900 + 1500 * rnd(), a2 = .12 * rnd(); add(out, t + .002, .03, u => a2 * Math.exp(-u * 140) * Math.sin(TAU * b * (u + 12 * u * u))); }
  }
  if (indoor) for (let t = .8; t < sec; t += 1.4 + rnd() * 2) { const d = .9 + rnd() * .2, a = .08 + .08 * rnd(); add(out, t, .2, u => a * ring(modes.wood, u, 2.2, d)); }
  return fades(out, .8, .8);
}
function wind2(sec, gusts, whistle) {
  reseed(212 + gusts * 10 + (whistle ? 5 : 0));
  const out = buf(sec), nb = brown(), np = pink(), bp = biquad("bp", 450, 1), wh = biquad("bp", 1000, 35), lp = onePole(1800);
  const centre = smooth(sec, 2.2, 250, 550 + 300 * gusts), level = smooth(sec, gusts ? 1.8 : 3.5, gusts ? .45 : .7, 1), pitch = smooth(sec, 2.5, 800, 1150);
  for (let i = 0; i < out.length; i++) {
    const t = i / R; if (i % 32 === 0) { bp.set(centre(t), 1); if (whistle) wh.set(pitch(t), 35); }
    const g = level(t) ** 1.3, n = .7 * nb() + .3 * np();
    out[i] = lp(bp(n) * g * 1.4 + .2 * n * g * .3) + (whistle ? wh(white()) * .45 * clamp((g - .6) * 2, 0, 1) : 0);
  }
  return fades(out, 1.5, 1.5);
}
function skid2() {
  reseed(716);
  const out = buf(1.5), bp = biquad("bp", 900, 3.5), grit = biquad("bp", 2200, .9), rumble = biquad("lp", 250);
  for (let i = 0; i < out.length; i++) { const t = i / R, g = Math.min(1, t / .08) * Math.max(0, 1 - t / 1.35) ** 1.5;
    bp.set(950 - 200 * t, 3.5); out[i] = (bp(white()) * 1.1 + grit(white()) * .45 + rumble(white()) * .6) * g; }
  return fades(out, .01, .2);
}
function tap2() {
  reseed(911);
  const out = buf(3.2), n = pink(), bp = biquad("bp", 1300, 1), gur = smooth(3.2, .1, .6, 1);
  add(out, .1, .3, u => .18 * Math.sin(TAU * (180 + 20 * Math.sin(TAU * 9 * u)) * u) * Math.sin(Math.PI * u / .3));
  for (let i = Math.floor(.35 * R); i < out.length; i++) { const t = i / R, g = Math.min(1, (t - .35) / .2) * (t > 2.3 ? Math.max(0, 1 - (t - 2.3) / .35) : 1); out[i] += bp(n()) * g * gur(t) * .9; }
  for (let t = .4; t < 2.5; t += -Math.log(1 - rnd()) / 18) { const f = 300 + 900 * rnd(), a = .07 * rnd(); add(out, t, .03, u => a * Math.sin(TAU * f * (u + 15 * u * u)) * Math.exp(-u * 120)); }
  for (const t of [2.8, 3.05]) add(out, t, .06, u => .15 * Math.sin(TAU * 1400 * (u + 8 * u * u)) * Math.exp(-u * 120));
  return fades(out, .01, .1);
}
function drip2() {
  reseed(912);
  const out = buf(6);
  for (let t = .3; t < 5.6; t += .85 + .3 * rnd()) { const f = 1100 + 500 * rnd(); add(out, t, .05, u => .5 * Math.sin(TAU * f * (u + 10 * u * u)) * Math.exp(-u * 140) + .12 * white() * env(u, .0005, 600)); }
  return reverb(out, halls["small-room"], .12);
}
const enamel = [[3100, 1, 220], [4700, .6, 300], [6900, .4, 380]];
function bite2() {
  reseed(1111); const out = buf(1.1);
  for (const [at, a] of [[.03, 1], [.085, .7]]) add(out, at, .05, u => a * (ring(enamel, u) * .9 + white() * env(u, .0001, 3000) * .6)); // teeth clack
  for (let k = 0; k < 18; k++) { const at = .1 + .12 * rnd(), a = .3 + .5 * rnd(), bp = biquad("bp", 2000, 1.5); add(out, at, .004, u => bp(white()) * a * env(u, .0002, 1200)); }
  const sq = biquad("lp", 700); add(out, .1, .4, u => sq(white()) * 1.2 * (.5 + .5 * Math.sin(TAU * 22 * u)) * env(u, .02, 8));
  const tr = biquad("bp", 2400, 1.5); add(out, .3, .4, u => { tr.set(lerp(2400, 600, u / .4), 1.5); return tr(white()) * (rnd() < .6 ? 1 : .2) * env(u, .03, 6); });
  return fades(out);
}
function breathing2() {
  reseed(1114); const out = buf(7.5), n = pink();
  const inF = biquad("bp", 850, 1), outF = biquad("bp", 450, .8), lp = onePole(1800);
  for (let i = 0; i < out.length; i++) { const t = i / R, c = t % 1.5, inhale = c < .6 ? Math.sin(Math.PI * c / .6) : 0, exhale = c >= .65 ? Math.sin(Math.PI * (c - .65) / .8) : 0;
    const x = n(); out[i] = lp(inF(x) * inhale * .8 + outF(x) * exhale * 1.3); }
  return fades(out, .1, .3);
}
function cough2() {
  reseed(1115); const out = buf(2.4), lp = onePole(2200);
  for (const [at, a] of [[.05, 1], [.55, .75], [1.15, .5]]) mixInto(out, voice(.22, t => lerp(115, 90, t / .2), AH, t => env(t, .004, 22), 2.2, DRY), at, a);
  mixInto(out, breathing2().slice(0, R * .9).map((v, i) => v * .35), 1.45);
  return fades(out.map(v => lp(v)));
}
function crafting2() {
  reseed(1214); const out = buf(3.6), lp = onePole(3500);
  rustle(out, 0, 2, .6, 2200);
  for (let k = 0; k < 7; k++) { const at = .1 + 1.8 * rnd(), list = rnd() < .6 ? modes.wood : modes.metal, sc = .8 + .4 * rnd(), a = .25 * rnd() + .1; add(out, at, .25, u => a * ring(list, u, sc) * Math.exp(-u * 22)); }
  for (const at of [2.3, 2.7, 3.1]) add(out, at, .3, u => .6 * ring(modes.metal, u, .6) * Math.exp(-u * 16) + .5 * white() * env(u, .0005, 300));
  return fades(out.map(v => lp(v)));
}
function drink2() {
  reseed(1212); const out = buf(3);
  for (const at of [.1, .62, 1.14, 1.66]) { const f = biquad("bp", 380, 1.2); add(out, at, .14, u => f(Math.sin(TAU * lerp(220, 110, u / .1) * u) * (u < .1 ? 1 : 0) + white() * .15) * 2.5 * env(u, .005, 28)); }
  mixInto(out, voice(.45, () => 105, AH, t => env(t, .05, 9) * .5, 2.5, DRY), 2.25, .5);
  return fades(out);
}
function eat2() {
  reseed(1211); const out = buf(3);
  for (const at of [.1, .9, 1.8]) { const bp = biquad("bp", 1600, .8); for (let k = 0; k < 22; k++) { const a = .6 * rnd(), d = .08 * rnd(); add(out, at + d, .004, u => bp(white()) * a * env(u, .0002, 1400) * Math.exp(-d * 16)); } }
  for (let t = .3; t < 2.9; t += .2) { const lp = biquad("lp", 500); add(out, t, .16, u => lp(white()) * .9 * Math.sin(Math.PI * u / .16)); }
  return fades(out);
}
function struggle2() {
  reseed(1112); const out = buf(2.6);
  rustle(out, 0, 2.5, 1, 2800);
  mixInto(out, voice(.3, t => lerp(170, 130, t / .3), UH, t => env(t, .02, 14), .4, DRY), .3, .7);
  mixInto(out, voice(.35, t => lerp(190, 120, t / .35), AH, t => env(t, .02, 11), .4, DRY), 1.3, .8);
  const sc = biquad("bp", 900, 1); add(out, .9, .2, u => sc(white()) * env(u, .01, 20)); add(out, 1.9, .2, u => sc(white()) * env(u, .01, 20));
  return fades(out);
}
const painGrunt2 = () => { reseed(1011); return fades(voice(.32, t => lerp(150, 105, t / .3), UH, t => env(t, .015, 16), .35, DRY), .005, .04); };
const painAgh2 = () => { reseed(1012); return fades(voice(.5, t => lerp(200, 130, t / .45), AH, t => env(t, .02, 9), .4, DRY), .005, .05); };
function painHeavy2() {
  reseed(1013); const out = buf(1.4);
  mixInto(out, voice(.35, t => lerp(230, 170, t / .3), AH, t => env(t, .01, 11), .5, DRY));
  mixInto(out, voice(.95, t => lerp(120, 75, t / .9) * (1 + .12 * white() * Math.min(1, t)), NG, t => env(t, .1, 3.6) * .7, .3, DRY), .35);
  return fades(out);
}
function dryFire2() { reseed(1217); const out = buf(.35); const fast = enamel.map(([f, a, d]) => [f * .9, a, d * 1.5]); add(out, .03, .1, u => .7 * ring(fast, u) + .5 * white() * env(u, .0002, 2500)); add(out, .085, .08, u => .3 * ring(fast, u, .75)); return fades(out, .002, .02); }
function violin2() {
  // Sadder and less like an organ: slower minor phrase, bow pressure swells, slides between notes, late vibrato, rosin scratch.
  reseed(1414); const out = buf(17), melody = [[62, 1.4], [65, 1.1], [64, 1.6], [62, 1.1], [61, 1.4], [62, 1.2], [57, 3.2]];
  const src = saw(), body = [[290, 2.5, 1], [480, 3, .6], [1250, 2.5, .55], [2700, 2, .3]].map(([f, q, g]) => [biquad("bp", f, q), g]), bow = biquad("bp", 3000, .7), tilt = onePole(5000);
  let t = .3; const notes = melody.map(([n, d]) => { const r = [t, d, hz(n)]; t += d; return r; });
  let f = notes[0][2];
  for (let i = 0; i < out.length; i++) {
    const tt = i / R, k = notes.findIndex(([at, d], j) => tt >= at && (tt < at + d || j === notes.length - 1)); if (k < 0) { out[i] = 0; continue; }
    const [at, d, target] = notes[k], u = tt - at, last = k === notes.length - 1;
    f += (target - f) * (1 - Math.exp(-1 / (R * .06)));       // slide to the next note
    const vib = 1 + .009 * Math.sin(TAU * 5.1 * u) * clamp((u - .3) / .4, 0, 1);
    const swell = Math.sin(Math.PI * clamp(u / d, 0, 1)) ** .6 * .7 + .3;   // bow pressure rises and falls per note
    const g = Math.min(1, u / .12) * (last ? Math.max(0, 1 - Math.max(0, u - d + 1.2) / 2) : 1) * swell;
    const scratch = white() * env(u, .002, 40) * .25;
    const x = tilt(src(f * vib)) * g + bow(white()) * (.1 + .1 * swell) * g + scratch * g; let s = x * .12; for (const [bp, gg] of body) s += bp(x) * gg; out[i] = s;
  }
  return fades(reverb(out, halls.cave, .3), .05, 2);
}
function hordeWithVoices() {
  reseed(1515);
  const base = readWav(path.join(currentPack, "new", "horde.wav")), out = new Float32Array(Math.ceil(R * 5)); mixInto(out, base, 0, .7);
  const clips = ["lcz_zombie_01", "lcz_zombie_09", "lcz_zombie_19", "lcz_zombie_20", "lcz_zombie_23", "lcz_zombie_08", "lcz_zombie_14", "lcz_zombie_21"];
  clips.forEach((name, k) => {
    const v = readWav(path.join(zwav, name + ".wav")), lp = onePole(700 + 500 * rnd()), at = .1 + k * .45 + .3 * rnd(), g = .25 + .15 * rnd(), rate = .9 + .15 * rnd();
    const pitched = Float32Array.from({length: Math.floor(v.length / rate)}, (_, i) => { const x = i * rate, j = Math.floor(x); return lerp(v[j] ?? 0, v[j + 1] ?? 0, x - j); });
    mixInto(out, pitched.map(s => lp(s)), at, g);
  });
  return fades(reverb(out, halls.outdoors, .3), .3, 1);
}
function deathDecay(name) {
  const v = readWav(path.join(zwav, name + ".wav")), lp = onePole(6000), len = v.length / R;
  return fades(v.map((s, i) => { const t = i / R, k = t / len; lp.set(lerp(6000, 900, k)); return lp(s) * Math.exp(-3.2 * k); }), .002, .05);
}

// ================= v3: changes asked in the second listening review =================
const DRIER = .25;
const fadeAway = (x, k = 3, from = 5000, to = 900) => { const lp = onePole(from), n = x.length; return x.map((s, i) => { const u = i / n; lp.set(lerp(from, to, u)); return lp(s) * Math.exp(-k * u); }); };
function rainIndoor3(sec) {
  reseed(131);
  const out = buf(sec), bed = pink(), hp = biquad("hp", 250), lp = biquad("lp", 800), swell = smooth(sec, 2.5, .8, 1);
  for (let i = 0; i < out.length; i++) out[i] = lp(hp(bed())) * .6 * swell(i / R);
  for (let t = 0; t < sec; t += -Math.log(1 - rnd()) / 110) {
    const q = biquad("bp", 300 + 500 * rnd(), 1.5), a = (.1 + .9 * rnd() ** 3) * .2;
    add(out, t, .01, u => q(white()) * a * env(u, .001, 500));
  }
  for (let t = 1; t < sec; t += 1.6 + rnd() * 2.2) { const a = .07 + .06 * rnd(); add(out, t, .15, u => a * ring(modes.wood, u, 1.1, .95 + .1 * rnd())); }
  return fades(out, .8, .8);
}
function bite3() {
  reseed(1131); const out = buf(1.1), lp = onePole(2200);
  const lowEnamel = [[1700, 1, 260], [2500, .6, 320], [3400, .3, 400]];
  for (const [at, a] of [[.03, 1], [.085, .7]]) add(out, at, .04, u => a * (ring(lowEnamel, u) * .8 + white() * env(u, .0001, 3000) * .3));
  for (let k = 0; k < 14; k++) { const at = .1 + .12 * rnd(), a = .3 + .4 * rnd(), bp = biquad("bp", 1300, 1.5); add(out, at, .004, u => bp(white()) * a * env(u, .0002, 1200)); }
  const sq = biquad("lp", 600); add(out, .1, .4, u => sq(white()) * 1.3 * (.5 + .5 * Math.sin(TAU * 22 * u)) * env(u, .02, 8));
  const tr = biquad("bp", 1600, 1.5); add(out, .3, .4, u => { tr.set(lerp(1600, 500, u / .4), 1.5); return tr(white()) * (rnd() < .6 ? 1 : .2) * env(u, .03, 6); });
  return fades(out.map(v => lp(v)));
}
function cough3() {
  reseed(1135); const out = buf(2.2), lp = onePole(1800);
  for (const [at, a] of [[.05, 1], [.55, .75], [1.15, .5]]) mixInto(out, voice(.16, t => lerp(110, 90, t / .15), AH, t => env(t, .004, 34), 2.4, DRIER), at, a);
  mixInto(out, breathing2().slice(0, R * .8).map(v => v * .3), 1.35);
  return fades(out.map(v => lp(v)));
}
function eat3() {
  reseed(1231); const out = buf(3);
  for (const at of [.1, .9, 1.8]) { const lp = biquad("lp", 900); add(out, at, .12, u => lp(white()) * 1.2 * env(u, .002, 30)); add(out, at, .08, u => .35 * Math.sin(TAU * 140 * u) * env(u, .002, 40)); }
  for (let t = .3; t < 2.9; t += .2) { const lp = biquad("lp", 420); add(out, t, .16, u => lp(white()) * .9 * Math.sin(Math.PI * u / .16)); }
  return fades(out);
}
function struggle3() {
  reseed(1132); const out = buf(2.8);
  rustle(out, 0, 2.6, .8, 2400);
  [["lcz_zombie_03", .15, .8], ["lcz_zombie_13", 1.25, .7]].forEach(([n, at, g]) => { const v = readWav(path.join(zwav, n + ".wav")), lp = onePole(4000); mixInto(out, fadeAway(v, 1.5, 4000, 1800).map(s => lp(s)), at, g); });
  const sc = biquad("bp", 800, 1); for (const at of [.9, 1.9, 2.3]) add(out, at, .2, u => sc(white()) * env(u, .01, 20));
  return fades(out);
}
const painGrunt3 = () => { reseed(1031); return fades(fadeAway(voice(.32, t => lerp(150, 105, t / .3), UH, t => env(t, .015, 10), .35, DRIER)), .005, .03); };
const painAgh3 = () => { reseed(1032); return fades(fadeAway(voice(.55, t => lerp(200, 130, t / .5), AH, t => env(t, .02, 5), .4, DRIER)), .005, .03); };
function painHeavy3() {
  reseed(1033); const out = buf(1.4);
  mixInto(out, voice(.35, t => lerp(230, 170, t / .3), AH, t => env(t, .01, 9), .5, DRIER));
  mixInto(out, voice(1, t => lerp(120, 75, t / .95) * (1 + .12 * white() * Math.min(1, t)), NG, t => env(t, .1, 2.5) * .7, .3, DRIER), .35);
  return fades(fadeAway(out, 2.5), .005, .03);
}
function hordeSteps() {
  // Crowd of shuffling feet (the game's own soft steps, many walkers, muffled) plus far voices; no clicky synth pulses.
  reseed(1535);
  const sec = 6, out = buf(sec), dir = path.join(currentPack, "new", "footsteps");
  const steps = fs.readdirSync(dir).filter(f => /^step_(grass|gravel|sand)_take\d\.wav$/.test(f)).map(f => readWav(path.join(dir, f)));
  for (let w = 0; w < 18; w++) {           // walkers, each dragging feet at its own pace
    const pace = .7 + .5 * rnd(), g = .12 + .18 * rnd(), lpF = 600 + 900 * rnd();
    for (let t = rnd() * pace; t < sec; t += pace * (.85 + .3 * rnd())) {
      const s = steps[Math.floor(rnd() * steps.length)], rate = .7 + .2 * rnd(), lp = onePole(lpF);
      const st = Float32Array.from({length: Math.floor(s.length / rate)}, (_, i) => { const x = i * rate, j = Math.floor(x); return lerp(s[j] ?? 0, s[j + 1] ?? 0, x - j); });
      mixInto(out, st.map(v => lp(v)), t, g);
    }
  }
  const drone = brown(), dlp = biquad("lp", 160); for (let i = 0; i < out.length; i++) out[i] += dlp(drone()) * .25;
  ["lcz_zombie_01", "lcz_zombie_09", "lcz_zombie_19", "lcz_zombie_20", "lcz_zombie_23", "lcz_zombie_08", "lcz_zombie_14", "lcz_zombie_21"].forEach((name, k) => {
    const v = readWav(path.join(zwav, name + ".wav")), lp = onePole(600 + 400 * rnd()), rate = .9 + .15 * rnd();
    const p = Float32Array.from({length: Math.floor(v.length / rate)}, (_, i) => { const x = i * rate, j = Math.floor(x); return lerp(v[j] ?? 0, v[j + 1] ?? 0, x - j); });
    mixInto(out, p.map(s => lp(s)), .2 + k * .6 + .3 * rnd(), .2 + .1 * rnd());
  });
  return fades(reverb(out, halls.outdoors, .25), .8, 1);
}

// ================= v4: changes asked in the third listening review =================
function rainLight4(sec) {
  // Less "wind": the low hiss bed is thinner and higher, so the drops carry the sound.
  reseed(141);
  const out = buf(sec), bed = pink(), hp = biquad("hp", 1800), lp = biquad("lp", 6000);
  for (let i = 0; i < out.length; i++) out[i] = lp(hp(bed())) * .12;
  for (let t = 0; t < sec; t += -Math.log(1 - rnd()) / 18) {
    const f = 2200 + 3000 * rnd(), q = biquad("bp", f, 2), a = (.15 + .85 * rnd() ** 3) * .6;
    add(out, t, .006, u => q(white()) * a * env(u, .0005, 900));
    if (rnd() < .12) { const b = 1000 + 1400 * rnd(), a2 = .12 * rnd(); add(out, t + .002, .03, u => a2 * Math.exp(-u * 140) * Math.sin(TAU * b * (u + 12 * u * u))); }
  }
  return fades(out, .8, .8);
}
function breeze4(sec) {
  // The quiet v3 breeze plus soft, high, intermittent whistles of air passing edges.
  const base = wind2(sec, 0, false); reseed(242);
  let p = 0; for (const v of base) p = Math.max(p, Math.abs(v)); const out = base.map(v => v / p);
  for (let t = 1 + rnd() * 2; t < sec - 2; t += 2.5 + rnd() * 3.5) {
    const len = 1.2 + rnd() * 1.6, f0 = 1500 + 1100 * rnd(), drift = smooth(len, .4, .9, 1.12), a = .1 + .08 * rnd(), bp = biquad("bp", f0, 28), bp2 = biquad("bp", f0 * 1.5, 30);
    add(out, t, len, u => { if ((u * R) % 32 < 1) { bp.set(f0 * drift(u), 28); bp2.set(f0 * 1.5 * drift(u), 30); } return (bp(white()) * 1.6 + bp2(white()) * .7) * a * Math.sin(Math.PI * u / len) ** 2; });
  }
  return out;
}
function bite4() {
  // The v3 bite under a real infected snarl.
  const out = buf(1.6); mixInto(out, bite3(), .05, 1);
  const v = readWav(path.join(zwav, "lcz_zombie_04.wav")), lp = onePole(5000);
  mixInto(out, fadeAway(v, 1.8, 5000, 1500).map(s => lp(s)), 0, .8);
  return fades(out);
}
function cough4() {
  // Each cough fades out, and the fit itself fades: strong, weaker, weakest.
  reseed(1145); const out = buf(2.4), lp = onePole(1800);
  for (const [at, a] of [[.05, 1], [.55, .6], [1.1, .35]]) mixInto(out, fadeAway(voice(.2, t => lerp(110, 85, t / .2), AH, t => env(t, .004, 24), 2.4, DRIER), 3.5, 3000, 600), at, a);
  mixInto(out, breathing2().slice(0, R * .8).map(v => v * .25), 1.4);
  return fades(fadeAway(out.map(v => lp(v)), 1.2, 4000, 1500));
}
// ================= v5: cough cut and shaped from real infected groans =================
function loudest(x, len) { // start of the loudest window of `len` samples
  let best = 0, at = 0, sum = 0;
  for (let i = 0; i < x.length; i++) { sum += x[i] * x[i]; if (i >= len) sum -= x[i - len] * x[i - len]; if (i >= len && sum > best) { best = sum; at = i - len; } }
  return at;
}
function coughFromGroan() {
  reseed(1155); const out = buf(2.4), lp = onePole(2600), hp = biquad("hp", 140);
  const sources = ["lcz_zombie_05", "lcz_zombie_11", "lcz_zombie_22"];
  [[.05, 1, .2], [.55, .65, .18], [1.05, .4, .16]].forEach(([at, a, len], k) => {
    const v = readWav(path.join(zwav, sources[k] + ".wav")), n = Math.floor(len * R), s = loudest(v, n);
    const rate = 1.08; // a touch higher so it reads as a person, not the monster
    const cut = Float32Array.from({length: Math.floor(n / rate)}, (_, i) => { const x = s + i * rate, j = Math.floor(x); return lerp(v[j] ?? 0, v[j + 1] ?? 0, x - j); });
    // Cough shape: hard burst in 8 ms, then a quick fade that also darkens.
    const shaped = cut.map((x, i) => { const t = i / R; return x * Math.min(1, t / .008) * Math.exp(-t * 14); });
    mixInto(out, fadeAway(shaped, 1.5, 4000, 900), at, a);
  });
  mixInto(out, breathing2().slice(0, R * .8).map(v => v * .2), 1.35);
  return fades(out.map(v => lp(hp(v))));
}
// ================= final list: the approved version of every recorded cue =================
// Loops are cut from the middle of a longer render (no fade in or out); the game crossfades copies at run time.
function loopable(make, seconds) {
  const whole = make(seconds + 4), from = Math.floor(1.5 * R);
  return whole.slice(from, from + Math.floor(seconds * R));
}
function generatorRun(sec) {
  reseed(802);
  const hum = engine(sec, () => [3600, .5], {cyl: 1, stroke: 2, roughness: .15, body: [160, 520, 1600], intake: .4});
  const whine = saw(), lp = onePole(1500);
  return hum.map(v => v * 1.2 + lp(whine(3600 / 60 * 4)) * .06);
}
function dripLoop(sec) {
  reseed(913);
  const out = buf(sec);
  for (let t = .3; t < sec; t += .85 + .3 * rnd()) { const f = 1100 + 500 * rnd(); add(out, t, .05, u => .5 * Math.sin(TAU * f * (u + 10 * u * u)) * Math.exp(-u * 140) + .12 * white() * env(u, .0005, 600)); }
  return reverb(out, halls["small-room"], .12).slice(0, out.length);
}
const slice = (x, from, to, fadeOut = .25) => { const a = Math.floor(from * R), b = Math.floor(to * R); return fades(x.slice(a, b), .005, fadeOut); };
const gen = generator();
const list = [
  // ambience loops
  ["rain-light", loopable(rainLight4, 14), .45], ["rain-heavy", loopable(s => rain2(s, .6, false, .5), 14), .89],
  ["rain-indoor", loopable(rainIndoor3, 14), .6], ["wind-breeze", loopable(breeze4, 16), .18],
  ["wind-gusts", loopable(s => wind2(s, 1, false), 16), .18], ["wind-storm", loopable(s => wind2(s, 1, true), 16), .09],
  ["night", loopable(nightInsects, 16), .45], ["fire", loopable(s => fire(s, true), 12), .89],
  ["engine", loopable(s => engine(s, () => [820, .15]), 6), .89], ["generator-run", loopable(generatorRun, 6), .89],
  ["drip", loopable(dripLoop, 6), .7],
  // one-shots
  ["thunder-near", thunder(true), .89], ["thunder-far", thunder(false), .89], ["molotov", molotov(), .89],
  ["car-start", carStart(), .89], ["car-skid", skid2(), .45],
  ["generator-start", slice(gen, 0, 2.9), .89], ["generator-stop", slice(gen, 9.3, 12, 1), .89],
  ["tap-run", tap2(), .45],
  ["pain-light", painGrunt3(), .89], ["pain-hard", painAgh3(), .89], ["pain-heavy", painHeavy3(), .89],
  ["bitten", bite4(), .89], ["grabbed", struggle3(), .89], ["breathless", breathing2(), .7], ["cough", coughFromGroan(), .7],
  ["eat", eat3(), .89], ["drink", drink2(), .89], ["bandage", bandage(), .89], ["craft", crafting2(), .89],
  ["zip", zipper(), .89], ["flashlight", flashlight(), .89], ["dry-fire", dryFire2(), .7],
  ...["click", "open", "close", "confirm", "error", "notify", "level-up"].map(n => ["ui-" + n, ui(n), .6]),
  // music and set pieces
  ["tension", tension2(), .8], ["night-theme", nightTheme(), .8], ["danger", dangerRising(), .8], ["violin", violin2(), .8],
  ["horde", hordeSteps(), .85],
];
for (const [name, samples, peak] of list) wav(name, samples, peak);
console.log(written.map(w => w.join(" | ")).join("\n"));
