"use strict";

const Soundscape = (() => {
  const buffers = new WeakMap(), playing = new WeakMap(), sampleRate = 16000, tau = 2 * Math.PI;
  // Sharp transients (glass, steps, hits) are baked at a higher rate so their crack and air survive; drones stay at 16 kHz.
  const crispRate = 32000;
  const crisp = new Set(["twig","tin","wings","glass","doorOpen","doorClose","windowSlide","glassSmash","pry","hammer",
    "stepSoft","stepHard","strike","shot","crash","idolClick","doorSlam","tapSocial"]);
  // Cues heard over and over get several baked takes (same recipe, different noise seed) so repeats stop sounding identical.
  const takes = {stepSoft:4,stepHard:4,strike:4,shot:3,crash:3,hammer:3,pry:3,glassSmash:3,doorOpen:3,doorClose:3,
    windowSlide:3,twig:3};
  const lastTake = new WeakMap();
  // Modal impacts: a struck object rings at a few inharmonic resonances [Hz, level, decay per second].
  // Wood thocks and dies fast, metal clangs and rings, stone is a dull short knock.
  const materials = {
    wood:{modes:[[190,1,24],[431,.62,31],[707,.41,42],[1183,.24,58]],ring:0},
    metal:{modes:[[523,1,5],[1372,.72,6.5],[2251,.5,8],[3483,.34,10],[4912,.2,13]],ring:.55},
    stone:{modes:[[262,1,42],[613,.48,58],[1489,.27,75]],ring:0}
  };
  // When each recipe strikes, how much of the final sound is the object's own ring, and how fast that ring dies
  // (damp multiplies every decay; playtest: only the hammer may ring long, the rest stays dry).
  const strikes = {crash:{at:[.02,.041,.112,.201],mix:.55,damp:2}, hammer:{at:[.012,.145,.331],mix:.55,damp:1},
    doorClose:{at:[.048],mix:.3,damp:2.4}, doorSlam:{at:[.02],mix:.5,damp:2}, strike:{at:[.027],mix:.35,damp:2.4}};
  const modal = (material,hits,t,detune,damp = 1) => {
    let sum = 0;
    for (let h = 0; h < hits.length; h++) {
      if (t < hits[h]) break;
      const since = t-hits[h], level = h ? .7 ** h : 1;
      for (const [hz,amp,decay] of material.modes) sum += level*amp*Math.exp(-decay*damp*since)*Math.sin(tau*hz*detune*since);
    }
    return sum;
  };
  const materialFor = (kind,name) => Object.hasOwn(strikes,kind) && Object.hasOwn(materials,name ?? "") ? name : "";
  const recordings = new WeakMap(), zombieBanks = new WeakMap();
  const maxVoices = 10;
  // Volume groups (audio-design): one 0..1 slider per group, applied squared so the whole slider travel is audible; 0 is silence.
  const volumes = {music:1, effects:1, infected:1};
  const group = cue => cue.kind === "tension" ? "music" :
    cue.kind.startsWith("zombie.") || cue.zombieVoice || ["near","distant","horde","tapSocial"].includes(cue.kind) ? "infected" : "effects";
  function setVolumes(values) {
    for (const key of Object.keys(volumes)) if (Number.isFinite(values?.[key])) volumes[key] = Math.min(1, Math.max(0, values[key]));
    return {...volumes};
  }
  const zombieGains = {idle:.19,notice:.29,chase:.22,attack:.37,hit:.33,death:.40};
  const configs = {
    distant:{seconds:2.4,gain:.27,cut:560}, near:{seconds:1.28,gain:.34,cut:1800},
    horde:{seconds:3.2,gain:.43,cut:990}, twig:{seconds:.57,gain:.37,cut:2500},
    tin:{seconds:1.34,gain:.31,cut:2250}, fungus:{seconds:1.38,gain:.36,cut:1300},
    crib:{seconds:1.45,gain:.24,cut:1700}, alarm:{seconds:1.9,gain:.32,cut:2200},
    wings:{seconds:.65,gain:.3,cut:2600}, heartbeat:{seconds:.8,gain:.36,cut:340},
    footsteps:{seconds:.85,gain:.29,cut:1250}, glass:{seconds:.65,gain:.24,cut:3000},
    stone:{seconds:.8,gain:.25,cut:1400},
    doorOpen:{seconds:.38,gain:.16,cut:3100}, doorClose:{seconds:.23,gain:.18,cut:2200},
    windowSlide:{seconds:.28,gain:.14,cut:3600}, glassSmash:{seconds:.53,gain:.21,cut:5900},
    pry:{seconds:.29,gain:.17,cut:3300}, hammer:{seconds:.45,gain:.17,cut:2800},
    stepSoft:{seconds:.14,gain:.026,cut:1350}, stepHard:{seconds:.15,gain:.030,cut:2300},
    strike:{seconds:.15,gain:.18,cut:2400}, shot:{seconds:.42,gain:.26,cut:4700},
    crash:{seconds:.49,gain:.23,cut:2700},
    idolClick:{seconds:.9,gain:.24,cut:2600}, doorSlam:{seconds:.75,gain:.3,cut:1900}, tension:{seconds:6.5,gain:.2,cut:700},
    tapSocial:{seconds:2.6,gain:.3,cut:3800}
  };

  const tone = (hz,t) => Math.sin(tau*hz*t);
  const tap = (t,at,decay) => t < at ? 0 : Math.exp(-(t-at)*decay);
  const breath = (t,length,rate) => Math.sin(Math.PI*Math.min(1,t/length)) ** 1.5 * (.69+.31*Math.sin(rate*t)**2);

  function makeBuffer(ctx, kind, take = 0, materialName = "") {
    const material = materials[materialName], impact = material && strikes[kind];
    const config = configs[kind], rate = crisp.has(kind) ? crispRate : sampleRate;
    // Metal keeps ringing after the recipe ends, so its buffer is longer.
    const seconds = config.seconds + (material?.ring ?? 0) / (impact?.damp ?? 1);
    const detune = 1 + (Level.seeded(take*911+kind.length)()-.5)*.06;
    const buffer = ctx.createBuffer(1,Math.ceil(seconds*rate),rate);
    const output = buffer.getChannelData(0);
    const rng = Level.seeded(kind.length * 137 + config.cut + take * 7919);
    // The noise smoothing was tuned per 16 kHz sample; rescale it so the colour is the same at any rate.
    const smooth = a => 1 - (1 - a) ** (sampleRate / rate), grainRate = smooth(.18), bodyRate = smooth(.055);
    let grain = 0, body = 0, previousNoise = 0;
    for (let i = 0; i < output.length; i++) {
      const t = i/rate, fuzz = 2*rng()-1;
      grain += (fuzz-grain)*grainRate;
      body += (grain-body)*bodyRate;
      const edge = (fuzz-previousNoise)*.5, texture = grain-body;
      previousNoise = fuzz;
      const voice = .55*tone(63+9*Math.sin(t*4),t) + .16*tone(130+11*Math.cos(t*4),t) + .13*tone(197,t);
      let sample = 0;
      switch (kind) {
        case "distant":
        case "near":
          sample = (voice*.5+grain*.7) * breath(t,config.seconds,9); break;
        case "horde": {
          const foot = Math.exp(-28*((t+.035)% .43)) + .54*Math.exp(-23*((t+.19)% .57));
          sample = ((grain*.72+.21*tone(77,t))*foot + .30*voice*breath(t,config.seconds,7)) * Math.min(1,t*5); break;
        }
        case "twig":
          sample = (.75*fuzz+.29*grain)*(.66*tap(t,.018,52)+.38*tap(t,.143,36)+.22*tap(t,.222,44)); break;
        case "tin": {
          const hit = tap(t,.01,13) + .47*tap(t,.21,14)+.37*tap(t,.40,15)+.23*tap(t,.57,18)+.16*tap(t,.72,20)+.10*tap(t,.85,22);
          sample = (.28*tone(666,t)+.18*tone(927,t)+.13*tone(1463,t)+.22*fuzz)*hit; break;
        }
        case "wings":
          sample = fuzz*.45*(tap(t,.04,16)+.7*tap(t,.25,16)+.5*tap(t,.43,18)); break;
        case "heartbeat":
          sample = tone(58,t)*(.8*tap(t,.04,22)+.55*tap(t,.22,25)); break;
        case "footsteps":
          sample = (.55*grain+.2*tone(94,t))*(tap(t,.04,17)+.75*tap(t,.41,19)); break;
        case "glass":
          sample = (.38*tone(1294,t)+.23*tone(2325,t))*(tap(t,.02,15)+.48*tap(t,.17,21)); break;
        case "doorOpen": {
          const latch = (.48*edge+.24*tone(1047,t))*tap(t,.011,140) +
            (.39*texture+.13*tone(721,t))*tap(t,.042,85);
          const hinge = (.51*texture+.065*tone(166,t))*breath(t,config.seconds,16);
          sample = latch + hinge; break;
        }
        case "doorClose":
          sample = (.38*tone(124,t)+.19*tone(218,t)+.45*body)*tap(t,.048,41) +
            (.48*texture+.16*edge)*tap(t,.054,89) + .18*edge*tap(t,.081,110); break;
        case "windowSlide":
          sample = (.63*texture+.13*edge)*breath(t,config.seconds,37) +
            (.40*texture+.16*tone(391,t))*tap(t,.215,57) + .19*edge*tap(t,.231,112); break;
        case "glassSmash": {
          const crack = (.67*edge+.61*texture)*tap(t,.008,110);
          const shards = .71*tap(t,.017,55)+.45*tap(t,.038,81)+.41*tap(t,.077,58)+
            .29*tap(t,.091,64)+.25*tap(t,.135,66)+.19*tap(t,.189,56)+.12*tap(t,.274,37);
          const shimmer = .14*tone(2311,t)+.095*tone(3289,t)+.07*tone(4471,t);
          sample = crack + (.76*edge+.34*texture+shimmer)*shards; break;
        }
        case "pry":
          sample = (.73*texture+.14*edge)*breath(t,config.seconds,49) +
            (.50*texture+.27*tone(256,t))*tap(t,.191,59) + .24*edge*tap(t,.208,110); break;
        case "hammer":
          sample = (.55*texture+.31*tone(216,t)+.16*tone(323,t)+.21*edge)*
            (tap(t,.012,67)+.68*tap(t,.145,73)+.48*tap(t,.331,58)); break;
        case "stepSoft":
          sample = (.54*texture+.16*edge)*(.69*tap(t,.013,55)+.5*tap(t,.032,41)+.29*tap(t,.067,55)) +
            (.82*body+.11*tone(88,t))*tap(t,.022,39); break;
        case "stepHard":
          sample = (.37*tone(101,t)+.17*tone(179,t)+.51*texture)*tap(t,.016,57) +
            (.65*texture+.11*edge)*tap(t,.055,45); break;
        case "strike":
          sample = (.47*texture+.33*tone(139,t)+.24*body)*tap(t,.027,54) +
            .23*edge*tap(t,.026,104); break;
        case "shot":
          sample = (.61*edge+.54*texture+.24*tone(167,t))*tap(t,.008,52) +
            (.52*body+.34*texture)*(.56*tap(t,.026,28)+.4*tap(t,.067,44)+.21*tap(t,.109,33)); break;
        case "crash":
          sample = (.61*texture+.39*body+.30*tone(97,t))*tap(t,.02,22) +
            (.52*texture+.21*edge+.13*tone(437,t))*
            (tap(t,.041,39)+.59*tap(t,.112,46)+.31*tap(t,.201,23)); break;
        case "stone": {
          const impact = tap(t,.03,34)+.5*tap(t,.15,40)+.28*tap(t,.27,46); // short clatter, no long tail
          sample = (.56*grain+.36*tone(224,t)+.14*tone(317,t))*impact; break;
        }
        case "fungus":
          sample = (.5*grain+.35*tone(43,t))*(.55*tap(t,.06,5)+.45*tap(t,.55,7)+.27*tap(t,.87,10)); break;
        case "crib":
          sample = (.4*tone(313+27*Math.sin(5*t),t)+.2*tone(681,t)+.29*grain)*breath(t,config.seconds,11); break;
        case "idolClick": // stone grinding under the idol, then the click of the mechanism and a low thud
          sample = (.5*texture+.12*tone(180,t))*breath(Math.min(t,.36),.36,23)*Number(t < .36) +
            (.7*edge+.25*tone(1830,t))*tap(t,.42,95) + (.5*tone(71,t)+.3*body)*tap(t,.45,9); break;
        case "doorSlam": // heavy door slammed shut, then the bolt throwing
          sample = .75*((.45*tone(68,t)+.3*tone(110,t)+.55*body)*tap(t,.02,14) + (.6*edge+.4*texture)*tap(t,.015,60) +
            (.35*tone(1400,t)+.4*edge)*tap(t,.28,120)); break;
        case "tension": { // low dissonant cluster that swells and pulses; retriggered every 6 s while trapped
          const swell = Math.sin(Math.PI*Math.min(1,t/config.seconds)) ** .8, pulse = .72+.28*Math.sin(tau*.55*t) ** 2;
          sample = (.32*tone(55,t)+.22*tone(58.3,t)+.15*tone(82.4,t)+.1*tone(116.5+3*Math.sin(t*.7),t)+.25*grain)*swell*pulse; break;
        }
        case "tapSocial": { // pint glasses knocked over at the tap, then the social's murmur sinks into groans
          const clinks = tap(t,.03,38)+.8*tap(t,.17,45)+.65*tap(t,.29,40)+.9*tap(t,.42,30)+.5*tap(t,.61,42);
          const glass = (.32*tone(2210,t)+.22*tone(3170,t)+.14*tone(4380,t)+.3*edge)*clinks;
          const murmur = (.42*grain+.18*voice)*breath(t,config.seconds,6)*Math.min(1,t*1.5);
          const groan = .32*tone(88+14*Math.sin(t*2.3),t)*Math.max(0,Math.min(1,(t-1)*1.6))*Math.min(1,(config.seconds-t)*3);
          sample = .7*(glass + murmur + groan); break;
        }
        case "alarm":
          sample = .5*(tone(910,t)+.4*tone(1710,t))*Number(t% .46 < .17)*Math.min(1,(config.seconds-t)*12); break;
      }
      if (impact) sample = sample*(1-impact.mix) + impact.mix*.42*modal(material,impact.at,t,detune,impact.damp);
      const fade = Math.max(0,Math.min(1,(seconds-t)*24));
      output[i] = sample*fade;
    }
    return buffer;
  }

  // Footsteps by surface: heel then toe, each surface its own texture. Loudness is set by the target peak.
  const steps = {grass:{seconds:.2,peak:.21}, sand:{seconds:.2,peak:.23}, gravel:{seconds:.24,peak:.38},
    concrete:{seconds:.16,peak:.42}, wood:{seconds:.22,peak:.44}, water:{seconds:.36,peak:.38}, puddle:{seconds:.3,peak:.4}};

  function makeStep(ctx, surface, take) {
    const {seconds,peak} = steps[surface], rate = crispRate;
    const buffer = ctx.createBuffer(1,Math.ceil(seconds*rate),rate), output = buffer.getChannelData(0);
    const rng = Level.seeded(surface.length*389 + take*7919 + 17);
    const smooth = a => 1 - (1 - a) ** (sampleRate / rate), grainRate = smooth(.18), bodyRate = smooth(.055);
    const heel = .008+.006*rng(), toe = heel+.045+.03*rng(), detune = .96+.08*rng();
    // Water: a few droplets that chirp upward after the foot lands.
    const drops = Array.from({length:4},() => ({at:heel+.02+.14*rng(), hz:650+900*rng(), level:.25+.3*rng()}));
    const splash = t => {
      let sum = 0;
      for (const drop of drops) if (t >= drop.at) {
        const since = t-drop.at;
        sum += drop.level*Math.exp(-since*55)*Math.sin(tau*drop.hz*(since+3*since*since));
      }
      return sum;
    };
    let grain = 0, body = 0, previousNoise = 0, loudest = 0;
    for (let i = 0; i < output.length; i++) {
      const t = i/rate, fuzz = 2*rng()-1;
      grain += (fuzz-grain)*grainRate;
      body += (grain-body)*bodyRate;
      const edge = (fuzz-previousNoise)*.5, texture = grain-body;
      previousNoise = fuzz;
      let sample = 0;
      switch (surface) {
        case "grass": // blades brushing, a soft muffled thud
          sample = (.7*texture+.25*grain)*(tap(t,heel,26)+.7*tap(t,toe,30)) + .35*body*tap(t,heel,45); break;
        case "sand": { // sparse grains crunching
          const grains = rng() < .08 ? fuzz : 0;
          sample = (.5*texture+.9*grains)*(tap(t,heel,30)+.7*tap(t,toe,34)) + .3*body*tap(t,heel,50); break;
        }
        case "gravel": { // dense bright stones shifting under the sole
          const stones = rng() < .22 ? 2*edge : 0;
          sample = (stones+.35*texture)*(tap(t,heel,22)+.8*tap(t,toe,24)) + .25*tone(120,t)*tap(t,heel,60); break;
        }
        case "concrete": // sharp heel click, a short scuff
          sample = (.8*edge+.3*texture)*(tap(t,heel,110)+.7*tap(t,toe,120)) +
            (.35*tone(150,t)+.3*body)*tap(t,heel,70) + .2*texture*tap(t,toe,40); break;
        case "wood": // hollow boards: low thump and a short wooden ring
          sample = (.45*tone(105,t)+.25*tone(187,t)+.4*body)*tap(t,heel,55) +
            .12*modal(materials.wood,[heel,toe],t,detune,1.8) + .3*edge*tap(t,toe,120); break;
        case "water": // wading: a wash of noise and droplets
          sample = (.7*texture+.4*edge)*tap(t,heel,14) + .5*grain*tap(t,toe,18) + splash(t); break;
        case "puddle": // hard ground under a thin layer of water
          sample = .6*(.8*edge+.3*texture)*tap(t,heel,110) + .4*(.6*texture+.3*edge)*tap(t,heel,22) + .7*splash(t); break;
      }
      const fade = Math.max(0,Math.min(1,(seconds-t)*40));
      output[i] = sample*fade;
      loudest = Math.max(loudest,Math.abs(output[i]));
    }
    if (loudest > 0) for (let i = 0; i < output.length; i++) output[i] *= peak/loudest;
    return buffer;
  }

  async function decodeRecording(ctx, path) {
    if (path.startsWith("data:audio/")) {
      const bytes = Uint8Array.from(atob(path.split(",",2)[1]), c => c.charCodeAt(0));
      return ctx.decodeAudioData(bytes.buffer);
    }
    const response = await fetch(path);
    if (!response.ok) throw new Error("Recording unavailable");
    return ctx.decodeAudioData(await response.arrayBuffer());
  }

  async function preload(ctx) {
    if (!ctx) return;
    bankFor(ctx);
    if (!recordings.has(ctx)) {
      const clips = new Map();
      const ready = Promise.all(Object.entries(Recordings).filter(([id]) => Object.hasOwn(configs,id)).map(async ([id,path]) => {
        try { clips.set(id,await decodeRecording(ctx,path)); } catch { /* Keep the current synth for this cue. */ }
      }));
      recordings.set(ctx,{clips,ready});
    }
    await recordings.get(ctx).ready;
  }

  function bankFor(ctx) {
    if (!zombieBanks.has(ctx)) {
      const embedded = typeof ZombieEventFiles === "undefined" ? null : ZombieEventFiles;
      const events = embedded ? Promise.resolve(embedded) : Promise.resolve().then(async () => {
        const response = await fetch("catalogo/eventos.json");
        if (!response.ok) return {};
        return (await response.json()).events ?? {};
      }).catch(() => ({}));
      zombieBanks.set(ctx,{events,clips:new Map(),picks:new Map(),pending:0,generation:0});
    }
    return zombieBanks.get(ctx);
  }

  function zombieClip(ctx,bank,paths) {
    const key = paths[0];
    if (!bank.clips.has(key)) bank.clips.set(key,(async () => {
      for (const path of paths) {
        try { return await decodeRecording(ctx,path); } catch { /* Try the next codec. */ }
      }
      return null;
    })());
    return bank.clips.get(key);
  }

  async function playZombie(ctx,cue,listener,role) {
    const range = Math.hypot(cue.x-listener.x,cue.y-listener.y);
    const limit = role === "idle" || role === "chase" ? maxVoices-3 : maxVoices;
    if (range > 20 || (playing.get(ctx)?.size ?? 0) >= limit) return;
    const bank = bankFor(ctx), generation = bank.generation;
    if (bank.pending >= (limit === maxVoices ? 3 : 2)) return;
    bank.pending++;
    const started = performance.now();
    try {
      const entry = (await bank.events)[cue.kind];
      if (!entry?.files_ogg?.length || generation !== bank.generation) return;
      const previous = bank.picks.get(cue.entity);
      const candidates = entry.files_ogg.map((path,index) => ({path,index})).filter(option => option.path !== previous);
      const pool = candidates.length ? candidates : [{path:entry.files_ogg[0],index:0}];
      const {path,index} = pool[Math.floor(Math.random()*pool.length)];
      bank.picks.delete(cue.entity);
      if (bank.picks.size >= 256) bank.picks.delete(bank.picks.keys().next().value);
      bank.picks.set(cue.entity,path);
      const sample = await zombieClip(ctx,bank,[path,entry.files_mp3?.[index]].filter(Boolean));
      if (sample && generation === bank.generation && performance.now()-started < 900 &&
          ctx.state === "running" && (playing.get(ctx)?.size ?? 0) < limit) {
        output(ctx,cue,listener,sample,{cut:6800,gain:zombieGains[role]},.96+Math.random()*.08,true);
      }
    } catch { /* Audio is optional. */ }
    finally { bank.pending--; }
  }

  function play(ctx, cue, listener) {
    if (!ctx || ctx.state !== "running" || volumes[group(cue)] <= 0) return;
    if (cue.kind.startsWith("zombie.common.")) {
      const role = cue.kind.slice(14);
      if (Object.hasOwn(zombieGains,role)) return playZombie(ctx,cue,listener,role);
      return;
    }
    const config = Object.hasOwn(configs,cue.kind) ? configs[cue.kind] : null;
    if (!config || (playing.get(ctx)?.size ?? 0) >= maxVoices) return;
    try {
      let library = buffers.get(ctx);
      if (!library) { library = new Map(); buffers.set(ctx,library); }
      const recording = recordings.get(ctx)?.clips.get(cue.kind);
      const count = recording ? 1 : takes[cue.kind] ?? 1;
      let last = lastTake.get(ctx);
      if (!last) { last = new Map(); lastTake.set(ctx,last); }
      // Pick a different take than last time so back-to-back repeats always change.
      const previous = last.get(cue.kind) ?? -1;
      let take = count > 1 ? Math.floor(Math.random()*(count-1)) : 0;
      if (count > 1 && take >= previous && previous >= 0) take++;
      last.set(cue.kind,take);
      const material = materialFor(cue.kind,cue.material);
      const step = cue.kind === "stepSoft" || cue.kind === "stepHard";
      const surface = step && Object.hasOwn(steps,cue.surface ?? "") ? cue.surface : "";
      const key = surface ? "step:" + surface + ":" + take : cue.kind + ":" + material + ":" + take;
      if (!recording && !library.has(key)) library.set(key,surface ? makeStep(ctx,surface,take) : makeBuffer(ctx,cue.kind,take,material));
      const pitch = step ? .90+Math.random()*.20 : count > 1 ? .96+Math.random()*.08 : 1;
      output(ctx,cue,listener,recording ?? library.get(key),config,pitch);
    } catch { /* The on-screen cue remains available without audio. */ }
  }

  function output(ctx,cue,listener,buffer,config,pitch = 1,zombie = false) {
    const source = ctx.createBufferSource(), volume = ctx.createGain(), filter = ctx.createBiquadFilter();
    const dx = cue.x-listener.x, dy = cue.y-listener.y, distance = Math.hypot(dx,dy);
    source.buffer = buffer;
    if (source.playbackRate) source.playbackRate.value = pitch;
    filter.type = "lowpass";
    filter.frequency.value = cue.muffled ? zombie ? 850 : config.cut*.52 : config.cut;
    const zombieVoice = zombie || cue.zombieVoice;
    const proximity = Math.max(0,1-distance/4);
    const attenuation = zombieVoice
      ? (.09/(1+Math.max(0,distance-4)*.24) + .49*proximity**1.35) * (cue.muffled ? .62 : 1)
      : cue.kind === "horde" ? .8 : 1/(1+distance*.06);
    volume.gain.value = config.gain * attenuation * (cue.intensity ?? 1) * volumes[group(cue)] ** 2;
    source.connect(filter).connect(volume);
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.min(.88,Math.max(-.88,(dx-dy)/Math.max(5,distance*1.3)));
      volume.connect(pan).connect(ctx.destination);
    } else volume.connect(ctx.destination);
    let sources = playing.get(ctx);
    if (!sources) { sources = new Set(); playing.set(ctx,sources); }
    sources.add(source);
    source.onended = () => sources.delete(source);
    const delay = Math.min(2, Math.max(0, cue.delay ?? 0));
    if (delay) source.start((ctx.currentTime ?? 0) + delay); else source.start();
  }

  function stop(ctx) {
    const bank = zombieBanks.get(ctx);
    if (bank) bank.generation++;
    const sources = playing.get(ctx);
    if (!sources) return;
    for (const source of sources) {
      try { source.stop(); } catch { /* A cue may already have finished. */ }
    }
    sources.clear();
  }

  return {preload,play,stop,setVolumes};
})();
