"use strict";
// Renders every generated Soundscape cue to WAV (used by generate.js for the horde footsteps).
// Usage: node render-game.js <game/soundscape.js> <outdir>/new 1
const fs = require("fs"), vm = require("vm"), path = require("path");
const [src, outDir, extra] = process.argv.slice(2);
const n = () => ({connect(x){return x}, frequency:{value:0}, gain:{value:0}, pan:{value:0}});
let got;
const ctx = {state:"running", destination:{},
  createBuffer(c,l,r){ const d = new Float32Array(l); return {rate:r, getChannelData:() => d}; },
  createBufferSource(){ return {...n(), playbackRate:{value:1}, start(){ got = this.buffer; this.onended?.(); }, stop(){}}; },
  createGain:n, createBiquadFilter:n, createStereoPanner:n};
const audio = vm.runInContext(fs.readFileSync(src,"utf8")+"\nSoundscape",
  vm.createContext({Recordings:{}, Level:{seeded:s => () => (s = s*16807%2147483647)/2147483647}, performance}));
const kinds = [...fs.readFileSync(src,"utf8").match(/const configs = \{([\s\S]*?)\n  \};/)[1].matchAll(/([a-zA-Z]+):\{seconds/g)].map(m => m[1]);
function wav(file, samples, rate) {
  let peak = 0; for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const gain = peak > 0 ? .89/peak : 1, b = Buffer.alloc(44+samples.length*2);
  samples.forEach((v,i) => b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v*gain))*32767), 44+i*2));
  b.write("RIFF",0); b.writeUInt32LE(36+samples.length*2,4); b.write("WAVEfmt ",8); b.writeUInt32LE(16,16);
  b.writeUInt16LE(1,20); b.writeUInt16LE(1,22); b.writeUInt32LE(rate,24); b.writeUInt32LE(rate*2,28);
  b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write("data",36); b.writeUInt32LE(samples.length*2,40);
  fs.mkdirSync(path.dirname(file), {recursive:true}); fs.writeFileSync(file,b);
}
const name = k => k.replace(/[A-Z]/g, c => "-"+c.toLowerCase());
function render(kind, extraCue, file) {
  const seen = [];
  for (let i = 0; i < 80; i++) {
    audio.play(ctx, {kind, x:0, y:0, ...extraCue}, {x:0,y:0});
    if (!seen.includes(got)) seen.push(got);
  }
  seen.forEach((buffer,i) => wav(file + (seen.length > 1 ? "_take" + (i+1) : "") + ".wav", buffer.getChannelData(0), buffer.rate));
  return seen.length;
}
const report = [];
for (const kind of kinds) report.push([kind, "", render(kind, {}, path.join(outDir, name(kind)))]);
if (extra) {
  for (const kind of ["crash","hammer","doorClose","doorSlam","strike"]) for (const material of ["wood","metal","stone"])
    report.push([kind, material, render(kind, {material}, path.join(outDir, "impacts", name(kind)+"_"+material))]);
  for (const surface of ["grass","sand","gravel","concrete","wood","water","puddle"])
    report.push(["step", surface, render("stepHard", {surface}, path.join(outDir, "footsteps", "step_"+surface))]);
}
console.log(JSON.stringify(report));
