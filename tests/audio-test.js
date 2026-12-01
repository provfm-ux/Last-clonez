"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

async function run() {
  const sources = [], fetched = [], decoded = [];
  const events = JSON.parse(fs.readFileSync(path.join(__dirname,"../game/catalogo/eventos.json"),"utf8")).events;
  const node = () => ({connect(next) { this.next = next; return next; }, frequency:{value:0}, gain:{value:0}, pan:{value:0}});
  const ctx = {
    state:"running", destination:{},
    async decodeAudioData(bytes) { decoded.push(bytes.byteLength); return {recorded:bytes.byteLength}; },
    createBuffer(channel,length,rate) { const channelData = new Float32Array(length); return {rate,getChannelData:() => channelData}; },
    createBufferSource() {
      const source = {...node(),playbackRate:{value:1},start(when) { this.when = when; sources.push(this); },stop() { this.stopped = true; }};
      return source;
    },
    createGain:node,createBiquadFilter:node,createStereoPanner:node
  };
  const sandbox = vm.createContext({
    Recordings:{near:"audio/near.wav",tin:"audio/missing.wav",glass:"data:audio/wav;base64,AQID"},
    Level:{seeded:seed => () => (seed = seed*16807%2147483647)/2147483647}, atob, performance,
    async fetch(url) {
      fetched.push(url);
      if (url.endsWith("eventos.json")) return {ok:true,async json() { return {events}; }};
      const clip = /_(\d+)\.mp3$/.exec(url);
      return {ok:!url.endsWith("missing.wav") && !url.endsWith(".ogg"),
        async arrayBuffer() { return new ArrayBuffer(clip ? Number(clip[1])+100 : 4); }};
    }
  });
  const script = fs.readFileSync(path.join(__dirname,"../game/soundscape.js"),"utf8");
  const audio = vm.runInContext(script+"\nSoundscape",sandbox);
  await Promise.all([audio.preload(ctx),audio.preload(ctx)]);
  assert.deepEqual(fetched.sort(),["audio/missing.wav","audio/near.wav","catalogo/eventos.json"]);
  assert.deepEqual(decoded.sort(),[3,4]);
  const play = kind => {
    audio.play(ctx,{kind,x:1,y:0},{x:0,y:0});
    return sources.at(-1).buffer;
  };
  assert.equal(play("near").recorded,4);
  assert.equal(play("glass").recorded,3);
  assert.equal(typeof play("tin").getChannelData,"function");
  assert.equal(typeof play("wings").getChannelData,"function");
  audio.stop(ctx);
  assert.ok(sources.every(source => source.stopped));
  const zombie = (role,options) => audio.play(ctx,{
    kind:"zombie.common."+role,entity:"town:1",x:3,y:0,muffled:true,...options
  },{x:0,y:0});
  for (const role of ["idle","notice","chase","attack","hit","death"]) {
    await zombie(role);
    const clip = sources.at(-1);
    assert.ok(events["zombie.common."+role].files_mp3.some(file => clip.buffer.recorded === Number(/_(\d+)\.mp3$/.exec(file)[1])+100));
    assert.equal(clip.next.frequency.value,850);
    assert.ok(clip.next.next.next.pan.value > 0);
    assert.ok(clip.playbackRate.value >= .96 && clip.playbackRate.value <= 1.04);
    clip.onended();
  }
  const attackGain = async (x,muffled = false) => {
    await zombie("attack",{x,muffled});
    const source = sources.at(-1);
    source.onended();
    return source.next.next.gain.value;
  };
  const atFour = await attackGain(4);
  assert.ok(atFour <= .37*.1);
  assert.ok(await attackGain(1) > atFour*4);
  assert.ok(await attackGain(8) < atFour*.6);
  assert.ok(await attackGain(1,true) < await attackGain(1));
  const generated = ["doorOpen","doorClose","windowSlide","glassSmash","pry","hammer","stepSoft","stepHard","strike","shot","crash","idolClick","doorSlam","tension","tapSocial"];
  for (const kind of generated) {
    const samples = play(kind).getChannelData(0);
    const peak = samples.reduce((max,value) => Math.max(max,Math.abs(value)),0);
    assert.ok(peak > .01 && peak < 1,kind);
    assert.equal(samples.at(-1) < .005 && samples.at(-1) > -.005,true,kind);
    sources.at(-1).onended();
  }
  const takeOf = kind => { const buffer = play(kind); sources.at(-1).onended(); return buffer; };
  for (const kind of ["stepHard","strike","glassSmash"]) {
    const seen = new Set();
    let previous = takeOf(kind);
    seen.add(previous);
    for (let index = 0; index < 24; index++) {
      const next = takeOf(kind);
      assert.notEqual(next,previous,kind+" never repeats the same take twice in a row");
      seen.add(next); previous = next;
    }
    assert.ok(seen.size >= 3,kind+" rotates through several takes");
    const [a,b] = [...seen].map(buffer => buffer.getChannelData(0));
    assert.ok(a.some((value,index) => Math.abs(value-b[index]) > 1e-3),kind+" takes differ");
  }
  assert.equal(takeOf("glassSmash").rate,32000,"sharp cues are baked at 32 kHz");
  assert.equal(takeOf("glassSmash").getChannelData(0).length,Math.ceil(.53*32000));
  assert.equal(takeOf("tension").rate,16000,"drones stay at 16 kHz");
  assert.equal(takeOf("tension"),takeOf("tension"),"single-take cues reuse one buffer");
  const struck = (kind,material) => { audio.play(ctx,{kind,x:0,y:0,material},{x:0,y:0}); const b = sources.at(-1).buffer; sources.at(-1).onended(); return b; };
  for (const kind of ["crash","hammer","doorClose","doorSlam","strike"]) {
    const plain = struck(kind).getChannelData(0), wood = struck(kind,"wood").getChannelData(0), metal = struck(kind,"metal").getChannelData(0);
    assert.ok(metal.length > plain.length && wood.length === plain.length,kind+" metal rings on in a longer buffer");
    assert.ok(wood.some((value,index) => Math.abs(value-plain[index]) > 1e-3),kind+" wood changes the sound");
    for (const samples of [wood,metal,struck(kind,"stone").getChannelData(0)]) {
      const peak = samples.reduce((max,value) => Math.max(max,Math.abs(value)),0);
      assert.ok(peak > .05 && peak < 1 && Math.abs(samples.at(-1)) < .005,kind+" material take is clean");
    }
  }
  const stepOn = (surface,kind = "stepHard") => { audio.play(ctx,{kind,x:0,y:0,surface},{x:0,y:0}); const b = sources.at(-1).buffer; sources.at(-1).onended(); return b; };
  const stepPrints = [];
  for (const surface of ["grass","sand","gravel","concrete","wood","water","puddle"]) {
    const takesSeen = new Set();
    for (let index = 0; index < 12; index++) {
      const buffer = stepOn(surface,index % 2 ? "stepSoft" : "stepHard"), samples = buffer.getChannelData(0);
      const peak = samples.reduce((max,value) => Math.max(max,Math.abs(value)),0);
      assert.ok(peak > .15 && peak < .5 && Math.abs(samples.at(-1)) < .005 && buffer.rate === 32000,surface+" step is clean");
      takesSeen.add(buffer);
    }
    assert.ok(takesSeen.size >= 3,surface+" steps rotate takes");
    stepPrints.push([...takesSeen][0].getChannelData(0));
  }
  for (let a = 0; a < stepPrints.length; a++) for (let b = a+1; b < stepPrints.length; b++)
    assert.ok(stepPrints[a].length !== stepPrints[b].length || stepPrints[a].some((v,i) => Math.abs(v-stepPrints[b][i]) > 1e-3),"surfaces differ");
  assert.equal(stepOn("lava").getChannelData(0).length,Math.ceil(.15*32000),"unknown surface keeps the old step");
  assert.equal(struck("crash","jelly").getChannelData(0).length,struck("crash").getChannelData(0).length,"unknown material keeps the plain recipe");
  assert.equal(struck("glassSmash","metal").getChannelData(0).length,Math.ceil(.53*32000),"only impact recipes take a material");
  audio.play(ctx,{kind:"doorSlam",x:1,y:0,delay:.5},{x:0,y:0});
  assert.equal(sources.at(-1).when,.5,"delayed cue starts later");
  sources.at(-1).onended();
  audio.play(ctx,{kind:"doorSlam",x:1,y:0},{x:0,y:0});
  assert.equal(sources.at(-1).when,undefined,"cue without delay starts now");
  sources.at(-1).onended();
  const gainOf = kind => { audio.play(ctx,{kind,x:0,y:0},{x:0,y:0}); const g = sources.at(-1).next.next.gain.value; sources.at(-1).onended(); return g; };
  const fullSlam = gainOf("doorSlam"), fullTension = gainOf("tension");
  audio.setVolumes({effects:.5, music:0});
  assert.ok(Math.abs(gainOf("doorSlam") - fullSlam * .25) < 1e-9, "effects slider is squared");
  const before = sources.length; audio.play(ctx,{kind:"tension",x:0,y:0},{x:0,y:0});
  assert.equal(sources.length, before, "music at zero plays nothing");
  assert.ok(Math.abs(gainOf("glassSmash") - gainOf("glassSmash")) < 1e-12 && fullTension > 0);
  const kept = audio.setVolumes({infected:2, effects:"x"});
  assert.equal(JSON.stringify(kept), JSON.stringify({music:0, effects:.5, infected:1}), "values are clamped and invalid ones ignored");
  audio.setVolumes({music:1, effects:1, infected:1});
  await zombie("idle");
  const first = sources.at(-1).buffer;
  await zombie("idle");
  assert.notEqual(sources.at(-1).buffer,first);
  const beforeRange = sources.length;
  await zombie("attack",{x:21});
  assert.equal(sources.length,beforeRange);
  for (let index = 0; index < 10; index++) await zombie("idle");
  assert.equal(sources.length,beforeRange+5);
  for (let index = 0; index < 5; index++) await zombie("attack");
  assert.equal(sources.length,beforeRange+8);
  audio.stop(ctx);
  const pending = zombie("hit");
  audio.stop(ctx);
  await pending;
  assert.equal(sources.length,beforeRange+8);
  console.log("Recorded cues, offline decoding, codec fallback, event mapping, distance mix, generated effects, voice limits and mute OK");
}

run().catch(error => { console.error(error); process.exitCode = 1; });
