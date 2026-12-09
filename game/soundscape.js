"use strict";

const Soundscape = (() => {
  const buffers = new WeakMap(), playing = new WeakMap(), sampleRate = 16000, tau = 2 * Math.PI;
  // Sharp transients (glass, steps, hits) are baked at a higher rate so their crack and air survive; drones stay at 16 kHz.
  const crispRate = 32000;
  const crisp = new Set(["twig","tin","wings","glass","doorOpen","doorClose","windowSlide","glassSmash","pry","hammer",
    "stepSoft","stepHard","strike","shot","crash","idolClick","doorSlam","tapSocial","swing","hitBlunt","hitBlade","chopWood"]);
  // Cues heard over and over get several baked takes (same recipe, different noise seed) so repeats stop sounding identical.
  const takes = {stepSoft:4,stepHard:4,strike:4,shot:3,crash:3,hammer:3,pry:3,glassSmash:3,doorOpen:3,doorClose:3,
    windowSlide:3,twig:3,swing:4,hitBlunt:4,hitBlade:4,chopWood:4};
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
    doorClose:{at:[.048],mix:.3,damp:2.4}, doorSlam:{at:[.02],mix:.5,damp:2}, strike:{at:[.027],mix:.35,damp:2.4},
    chopWood:{at:[.004],mix:.45,damp:1.3}};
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
  const recordings = new WeakMap(), zombieBanks = new WeakMap(), singles = new WeakMap();
  // Keep the mix sparse (playtest: too crowded near infected): few voices at once, and each kind of voice spaced out.
  const maxVoices = 7, infectedVoices = {idle:2, chase:2, other:3};
  const voiceGaps = {idle:2.5, notice:1, chase:2, attack:.7, hit:.5, death:.4};      // seconds between two of the same role
  const playerVoices = new Set(["painLight","painHard","painHeavy","effort","bitten","grabbed","breathless","cough"]);
  const lastAt = new WeakMap(), voicesNow = new WeakMap();
  function spaced(ctx, key, gap) {
    let times = lastAt.get(ctx);
    if (!times) { times = new Map(); lastAt.set(ctx,times); }
    const now = performance.now();
    if (now - (times.get(key) ?? -1e9) < gap * 1000) return false;
    times.set(key,now);
    return true;
  }
  function voicesFor(ctx) {
    if (!voicesNow.has(ctx)) voicesNow.set(ctx,{infected:new Set(), player:new Set()});
    return voicesNow.get(ctx);
  }
  // Volume groups (audio-design): one 0..1 slider per group, applied squared so the whole slider travel is audible; 0 is silence.
  const volumes = {music:1, effects:1, infected:1};
  const group = cue => ["tension","danger","violin"].includes(cue.kind) ? "music" :
    cue.kind.startsWith("zombie.") || cue.zombieVoice || ["near","distant","horde","tapSocial"].includes(cue.kind) ? "infected" : "effects";
  function setVolumes(values) {
    for (const key of Object.keys(volumes)) if (Number.isFinite(values?.[key])) volumes[key] = Math.min(1, Math.max(0, values[key]));
    return {...volumes};
  }
  const zombieGains = {idle:.19,notice:.29,chase:.22,attack:.37,hit:.33,death:.40};
  const outdoor = .25;
  const configs = {
    distant:{seconds:2.4,gain:.27,cut:560}, near:{seconds:1.28,gain:.34,cut:1800},
    horde:{seconds:3.2,gain:.43,cut:990}, twig:{seconds:.57,gain:.37,cut:2500},
    tin:{seconds:1.34,gain:.31,cut:2250}, fungus:{seconds:1.38,gain:.36,cut:1300},
    crib:{seconds:1.45,gain:.24,cut:1700}, alarm:{seconds:1.9,gain:.32,cut:2200},
    // Screamer alert (CC0 W3 scream, positional, replaces the synth alarm; falls back to it while not decoded) and the
    // screamer's death (CC0 Wilhelm clip, rolled 10% per death). Both are lazy-free: W3 preloads, Wilhelm loads on first need.
    screamerAlarm:{seconds:0,gain:.32,cut:20000,file:true}, screamerWilhelm:{seconds:0,gain:.42,cut:20000,file:true,lazy:true,single:true},
    wings:{seconds:.65,gain:.3,cut:2600}, heartbeat:{seconds:.8,gain:.36,cut:340},
    footsteps:{seconds:.85,gain:.29,cut:1250}, glass:{seconds:.65,gain:.24,cut:3000},
    stone:{seconds:.8,gain:.25,cut:1400},
    doorOpen:{seconds:.38,gain:.16,cut:3100}, doorClose:{seconds:.23,gain:.18,cut:2200},
    windowSlide:{seconds:.28,gain:.14,cut:3600}, glassSmash:{seconds:.53,gain:.21,cut:5900},
    pry:{seconds:.29,gain:.17,cut:3300}, hammer:{seconds:.45,gain:.17,cut:2800},
    stepSoft:{seconds:.14,gain:.026,cut:1350}, stepHard:{seconds:.15,gain:.030,cut:2300},
    strike:{seconds:.15,gain:.18,cut:2400}, shot:{seconds:.42,gain:.26,cut:4700},
    // Melee (listening notes: every weapon should sound the same family and satisfying): a whoosh, then flesh.
    swing:{seconds:.2,gain:.09,cut:5200}, hitBlunt:{seconds:.24,gain:.3,cut:3200}, hitBlade:{seconds:.28,gain:.27,cut:5600},
    chopWood:{seconds:.42,gain:.26,cut:4800},
    crash:{seconds:.49,gain:.23,cut:2700},
    idolClick:{seconds:.9,gain:.24,cut:2600}, doorSlam:{seconds:.75,gain:.3,cut:1900}, tension:{seconds:6.5,gain:.2,cut:700},
    tapSocial:{seconds:2.6,gain:.3,cut:3800},
    // Recorded cues made by tools/sounds/generate.js (file:true = no synth fallback; lazy = load on first use, not at start).
    // Loops play on the ambience channel (Soundscape.ambience); flat = heard at the listener (no distance or pan).
    // Outdoor weather and night sit at a quarter of their first level (playtest: they were too present).
    ...Object.fromEntries([
      ["rainLight",.35*outdoor],["rainHeavy",.4*outdoor],["rainIndoor",.16*outdoor],["windBreeze",.5*outdoor],["night",.35*outdoor],["fire",.45],["engine",.35,{native:true}],["generatorRun",.3],["drip",.3]
    ].map(([id,gain,extra]) => [id,{seconds:0,gain,cut:20000,file:true,lazy:true,loop:true,...extra}])),
    ...Object.fromEntries([
      ["thunderNear",.5*outdoor,{flat:true,lazy:true}],["thunderFar",.45*outdoor,{flat:true,lazy:true}],["windHowl",.6*outdoor,{flat:true,lazy:true}],
      ["effort",.28,{flat:true}],["molotov",.4],["carStart",.35],["carSkid",.35],
      ["generatorStart",.3],["generatorStop",.3],["tapRun",.3],["painLight",.3,{flat:true}],["painHard",.3,{flat:true}],
      ["painHeavy",.3,{flat:true}],["bitten",.35,{flat:true}],["grabbed",.3,{flat:true}],["breathless",.22,{flat:true,lazy:true,single:true}],
      ["cough",.28,{flat:true}],["eat",.25,{flat:true}],["drink",.25,{flat:true}],["bandage",.25,{flat:true}],["craft",.25,{flat:true}],
      ["zip",.22,{flat:true}],["flashlight",.18,{flat:true}],["dryFire",.25,{flat:true}],
      ...["Click","Open","Close","Confirm","Error","Notify","LevelUp"].map(n => ["ui" + n,.12,{flat:true}]),
      ["danger",.25,{flat:true,lazy:true,single:true}],["violin",.3,{lazy:true,single:true}]
    ].map(([id,gain,extra]) => [id,{seconds:0,gain,cut:20000,file:true,...extra}])),
    // Recorded footsteps for a surface (played through stepSoft/stepHard, so these gains are never used).
    stepConcrete:{seconds:0,gain:0,cut:20000,file:true}, stepFloor:{seconds:0,gain:0,cut:20000,file:true}
  };
  // The recorded tension music is a 30 s piece: it replaces the synth drone and never stacks on itself.
  configs.tension = {...configs.tension, lazy:true, single:true};
  // Room reverb (approved in the listening review): how much of each cue goes to the room, and each room's sound.
  for (const [kinds,room] of [[["shot","doorSlam","doorOpen","doorClose","crash","glassSmash","hammer","pry","strike","windowSlide","hitBlunt","hitBlade","chopWood"],1],
    [["stepSoft","stepHard"],.5]]) for (const kind of kinds) configs[kind].room = room;
  const rooms = {"small-room":{rt:.35,wet:.3,early:[.004,.009,.013],bright:6000,dark:1500},
    house:{rt:.75,wet:.35,early:[.007,.012,.019,.027],bright:5000,dark:900},
    "cinema-hall":{rt:2.2,wet:.45,early:[.021,.034,.052,.071],bright:4500,dark:700},
    cave:{rt:3.4,wet:.5,early:[.031,.063,.094,.141,.188],bright:8000,dark:2200},
    outdoors:{rt:0,wet:.3,slap:[[.13,.25],[.29,.12]]}};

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
        case "hammer": { // hammer on a nail into a board: bright steel ping on top of the wooden knock
          const blows = tap(t,.012,67)+.68*tap(t,.145,73)+.48*tap(t,.331,58), pings = tap(t,.012,95)+.68*tap(t,.145,100)+.5*tap(t,.331,85);
          sample = (.55*texture+.31*tone(216,t)+.16*tone(323,t)+.21*edge)*blows + (.2*tone(2380,t)+.11*tone(3517,t)+.05*tone(5110,t))*pings; break;
        }
        case "swing": // air cut by the swing, rising then gone
          sample = (.85*texture+.25*edge)*Math.sin(Math.PI*Math.min(1,t/.17)) ** 2; break;
        case "hitBlunt": // meaty thud, a crunch of bone just after
          sample = (.6*tone(72-40*t,t)+.32*tone(121,t)+.55*body)*tap(t,.004,28) + (.5*edge+.45*texture)*tap(t,.006,75) +
            .34*edge*tap(t,.034,150) + .2*texture*tap(t,.05,60); break;
        case "hitBlade": { // the edge bites in, then a short wet tear
          const wet = .4*grain*tap(t,.035,22)*(.6+.4*Math.sin(tau*31*t));
          sample = (.75*edge+.3*texture)*tap(t,.003,130) + (.42*tone(158,t)+.38*body)*tap(t,.006,46) + wet; break;
        }
        case "chopWood": // axe biting into wood: hard thock and the fibres cracking
          sample = (.75*edge+.35*texture)*tap(t,.004,90) + (.4*tone(140,t)+.3*body)*tap(t,.004,40) +
            .32*edge*(tap(t,.06,60)+.6*tap(t,.11,80)); break;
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
    concrete:{seconds:.16,peak:.42}, wood:{seconds:.22,peak:.44}, floor:{seconds:.22,peak:.44}, water:{seconds:.36,peak:.38}, puddle:{seconds:.3,peak:.4}};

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
        case "floor": // indoor floor (the recorded carpet steps replace this when loaded)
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

  // One decode per file, shared by every cue that lists it (hard and heavy pain take the same two takes).
  const decodedFiles = new WeakMap();
  function decodeOnce(ctx, file) {
    if (!decodedFiles.has(ctx)) decodedFiles.set(ctx, new Map());
    const files = decodedFiles.get(ctx);
    if (!files.has(file)) files.set(file, decodeRecording(ctx,file).catch(() => null));
    return files.get(file);
  }

  async function preload(ctx) {
    if (!ctx) return;
    bankFor(ctx);
    const library = recordingsFor(ctx);
    if (!library.ready) library.ready = Promise.all(Object.keys(Recordings).filter(id => Object.hasOwn(configs,id) && !configs[id].lazy).map(id => load(ctx,id)));
    await library.ready;
  }

  function recordingsFor(ctx) {
    if (!recordings.has(ctx)) recordings.set(ctx,{clips:new Map(),loading:new Map(),ready:null});
    return recordings.get(ctx);
  }
  // Decode one recorded cue once; a failed file keeps the synth (or silence for file-only cues).
  function load(ctx, id) {
    const library = recordingsFor(ctx);
    if (!library.loading.has(id)) library.loading.set(id,(async () => {
      try {
        const files = [].concat(Recordings[id]), clips = (await Promise.all(files.map(file => decodeOnce(ctx,file)))).filter(Boolean);
        if (!clips.length) return null;
        const clip = Array.isArray(Recordings[id]) ? clips : clips[0];
        library.clips.set(id,clip); return clip;
      }
      catch { return null; }
    })());
    return library.loading.get(id);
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
    const background = role === "idle" || role === "chase", limit = background ? infectedVoices[role] : infectedVoices.other;
    if (range > 20 || (playing.get(ctx)?.size ?? 0) >= maxVoices || voicesFor(ctx).infected.size >= limit) return;
    const bank = bankFor(ctx), generation = bank.generation;
    if (bank.pending >= (background ? 1 : 2) || !spaced(ctx,"infected:" + role,voiceGaps[role])) return;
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
          ctx.state === "running" && (playing.get(ctx)?.size ?? 0) < maxVoices && voicesFor(ctx).infected.size < limit) {
        output(ctx,cue,listener,sample,{cut:6800,gain:zombieGains[role]},.96+Math.random()*.08,true,role === "death" ? "fade" : null);
      }
    } catch { /* Audio is optional. */ }
    finally { bank.pending--; }
  }

  // The Wilhelm roll is audio-only (never the world RNG): 10% per screamer death, so 0.099 selects it and 0.100 does not.
  const wilhelmChance = .10, wilhelmRoll = roll => roll < wilhelmChance;
  const screamAt = new WeakMap(), screamerWindow = 4700;   // W3 runs about 4.7 s: Wilhelm never stacks on it
  const screamerRecent = ctx => performance.now() - (screamAt.get(ctx) ?? -1e9) < screamerWindow;

  function play(ctx, cue, listener) {
    if (!ctx || ctx.state !== "running" || volumes[group(cue)] <= 0) return;
    if (cue.kind === "zombie.common.death" && cue.screamer && wilhelmRoll(Math.random()) && !screamerRecent(ctx))
      return play(ctx, {...cue, kind:"screamerWilhelm"}, listener);   // the one death vocal of this screamer: Wilhelm, not the common one
    if (cue.kind === "screamerWilhelm" && screamerRecent(ctx)) return;
    if (cue.kind === "screamerAlarm") {
      if (!recordingsFor(ctx).clips.has("screamerAlarm")) { load(ctx,"screamerAlarm"); cue = {...cue, kind:"alarm"}; }   // not ready: the old alarm, never both
      else if (!spaced(ctx,"screamerAlarm",2.5)) return;   // several nearby screamers: one W3 voice at a time
      else screamAt.set(ctx, performance.now());
    }
    if (cue.kind.startsWith("zombie.common.")) {
      const role = cue.kind.slice(14);
      if (Object.hasOwn(zombieGains,role)) return playZombie(ctx,cue,listener,role);
      return;
    }
    const config = Object.hasOwn(configs,cue.kind) ? configs[cue.kind] : null;
    if (!config || config.loop || (playing.get(ctx)?.size ?? 0) >= maxVoices) return;
    if (config.single && singles.get(ctx)?.has(cue.kind)) return;
    // One player voice at a time, spaced out; the error blip at most every 2 s.
    if (playerVoices.has(cue.kind) && (voicesFor(ctx).player.size || !spaced(ctx,"player",.8))) return;
    if (cue.kind === "uiError" && !spaced(ctx,"uiError",2)) return;
    if (Object.hasOwn(Recordings,cue.kind) && !recordingsFor(ctx).clips.has(cue.kind)) {
      // Not decoded yet (lazy cue, or still loading): play it once it is ready, unless that took too long.
      const asked = performance.now();
      if (config.file || config.lazy) {
        load(ctx,cue.kind).then(clip => { if (clip && performance.now()-asked < 1500 && ctx.state === "running") play(ctx,cue,listener); });
        return;
      }
    }
    if (config.file && !recordingsFor(ctx).clips.has(cue.kind)) return;
    try {
      let library = buffers.get(ctx);
      if (!library) { library = new Map(); buffers.set(ctx,library); }
      const step = cue.kind === "stepSoft" || cue.kind === "stepHard";
      const surface = step && Object.hasOwn(steps,cue.surface ?? "") ? cue.surface : "";
      // A surface with recorded steps (concrete, indoor floor) plays those; the others keep their synth texture.
      const stepId = surface && "step" + surface[0].toUpperCase() + surface.slice(1);
      const stored = recordings.get(ctx)?.clips.get(stepId && recordingsFor(ctx).clips.has(stepId) ? stepId : cue.kind);
      // A cue with several recordings plays a different one each time it can.
      // Hard and heavy share one "pain" rotation, so the two CC0 takes alternate and never repeat back to back.
      const rotation = cue.kind === "painHard" || cue.kind === "painHeavy" ? "pain" : cue.kind;
      const recording = Array.isArray(stored) ? pickRecording(ctx,stepId && recordingsFor(ctx).clips.has(stepId) ? stepId : rotation,stored) : stored;
      const count = recording ? 1 : takes[cue.kind] ?? 1;
      let last = lastTake.get(ctx);
      if (!last) { last = new Map(); lastTake.set(ctx,last); }
      // Pick a different take than last time so back-to-back repeats always change.
      const previous = last.get(cue.kind) ?? -1;
      let take = count > 1 ? Math.floor(Math.random()*(count-1)) : 0;
      if (count > 1 && take >= previous && previous >= 0) take++;
      last.set(cue.kind,take);
      const material = materialFor(cue.kind,cue.kind === "chopWood" ? "wood" : cue.material);
      const key = surface ? "step:" + surface + ":" + take : cue.kind + ":" + material + ":" + take;
      if (!recording && !library.has(key)) library.set(key,surface ? makeStep(ctx,surface,take) : makeBuffer(ctx,cue.kind,take,material));
      // The one gasp recording plays as different breaths: pitched up or down, and every other time it trails away.
      const gasp = cue.kind === "breathless";
      const pitch = gasp ? .86+Math.random()*.22 : step ? .90+Math.random()*.20 : count > 1 ? .96+Math.random()*.08 : 1;
      output(ctx,cue,listener,recording ?? library.get(key),config,pitch,false,gasp && Math.random() < .5 ? "fade" : null);
    } catch { /* The on-screen cue remains available without audio. */ }
  }

  const lastRecording = new WeakMap();
  function pickRecording(ctx, kind, clips) {
    let last = lastRecording.get(ctx);
    if (!last) { last = new Map(); lastRecording.set(ctx,last); }
    const options = clips.filter(clip => clip !== last.get(kind)), clip = (options.length ? options : clips)[Math.floor(Math.random()*(options.length || clips.length))];
    last.set(kind,clip);
    return clip;
  }

  // Under a roof everything in the world is a little quieter than in the open (listening notes); UI and the player's own voice stay.
  const indoors = new WeakMap(), indoorGain = .7;
  function setIndoor(ctx, inside) { if (ctx) indoors.set(ctx, Boolean(inside)); }
  const quietIndoors = (ctx,cue,config) => indoors.get(ctx) && !config.flat && group(cue) !== "music" && !cue.kind.startsWith("ui");

  function output(ctx,cue,listener,buffer,config,pitch = 1,zombie = false,shape = null) {
    const source = ctx.createBufferSource(), volume = ctx.createGain(), filter = ctx.createBiquadFilter();
    const dx = config.flat ? 0 : cue.x-listener.x, dy = config.flat ? 0 : cue.y-listener.y, distance = Math.hypot(dx,dy);
    source.buffer = buffer;
    if (source.playbackRate) source.playbackRate.value = pitch;
    filter.type = "lowpass";
    filter.frequency.value = cue.muffled ? zombie ? 850 : config.cut*.52 : config.cut;
    const zombieVoice = zombie || cue.zombieVoice;
    const proximity = Math.max(0,1-distance/4);
    const attenuation = zombieVoice
      ? (.09/(1+Math.max(0,distance-4)*.24) + .49*proximity**1.35) * (cue.muffled ? .62 : 1)
      : cue.kind === "horde" ? .8 : 1/(1+distance*.06);
    volume.gain.value = config.gain * attenuation * (cue.intensity ?? 1) * volumes[group(cue)] ** 2 * (quietIndoors(ctx,cue,config) ? indoorGain : 1);
    source.connect(filter).connect(volume);
    const now = ctx.currentTime ?? 0, length = buffer.duration ? buffer.duration / pitch : 0;
    if (shape === "fade" && length && volume.gain.exponentialRampToValueAtTime) {
      // Dying infected: the voice sinks and darkens until it is gone (listening review).
      volume.gain.setValueAtTime(volume.gain.value,now); volume.gain.exponentialRampToValueAtTime(Math.max(1e-4,volume.gain.value*.04),now+length);
      filter.frequency.setValueAtTime(filter.frequency.value,now); filter.frequency.exponentialRampToValueAtTime(900,now+length);
    }
    const room = config.room && roomFor(ctx);
    if (room?.convolver) { const send = ctx.createGain(); send.gain.value = room.wet * config.room; volume.connect(send).connect(room.convolver); }
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.min(.88,Math.max(-.88,(dx-dy)/Math.max(5,distance*1.3)));
      volume.connect(pan).connect(ctx.destination);
    } else volume.connect(ctx.destination);
    let sources = playing.get(ctx);
    if (!sources) { sources = new Set(); playing.set(ctx,sources); }
    sources.add(source);
    let only = singles.get(ctx);
    if (config.single) { if (!only) { only = new Map(); singles.set(ctx,only); } only.set(cue.kind,source); }
    const voices = voicesFor(ctx), voiceSet = zombie ? voices.infected : playerVoices.has(cue.kind) ? voices.player : null;
    voiceSet?.add(source);
    source.onended = () => { sources.delete(source); voiceSet?.delete(source); if (only?.get(cue.kind) === source) only.delete(cue.kind); };
    const delay = Math.min(2, Math.max(0, cue.delay ?? 0));
    if (delay) source.start((ctx.currentTime ?? 0) + delay); else source.start();
  }

  // ---------- room reverb ----------
  const roomStates = new WeakMap();
  // Generated impulse response: early reflections and a noise tail that darkens as it dies (outdoors: two far echoes).
  function impulse(ctx, room) {
    const rate = ctx.sampleRate || 44100, length = Math.ceil(Math.max(room.rt*1.1,.4)*rate);
    const buffer = ctx.createBuffer(1,length,rate), data = buffer.getChannelData(0), rng = Level.seeded(Math.round(room.rt*1000)+7);
    data[0] = 1;
    for (const at of room.early ?? []) data[Math.floor(at*rate)] += (rng() < .5 ? -1 : 1) * .45;
    let lp = 0;
    if (room.rt) for (let i = Math.floor(.01*rate); i < length; i++) {
      const t = i/rate, cut = room.bright + (room.dark-room.bright)*Math.min(1,t/room.rt);
      lp += (2*rng()-1-lp) * (1-Math.exp(-tau*cut/rate));
      data[i] += lp * .5 * Math.exp(-6.9*t/room.rt);
    }
    for (const [at,gain] of room.slap ?? []) { let echo = 1; for (let i = Math.floor(at*rate); i < Math.min(length,Math.floor(at*rate)+300); i++) { data[i] += gain*echo*.3; echo *= .97; } }
    return buffer;
  }
  // The room the listener is in ("small-room", "house", "cinema-hall", "cave", "outdoors", or null for none).
  function setRoom(ctx, name) {
    if (!ctx?.createConvolver) return;
    let state = roomStates.get(ctx);
    if (!state) { state = {name:null,cache:new Map()}; roomStates.set(ctx,state); }
    if (state.name === name) return;
    state.name = Object.hasOwn(rooms,name) ? name : null;
    if (state.name && !state.cache.has(state.name)) {
      try {
        const convolver = ctx.createConvolver(); convolver.buffer = impulse(ctx,rooms[state.name]); convolver.connect(ctx.destination);
        state.cache.set(state.name,convolver);
      } catch { state.name = null; }
    }
  }
  function roomFor(ctx) {
    const state = roomStates.get(ctx);
    return state?.name ? {wet:rooms[state.name].wet, convolver:state.cache.get(state.name)} : null;
  }

  // ---------- ambience loops ----------
  // levels: {cueId: level 0..1 | {level, rate}}. Called every frame; each loop fades to its level, starts when first asked
  // (after its file loads) and is released after a few silent seconds. Copies overlap by 1.5 s so the seam never shows.
  const ambiences = new WeakMap(), crossfade = 1.5;
  const toward = (param, value, now, time) => { if (param.setTargetAtTime) param.setTargetAtTime(value, now, time/3); else param.value = value; };
  function ambience(ctx, levels = {}) {
    if (!ctx || ctx.state !== "running" || !ctx.createGain) return;
    let loops = ambiences.get(ctx);
    if (!loops) { loops = new Map(); ambiences.set(ctx,loops); }
    const now = ctx.currentTime ?? 0;
    for (const id of new Set([...Object.keys(levels), ...loops.keys()])) {
      const config = configs[id];
      if (!config?.loop) continue;
      const asked = levels[id], rate = typeof asked === "object" ? asked.rate ?? 1 : 1;
      const level = Math.min(1, Math.max(0, (typeof asked === "object" ? asked.level : asked) || 0));
      const want = level * config.gain * volumes.effects ** 2;
      let entry = loops.get(id);
      if (!entry) {
        if (want <= 0) continue;
        const clip = recordingsFor(ctx).clips.get(id);
        if (!clip) { if (Recordings[id]) load(ctx,id); continue; }
        const master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
        entry = {master, clip, layers:[], quietSince:null}; loops.set(id,entry);
      }
      toward(entry.master.gain, want, now, .8);
      if (want > 0) {
        entry.quietSince = null;
        if (config.native) {
          if (!entry.layers.length) {
            const source = ctx.createBufferSource(); source.buffer = entry.clip; source.loop = true;
            source.loopStart = .05; source.loopEnd = Math.max(.1, entry.clip.duration - .05);
            source.connect(entry.master); source.start(now); entry.layers.push({source, end:Infinity});
          }
        } else {
          const top = entry.layers.at(-1);
          if (!top || now >= top.end - crossfade - .1) {
            const start = top ? Math.max(now, top.end - crossfade) : now, length = entry.clip.duration;
            const source = ctx.createBufferSource(), fade = ctx.createGain();
            source.buffer = entry.clip; source.connect(fade).connect(entry.master);
            if (fade.gain.linearRampToValueAtTime) {
              fade.gain.setValueAtTime(top ? 0 : 1, start); fade.gain.linearRampToValueAtTime(1, start + crossfade);
              fade.gain.setValueAtTime(1, start + length - crossfade); fade.gain.linearRampToValueAtTime(0, start + length);
            }
            source.start(start);
            entry.layers.push({source, end:start + length});
          }
        }
        for (const layer of entry.layers) if (layer.source.playbackRate) toward(layer.source.playbackRate, rate, now, .4);
      } else if (entry.quietSince === null) entry.quietSince = now;
      else if (now - entry.quietSince > 3) {
        for (const layer of entry.layers) try { layer.source.stop(); } catch { /* Already ended. */ }
        loops.delete(id);
        continue;
      }
      entry.layers = entry.layers.filter(layer => now < layer.end + .2);
    }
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
    singles.get(ctx)?.clear();
    voicesNow.delete(ctx);
    const loops = ambiences.get(ctx);
    if (loops) {
      for (const entry of loops.values()) for (const layer of entry.layers) try { layer.source.stop(); } catch { /* Already ended. */ }
      loops.clear();
    }
  }

  return {preload,play,stop,setVolumes,ambience,setRoom,setIndoor,wilhelmRoll,cues:() => Object.keys(configs)};
})();
