"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

async function run() {
  const sources = [], fetched = [], decoded = [];
  const clock = {t: 0, now() { return this.t; }};   // test time: voices of one kind are spaced out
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
    Level:{seeded:seed => () => (seed = seed*16807%2147483647)/2147483647}, atob, performance:clock,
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
  const zombie = (role,options,advance = 5000) => { clock.t += advance; return audio.play(ctx,{
    kind:"zombie.common."+role,entity:"town:1",x:3,y:0,muffled:true,...options
  },{x:0,y:0}); };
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
  audio.stop(ctx);
  const beforeRange = sources.length;
  await zombie("attack",{x:21});
  assert.equal(sources.length,beforeRange);
  for (let index = 0; index < 10; index++) await zombie("idle");
  assert.equal(sources.length,beforeRange+2,"at most two background groans at once");
  for (let index = 0; index < 5; index++) await zombie("attack");
  assert.equal(sources.length,beforeRange+3,"at most three infected voices at once");
  audio.stop(ctx);
  await zombie("idle"); const spacedFrom = sources.length; sources.at(-1).onended();
  await zombie("idle",{},500);
  assert.equal(sources.length,spacedFrom,"the same kind of groan waits 2.5 s");
  await zombie("idle",{},2500);
  assert.equal(sources.length,spacedFrom+1);
  audio.stop(ctx);
  const pending = zombie("hit");
  audio.stop(ctx);
  await pending;
  assert.equal(sources.length,spacedFrom+1);
  console.log("Recorded cues, offline decoding, codec fallback, event mapping, distance mix, generated effects, voice limits and mute OK");
}

// Recorded files, ambience loops, room reverb, single-instance music and the dying-voice fade.
async function generated() {
  const fetched = [], started = [], params = [];
  const param = value => { const p = {value, events: []}; for (const name of ["setValueAtTime", "linearRampToValueAtTime", "exponentialRampToValueAtTime", "setTargetAtTime"])
    p[name] = (v, t) => { p.events.push([name, v, t]); if (name === "setTargetAtTime") p.value = v; }; params.push(p); return p; };
  const node = () => ({connect(next) { this.next = next; (this.outs ??= []).push(next); return next; }, disconnect() {}, frequency: param(0), gain: param(1), pan: param(0)});
  const ctx = {
    state: "running", destination: {}, currentTime: 0, sampleRate: 8000,
    async decodeAudioData(bytes) { return {duration: bytes.byteLength, length: 10, getChannelData: () => new Float32Array(10)}; },
    createBuffer(channels, length, rate) { const data = new Float32Array(length); return {rate, duration: length / rate, getChannelData: () => data}; },
    createBufferSource() { const source = {...node(), playbackRate: param(1), start(when) { this.when = when; started.push(this); }, stop() { this.stopped = true; }}; return source; },
    createGain: node, createBiquadFilter: node, createStereoPanner: node,
    createConvolver() { const c = node(); c.convolver = true; return c; }
  };
  const files = {rainLight: "audio/rain-light.mp3", rainIndoor: "audio/rain-indoor.mp3", tension: "audio/tension.mp3", painLight: "audio/pain-light.mp3", engine: "audio/engine.mp3",
    eat: ["audio/eat.mp3", "audio/eat-22.mp3"], breathless: "audio/breathless.mp3", uiClick: "audio/ui-click.mp3",
    stepConcrete: ["audio/step-concrete-1.mp3", "audio/step-concrete-2.mp3"]};
  const sandbox = vm.createContext({Recordings: files, Level: {seeded: seed => () => (seed = seed * 16807 % 2147483647) / 2147483647}, atob, performance,
    async fetch(url) { fetched.push(url); if (url.endsWith("eventos.json")) return {ok: true, async json() { return {events: {"zombie.common.death": {files_ogg: ["z/death_1.ogg"], files_mp3: ["z/death_1.mp3"]}}}; }};
      return {ok: true, async arrayBuffer() { return new ArrayBuffer(url.includes("rain") || url.includes("engine") ? 6 : url.includes("tension") ? 30 : url.includes("eat-22") ? 2 : url.includes("step-concrete") ? 3 + Number(url.includes("-2.")) : 1); }}; }});
  const audio = vm.runInContext(fs.readFileSync(path.join(__dirname, "../game/soundscape.js"), "utf8") + "\nSoundscape", sandbox);
  await audio.preload(ctx);
  assert.deepEqual(fetched.filter(url => url.startsWith("audio/")).sort(), ["audio/eat-22.mp3", "audio/eat.mp3", "audio/pain-light.mp3", "audio/step-concrete-1.mp3", "audio/step-concrete-2.mp3", "audio/ui-click.mp3"], "only short one-shots load at start");
  // Steps on a surface with recordings play them (a different take each time); other surfaces keep the synth.
  const stepTakes = []; for (let i = 0; i < 4; i++) { audio.play(ctx, {kind: "stepHard", surface: "concrete", x: 0, y: 0}, {x: 0, y: 0}); stepTakes.push(started.at(-1).buffer.duration); started.at(-1).onended?.(); }
  assert.ok(stepTakes.every(d => d === 3 || d === 4) && stepTakes.every((d, i) => i === 0 || d !== stepTakes[i - 1]), "recorded concrete steps alternate: " + stepTakes);
  audio.play(ctx, {kind: "stepHard", surface: "grass", x: 0, y: 0}, {x: 0, y: 0});
  assert.ok(started.at(-1).buffer.duration < 1, "grass keeps the synth step"); started.at(-1).onended?.();
  const voices = started.length; audio.play(ctx, {kind: "painLight", x: 0, y: 0}, {x: 0, y: 0}); audio.play(ctx, {kind: "painLight", x: 0, y: 0}, {x: 0, y: 0});
  assert.equal(started.length, voices + 1, "one player voice at a time");
  started.at(-1).onended();
  const eaten = []; for (let i = 0; i < 6; i++) { audio.play(ctx, {kind: "eat", x: 0, y: 0}, {x: 0, y: 0}); eaten.push(started.at(-1).buffer.duration); started.at(-1).onended?.(); }
  assert.ok(eaten.every((d, i) => i === 0 || d !== eaten[i - 1]), "a cue with two recordings alternates between them: " + eaten.join(","));
  const wait = () => new Promise(done => setTimeout(done, 5));
  audio.play(ctx, {kind: "tension", x: 0, y: 0}, {x: 0, y: 0}); await wait(); await wait();
  assert.ok(fetched.includes("audio/tension.mp3"), "music loads on first use");
  const music = started.at(-1);
  assert.equal(music.buffer.duration, 30, "the recorded tension plays once loaded");
  const count = started.length; audio.play(ctx, {kind: "tension", x: 0, y: 0}, {x: 0, y: 0}); await wait();
  assert.equal(started.length, count, "the tension piece never stacks on itself");
  music.onended(); audio.play(ctx, {kind: "tension", x: 0, y: 0}, {x: 0, y: 0});
  assert.equal(started.length, count + 1, "it plays again once finished");
  const before = started.length; audio.play(ctx, {kind: "thunderNear", x: 0, y: 0}, {x: 0, y: 0}); await wait();
  assert.equal(started.length, before, "a file-only cue without its file stays silent");
  // Ambience: the loop starts once its file is decoded, copies overlap by the crossfade, and it is released after silence.
  audio.ambience(ctx, {rainLight: 1}); await wait();
  audio.ambience(ctx, {rainLight: 1});
  const rain = started.filter(s => s.buffer?.duration === 6);
  assert.equal(rain.length, 1, "the rain loop starts");
  ctx.currentTime = 4.5; audio.ambience(ctx, {rainLight: 1});
  const layers = started.filter(s => s.buffer?.duration === 6 && !s.loop);
  assert.equal(layers.length, 2, "the next copy is scheduled before the first ends");
  assert.ok(Math.abs(layers[1].when - 4.5) < 1e-9, "copies overlap by 1.5 s");
  ctx.currentTime = 5; audio.ambience(ctx, {}); ctx.currentTime = 9; audio.ambience(ctx, {});
  assert.ok(layers.every(layer => layer.stopped), "a silent loop is released");
  audio.ambience(ctx, {engine: {level: 1, rate: 1.6}}); await wait(); audio.ambience(ctx, {engine: {level: 1, rate: 1.6}});
  const engine = started.at(-1);
  assert.ok(engine.loop && engine.loopEnd > engine.loopStart && engine.playbackRate.value === 1.6, "the engine loops natively and follows the speed");
  // Room reverb: shots send to the room, footsteps half as much, voices not at all.
  audio.setRoom(ctx, "cave");
  const sendOf = kind => { audio.play(ctx, {kind, x: 1, y: 0}, {x: 0, y: 0}); const volume = started.at(-1).next.next;
    return volume.outs.find(out => out.next?.convolver)?.gain.value ?? 0; };
  const shot = sendOf("shot"), step = sendOf("stepHard");
  assert.ok(shot > 0 && Math.abs(step - shot / 2) < 1e-9 && sendOf("twig") === 0, "room sends: shot " + shot + ", step " + step);
  audio.setRoom(ctx, null);
  assert.equal(sendOf("shot"), 0, "no room, no reverb");
  await audio.play(ctx, {kind: "zombie.common.death", entity: "a:1", x: 1, y: 0}, {x: 0, y: 0});
  const dying = started.at(-1), fade = dying.next.next.gain.events, darken = dying.next.frequency.events;
  assert.ok(fade.some(([name, value]) => name === "exponentialRampToValueAtTime" && value < dying.next.next.gain.value * .1) &&
    darken.some(([name, value]) => name === "exponentialRampToValueAtTime" && value === 900), "a dying infected fades and darkens");
  ctx.currentTime = 20; audio.ambience(ctx, {rainLight: 1}); await wait(); audio.ambience(ctx, {rainLight: 1});
  const outdoorLevel = started.filter(source => source.buffer?.duration === 6 && !source.loop).at(-1).next.next.gain.value;
  assert.ok(Math.abs(outdoorLevel - .35 * .25) < 1e-9, "outdoor rain sits at a quarter of its first level: " + outdoorLevel);
  const indoorStart = started.length;
  ctx.currentTime = 30; audio.ambience(ctx, {rainIndoor: 1}); await wait(); audio.ambience(ctx, {rainIndoor: 1});
  const indoorLevel = started.slice(indoorStart).filter(source => !source.loop).at(-1).next.next.gain.value;
  // The indoor file is ~20 dB louder than the outdoor light rain, so its gain sits far below (it must never sound louder inside).
  assert.ok(Math.abs(indoorLevel - .16 * .25) < 1e-9 && indoorLevel < outdoorLevel / 2, "indoor rain is quieter than outdoor: " + indoorLevel);
  // Melee family: whoosh, flesh (blunt or edged), axe in wood, hammer on a nail — generated takes, never silent.
  for (const kind of ["swing", "hitBlunt", "hitBlade", "chopWood", "hammer"]) {
    const n = started.length; audio.play(ctx, {kind, x: 0, y: 0}, {x: 0, y: 0});
    const clip = started.at(-1), data = clip.buffer.getChannelData(0);
    assert.equal(started.length, n + 1, kind + " plays"); assert.ok(data.some(v => Math.abs(v) > .05), kind + " is audible"); clip.onended();
  }
  // Under a roof the world is quieter; the UI click is not.
  const levelOf = kind => { audio.play(ctx, {kind, x: 0, y: 0}, {x: 0, y: 0}); const s = started.at(-1); s.onended(); return s.next.next.gain.value; };
  const openSlam = levelOf("doorSlam"), openClick = levelOf("uiClick");
  audio.setIndoor(ctx, true);
  const inSlam = levelOf("doorSlam"), inClick = levelOf("uiClick");
  assert.ok(Math.abs(inSlam - openSlam * .7) < 1e-9 && inClick === openClick, "indoors the world drops to 70%, UI stays: " + [openSlam, inSlam, openClick, inClick]);
  audio.setIndoor(ctx, false);
  assert.equal(levelOf("doorSlam"), openSlam);
  // The single gasp recording comes out as different breaths: pitch varies and some trail away.
  const rates = new Set(); let fades = 0;
  for (let i = 0; i < 24; i++) { audio.stop(ctx); started.forEach(s => s.onended?.()); ctx.currentTime += 3; performance.now = (base => () => base + i * 3000)(performance.now());
    audio.play(ctx, {kind: "breathless", x: 0, y: 0}, {x: 0, y: 0}); await wait(); await wait();
    const g = started.at(-1); if (g.buffer?.duration !== 1) continue;
    rates.add(g.playbackRate.value.toFixed(3)); if (g.next.next.gain.events.some(([name]) => name === "exponentialRampToValueAtTime")) fades++; g.onended(); }
  assert.ok(rates.size >= 3 && fades > 0, "gasp variants: " + rates.size + " pitches, " + fades + " fades");
  console.log("Recorded files load lazily, music never stacks, loops crossfade and release, engine follows speed, room reverb by cue, dying voice fades OK");
}

// Every recorded file exists and is a known cue, so the single-file build can embed it.
function catalogue() {
  const manifest = fs.readFileSync(path.join(__dirname, "../game/recordings.js"), "utf8");
  const recordings = vm.runInNewContext(manifest + "\nRecordings");
  const cues = vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../game/soundscape.js"), "utf8") + "\nSoundscape.cues()", {Recordings: recordings, Level: {}, performance});
  for (const [id, files] of Object.entries(recordings)) for (const file of [].concat(files)) {
    assert.match(file, /^audio\/[a-z0-9_-]+\.(mp3|ogg)$/, id);
    assert.ok(fs.existsSync(path.join(__dirname, "../game", file)), file + " exists");
    assert.ok(cues.includes(id), id + " has a cue in soundscape.js");
  }
  assert.ok(Object.keys(recordings).length >= 45);
  // Taps click, they never ring (playtest: a bell on every item tap was noise). The two tap sounds stay tiny one-shots
  // (the old chime was ~5.8 KB), and only the achievement moments (skill level up, story goal done) use a bell.
  for (const id of ["uiClick", "uiConfirm", "uiOpen", "uiClose"]) {   // menus that open (a door's actions, the pack) click too
    const size = fs.statSync(path.join(__dirname, "../game", recordings[id])).size;
    assert.ok(size < 2500, id + " is a short click, not a chime: " + size + " bytes");
  }
  const sources = ["game.js", "sim.js"].map(f => fs.readFileSync(path.join(__dirname, "../game", f), "utf8")).join("\n");
  assert.deepEqual(sources.match(/"ui(Notify|LevelUp)"/g).sort(), ['"uiLevelUp"', '"uiNotify"'], "bells only for level up and goals");
  assert.match(sources, /goalsDone[^\n]*uiSound\("uiNotify"\)/, "the goal bell rings only when a story goal is done");
  // GUI and menus are only a click: no zipper or synth tone for a panel or the start of a run, and every interface
  // sound the game code asks for is a click cue (or a bell for an achievement).
  const game = fs.readFileSync(path.join(__dirname, "../game/game.js"), "utf8");
  assert.ok(!/createOscillator/.test(game), "no synth tone in the interface");
  const uiKinds = new Set([...game.matchAll(/"ui[A-Z][a-zA-Z]*"|uiSound\("([a-zA-Z]+)"/g)].map(m => m[1] ?? m[0].slice(1, -1)));
  assert.deepEqual([...uiKinds].sort(), ["uiClick", "uiClose", "uiConfirm", "uiNotify", "uiOpen"], "interface sounds: " + [...uiKinds]);
  // Round 9: no synth scream or generated night music; doors, concrete and indoor steps are recorded (several takes each).
  assert.ok(!("nightTheme" in recordings) && !cues.includes("nightTheme"), "the generated night music is gone");
  assert.ok([].concat(recordings.painHard).every(file => !/pain-hard/.test(file)), "no synth scream for a medium hit");
  for (const id of ["doorOpen", "stepConcrete", "stepFloor"]) assert.ok(Array.isArray(recordings[id]) && recordings[id].length >= 4, id);
  console.log("Recorded cue catalogue OK");
}

// CC0 takes of December 2026: hard and heavy pain alternate, W3 is the positional screamer alert (the synth alarm while it is
// not ready), Wilhelm rolls 10% per screamer death with the audio-only RNG and never stacks on W3, one death vocal per death.
async function screamerAudio() {
  const sources = [], fetched = [];
  const clock = {t: 0, now() { return this.t; }};
  const size = {"ouch_01": 5, "ouch_02": 7, "witch_3": 9, "screamer_wilhelm": 11, "death_1": 13};
  const node = () => ({connect(next) { this.next = next; return next; }, disconnect() {}, frequency: {value: 0}, gain: {value: 1}, pan: {value: 0}});
  const ctx = {
    state: "running", destination: {}, currentTime: 0,
    async decodeAudioData(bytes) { return {recorded: bytes.byteLength, duration: bytes.byteLength / 100, length: 10, getChannelData: () => new Float32Array(10)}; },
    createBuffer(channels, length, rate) { const data = new Float32Array(length); return {rate, duration: length / rate, getChannelData: () => data}; },
    createBufferSource() { const source = {...node(), playbackRate: {value: 1}, start() { sources.push(this); }, stop() {}}; return source; },
    createGain: node, createBiquadFilter: node, createStereoPanner: node
  };
  const Recordings = {painHard: ["audio/lcz_ouch_01.ogg", "audio/lcz_ouch_02.ogg"], painHeavy: ["audio/lcz_ouch_01.ogg", "audio/lcz_ouch_02.ogg"],
    screamerAlarm: "audio/lcz_witch_3.ogg", screamerWilhelm: "audio/lcz_screamer_wilhelm.ogg"};
  const events = {"zombie.common.death": {files_ogg: ["z/death_1.ogg"], files_mp3: ["z/death_1.mp3"]}};
  const sandbox = vm.createContext({Recordings, Level: {seeded: seed => () => (seed = seed * 16807 % 2147483647) / 2147483647}, atob, performance: clock,
    async fetch(url) {
      fetched.push(url);
      if (url.endsWith("eventos.json")) return {ok: true, async json() { return {events}; }};
      const key = Object.keys(size).find(name => url.includes(name)) ?? "";
      return {ok: true, async arrayBuffer() { return new ArrayBuffer(size[key] ?? 4); }};
    }});
  const audio = vm.runInContext(fs.readFileSync(path.join(__dirname, "../game/soundscape.js"), "utf8") + "\nSoundscape", sandbox);
  const settle = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
  const play = cue => audio.play(ctx, {x: 0, y: 0, ...cue}, {x: 0, y: 0});
  const last = () => sources.at(-1);
  const end = () => { last()?.onended?.(); };
  const recorded = () => last()?.buffer?.recorded;

  assert.equal(audio.wilhelmRoll(0.099), true, "0.099 selects Wilhelm");
  assert.equal(audio.wilhelmRoll(0.1), false, "0.100 does not");

  // Pain: hard and heavy alternate between the two takes and never repeat back to back.
  await audio.preload(ctx); await settle();
  const takes = [];
  for (const kind of ["painHard", "painHeavy", "painHard", "painHeavy", "painHard", "painHeavy"]) { clock.t += 1000; const n = sources.length; play({kind}); assert.notEqual(sources.length, n, "each pain plays"); takes.push(recorded()); end(); }
  assert.ok(takes.every(t => t === 5 || t === 7) && takes.every((t, i) => i === 0 || t !== takes[i - 1]), "ouch takes alternate: " + takes);

  // W3 before it is decoded (a context that has not preloaded it): the old synth alarm, and W3 is asked for once.
  const cold = {...ctx}, playCold = cue => audio.play(cold, {x: 0, y: 0, ...cue}, {x: 0, y: 0});
  clock.t = 20000;
  playCold({kind: "screamerAlarm"});
  assert.equal(sources.at(-1).buffer.recorded, undefined, "not ready: the old alarm, never the W3 file");
  assert.ok(fetched.includes("audio/lcz_witch_3.ogg"), "W3 is loaded for the next alert");
  end(); await settle();
  // Afterwards W3 plays, and a second screamer within 2.5 s does not stack it.
  clock.t = 21000; play({kind: "screamerAlarm"});
  assert.equal(recorded(), 9, "W3 plays once decoded");
  const count = sources.length; end();
  clock.t = 22000; play({kind: "screamerAlarm"});
  assert.equal(sources.length, count, "a second screamer within 2.5 s does not stack W3");
  end();

  // Wilhelm: 10% per screamer death, audio-only roll. Selected: Wilhelm alone, never with the common death vocal.
  const ctxMath = vm.runInContext("Math", sandbox), realRandom = ctxMath.random, setRandom = value => { ctxMath.random = value; };
  setRandom(() => 0.05);
  clock.t = 40000;
  play({kind: "zombie.common.death", screamer: true, entity: "fields:1"}); await settle();
  assert.ok(fetched.includes("audio/lcz_screamer_wilhelm.ogg") && !fetched.includes("z/death_1.ogg"), "selected: Wilhelm instead of the common death vocal");
  assert.equal(recorded(), 11, "Wilhelm plays once decoded");
  end();
  setRandom(() => 0.5);
  fetched.length = 0; clock.t = 60000;
  play({kind: "zombie.common.death", screamer: true, entity: "fields:2"}); await settle();
  assert.ok(!fetched.includes("audio/lcz_screamer_wilhelm.ogg"), "not selected: no Wilhelm");
  setRandom(() => 0.05);
  fetched.length = 0; clock.t = 61000;
  play({kind: "zombie.common.death", entity: "fields:3"}); await settle();
  assert.ok(!fetched.includes("audio/lcz_screamer_wilhelm.ogg"), "ordinary deaths never roll Wilhelm");
  setRandom(realRandom);

  // Wilhelm never stacks on W3: a W3 alert in the last 4.7 s holds it back.
  clock.t = 80000; play({kind: "screamerAlarm"}); end();
  const before = sources.length; clock.t = 81000;
  setRandom(() => 0.05);
  play({kind: "zombie.common.death", screamer: true, entity: "fields:4"}); await settle();
  assert.notEqual(sources.at(-1).buffer?.recorded, 11, "no Wilhelm over a W3 alert");
  assert.equal(sources.length, before + 1, "the common death vocal plays instead");
  setRandom(realRandom);
  console.log("screamer audio: ouch takes alternate; W3 positional with the synth fallback and no stacking; Wilhelm 10% roll (0.099 yes, 0.100 no), one death vocal");
}

run().then(generated).then(catalogue).then(screamerAudio).catch(error => { console.error(error); process.exitCode = 1; });
