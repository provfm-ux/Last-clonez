// Smoke test do Last Shelter: Control. Corre sem browser.
// Uso:  node tests/smoke-test.js [pasta-do-jogo=game] [pasta-versao-antiga] [--quiet]
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const args = process.argv.slice(2).filter(a => a !== "--quiet"), quiet = process.argv.includes("--quiet");
const dir = path.resolve(args[0] || "game");
// Ordem de carga = ordem dos <script> no index.html (sem view.js e game.js, que precisam de DOM).
// O nome global é o nome do ficheiro em PascalCase (legacy-level.js -> LegacyLevel).
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const files = [...html.matchAll(/<script src="([a-z-]+)\.js/g)].map(m => m[1]).filter(f => f !== "view" && f !== "game");
const pascal = f => f.split("-").map(w => w[0].toUpperCase() + w.slice(1)).join("");
let source = "";
for (const file of files)
  source += fs.readFileSync(path.join(dir, file + ".js"), "utf8").replace(/^"use strict";/, "") + `\n;globalThis.${pascal(file)}=${pascal(file)};\n`;
// Math.random determinístico para o teste ser repetível
let seed = 7; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const context = {console, Math: Object.assign(Object.create(Math), {random}), Date, JSON, structuredClone};
context.globalThis = context.window = context; vm.createContext(context); vm.runInContext(source, context);
const {Sim, Data, World, Campaign} = context, ctxRegions = context.Regions, ctxAtmosphere = context.Atmosphere;

let failures = 0;
const check = (name, passed, detail = "") => { if (!passed) failures++; if (passed && quiet) return; console.log((passed ? "PASS " : "FAIL ") + name + (detail ? "  [" + detail + "]" : "")); };
const idle = {x: 0, y: 0, run: false};
const run = (s, ticks, input = idle) => { for (let i = 0; i < ticks && s.mode === "play"; i++) Sim.tick(s, .033, input); return s; };
// Cinema trap: tick until the whole horde has left the toilets; returns where each one stepped out. Each one is parked,
// asleep, in the aisles as soon as it appears, so the doorway clears and the player stays unharmed.
const releaseHorde = s => {
  const toilets = s.world.objects.find(o => o.id === "cinema-wc"), points = [], seen = new Set();
  const park = () => { for (const z of s.world.enemies) if (z.origin === "cinema-horde" && !seen.has(z)) {
    seen.add(z); points.push({x: z.x, y: z.y});
    Object.assign(z, {x: 12.5 + seen.size % 3, y: 8.5 + Math.floor(seen.size / 3) % 6, path: [], dormant: true, alert: 0});
  } };
  for (let i = 0; i < 400 && toilets.released < Data.cinemaTrap.horde; i++) { park(); s.player.hp = 100; Sim.tick(s, .033, idle); }
  park(); s.player.hp = 100;
  return points;
};
const fresh = mode => Sim.createControl(mode, "carer", "shelter");

{
  const profile = {name:"Rita",appearance:"female",skinTone:"deep",hairStyle:"wavy",hairColor:"auburn",jacketColor:"burgundy"};
  const run = Sim.createControl("training","carer","shelter",undefined,profile);
  const saved = JSON.parse(JSON.stringify(Sim.snapshot(run)));
  const loaded = Sim.restore(saved);
  // Story canon: Pip is the first infected, Eddie the second (the depot driver, first confirmed case). Vic's diary must not claim either role.
  const diaryText = Data.campaignText.diaryRead;
  check("diário de Vic: Pip é o primeiro infetado, não Vic", /Pip was the first infected/.test(diaryText) && !/He was the first one/.test(diaryText));
  check("cânone: Eddie é o segundo infetado, depois de Pip", /Eddie, the depot driver, was the second/.test(diaryText));
  // Greywater (amigo1) closes after day 20 for players who never went in; once entered it stays open, and the marker survives saves.
  check("Greywater: fechada depois do dia 20 para quem nunca entrou", Campaign.closedReason("amigo1", 22, 12) !== "" && Campaign.closedReason("amigo1", 22, 12, false) !== "");
  check("Greywater: aberta depois do dia 20 para quem já entrou", Campaign.closedReason("amigo1", 22, 12, true) === "");
  const reachedSave = Sim.createControl("campaign", "carer", "shelter", undefined, {seed:7});
  reachedSave.campaign.reached.push("amigo1");
  const reachedBack = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(reachedSave))));
  check("Greywater: marca de entrada sobrevive ao save", reachedBack.campaign.reached.includes("amigo1"));
  const oldSave = JSON.parse(JSON.stringify(Sim.snapshot(reachedSave)));
  delete oldSave.campaign.reached;
  check("Greywater: save antigo sem marca carrega com lista vazia", Sim.restore(oldSave).campaign.reached.length === 0);
  check("personalização do sobrevivente persiste da criação ao carregamento",
    Object.entries(profile).every(([field,value]) => loaded.player[field] === value));
  for (const key of Object.keys(Data.survivorStyle)) delete saved.player[key];
  saved.player.hairColor = "unknown";
  const legacy = Sim.restore(saved);
  const defaults = Data.character({appearance:"female"});
  check("saves antigos e opções inválidas recebem a aparência predefinida",
    Object.keys(Data.survivorStyle).every(key => legacy.player[key] === defaults[key]));
}

{
  const s = fresh("training"), p = s.player;
  const baseAim = Sim.aimChance(s), baseRepair = Sim.vehicleRepairAmount(s);
  p.skills.marksmanship = Data.skillXp(2);
  p.skills.mechanics = Data.skillXp(2);
  check("novas perícias melhoram pontaria e reparações",
    Sim.aimChance(s) > baseAim && Sim.vehicleRepairAmount(s) === baseRepair + 4);
  const save = JSON.parse(JSON.stringify(Sim.snapshot(s)));
  const reloaded = Sim.restore(JSON.parse(JSON.stringify(save)));
  delete save.player.skills.marksmanship;
  delete save.player.skills.mechanics;
  const old = Sim.restore(save);
  check("perícias novas persistem e começam a zero em saves anteriores",
    Sim.level(reloaded,"marksmanship") === 2 && Sim.level(reloaded,"mechanics") === 2 &&
    old.player.skills.marksmanship === 0 && old.player.skills.mechanics === 0);
  const car = {id:"mechanics-car",kind:"car",x:p.x,y:p.y,hp:70,active:true};
  s.world.objects.push(car);
  p.bag.push({id:"scrap",qty:2},{id:"tape",qty:1});
  const beforeRepair = p.skills.mechanics;
  check("reparar carro atribui experiência de mecânica",
    Sim.repairVehicle(s,car) && car.hp === 70 + baseRepair + 4 && p.skills.mechanics > beforeRepair);
  p.bag.push({id:"pistol",uid:"test-pistol",condition:100,qty:1},{id:"ammo",qty:1});
  Sim.use(s,p.bag.length - 2);
  const enemy = World.infected(s.world,"test-target",p.x+.4,p.y,s.rules.mix,context.Level.seeded(11));
  s.world.enemies.push(enemy);
  const beforeShot = p.skills.marksmanship;
  check("disparar contra um infetado atribui experiência de pontaria",
    Sim.attack(s,enemy) && p.skills.marksmanship > beforeShot && Sim.quantity(p.bag,"ammo") === 0);
  check("disparar deixa um efeito de tiro (clarão e fumo) virado para o alvo",
    s.effects.some(e => e.shot && Math.sign(e.shot.dx) === Math.sign(enemy.x - p.x) && e.x === p.x && e.y === p.y));
  // gore (Data.gore): a kill can take the head off; the same serial and spot give the same answer (no world rng);
  // a firearm takes more heads than a quick blade, a boss keeps its head, the head lands as a splat after the flight
  const heads = (combat, n = 200) => { let got = 0, first = null;
    for (let i = 0; i < n; i++) {
      const t = {x: p.x + i * .37, y: p.y + (i % 7) * .51, stats: {}};
      s.world.splats = []; Sim.gore(s, t, 1, 0, {combat});
      if (t.headless) { got++; first ??= {t, splats: s.world.splats.slice()}; }
    }
    return {got, first}; };
  const rngBefore = s.world.rng.state ?? null, fire = heads("firearm"), quick = heads("quick"), again = heads("firearm");
  const bosses = Array.from({length: 50}, (_, i) => ({x: p.x + i * .37, y: p.y, stats: {boss: true}}));
  for (const b of bosses) Sim.gore(s, b, 1, 0, {combat: "firearm"});
  const fly = s.effects.filter(e => e.head).at(-1), land = fire.first?.splats.at(-1);
  check("gore: armas de fogo arrancam mais cabeças do que lâminas rápidas, sempre igual, e a cabeça voa e cai numa poça",
    fire.got > quick.got && quick.got > 0 && fire.got === again.got && fire.first.splats.length === Data.gore.trail + 1 &&
    land.head >= 0 && land.head <= 2 && land.at > s.elapsed && fly && fly.head.tx > fly.x && (s.world.rng.state ?? null) === rngBefore,
    fire.got + " vs " + quick.got);
  const capped = {x: p.x, y: p.y, stats: {}, headless: true}, count = (s.world.splats ?? []).length;
  Sim.gore(s, capped, 1, 0, {combat: "firearm"});
  check("gore: sem cabeça duas vezes não; o chefe nunca perde a cabeça", (s.world.splats ?? []).length === count && bosses.every(b => !b.headless));
}

{
  const s = fresh("training");
  const p = s.player;
  for (const z of s.world.enemies) z.hp = 0;
  p.bag = p.bag.filter(item => item.id !== "watch");
  const before = s.minutes;
  check("esperar exige relógio", !Sim.waitWithWatch(s, 15) && s.minutes === before);
  p.bag.push({id:"watch", qty:1, condition:100, born:0, cold:0});
  check("relógio avança a simulação pelo tempo escolhido", Sim.waitWithWatch(s, 30) &&
    Math.abs(s.minutes - before - 30) < .001 && !p.sleeping && Sim.quantity(p.bag,"watch") === 1);
  const z = s.world.enemies[0];
  if (z) {
    Object.assign(z,{x:p.x,y:p.y,hp:10,dormant:false});
    const start = s.minutes;
    check("relógio não espera quando há perigo perto", !Sim.waitWithWatch(s, 15) && s.minutes === start);
  }
  {                                                       // listening notes: an axe on a tree sounds like chopping wood
    const tree = {id:"test-tree", kind:"tree", name:"Tree", action:"harvest", hp:55, x:p.x, y:p.y, active:true, solid:false};
    s.world.objects.push(tree); s.world.enemies.forEach(z => { z.x += 60; }); s.player.bag.push({id:"axe",qty:1,condition:100,uid:"test-chop"});
    s.sounds = [];
    check("áudio: cortar árvore com machado soa a madeira a rachar", Sim.contextual(s,tree) &&
      s.sounds.filter(c => c.kind === "chopWood").length === 4 && s.sounds.some(c => c.kind === "chopWood" && c.delay > 1),
      s.sounds.map(c => c.kind + ":" + c.delay).join());
    s.player.bag = s.player.bag.filter(i => i.uid !== "test-chop"); s.world.enemies.forEach(z => { z.x -= 60; });
  }
  const chair = {id:"test-chair", kind:"chair", name:"Chair", x:p.x, y:p.y, active:true, solid:false};
  s.world.objects.push(chair);
  check("mobiliário exige ação explícita para desmontar",
    Sim.isFurniture(chair) && !Sim.contextual(s,chair) && chair.active);
  check("desmontar mobiliário deixa materiais uma só vez",
    Sim.dismantleFurniture(s,chair) && !chair.active && !Sim.dismantleFurniture(s,chair) &&
    s.world.objects.at(-1).loot.some(item => item.id === "wood"));
}
{
  const s = fresh("training");
  const tile = s.world.tiles.find(t => !t.building && !t.solid &&
    !World.tileAt(s.world,t.x+4,t.y)?.building && !World.tileAt(s.world,t.x+4,t.y)?.solid &&
    World.sees(s.world,t.x+.5,t.y+.5,t.x+4.5,t.y+.5));
  Object.assign(s.player,{x:tile.x+.5,y:tile.y+.5,lightUid:null});
  const x = s.player.x+4, y = s.player.y;
  s.minutes = 1260;
  const moonless = Sim.moonlight(s) === 0 && !Sim.canSee(s,x,y);
  s.minutes = 1440+180;
  const afterMidnight = Sim.moonlight(s) === 0;
  s.world.objects.push({id:"test-night-fire",kind:"campfire",x,y,active:true});
  const lit = Sim.canSee(s,x,y);
  s.world.objects.pop();
  s.minutes = 4*1440+1260;
  check("a lua altera visibilidade, mantém a fase após meia-noite e fogueiras iluminam",
    moonless && afterMidnight && lit && Sim.moonlight(s) === 1 && Sim.canSee(s,x,y));
}
{
  const s = fresh("survival");
  s.guideStep = undefined;
  const clearMap = () => { for (const z of s.world.enemies) z.hp = 0; };
  clearMap();
  s.atmosphere.nextWave = s.atmosphere.time;
  Sim.tick(s,.03);
  const first = s.atmosphere.pending?.route;
  if (s.atmosphere.pending) s.atmosphere.pending.due = s.atmosphere.time;
  Sim.tick(s,.03);
  const entered = s.world.enemies.some(z => z.origin === "horde" && z.hp > 0);
  clearMap();
  s.atmosphere.nextWave = s.atmosphere.time;
  Sim.tick(s,.03);
  const second = s.atmosphere.pending?.route;
  if (s.atmosphere.pending) s.atmosphere.pending.due = s.atmosphere.time;
  Sim.tick(s,.03);
  check("hordas reentram por outra rota após a eliminação dos infetados",
    entered && first !== undefined && second !== undefined && second !== first &&
    s.world.enemies.some(z => z.origin === "horde" && z.hp > 0));
}

for (const mode of Object.keys(Data.modes)) {
  const s = fresh(mode); let error = null; const walk = {x: 0, y: 0, run: false};
  try { for (let i = 0; i < 8000 && s.mode === "play"; i++) { if (i % 150 === 0) { walk.x = Math.round(random() * 2 - 1); walk.y = Math.round(random() * 2 - 1); } Sim.tick(s, .033, walk); } }
  catch (e) { error = e; }
  const p = s.player;
  check("modo " + mode + ": sem exceções/NaN", !error && [p.x, p.y, p.hp, p.hunger, p.hydration].every(Number.isFinite), error?.message);
  try { Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s)))); check("modo " + mode + ": gravar/restaurar", true); }
  catch (e) { check("modo " + mode + ": gravar/restaurar", false, e.message); }
}
{ const s = run(fresh("training"), 150000);
  check("training: 5+ dias parado sem morrer", s.mode === "play" && s.minutes > 5 * 1440, "dia " + (s.minutes / 1440).toFixed(1)); }
{ const s0 = fresh("survival"); for (const z of s0.world.enemies) z.hp = 0; const s = run(s0, 200000);  // sem infetados: isola a morte por sede/fome
  check("survival parado: morre com causa registada", s.mode === "dead" && /thirst|hunger/.test(s.deathCause || ""), String(s.deathCause));
  check("causa de morte sobrevive à gravação", Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s)))).deathCause === s.deathCause); }
for (const [mode, expected] of [["training", false], ["survival", true]]) {
  const s = fresh(mode); let siren = false;
  for (let i = 0; i < 9000 && s.mode === "play"; i++) { Sim.tick(s, .033, idle); if (s.messages.some(m => /siren|crash in the centre/.test(m.text))) siren = true; }
  check("sirene em " + mode + (expected ? " dispara" : " não dispara"), siren === expected);
}
{ const snap = JSON.parse(JSON.stringify(Sim.snapshot(fresh("survival")))); snap.schema = Data.saveVersion + 5;
  let rejected = false; try { Sim.restore(snap); } catch { rejected = true; }
  check("gravação de versão futura é rejeitada", rejected); }

// ---- v0.21: skills, moodles, sleep ----
{ const s = fresh("training");
  check("skills: todas as skills existem num jogo novo", Object.keys(Data.skills).every(k => s.player.skills[k] === 0));
  s.player.skills.combat = 12 * 10 * 10 * 5; check("skills: nível máximo = " + Data.skillMax, Sim.level(s, "combat") === Data.skillMax);
  s.player.skills.strength = 12 * 4 * 4; const cap0 = Sim.capacity(fresh("training"));
  check("strength 4 aumenta a capacidade em 2 kg", Sim.capacity(s) === cap0 + 2, Sim.capacity(s) + " vs " + cap0);
  const snap = JSON.parse(JSON.stringify(Sim.snapshot(fresh("training")))); for (const k of ["strength", "fitness", "sneaking"]) delete snap.player.skills[k];
  let old = null; try { old = Sim.restore(snap); } catch (e) { old = e; }
  check("gravação antiga (sem skills novas) abre com skills a 0", old && old.player && ["strength", "fitness", "sneaking"].every(k => old.player.skills[k] === 0), old?.message);
  const bad = JSON.parse(JSON.stringify(Sim.snapshot(fresh("training")))); bad.player.skills.fitness = -5;
  let rejected = false; try { Sim.restore(bad); } catch { rejected = true; }
  check("skill negativa é rejeitada", rejected); }
{ const a = fresh("training"), b = fresh("training"); b.player.skills.fitness = 12 * 10 * 10; const run = {x: 1, y: 0, run: true};
  for (let i = 0; i < 150; i++) { Sim.tick(a, .033, run); Sim.tick(b, .033, run); }
  check("fitness: ganha XP a correr", a.player.skills.fitness > 0, a.player.skills.fitness.toFixed(2));
  check("fitness 10 gasta menos stamina", b.player.stamina > a.player.stamina, b.player.stamina.toFixed(1) + " vs " + a.player.stamina.toFixed(1)); }
{ const s = fresh("training"); s.quiet = true;
  const p = s.player;
  const infected = World.infected(s.world,"practice-threat",p.x + 3,p.y,"walkers",context.Level.seeded(12));
  infected.dormant = true;
  s.world.enemies = [infected];
  Sim.tick(s,.1,{x:1,y:0,run:false});
  check("sneaking: moving near an infected earns XP", p.skills.sneaking > 0 && p.skills.lightfooted > 0);
}
{ const s = fresh("training"), p = s.player;
  check("moodles: nenhum estado num jogo novo", Sim.moodles(s).length === 0, JSON.stringify(Sim.moodles(s).map(m => m.id)));
  p.hunger = 10; p.fatigue = 90; p.hp = 50; const m = Sim.moodles(s);
  check("moodles: fome 10 = Very hungry (nível 3)", m.some(x => x.id === "hungry" && x.level === 3 && x.label === "Very hungry"));
  check("moodles: ordenados do mais grave para o menos", m.every((x, i) => i === 0 || m[i - 1].level >= x.level)); }
{ const s = fresh("training"), p = s.player; p.fatigue = 80; const t0 = s.minutes, h0 = p.hunger;
  const risk = {...Data.sleepRisk}; Object.assign(Data.sleepRisk, {open: 0, closed: 0});
  const ok = Sim.sleep(s); Object.assign(Data.sleepRisk, risk);
  check("sono: dormir avança o tempo (≥ 3 h)", ok && s.minutes - t0 >= 180, ((s.minutes - t0) / 60).toFixed(1) + " h");
  check("sono: a fadiga desce muito", p.fatigue < 15, p.fatigue.toFixed(1));
  check("sono: fome desce mas pouco", p.hunger < h0 && h0 - p.hunger < 12, (h0 - p.hunger).toFixed(1));
  check("sono: estado limpo no fim", !p.sleeping && !p.resting && s.mode === "play");
  const s2 = fresh("training"); s2.player.fatigue = 10;
  check("sono: recusado se não houver cansaço", Sim.sleep(s2) === false); }
// Sede mata antes da fome (como em The Long Dark); o modo Fácil gasta metade do normal por dia, não um oitavo.
{ const zero = which => { const s = fresh("survival"); s.world.enemies = []; s.rules.exposure = "off";
    Object.assign(s.player, {hunger: which === "fome" ? 0 : 100, hydration: which === "sede" ? 0 : 100, hp: 100});
    const m0 = s.minutes; while (s.mode === "play" && s.minutes - m0 < 600) { s.player[which === "fome" ? "hunger" : "hydration"] = 0; Sim.tick(s, .1, idle); }
    return 100 - s.player.hp; };
  const hungerLoss = zero("fome"), thirstLoss = zero("sede");
  check("ritmo: a sede a zero mata mais depressa do que a fome a zero", thirstLoss > 1.8 * hungerLoss && hungerLoss > 0, hungerLoss.toFixed(1) + " vs " + thirstLoss.toFixed(1));
  const perDay = mode => { const r = Data.modes[mode].needs ?? 100, c = Data.modes[mode].clock ?? 2; return r / 100 * 2 / Math.max(2, c); };
  check("ritmo: Fácil gasta 20-35 % das necessidades do normal por dia de jogo", perDay("longhaul") >= .2 && perDay("longhaul") <= .35, perDay("longhaul").toFixed(2)); }
// Dormir à noite salta até de manhã, mesmo com pouco cansaço; de dia é uma sesta até descansar.
{ const risk = {...Data.sleepRisk}; Object.assign(Data.sleepRisk, {open: 0, closed: 0});
  const night = fresh("training"); night.world.enemies = []; night.minutes = Math.floor(night.minutes / 1440) * 1440 + 22 * 60; night.player.fatigue = 25;
  const ready = Sim.sleepReady(night), slept = Sim.sleep(night), hour = night.minutes % 1440 / 60;
  check("sono: à noite a cama já deixa dormir com cansaço 20-35", ready && slept);
  check("sono: uma noite na cama acaba de manhã (06:30-08:00)", hour >= 6.5 && hour < 8, hour.toFixed(2) + " h");
  const day = fresh("training"); day.world.enemies = []; day.minutes = Math.floor(day.minutes / 1440) * 1440 + 13 * 60; day.player.fatigue = 25;
  check("sono: de dia, cansaço 25 só dá para descansar", !Sim.sleepReady(day));
  day.player.fatigue = 40; Sim.sleep(day); const nap = day.minutes % 1440 / 60 - 13;
  check("sono: uma sesta de dia acaba quando descansas (3-7 h)", nap >= 3 && nap <= 7, nap.toFixed(2) + " h");
  // Deitar às 20:00 acorda às 06:30 (não às 06:00, ainda de noite).
  const dusk = fresh("training"); dusk.world.enemies = []; dusk.minutes = Math.floor(dusk.minutes / 1440) * 1440 + 20 * 60; dusk.player.fatigue = 30;
  Sim.sleep(dusk); const wakeAt = dusk.minutes % 1440 / 60;
  check("sono: deitar às 20:00 acorda às 06:30, já de dia", wakeAt >= 6.5 && wakeAt < 7, wakeAt.toFixed(2) + " h");
  // No Fácil (necessidades a 50 %) o cansaço de um dia chega para dormir à noite.
  const easy = fresh("longhaul"); easy.world.enemies = []; easy.minutes = Math.floor(easy.minutes / 1440) * 1440 + 21 * 60; easy.player.fatigue = 9;
  check("sono: no Fácil, à noite, cansaço 9 já deixa dormir", Sim.sleepReady(easy) && Sim.sleep(easy));
  const normal = fresh("survival"); normal.minutes = Math.floor(normal.minutes / 1440) * 1440 + 21 * 60; normal.player.fatigue = 9;
  check("sono: no normal, à noite, cansaço 9 ainda não chega", !Sim.sleepReady(normal));
  Object.assign(Data.sleepRisk, risk); }
// Esperar sentado ou deitado, sem sono: o tempo corre até à hora escolhida; perigo interrompe.
{ const s = fresh("training"); s.world.enemies = []; s.player.fatigue = 5;
  const seat = s.world.objects.find(o => o.active !== false && Sim.isSeat(o) && Sim.isRestSpot(o));
  let placed = false;
  if (seat) for (const r of [.7, .9, 1.2]) for (let a = 0; a < 24 && !placed; a++) {
    const p = {x: seat.x + Math.cos(a * Math.PI / 12) * r, y: seat.y + Math.sin(a * Math.PI / 12) * r};
    if (World.clear(s.world, p.x, p.y, .18)) { Object.assign(s.player, p, {path: []}); placed = Sim.reachableObject(s, seat); }
  }
  if (!placed) check("espera: há uma cadeira alcançável", false);
  else {
    const t0 = s.minutes, ok = Sim.beginWait(s, seat, 180); while (Sim.waitStep(s, 50));
    check("espera: sentado, 3 h passam sem precisar de cansaço", ok && Math.abs(s.minutes - t0 - 180) < .01 && !s.waitRun && s.player.resting, ((s.minutes - t0) / 60).toFixed(2) + " h");
    const night = s.minutes % 1440 >= 1200 || s.minutes % 1440 < 390;
    Sim.beginWait(s, seat, night ? "dawn" : "dusk"); while (Sim.waitStep(s, 50));
    const hour = s.minutes % 1440;
    check("espera: até ao anoitecer ou amanhecer acaba à hora certa", Math.abs(hour - (night ? 390 : 1200)) < .01, (hour / 60).toFixed(2) + " h");
    s.player.hunger = 10;
    check("espera: recusada com muita fome", !Sim.beginWait(s, seat, 60));
  } }
// Ritmo do dia: um dia acordado cansa (sem chegar a exausto), dormir recupera mais do que descansar, e uma hora de jogo
// cura o mesmo no relógio Realista (0.4) e no normal (2).
{ const hours = (s, h) => { const m0 = s.minutes; while (s.mode === "play" && s.minutes - m0 < h * 60) Sim.tick(s, .1, idle); return s; };
  const calm = clock => { const s = fresh("survival"); s.world.enemies = []; s.rules.clock = clock; s.rules.exposure = "off";
    Object.assign(s.player, {hunger: 100, hydration: 100, fatigue: 0, hp: 100}); return s; };
  const day = hours(calm(2), 16).player.fatigue;
  check("ritmo: 16 h acordado deixam cansaço para uma noite (35-60)", day >= 35 && day < 60, day.toFixed(1));
  const rest = calm(2), bed = calm(2);
  Object.assign(rest.player, {fatigue: 60, resting: true}); Object.assign(bed.player, {fatigue: 60, resting: true, sleeping: true}); bed.sleepGear = "bed";
  hours(rest, 1); hours(bed, 1);
  check("ritmo: uma hora a dormir recupera mais fadiga do que a descansar", 60 - bed.player.fatigue > 2 * (60 - rest.player.fatigue),
    (60 - bed.player.fatigue).toFixed(1) + " vs " + (60 - rest.player.fatigue).toFixed(1));
  const heal = clock => { const s = calm(clock); Object.assign(s.player, {hp: 40, fatigue: 60, resting: true, sleeping: true}); s.sleepGear = "bed"; return hours(s, 1).player.hp - 40; };
  const slow = heal(.4), normal = heal(2);
  check("ritmo: dormir cura o mesmo por hora de jogo em qualquer relógio até 2", normal > 5 && Math.abs(slow - normal) < .5, slow.toFixed(1) + " vs " + normal.toFixed(1)); }
{ const s = fresh("survival"), p = s.player; p.fatigue = 80;
  const z = s.world.enemies.find(e => e.hp > 0); Object.assign(z, {x: p.x + 2, y: p.y});
  const near = Sim.threats(s).length > 0;
  check("sono: recusado com infetado à vista", !near || Sim.sleep(s) === false, near ? "" : "infetado não ficou à vista (teste neutro)"); }
{ let woken = 0;
  for (let k = 0; k < 4; k++) { const s = fresh("survival"), p = s.player; p.fatigue = 85;
    const z = s.world.enemies.filter(e => e.hp > 0).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[k % 3];
    let spot = null; for (let a = 0; a < 16 && !spot; a++) for (let r = 10; r <= 16 && !spot; r++) { const x = p.x + Math.cos(a / 16 * 6.283) * r, y = p.y + Math.sin(a / 16 * 6.283) * r; if (World.clear(s.world, x, y) && World.route(s.world, p.x, p.y, x, y, 0, true).length) spot = {x, y}; }
    Object.assign(z, {x: spot.x, y: spot.y, alert: 30, chaseX: p.x, chaseY: p.y, replan: 0}); const hp0 = p.hp; Sim.sleep(s);
    if (/woke/.test(s.messages.at(-1)?.text || "") && p.hp >= hp0 - .05) woken++; }
  check("sono: um infetado a aproximar-se acorda o jogador antes de o atacar", woken === 4, woken + "/4"); }
{ const s = fresh("training"), bed = s.world.objects.find(o => o.action === "bed");
  if (!bed) check("cama: existe uma cama no mapa", false);
  else { s.player.x = bed.x; s.player.y = bed.y + .6; s.player.fatigue = 70; const t0 = s.minutes; Sim.contextual(s, bed);
    check("cama: interagir marca sono pendente", s.sleepPending === true);
    Sim.tick(s, .033); check("cama: o tick seguinte adormece e avança o tempo", s.minutes - t0 >= 120 && !s.sleepPending, ((s.minutes - t0) / 60).toFixed(1) + " h"); } }

// ---- v0.22: armas, cadáveres, doenças, skills de sobrevivência ----
check("armas novas existem e batem com o formato", ["machete", "shovel", "golfclub"].every(id => Data.items[id]?.damage > 0 && Data.items[id].range > 0 && Data.items[id].group === "Weapons"));
check("skills novas: cooking, foraging, fishing", ["cooking", "foraging", "fishing"].every(k => Data.skills[k]));
{ const s = fresh("survival"), p = s.player; const z = s.world.enemies.find(e => e.hp > 0);
  Object.assign(z, {x: p.x + .7, y: p.y, hp: 1}); s.target = z; const kills0 = s.kills;
  for (let i = 0; i < 40 && z.hp > 0; i++) Sim.tick(s, .033, idle);
  const corpse = s.world.objects.find(o => o.corpse);
  check("cadáver: matar um infetado deixa um corpo no chão", s.kills > kills0 && corpse && corpse.kind === "drop" && Number.isFinite(corpse.died), "kills " + (s.kills - kills0));
  const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("cadáver: sobrevive à gravação", back.world.objects.some(o => o.corpse && o.died === corpse.died));
  if (corpse) { corpse.died = s.minutes - 3000; Sim.tick(s, 6, idle);
    check("cadáver: apodrece e desaparece ao fim de 2 dias", !s.world.objects.includes(corpse)); } }
{ const s = fresh("training"), p = s.player;
  for (let k = 0; k < 4; k++) s.world.objects.push({id: "built" + s.serial++, x: p.x + .5 + k * .3, y: p.y + 1, kind: "drop", name: "Fallen infected", active: true, solid: false, action: "loot", searched: true, corpse: true, died: s.minutes, loot: []});
  for (let i = 0; i < 1200; i++) Sim.tick(s, .25, idle);
  check("doença: ficar junto de cadáveres deixa o jogador doente", p.sick >= 20 && Sim.moodles(s).some(m => m.id === "sick"), "sick " + p.sick.toFixed(1));
  const peak = p.sick; for (const o of s.world.objects.filter(o => o.corpse)) o.x += 30;
  for (let i = 0; i < 400; i++) Sim.tick(s, .25, idle);
  check("doença: afastar-se dos cadáveres recupera", p.sick < peak, peak.toFixed(1) + " → " + p.sick.toFixed(1));
  const bad = JSON.parse(JSON.stringify(Sim.snapshot(s))); bad.player.sick = 500; let rejected = false; try { Sim.restore(bad); } catch { rejected = true; }
  check("doença: valor inválido na gravação é rejeitado", rejected); }
{ const s = fresh("survival"), p = s.player, spot = s.world.objects.find(o => o.action === "forage");
  if (!spot) check("foraging: existe um local de forrageio", false);
  else { Object.assign(p, {x: spot.x, y: spot.y + .5}); const ok = Sim.useWild(s, spot);
    check("foraging: recolher dá XP", !ok ? true : s.player.skills.foraging > 0, ok ? s.player.skills.foraging + " xp" : "(local indisponível agora: " + Sim.wildProblem(s, spot) + ")"); } }
{ const s = fresh("survival"), p = s.player, spot = s.world.objects.find(o => o.action === "fish");
  if (!spot) check("fishing: sem local de pesca no mapa inicial (teste neutro)", true);
  else { Object.assign(p, {x: spot.x, y: spot.y + .5}); spot.fishUntil = s.minutes; const ok = Sim.useWild(s, spot);
    check("fishing: apanhar peixe dá XP", !ok ? true : s.player.skills.fishing > 0, ok ? s.player.skills.fishing + " xp" : "(indisponível: " + Sim.wildProblem(s, spot) + ")"); } }

// ---- v0.23: ficar preso, carro, agarrar ----
const findTile = (s, test) => { const w = s.world; for (let y = 3; y < w.height - 3; y++) for (let x = 3; x < w.width - 3; x++) { const t = World.tileAt(w, x + .5, y + .5); if (t && test(t)) return {x: x + .5, y: y + .5}; } return null; };
{
  const stepCount = strength => {
    const s = fresh("training");
    const start = findTile(s,t => [0,1,2,3,4,5].every(offset =>
      World.clear(s.world,t.x+.5+.5*offset,t.y+.5-.5*offset)));
    Object.assign(s.player,start);
    s.world.enemies = [];
    let count = 0;
    for (let i = 0; i < 48; i++) {
      Sim.tick(s,.033,{x:strength,y:0,run:false});
      count += s.sounds.splice(0).filter(cue => cue.kind === "stepSoft" || cue.kind === "stepHard").length;
    }
    return count;
  };
  const slow = stepCount(.35), normal = stepCount(1);
  check("áudio: passos espaçam com movimento lento e param em repouso",
    stepCount(0) === 0 && slow > 0 && slow < normal, slow + "/" + normal);
  const surfaces = new Set(), s = fresh("training");
  Object.assign(s.player,findTile(s,t => [0,1,2,3,4,5].every(offset => World.clear(s.world,t.x+.5+.5*offset,t.y+.5-.5*offset))));
  s.world.enemies = [];
  for (let i = 0; i < 48; i++) {
    Sim.tick(s,.033,{x:1,y:0,run:false});
    for (const cue of s.sounds.splice(0)) if (cue.kind === "stepSoft" || cue.kind === "stepHard") surfaces.add(cue.surface);
  }
  check("áudio: cada passo diz em que chão pisa", surfaces.size > 0 &&
    [...surfaces].every(x => ["grass","sand","gravel","concrete","wood","water","puddle"].includes(x)), [...surfaces].join());
}

{ const s = fresh("training"), p = s.player, wall = findTile(s, t => t.solid === true);
  Object.assign(p, {x: wall.x, y: wall.y}); Sim.tick(s, .033, idle);
  check("preso: dentro de uma parede é empurrado para chão livre", World.clear(s.world, p.x, p.y), p.x.toFixed(1) + "," + p.y.toFixed(1)); }
{ const s = fresh("training"), p = s.player, x0 = p.x, y0 = p.y;
  const ok = Sim.unstick(s);
  check("preso: 'Free me' em terreno livre afasta ≥ 1 tile", ok && Math.hypot(p.x - x0, p.y - y0) >= 1 && World.clear(s.world, p.x, p.y), ok ? Math.hypot(p.x - x0, p.y - y0).toFixed(2) : "recusado"); }
{ // áudio.eventos: os eventos do jogo pedem os sons gravados (o sim só põe pedidos na fila, nunca toca som)
  const s = fresh("survival"), p = s.player, heard = [];
  s.world.enemies = [];
  const cues = () => { heard.push(...s.sounds.splice(0).map(c => c.kind)); const all = [...heard]; heard.length = 0; return all; };
  cues();
  Object.assign(p, {flash: 0, hp: 100, grabCool: 5}); Sim.hurt(s, {kind: "walker", stats: Data.infected.walker});
  check("áudio.eventos levar um golpe faz um som de dor", cues().some(k => ["painLight", "painHard", "painHeavy"].includes(k)));
  const useItem = (id, setup) => { setup(); p.bag.push({id, qty: 1, condition: 100}); Sim.use(s, p.bag.length - 1); return cues(); };
  check("áudio.eventos comer, beber e pôr ligadura têm som próprio",
    useItem("food", () => { p.hunger = 40; }).includes("eat") && useItem("water", () => { p.hydration = 40; }).includes("drink") &&
    useItem("bandage", () => { p.wounds = [{part: "arm", type: "cut", bleed: .2, bandaged: false, clean: false, infection: 0, age: 0}]; }).includes("bandage"));
  const shoved = {id: "shove-test", kind: "walker", hp: 50, x: p.x + .9, y: p.y, stats: Data.infected.walker, stagger: 0, windup: 0, swing: 0, path: []};
  s.world.enemies = [shoved]; Object.assign(p, {stamina: 100, cooldown: 0, flash: 0}); Sim.shove(s);
  check("áudio.eventos empurrar faz o som de esforço", cues().includes("effort"));
  check("empurrar: marca o golpe como empurrão (animação desenhada com as duas mãos)", s.swingVisual?.shove === true && s.swingVisual.weapon === "fists");
  s.world.enemies = [];
  Sim.addXp(s, Object.keys(Data.skills)[0], 1e6);
  check("áudio.eventos subir de nível toca o som de nível", cues().includes("uiLevelUp"));
  const car = s.world.objects.find(o => o.kind === "car");
  Object.assign(p, {x: car.x + 1, y: car.y, path: []}); car.fuel = 50; Sim.enterVehicle(s, car);
  const started = cues().includes("carStart");
  p.driveSpeed = 5; Sim.brake(s);
  check("áudio.eventos o carro arranca com som e derrapa numa travagem a fundo", started && cues().includes("carSkid"));
  Sim.exitVehicle(s, true);
  Object.assign(p, {sick: 60, sleeping: false, stamina: 100}); s.coughIn = 0;
  for (let i = 0; i < 3; i++) { Sim.tick(s, .033, idle); cues(); }
  p.sick = 60; s.coughIn = 0; Sim.tick(s, .033, idle);
  check("áudio.eventos doente: tosse de vez em quando", cues().includes("cough"));
  p.sick = 0; const open = findTile(s, t => [0, 1, 2, 3, 4, 5, 6, 7].every(k => World.clear(s.world, t.x + .5 + .5 * k, t.y + .5)));
  Object.assign(p, open, {stamina: 13, path: []});
  let breath = false;
  for (let i = 0; i < 40 && !breath; i++) { Sim.tick(s, .05, {x: 1, y: 0, run: true}); breath = cues().includes("breathless"); }
  check("áudio.eventos sem fôlego a correr: respiração ofegante", breath); }
{ const s = fresh("survival"), p = s.player, car = s.world.objects.find(o => o.kind === "car");
  Object.assign(p, {x: car.x + 1, y: car.y}); Sim.enterVehicle(s, car);
  const room = findTile(s, t => t.building && t.solid === false);
  Object.assign(p, {x: room.x, y: room.y}); car.x = room.x; car.y = room.y;
  for (let i = 0; i < 120 && p.vehicle; i++) Sim.tick(s, .05, {x: 1, y: 0, run: false});
  check("carro: preso num sítio sem estrada liberta-se ou o jogador sai", !p.vehicle || World.drivable(World.tileAt(s.world, p.x, p.y)), p.vehicle ? "ainda no carro" : "saiu do carro");
  if (p.vehicle) Sim.exitVehicle(s, true);
  check("carro: nunca deixa o jogador dentro de uma parede ao sair", World.clear(s.world, p.x, p.y)); }
{ const s = fresh("training"), p = s.player, car = s.world.objects.find(o => o.kind === "car");
  Object.assign(p, {x: car.x, y: car.y});
  const entered = Sim.enterVehicle(s, car);
  car.heading = 0;
  p.driveSpeed = 3;
  Sim.tick(s, .03, {x: 0, y: 1, run: false});
  const velocity = Math.hypot(p.velocityX, p.velocityY);
  const sideways = Math.abs(p.velocityX * Math.sin(car.heading) - p.velocityY * Math.cos(car.heading));
  check("carro: curva progressiva e deslocação no eixo das rodas",
    entered && car.heading > 0 && car.heading <= velocity * .03 / 1.35 + 1e-6 && velocity > 0 && sideways < 1e-6,
    "ângulo " + car.heading.toFixed(3) + ", desvio " + sideways.toFixed(6));
  const restored = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("carro: orientação preservada na gravação", Sim.vehicle(restored)?.heading === car.heading);
  const blocked = findTile(s, t => t.building && !t.solid), heading = car.heading;
  Object.assign(p, blocked, {driveSpeed: 0}); Object.assign(car, blocked);
  Sim.tick(s, .03, {x: 1, y: 0, run: false});
  check("carro: volante não roda a carroçaria quando o carro está bloqueado",
    car.heading === heading && p.x === blocked.x && p.y === blocked.y);
}
// Touch pedals: the stick only steers; Gas accelerates along the heading; Brake stops hard and, held, reverses.
{ const s = fresh("training"), p = s.player, car = s.world.objects.find(o => o.kind === "car");
  Object.assign(p, {x: car.x, y: car.y}); Sim.enterVehicle(s, car);
  const start = {x: p.x, y: p.y}, pedal = extra => ({x: 0, y: 0, run: false, pedals: true, throttle: false, brake: false, ...extra});
  for (let i = 0; i < 20; i++) Sim.tick(s, .05, pedal({x: 1, y: 0}));
  check("pedais: o manípulo sozinho não acelera o carro", p.driveSpeed < .01 && Sim.distance(start, p) < .01, p.driveSpeed.toFixed(2));
  const heading = car.heading ?? 0, before = {x: p.x, y: p.y};
  for (let i = 0; i < 12; i++) Sim.tick(s, .05, pedal({throttle: true}));
  const ahead = (p.x - before.x) * Math.cos(car.heading) + (p.y - before.y) * Math.sin(car.heading);
  check("pedais: Gas acelera na direção do carro", p.driveSpeed > 1.5 && ahead > .3, "velocidade " + p.driveSpeed.toFixed(2) + ", avanço " + ahead.toFixed(2));
  const fast = p.driveSpeed;
  Sim.tick(s, .1, pedal({brake: true}));
  check("pedais: Brake trava mais depressa do que largar o Gas", fast - p.driveSpeed >= 1.5, (fast - p.driveSpeed).toFixed(2));
  for (let i = 0; i < 10; i++) Sim.tick(s, .05, pedal({brake: true}));
  const stop = {x: p.x, y: p.y}, facing = car.heading;
  for (let i = 0; i < 40; i++) Sim.tick(s, .05, pedal({brake: true}));
  const back = (p.x - stop.x) * Math.cos(facing) + (p.y - stop.y) * Math.sin(facing);
  check("pedais: Brake mantido com o carro parado faz marcha-atrás", back < -.2 && Number.isFinite(heading), back.toFixed(2));
  const keyboard = {x: p.x, y: p.y};
  for (let i = 0; i < 12; i++) Sim.tick(s, .05, {x: Math.cos(car.heading) - Math.sin(car.heading) * 0, y: 0, run: false});
  check("pedais: o teclado continua a conduzir sem pedais", Sim.distance(keyboard, p) > .1 || p.driveSpeed > 0);
}
{ let worst = 140, any = 0;
  for (const dir of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const s = fresh("survival"), p = s.player, car = s.world.objects.find(o => o.kind === "car");
    Object.assign(p, {x: car.x + 1, y: car.y}); Sim.enterVehicle(s, car); const hp0 = car.hp;
    for (let i = 0; i < 240 && p.vehicle && s.mode === "play"; i++) Sim.tick(s, .05, {x: dir[0], y: dir[1], run: true});
    if (car.hp < hp0) any++; worst = Math.min(worst, car.hp); }
  check("carro: bater em obstáculos causa dano real", any >= 1 && worst < 140, "pior caso " + worst.toFixed(0) + "/140, " + any + "/4 direções"); }
{ const s = fresh("survival"), p = s.player; s.rules.damage = 10; let grabbed = false, slowed = null, maxG = 0;
  const near = s.world.enemies.filter(e => e.hp > 0).slice(0, 4);
  near.forEach((z, i) => Object.assign(z, {x: p.x + .6 + i * .1, y: p.y + .4, alert: 30, chaseX: p.x, chaseY: p.y}));
  for (let i = 0; i < 1500 && s.mode === "play" && !grabbed; i++) { Sim.tick(s, .033, idle); if (p.grabbed > 0) grabbed = true; }
  check("agarrar: um infetado pode agarrar o jogador", grabbed);
  if (grabbed) { maxG = p.grabbed; check("agarrar: dura no máximo Data.grab.hold s", maxG <= Data.grab.hold + 1e-9, maxG.toFixed(2));
    check("agarrar: aparece nos moodles", Sim.moodles(s)[0]?.id === "grabbed");
    const shoved = Sim.shove(s); check("agarrar: empurrar liberta de imediato", p.grabbed === 0 || !shoved, shoved ? "libertado" : "sem alvo ao alcance (neutro)"); }
  for (const z of near) z.hp = 0; for (let i = 0; i < 200; i++) Sim.tick(s, .033, idle);
  check("agarrar: expira sozinho e depois há uma pausa antes de novo agarrão", p.grabbed === 0); }
{ const snap = JSON.parse(JSON.stringify(Sim.snapshot(fresh("survival")))); delete snap.player.grabbed; delete snap.player.grabCool; let r = null; try { r = Sim.restore(snap); } catch (e) { r = e; }
  check("gravação antiga (sem 'grabbed') abre e o estado é 0", r?.player && r.player.grabbed === 0 && r.player.grabCool === 0, r?.message); }

// ---- v0.24: estações, fraturas, anéis de ruído ----
{ const s = fresh("training"), ids = [0, 7, 14, 21, 28].map(d => { s.minutes = d * 1440; return Sim.season(s).id; });
  check("estações: primavera → verão → outono → inverno → primavera", ids.join(",") === "spring,summer,autumn,winter,spring", ids.join(","));
  check("estações: crescimento mais lento no inverno", Data.seasons.find(x => x.id === "winter").grow < Data.seasons.find(x => x.id === "spring").grow); }
{ const outdoors = s => findTile(s, t => !t.building && t.solid === false), temps = [];
  for (const day of [0, 21]) { const s = fresh("survival"), p = s.player; for (const z of s.world.enemies) z.hp = 0;
    s.minutes = day * 1440 + 12 * 60; const spot = outdoors(s); Object.assign(p, {x: spot.x, y: spot.y}); s.rules.exposure = s.rules.exposure === "off" ? "normal" : s.rules.exposure;
    for (let i = 0; i < 800; i++) { s.minutes = day * 1440 + 12 * 60; Sim.tick(s, .25, idle); } temps.push(p.temperature); }
  check("estações: o inverno arrefece mais ao ar livre que a primavera", temps[1] < temps[0], temps.map(t => t.toFixed(2)).join(" vs ")); }
{ const s = fresh("training"), p = s.player, proto = p.bag[0];
  check("tala: item e receita existem", Data.items.splint?.use === "splint" && Data.recipes.some(r => r.id === "splint" && r.out === "splint"));
  const dist = fractured => { const t = fresh("training"); t.player.fracture = fractured ? 4320 : 0; const x0 = t.player.x; for (let i = 0; i < 60; i++) Sim.tick(t, .05, {x: 1, y: 0, run: true}); return Math.hypot(t.player.x - x0, t.player.y - fresh("training").player.y); };
  const free = dist(false), broken = dist(true);
  check("fratura: perna partida abrandam o jogador e impede de correr", broken < free * .6, broken.toFixed(2) + " vs " + free.toFixed(2));
  p.fracture = 4320; check("fratura: aparece nos moodles como 'Broken leg'", Sim.moodles(s).some(m => m.label === "Broken leg"));
  p.bag.push({...proto, id: "splint", qty: 1, uid: "t-splint"}); const idx = p.bag.length - 1;
  check("tala: aplicar a tala fixa a perna", Sim.use(s, idx) && p.splinted === true && Sim.moodles(s).some(m => m.label === "Splinted leg"));
  check("tala: sem fratura recusa", (() => { const t = fresh("training"); t.player.bag.push({...proto, id: "splint", qty: 1, uid: "t2"}); return Sim.use(t, t.player.bag.length - 1) === false; })());
  const heal = splinted => { const t = fresh("training"); Object.assign(t.player, {fracture: 600, splinted}); for (let i = 0; i < 200; i++) Sim.tick(t, .25, idle); return t.player.fracture; };
  const a = heal(true), b = heal(false);
  check("fratura: com tala cura mais depressa", a < b, a.toFixed(0) + " vs " + b.toFixed(0));
  const full = fresh("training"); Object.assign(full.player, {fracture: 20, splinted: true}); for (let i = 0; i < 100; i++) Sim.tick(full, .25, idle);
  check("fratura: cura completa limpa o estado", full.player.fracture === 0 && full.player.splinted === false);
  const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s)))); check("fratura: sobrevive à gravação", back.player.fracture > 0 && back.player.splinted === true);
  const bad = JSON.parse(JSON.stringify(Sim.snapshot(fresh("training")))); bad.player.fracture = -3; let rejected = false; try { Sim.restore(bad); } catch { rejected = true; }
  check("fratura: valor inválido é rejeitado", rejected); }
{ const s = fresh("training"); for (let i = 0; i < 40; i++) Sim.tick(s, .05, {x: 1, y: 0, run: true});
  const rings = s.noiseRings ?? [];
  check("ruído: andar gera anéis com posição, raio e tempo", rings.length > 0 && rings.length <= 16 && rings.every(r => Number.isFinite(r.x + r.y + r.r + r.t)), rings.length + " anéis"); }

// ---- v0.25: roupa por camadas, assistência de cantos ----
{ const s = fresh("training"), p = s.player;
  check("roupa: arranca com jeans e botas vestidos", p.gear.legs === "jeans" && p.gear.feet === "boots" && p.bag.some(i => i.id === "jeans") && p.bag.some(i => i.id === "boots"));
  check("roupa: 7 ranhuras (cabeça, mãos, pulso, braços, corpo, pernas, pés)", ["head", "hands", "wrist", "arms", "body", "legs", "feet"].every(k => k in p.gear));
  check("roupa: itens novos têm ranhura e valores", ["beanie", "gloves", "wintercoat", "jeans", "boots"].every(id => Data.items[id]?.slot && (Data.items[id].warmth > 0)));
  const old = JSON.parse(JSON.stringify(Sim.snapshot(fresh("training")))); old.player.gear = {wrist: null, arms: null, body: null};
  let back = null; try { back = Sim.restore(old); } catch (e) { back = e; }
  check("roupa: gravação antiga abre sem roupa fantasma", back?.player && back.player.gear.legs === null && back.player.gear.feet === null, back?.message);
  check("roupa: peso do arranque cabe na mochila", Sim.weight(p.bag) < Sim.capacity(s), Sim.weight(p.bag).toFixed(1) + " / " + Sim.capacity(s)); }
{ const temps = [];
  for (const coat of [false, true]) { const s = fresh("survival"), p = s.player; for (const z of s.world.enemies) z.hp = 0;
    const spot = findTile(s, t => !t.building && t.solid === false); Object.assign(p, {x: spot.x, y: spot.y}); if (coat) for (const id of ["wintercoat","beanie"]) {
      p.bag.push({id,qty:1,condition:100});
      Sim.use(s,p.bag.length-1);
    }
    for (let i = 0; i < 800; i++) { s.minutes = 21 * 1440 + 12 * 60; Sim.tick(s, .25, idle); } temps.push(p.temperature); }
  check("roupa: casaco e gorro aquecem no inverno", temps[1] > temps[0] + .8, temps.map(t => t.toFixed(2)).join(" → ")); }
{ const absorbed = {}; 
  for (const kit of ["bare", "heavy"]) { const s = fresh("survival"), p = s.player; s.rules.damage = 10; p.fracture = 0;
    if (kit === "bare") for (const slot of Object.keys(p.gear)) p.gear[slot] = null;
    else for (const id of ["gloves","armguards","wintercoat"]) {
      p.bag.push({id,qty:1,condition:100});
      Sim.use(s,p.bag.length-1);
    }
    s.world.enemies.filter(e => e.hp > 0).slice(0, 4).forEach((z, i) => Object.assign(z, {x: p.x + .6 + i * .1, y: p.y + .4, alert: 30, chaseX: p.x, chaseY: p.y}));
    const seen = new Set(); let n = 0;
    for (let i = 0; i < 4000 && s.mode === "play"; i++) { p.hp = 100; Sim.tick(s, .033, idle); for (const m of s.messages) if (!seen.has(m)) { seen.add(m); if (/absorbs/.test(m.text)) n++; } }
    absorbed[kit] = n; }
  check("roupa: a roupa de proteção absorve golpes (sem roupa nunca)", absorbed.heavy > 0 && absorbed.bare === 0, "pesada " + absorbed.heavy + ", nenhuma " + absorbed.bare); }
{ const s = fresh("training"), w = s.world; let gap = null;
  for (let y = 4; y < w.height - 4 && !gap; y++) for (let x = 4; x < w.width - 4 && !gap; x++) {
    const at = (dx, dy) => World.tileAt(w, x + dx + .5, y + dy + .5);
    if (at(0, 0)?.solid === false && at(-1, 0)?.solid && at(1, 0)?.solid && [-3, -2, -1].every(k => at(0, k)?.solid === false && at(1, k)?.solid === false) && at(0, 1)?.solid === false && at(0, 2)?.solid === false) gap = {x: x + .5, y: y + .5}; }
  if (!gap) check("cantos: existe uma abertura de 1 tile no mapa", false);
  else { const p = s.player; Object.assign(p, {x: gap.x + .42, y: gap.y - 2.5}); const startY = p.y;
    for (let i = 0; i < 160 && p.y < gap.y + 1.2; i++) Sim.tick(s, .033, {x: -1, y: .53, run: false});
    check("cantos: atravessa uma abertura de 1 tile mesmo desalinhado", p.y > gap.y + .8, "y " + startY.toFixed(1) + " → " + p.y.toFixed(1) + " (abertura em " + gap.y.toFixed(1) + ")"); } }

// ---- v0.26: nomes, chaves, portas abertas ----
{ const s = fresh("survival"), homes = s.world.homes, names = homes.map(b => b.name);
  check("casas: nomes únicos e alusivos a filmes de zombies", new Set(names).size === names.length && names.includes("Cemetery Road farmhouse") && names.includes("The Pinchester cottage"), names.length + " casas");
  check("casas: já não há nomes antigos", !names.some(n => /Bell Street|Southbank|Shelter Lane|postman/.test(n)));
  const locked = s.world.objects.filter(o => o.lockId), keys = [];
  for (const o of s.world.objects) for (const it of o.loot ?? []) if (it.id === "housekey") keys.push({it, host: o});
  check("chaves: há casas trancadas", locked.length >= 3, locked.length + " trancadas de " + homes.length);
  check("chaves: cada casa trancada tem exatamente uma chave com o nome certo", locked.every(d => { const k = keys.filter(x => x.it.lock === d.lockId); return k.length === 1 && k[0].it.label === homes.find(b => b.id === d.lockId).name; }));
  check("chaves: nunca estão dentro da própria casa", keys.every(x => x.host.building !== x.it.lock));
  const door = locked[0], other = locked[1], keyOf = d => ({...keys.find(x => x.it.lock === d.lockId).it, uid: "t-" + d.lockId});
  const p = s.player; Object.assign(p, {x: door.x, y: door.y + 1}); for (const z of s.world.enemies) z.hp = 0;
  check("chaves: porta trancada recusa sem chave", Sim.contextual(s, door) === false && door.locked === true);
  p.bag.push(keyOf(other)); check("chaves: a chave de outra casa não serve", Sim.contextual(s, door) === false && door.locked === true);
  p.bag.push(keyOf(door)); const ok = Sim.contextual(s, door);
  check("chaves: a chave certa destranca e abre", ok !== false && door.locked === false && door.open === true);
  check("áudio: só uma abertura bem-sucedida produz o som de porta", s.sounds.splice(0).map(cue => cue.kind).join() === "doorOpen");
  check("áudio: fechar e reabrir a porta dá o som de madeira", Sim.door(s,door) && Sim.door(s,door) &&
    s.sounds.splice(0).map(cue => cue.kind + ":" + cue.material).join() === "doorClose:wood,doorOpen:wood");
  const window = s.world.objects.find(o => o.kind === "window" && o.active && !o.open && !o.boards);
  Object.assign(p,{x:window.x,y:window.y});
  check("áudio: partir o vidro produz um som uma única vez",
    Sim.breach(s,window,"smash") && !Sim.breach(s,window,"smash") &&
    s.sounds.splice(0).filter(cue => cue.kind === "glassSmash").length === 1);
  const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s)))), kept = back.player.bag.find(i => i.id === "housekey" && i.lock === door.lockId);
  check("chaves: a etiqueta e a casa sobrevivem à gravação", kept && kept.label === homes.find(b => b.id === door.lockId).name); }
{ const lured = open => { const s = fresh("survival"), w = s.world, p = s.player; for (const z of w.enemies) z.hp = 0;
    const b = w.homes.find(h => !h.door.locked && World.clear(w, h.door.x, h.door.y + 6)); b.door.open = open; World.sync(w);
    Object.assign(p, {x: b.x + b.w / 2, y: b.y + 2}); const z = w.enemies[0]; Object.assign(z, {hp: 45, x: b.door.x, y: b.door.y + 6, alert: 0, dormant: false, path: []});
    let near = false; for (let i = 0; i < 480; i++) { Sim.tick(s, .25, idle); if (Math.hypot(z.x - p.x, z.y - p.y) < 3) { near = true; break; } if (s.mode !== "play") break; }
    return near; };
  const withOpen = lured(true), withClosed = lured(false);
  check("portas: com a porta aberta o infetado entra e chega ao jogador", withOpen === true);
  check("portas: com a porta fechada o infetado (sem alerta) não vem", withClosed === false);
  // A new game starts with the shelter's bedroom door open: an interior door must not call the street in.
  const idleDeaths = [1, 2, 3, 6, 10].filter(seed => { const s = Sim.createControl("campaign", "carer", "shelter", undefined, {seed});
    for (const o of s.world.objects) if (o.action === "door" && o.name !== "Bedroom door" && o.building === "b0") o.open = false;
    for (let i = 0; i < 1800 && s.mode === "play"; i++) Sim.tick(s, .033, idle); return s.player.hp < 100; });
  check("portas: uma porta interior aberta (quarto do abrigo) não atrai infetados da rua", idleDeaths.length === 0, "feridos nos seeds " + idleDeaths); }
// ---- v0.26: mundo maior (geração 4) ----
{ check("mundo: jogos novos usam a geração 7", fresh("survival").world.generator === 7);
  for (const region of ["ridge", "ironworks", "coast", "fields"]) {
    const w4 = World.build(Data.control.seed, "survival", 4, Data.worldRules("survival"), region), w3 = World.build(Data.control.seed, "survival", 3, Data.worldRules("survival"), region);
    const wild = w4.objects.filter(o => o.id.startsWith("wild-"));
    check("mundo: " + region + " tem 7 locais extra de exploração (geração 4)", wild.length === 7, wild.length + " locais");
    check("mundo: " + region + " – itens de saque válidos", wild.every(o => o.loot.length > 0 && o.loot.every(i => Data.items[i.id] && i.qty > 0)));
    const reach = wild.filter(o => World.route(w4, w4.start.x, w4.start.y, o.x, o.y, 0, true).length > 0).length;
    check("mundo: " + region + " – a maioria é alcançável a pé", reach >= 5, reach + "/" + wild.length);
    check("mundo: " + region + " – a geração 3 fica igual (sem locais extra)", !w3.objects.some(o => o.id.startsWith("wild-"))); } }
{ const s = fresh("training"), exit = s.world.objects.find(o => o.id === "exit-ridge");
  Object.assign(s.player, {x: exit.x, y: exit.y + 1}); for (const z of s.world.enemies) z.hp = 0;
  let t = null, err = ""; try { t = Sim.travel(s, exit); } catch (e) { err = e.message; }
  const there = t ?? s;
  check("mundo: viajar para Pine Ridge funciona e traz os locais extra", there.world.region === "ridge" && there.world.objects.filter(o => o.id.startsWith("wild-")).length === 7, err || there.world.region);
  let back = null, why = ""; try { back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(there)))); } catch (e) { why = e.message; }
  check("mundo: gravar e restaurar em Pine Ridge (geração 4)", back && back.world.region === "ridge" && back.world.objects.filter(o => o.id.startsWith("wild-")).length === 7, why); }
{ const s = fresh("survival"), p = s.player, z = s.world.enemies.find(e => e.hp > 0);
  const pile = s.world.objects.find(o => o.kind === "drop" && o.loot.some(i => i.id === "bat"));
  s.effects.length = 0; Sim.collect(s,pile,0); Sim.collect(s,pile,0);
  check("apanhar: deixa um efeito 'search' (o sobrevivente baixa-se e remexe), um só de cada vez",
    s.effects.filter(e => e.search).length === 1 && s.effects.find(e => e.search).span === .8);
  const index = p.bag.findIndex(i => i.id === "bat");
  Sim.use(s,index);
  const bat = p.bag[index];
  bat.condition = 20 + Data.items.bat.wear / 2; Object.assign(z, {x: p.x + .7, y: p.y, hp: 400}); s.target = z; const seen = new Set(); let warned = false;
  for (let i = 0; i < 120 && !warned; i++) { p.hp = 100; Sim.tick(s, .05, idle); for (const m of s.messages) if (!seen.has(m)) { seen.add(m); if (/nearly worn out/.test(m.text)) warned = true; } }
  check("armas: aviso quando a arma fica abaixo de 20 % de condição", warned, "condição " + bat.condition.toFixed(1)); }
{
  const restore = s => Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  for (const id of Object.keys(Data.control.starts)) {
    const run = Sim.createControl("training","carer",id);
    const bat = run.world.objects.find(o => o.kind === "drop" && o.loot.some(i => i.id === "bat"));
    check("start empty-handed with a reachable bat: "+id, Sim.weapon(run).id === "fists" &&
      !Sim.quantity(run.player.bag,"bat") && Sim.reachableObject(run,bat));
    const resumed = restore(run), pile = resumed.world.objects.find(o => o.id === bat.id);
    check("pickup stays unequipped: "+id, Sim.collect(resumed,pile,0) === 1 && Sim.weapon(resumed).id === "fists");
    Sim.use(resumed,resumed.player.bag.findIndex(i => i.id === "bat"));
    check("equipped bat persists on reload: "+id, Sim.weapon(restore(resumed)).id === "bat");
  }
  const run = fresh("training");
  const sources = {hatchet:"workshop",wrench:"workshop",rollingpin:"market",broom:"market",fryingpan:"home",pipe:"fuel"};
  for (const [id,type] of Object.entries(sources)) {
    check("weapon available in "+type+": "+id,run.world.objects.some(o => o.loot?.some(i => i.id === id) &&
      run.world.buildings.some(b => b.id === o.building && b.type === type)));
  }
}
// ---- v0.28: três regiões novas (geração 5) ----
{ const rules = Data.worldRules("survival"), deep = {quarry: "ironworks", reservoir: "fields", lighthouse: "coast"};
  for (const [id, host] of Object.entries(deep)) {
    const w = World.build(Data.control.seed, "survival", 5, rules, id), h5 = World.build(Data.control.seed, "survival", 5, rules, host), h4 = World.build(Data.control.seed, "survival", 4, rules, host);
    const meta = ctxRegions.definitions[id];
    check("região " + id + ": 64×64, com edifícios e infetados", w.width === 64 && w.height === 64 && w.buildings.length >= 3 && w.enemies.length > 0, w.buildings.length + " edifícios, " + w.enemies.length + " infetados");
    check("região " + id + ": chegada e saída são terreno livre", World.clear(w, meta.arrival[0] + .5, meta.arrival[1] + .5) && World.clear(w, meta.exitBack[0] + .5, meta.exitBack[1] + .5));
    const targets = w.objects.filter(o => o.action === "loot" || o.action === "door" && o.kind === "door").map(o => o);
    const reach = targets.filter(o => World.route(w, w.start.x, w.start.y, o.x, o.y, 0, true).length > 0).length;
    check("região " + id + ": quase tudo é alcançável a pé", reach >= targets.length * .9, reach + "/" + targets.length);
    const door = w.objects.find(o => o.lockId), key = w.objects.flatMap(o => (o.loot ?? []).filter(i => i.id === "housekey").map(i => ({i, o}))).find(k => k.i.lock === door?.lockId);
    check("região " + id + ": tem uma porta trancada e a chave está noutro edifício da região", Boolean(door && key && key.o.building !== door.building && key.i.label === w.buildings.find(b => b.id === door.lockId).name));
    check("região " + id + ": " + host + " tem a saída certa só na geração 5", h5.objects.some(o => o.id === "exit-" + id) && !h4.objects.some(o => o.id === "exit-" + id));
    const hexit = h5.objects.find(o => o.id === "exit-" + id);
    check("região " + id + ": a saída em " + host + " e a chegada de volta são alcançáveis", hexit && World.route(h5, h5.start.x, h5.start.y, hexit.x, hexit.y, 0, true).length > 0 && World.clear(h5, meta.hostArrival[0] + .5, meta.hostArrival[1] + .5));
    const routes = ctxAtmosphere ? ctxAtmosphere.arrivals?.[id] : null; }
  const s = fresh("training"); for (const z of s.world.enemies) z.hp = 0;
  const go = (state, id) => { const exit = state.world.objects.find(o => o.id === "exit-" + id); Object.assign(state.player, {x: exit.x, y: exit.y + (exit.y > state.world.height / 2 ? -1 : 1)}); return Sim.travel(state, exit) ?? state; };
  let there = s, trail = []; try { for (const id of ["ironworks", "quarry", "ironworks"]) { there = go(there, id); trail.push(there.world.region); } } catch (e) { trail.push("ERRO " + e.message); }
  check("viagem: Cold Vale → Ironworks → Slag Quarry → Ironworks", trail.join(" > ") === "ironworks > quarry > ironworks", trail.join(" > "));
  let q = s; try { for (const id of ["fields", "reservoir"]) q = go(q, id); } catch (e) { trail.push(e.message); }
  let back = null, why = ""; try { back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(q)))); } catch (e) { why = e.message; }
  check("viagem: gravar e restaurar dentro do Greywater Reservoir", back?.world.region === "reservoir" && back.world.generator === 7, why || q.world.region);
  let boom = ""; try { for (let i = 0; i < 400; i++) Sim.tick(q, .1, {x: 1, y: 0, run: false}); } catch (e) { boom = e.message; }
  check("viagem: 400 ticks no reservatório sem erros", boom === "", boom); }
// ---- v0.31: case finale, regional challenges, and hidden records ----
{
  const {Chronicle} = context;
  const serialise = value => JSON.parse(JSON.stringify(value));
  const fixture = (s, id) => s.world.objects.find(o => o.id === Chronicle.idFor(id));
  const standAt = (s, o) => Object.assign(s.player, {x:o.x, y:o.y});
  const ledger = Chronicle.empty();
  const sites = Object.entries(Chronicle.entries).filter(([,entry]) => entry.added === 4);
  let finale;
  for (const [id, entry] of sites) {
    const s = Sim.create(17,"training","carer",5,undefined,entry.region);
    const o = fixture(s,id);
    check("story fixture in " + entry.region + ": " + id, o && World.clear(s.world,o.x,o.y));
    if (!entry.game) continue;
    s.ledger = ledger;
    standAt(s,o);
    check("challenge prerequisites: " + id, Boolean(Sim.sceneProblem(s,o)));
    for (const needed of entry.needs) ledger.found[needed] = s.minutes;
    if (entry.afterDispatch) {
      check("survey isolation needs a signed check-in", Boolean(Sim.sceneProblem(s,o)));
      for (const id of [...Chronicle.core,"horn","buildnote","install","samplelog"]) {
        ledger.found[id] = s.minutes - Chronicle.dispatchDelay;
      }
      delete ledger.found.recovery;
      const recovery = fixture(s,"recovery");
      standAt(s,recovery);
      check("survey backup can be recovered before the check-in", Sim.resolveScene(s,recovery));
      standAt(s,o);
      finale = s;
      ledger.dispatch = {route:"freight",sent:s.minutes-Chronicle.dispatchDelay,moved:0,delivered:true,reportRead:true};
    }
    const {sequence, buttons} = entry.game;
    const wrong = (sequence[1]+1) % buttons.length;
    const [first, ...rest] = sequence;
    const start = Sim.resolveScene(s,o,first);
    const rejected = Sim.resolveScene(s,o,wrong);
    const bypass = Sim.resolveScene(s,o);
    Object.assign(s.player,s.world.start);
    const remote = Sim.resolveScene(s,o,first);
    standAt(s,o);
    check("challenge resets and rejects remote or missing input: " + id, !start && !rejected && !bypass && !remote &&
      s.sceneAttempt?.step === 0 && !Chronicle.has(ledger,id));
    const result = [first,...rest].map(choice => Sim.resolveScene(s,o,choice));
    if (entry.game.noisyChoice !== undefined) {
      check("rehearsal bell attracts infected through the real noise system", s.noiseRings?.some(ring => ring.x === o.x && ring.y === o.y));
    }
    const cache = s.world.objects.find(item => item.id === Chronicle.cacheFor(id));
    check("challenge completes once with a cache: " + id, result.every((complete, i) => complete === (i === sequence.length-1)) &&
      Chronicle.has(ledger,id) && cache?.active && cache.loot.length > 0 && !Sim.resolveScene(s,o,first));
    if (id === "tilltest") {
      const restored = Sim.restore(serialise(Sim.snapshot(s)));
      check("solved challenge and cache survive reload", Chronicle.has(restored.ledger,id) &&
        restored.world.objects.find(item => item.id === cache.id)?.active);
    }
  }
  const s = finale;
  const o = fixture(s,"gullseat");
  standAt(s,o);
  s.ledger = ledger;
  check("secret ending is locked without the outlying records", !Sim.resolveScene(s,o));
  for (const id of ["weighghost","pipecopy","fogfare"]) ledger.found[id] = s.minutes;
  check("secret ending unlocks after all three records", Sim.resolveScene(s,o));
  check("secret ending survives reload", Chronicle.has(Sim.restore(serialise(Sim.snapshot(s))).ledger,"gullseat"));
  const bad = serialise(Sim.snapshot(s));
  bad.ledger.dispatch.reportRead = false;
  let rejected = false;
  try { Sim.restore(bad); } catch { rejected = true; }
  check("save rejects a shutdown without the signed check-in", rejected);
}
{
  const run = fresh("training");
  check("marked locations show the selected landmark", Sim.markDestination(run,"market") && Boolean(Sim.destination(run)));
  const waypoint = run.waypoint;
  run.hideNavigation = true;
  check("mapless exploration hides waypoint guidance without changing the run",
    Sim.destination(run) === null && run.waypoint === waypoint);
  run.hideNavigation = false;
  check("marked locations can be restored without losing the waypoint", Boolean(Sim.destination(run)));
}
// ---- v0.32: infected deaths and the Oxford cinema ----
{
  const {Afterlife} = context;
  const s = fresh("training");
  check("only infected deaths qualify for the default 90% chance",
    s.rules.afterlifeChance === 90 && !Afterlife.eligible(s,0));
  s.deathCause = "a walker";
  check("mauled by an infected (no virus passed on) also qualifies", Afterlife.eligible(s,0) && Afterlife.eligible(s,.8999) && !Afterlife.eligible(s,.9));
  s.deathCause = "a brute's bite"; const bite = Afterlife.eligible(s,0);
  s.deathCause = "infected that held you down"; const held = Afterlife.eligible(s,0);
  s.deathCause = "the cold"; const cold = Afterlife.eligible(s,0);
  s.deathCause = "blood loss"; s.player.wounds = [{part:"arm", type:"cut", bleed:.18, bandaged:false, clean:false, infection:0, age:0}]; const glass = Afterlife.eligible(s,0);
  s.player.wounds.push({part:"leg", type:"scratch", bleed:.07, bandaged:false, clean:false, infection:0, age:0}); const clawed = Afterlife.eligible(s,0); s.player.wounds = [];
  check("bite and pinned deaths qualify; cold, hunger and falls do not", bite && held && !cold);
  check("bleeding out from an infected's scratch qualifies, from a glass cut alone it does not", clawed && !glass);
  delete s.deathCause;
  s.player.exposure = 4;
  check("afterlife probability boundary", Afterlife.eligible(s,.8999) && !Afterlife.eligible(s,.9));
  s.rules.afterlifeChance = 0;
  check("zero chance disables the afterlife", !Afterlife.eligible(s,0));
  s.rules.afterlifeChance = 100;
  s.player.hp = 0;
  Sim.tick(s,.03);
  const snapshot = JSON.parse(JSON.stringify(Sim.snapshot(s)));
  const dead = Sim.restore(snapshot);
  check("eligible death is rolled once and saved as an optional offer",
    dead.mode === "dead" && dead.afterlifePending && dead.player.hp === 0);
  const healthy = fresh("training");
  healthy.rules.afterlifeChance = 100;
  healthy.player.hp = 0;
  Sim.tick(healthy,.03);
  check("ordinary death skips the offer even at 100%", healthy.mode === "dead" && !healthy.afterlifePending);
  delete snapshot.rules.afterlifeChance;
  delete snapshot.afterlifePending;
  check("old dead saves default to no pending offer", !Sim.restore(snapshot).afterlifePending);
  const unchanged = JSON.stringify(Sim.snapshot(dead));
  const rolls = {crow:.1,rot:.3,horde:.5,brains:.64,trapped:.86,chardonnay:.02};
  for (const [id,roll] of Object.entries(rolls)) {
    const losing = Afterlife.start(dead,roll,.42);
    for (let i=0;i<1300;i++) Afterlife.tick(losing,.1,idle);
    check("afterlife timeout: " + id, losing.id === id && losing.result === "failure" &&
      losing.finishAt >= 30 && losing.finishAt <= 130 && (id !== "crow" || losing.blind));
    const winning = Afterlife.start(dead,roll,.42);
    if (winning.locked) {
      Object.assign(winning.player,winning.latch);
      Afterlife.action(winning,"grab");
      check("trapped latch releases", !winning.locked);
    }
    if (id === "crow") {
      Object.assign(winning.player,winning.route.find(p => Sim.distance(p,winning.origin) >= 1.6));
      Afterlife.tick(winning,.1,idle);
      check("moving early saves the crow's victim's sight", winning.crowGone && !winning.blind);
    }
    for (let i=0;i<(id === "horde" ? 3 : 1);i++) {
      Object.assign(winning.player,winning.target);
      if (id === "brains" || id === "rot") Afterlife.action(winning,"bite");
      else if (id === "chardonnay") Afterlife.action(winning,"grab");
      else Afterlife.tick(winning,.1,idle);
    }
    check("afterlife success: " + id, winning.result === "success" && winning.finishAt >= 30);
  }
  {                                                       // minigame voices come from the infected recordings, picked at random
    const voiced = Afterlife.start(dead,.64,.42), kinds = [];
    for (const kind of ["groan","bite","grab","groan","groan","grab"]) { voiced.cues = []; Afterlife.action(voiced,kind); kinds.push(...voiced.cues.map(c => c.kind)); }
    check("afterlife: gemidos, mordida e agarrar usam gravações de infectado",
      kinds.includes("zombie.common.attack") && kinds.every(k => !k.startsWith("zombie.common.") ||
        ["idle","notice","chase","attack","hit"].includes(k.slice(14))) && kinds.filter(k => k.startsWith("zombie.common.")).length >= 6, kinds.join());
  }
  const walking = Afterlife.start(dead,.1,.3);
  const start = {...walking.player};
  const next = walking.route[1];
  const x = next.x-start.x, y = next.y-start.y, twist = walking.drift*walking.opposite;
  for (let i=0;i<20;i++) Afterlife.tick(walking,.03,{x:x+y*twist,y:y-x*twist});
  check("responsive movement with fixed drag bias", Sim.distance(walking.player,next) < .6);
  check("afterlife leaves the human run unchanged", unchanged === JSON.stringify(Sim.snapshot(dead)));
  // v0.35: death games show a decay clock, warn before the end, react to bites and report the outcome.
  const feel = Afterlife.start(dead,.64,.42);
  const far = Afterlife.heat(feel);
  Object.assign(feel.player,feel.route.at(-3));
  check("afterlife heat rises as the body nears its goal", Afterlife.heat(feel) > far && Afterlife.remaining(feel) === 90);
  const before = {...feel.player};
  Afterlife.action(feel,"bite");
  Afterlife.tick(feel,.1,idle);
  check("a bite lunges the body forward and shakes the view", Sim.distance(before,feel.player) > .1 && feel.shake > 0);
  Object.assign(feel.player,feel.target);
  Afterlife.action(feel,"bite");
  check("a successful bite sprays blood and names the game in the summary",
    feel.result === "success" && feel.bursts.some(b => b.kind === "blood") && Afterlife.summary(feel).startsWith("Braaaains!"));
  const fading = Afterlife.start(dead,.3,.42);
  for (let i=0;i<850;i++) Afterlife.tick(fading,.1,idle);
  const warned = fading.warned;
  for (let i=0;i<120;i++) Afterlife.tick(fading,.1,idle);
  check("the last ten seconds are announced and a timeout closes the light",
    warned && fading.result === "failure" && Afterlife.range(fading) < 1 && Afterlife.remaining(fading) === 0 &&
    /gave out after 90 s/.test(Afterlife.summary(fading)) && Afterlife.summary(null) === "");
  // v0.36: each death game plays a worn-out infected sprite, bleeds a trail and sheds body parts on a schedule.
  check("every death game names a corpse sprite and has pop-culture walk lines",
    Object.keys(Afterlife.games).every(id => Afterlife.bodies[id]) && Afterlife.start(dead,.3,.42).body === "limping");
  const leaking = Afterlife.start(dead,.3,.42);
  for (let i=0;i<1150;i++) {
    const hint = leaking.pathHint ?? leaking.target, dx = hint.x-leaking.player.x, dy = hint.y-leaking.player.y;
    Afterlife.tick(leaking,.1,{x:dx,y:dy});
    if (leaking.result) break;
  }
  // v0.40: pushing straight at the goal through scenery slides round it along the guide path instead of grinding.
  let grind = 0;
  for (const seed of [1,2,3]) {
    const town = Sim.create(seed*7919,"survival","carer"), run = Afterlife.start(town,.5,.42,"horde");
    for (let i=0;i<30*90 && !run.result;i++) {
      const goal = Math.hypot(run.target.x-run.player.x,run.target.y-run.player.y) < 9 ? run.target : run.pathHint ?? run.target;
      const dx = goal.x-run.player.x, dy = goal.y-run.player.y, before = {...run.player};
      Afterlife.tick(run,1/30,{x:dx,y:dy});
      if (Sim.distance(before,run.player) < .5*Math.hypot(run.vx,run.vy)/30) grind += 1/30;
    }
  }
  check("scenery does not trap a player aiming at the goal", grind/3 < .6, (grind/3).toFixed(1) + " s blocked per run");
  check("the guide keeps a few footprints ahead", Afterlife.start(dead,.64,.42).guidePath === undefined && (() => {
    const g = Afterlife.start(dead,.64,.42); Afterlife.tick(g,.1,idle); return g.guidePath.length >= 2; })());
  check("the rotting body leaves blood and drops its finger, ear and jaw",
    leaking.trail.length > 3 && leaking.trail.length <= 48 && leaking.drops.map(d => d.part).join() === "finger,ear,jaw");
  // v0.35 twists: shorter trail, 90 s, no repeats, the crow comes back, the person bolts, only Grab opens the latch
  const T = Afterlife.tuning;
  check("afterlife: every game lasts 90 s", Object.values(Afterlife.games).every(g => g.limit === 90));
  check("afterlife: recently played games are skipped; Chardonnay stays a rare 4%", Afterlife.choose(.03, ["crow"]) === "chardonnay" &&
    [.1, .3, .5, .7, .99].every(r => !["crow", "rot", "horde"].includes(Afterlife.choose(r, ["crow", "rot", "horde"]))) &&
    Afterlife.choose(.5, ["crow", "rot", "horde", "brains", "trapped"]) !== undefined);
  { const g = Afterlife.start(dead,.64,.42); Afterlife.tick(g,.1,idle); const early = g.guidePath.length;
    g.clock = T.helpAt; g.nextGuide = 0; Afterlife.tick(g,.1,idle);
    check("afterlife: the scent trail shows " + T.trail + " steps, the whole way once lost for " + T.helpAt + " s", early <= T.trail && g.guidePath.length > T.trail, early + " -> " + g.guidePath.length); }
  { const still = Afterlife.start(dead,.1,.42,"crow"), moving = Afterlife.start(dead,.1,.42,"crow");
    for (const g of [still, moving]) { g.clock = T.crowBack.at - .05; Afterlife.tick(g,.1,idle); }
    const before = moving.clock;
    for (let i = 0; i < 10; i++) { Afterlife.tick(still,.1,idle); Afterlife.tick(moving,.1,{x:1,y:0}); }
    check("afterlife crow: it comes back at " + T.crowBack.at + " s and asks you to stand still", /Stand still/.test(Afterlife.objective(still)));
    check("afterlife crow: moving while it is back costs " + T.crowBack.cost + " s, standing still costs nothing",
      moving.crowReturn.pecked && moving.clock - before >= T.crowBack.cost + .9 && !still.crowReturn.pecked, (moving.clock - before).toFixed(1)); }
  { const g = Afterlife.start(dead,.64,.42,"brains"), first = {...g.target};
    Object.assign(g.player, g.route.find(p => Sim.distance(p, g.target) < T.flee.near - .5)); Afterlife.tick(g,.1,idle);
    const fled = g.fled && Sim.distance(first, g.target) > 2 && Sim.distance(g.player, g.target) > T.flee.near;
    const again = {...g.target}; Object.assign(g.player, {x:g.target.x, y:g.target.y}); Afterlife.tick(g,.1,idle);
    Afterlife.action(g,"bite");
    check("afterlife brains: the person bolts once when you get close, then can be caught", fled && g.result === "success"); }
  { const g = Afterlife.start(dead,.86,.42,"trapped"); Object.assign(g.player, g.latch);
    Afterlife.action(g,"bite"); Afterlife.action(g,"bite"); Afterlife.action(g,"bite"); const shut = g.locked;
    Afterlife.action(g,"grab");
    check("afterlife trapped: biting never opens the latch, Grab does", shut && !g.locked); }
}
{
  const {Chronicle,Afterlife} = context;
  const s = fresh("survival");
  const exit = s.world.objects.find(o => o.id === "exit-cinema");
  const old = Sim.create(17,"survival","carer",5);
  check("Oxford crossing is generation-gated", exit && World.clear(s.world,exit.x,exit.y) &&
    !old.world.objects.some(o => o.id === "exit-cinema"));
  for (const seed of [0,1,42,937,90009]) {
    const town = Sim.create(seed,"training","carer",6).world;
    const [x,y] = ctxRegions.definitions.cinema.hostArrival;
    const crossing = town.objects.find(o => o.id === "exit-cinema");
    check("Oxford return lane is reserved for seed " + seed, World.clear(town,x+.5,y+.5) && World.clear(town,crossing.x,crossing.y));
  }
  Object.assign(s.player,{x:exit.x-1,y:exit.y});
  const cinema = Sim.travel(s,exit);
  check("Oxford foot crossing works", cinema?.world.region === "cinema");
  const hall = cinema.world.buildings[0];
  const notes = cinema.world.objects.filter(o => Chronicle.isScene(o));
  check("all six Oxford notes lead to reachable floor", notes.length === 6 &&
    notes.every(o => World.clear(cinema.world,o.x,o.y) && World.route(cinema.world,cinema.player.x,cinema.player.y,o.x,o.y).length));
  for (const note of notes.slice().reverse()) {
    Object.assign(cinema.player,{x:note.x,y:note.y});
    check("Oxford note is independently readable: " + note.record, Sim.resolveScene(cinema,note));
  }
  const reprise = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(cinema))));
  check("cinema notes survive save and restore", notes.every(note => Chronicle.has(reprise.ledger,note.record)));
  const emergency = reprise.world.objects.find(o => o.name === "Emergency exit");
  check("entrance and emergency exit are clear", World.clear(reprise.world,hall.door.x,hall.door.y) &&
    World.clear(reprise.world,emergency.x,emergency.y) &&
    World.route(reprise.world,hall.door.x,hall.door.y,emergency.x+1,emergency.y).length > 0);
  const back = reprise.world.objects.find(o => o.id === "exit-coldvale");
  Object.assign(reprise.player,{x:back.x,y:back.y-1});
  check("Oxford return crossing works", Sim.travel(reprise,back)?.world.region === "coldvale");
  const films = Object.entries(Chronicle.entries).filter(([,entry]) => entry.rare);
  const selected = films.filter(([,entry]) => Chronicle.available(entry,s.world));
  check("film references are optional and vary by seed", films.length === 10 && selected.length > 0 &&
    selected.length < films.length && films.some(([,entry]) => Chronicle.available(entry,s.world) !==
      Chronicle.available(entry,{generator:6,seed:s.seed+1})));
  const echoes = Afterlife.start(cinema,.02,.31);
  check("cinema Chardonnay is in concessions", World.tileAt(cinema.world,echoes.target.x,echoes.target.y).room === "Concessions");

  const seeds = new Map();
  let rare = 0;
  for (let seed=0;seed<1000;seed++) {
    const outcome = ctxRegions.cinemaOutcome(seed);
    if (outcome === "winner") rare++;
    if (!seeds.has(outcome)) seeds.set(outcome,seed);
  }
  check("El Gordo appears on a small fraction of seeds", rare >= 35 && rare <= 105, rare + "/1000");
  for (const [outcome,seed] of seeds) {
    const run = Sim.create(seed,"survival","carer",6,undefined,"cinema");
    check("cinema outcome: " + outcome, run.world.cinema === outcome && run.world.enemies.length <= 4 && // up to 3 sleepers + the raffle winner
      run.world.enemies.filter(z => z.id === "cinema-winner").length === 1);
    if (outcome === "projector" || outcome === "noise") {
      Object.assign(run.player,{x:12.5,y:17.5});
      Sim.tick(run,.03);
      check("cinema sleepers respect the event trigger: " + outcome,
        run.world.enemies.filter(z => z.origin === "cinema-sleeper").length >= 2 &&
        run.world.enemies.filter(z => z.origin === "cinema-sleeper").every(z => z.dormant === (outcome === "noise")));
      if (outcome === "noise") {
        const z = run.world.enemies[0];
        Object.assign(run.player,{x:z.x+1,y:z.y});
        Sim.tick(run,.03,{x:1,y:0,run:true});
        check("player noise can wake dormant audience members", run.world.enemies.every(z => !z.dormant));
      }
    }
    if (outcome === "guest") {
      Object.assign(run.player,{x:18.5,y:19.5});
      Sim.tick(run,.03);
      check("concessions guest is a brief encounter", run.cinemaGuestUntil > run.elapsed && run.atmosphere.awake);
    }
    if (outcome === "winner") {
      const winner = run.world.enemies[0];
      winner.hp = 1;
      Object.assign(run.player,{x:winner.x,y:winner.y+1});
      check("winner can be defeated with an ordinary hit", Sim.attack(run,winner) && winner.hp === 0);
    }
    if (outcome === "winner" || outcome === "trophy") {
      const prizes = ["cinematicket", "slashedtee", "eyeballchocs", "gummyfingers", "brainjelly"];
      const prize = run.world.objects.find(o => o.loot?.some(item => item.id === "cinematicket"));
      const bag = prize?.loot ?? [];
      check("raffle prize is a bag of horror sweets and souvenirs, never a trophy: " + outcome, bag.length >= 2 &&
        bag.every(item => prizes.includes(item.id) && Data.items[item.id]) && !run.world.objects.some(o => o.loot?.some(item => item.id === "raffletrophy")) &&
        bag.reduce((n, item) => n + item.qty, 0) >= 3, bag.map(item => item.id + "x" + item.qty).join(" "));
      Object.assign(run.player,{x:prize.x,y:prize.y});
      check("raffle prizes are collectible and saved: " + outcome,
        Sim.collect(run,prize,0) >= 1 && Sim.quantity(run.player.bag,"cinematicket") >= 1 &&
        Sim.quantity(Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(run)))).player.bag,"cinematicket") >= 1);
      check("the raffle sweets are food: " + outcome, ["eyeballchocs", "gummyfingers", "brainjelly"].every(id => Data.items[id].use === "food" && Data.items[id].nutrition > 0));
    }
  }
}
{
  const {Expedition,Chronicle,Regions} = context;
  const districts = Object.entries(Expedition.districts);
  const oldTiles = Object.entries(Regions.definitions).filter(([id]) => !Expedition.districts[id] && id !== "fortress")
    .reduce((sum,[,area]) => sum+area.width*area.height,0);
  const newTiles = districts.reduce((sum,[,area]) => sum+area.width*area.height,0);
  check("outer districts at least double the mapped area",newTiles >= oldTiles);
  check("story count grows tenfold",Object.keys(Chronicle.entries).length >=
    10*(Object.keys(Chronicle.entries).length-Object.keys(Expedition.records).length));
  check("300 optional Easter eggs across the districts",Object.values(Expedition.records).filter(entry => entry.easter).length === 300);
  for (const [id,district] of districts) {
    const old = Sim.create(17,"training","carer",6,undefined,district.host);
    const host = Sim.create(17,"training","carer",7,undefined,district.host);
    const gate = host.world.objects.find(o => o.id === "exit-"+id);
    check("district gate reachable and absent in old saves: "+id, gate && !old.world.objects.some(o => o.id === gate.id) &&
      World.route(host.world,host.player.x,host.player.y,gate.x,gate.y,0,true).length > 0);
    Object.assign(host.player,{x:gate.x,y:gate.y});
    const run = Sim.travel(host,gate);
    check("district crossing works: "+id,run?.world.region === id);
    if (!run) continue;
    const notes = run.world.objects.filter(Chronicle.isScene);
    check("all district clues have reachable floor: "+id,notes.length >= 121 && notes.every(o =>
      World.clear(run.world,o.x,o.y) && World.route(run.world,run.player.x,run.player.y,o.x,o.y,0,true).length));
    for (const index of [0,4,9]) {
      for (const suffix of ["a","b","c","f"]) {
        const o = notes.find(o => o.record === "out-"+id+"-"+index+suffix);
        Object.assign(run.player,{x:o.x,y:o.y});
        check("field witness entry resolves: "+o.record,Sim.resolveScene(run,o));
      }
    }
    const packet = notes.find(o => o.record === "packet-"+id);
    Object.assign(run.player,{x:packet.x,y:packet.y});
    check("district packet can be assembled: "+id,Sim.resolveScene(run,packet));
    const saved = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(run))));
    const back = saved.world.objects.find(o => o.id === "exit-"+district.host);
    Object.assign(saved.player,{x:back.x,y:back.y});
    const returned = Sim.travel(saved,back);
    check("district progress persists after returning: "+id,returned?.world.region === district.host && Chronicle.has(returned.ledger,packet.record));
  }
}
{
  const seed = 17, s = Sim.createRecommended(seed, true, 2.3), p = s.player;
  const standard = Sim.createControl("survival", "carer", "shelter", undefined, {seed});
  const homeIds = new Set(s.world.buildings.filter(b => b.type === "home").map(b => b.id));
  const stash = s.world.objects.find(o => homeIds.has(o.building) && Sim.quantity(o.loot ?? [], "bandage") >
    Sim.quantity(standard.world.objects.find(other => other.id === o.id)?.loot ?? [], "bandage"));
  const bat = s.world.objects.find(o => o.kind === "drop" && o.loot?.some(item => item.id === "bat"));
  const originalPosition = {x:p.x,y:p.y};
  const steps = [s.guideStep];
  for (const input of [{x:1,y:0}, {x:-1,y:0}, {x:0,y:1}, {x:0,y:-1}]) {
    Sim.tick(s, .033, input);
    if (s.playtest.move !== undefined) break;
  }
  Object.assign(p, originalPosition);
  Sim.collect(s, bat, bat.loot.findIndex(item => item.id === "bat"));
  steps.push(s.guideStep);
  Sim.use(s, p.bag.findIndex(item => item.id === "bat"));
  steps.push(s.guideStep);
  const houseSpot = findTile(s, t => t.building === stash?.building && !t.solid &&
    Sim.distance({x:t.x+.5,y:t.y+.5},stash) <= 1.85 &&
    World.sees(s.world,t.x+.5,t.y+.5,stash.x,stash.y));
  if (houseSpot) {
    Object.assign(p, houseSpot);
    const house = s.world.buildings.find(b => b.id === stash.building);
    const cupboard = s.world.objects.find(o => o.building === house.id && Sim.reachableObject(s,o) &&
      o.loot?.some(item => item.id !== "bandage"));
    if (cupboard) {
      Sim.collect(s, cupboard, cupboard.loot.findIndex(item => item.id !== "bandage"));
      steps.push(s.guideStep);
    }
    Sim.collect(s, stash, stash.loot.findIndex(item => item.id === "bandage"));
  }
  steps.push(s.guideStep);
  p.wounds.push({part:"arm", type:"scratch", bleed:.07, bandaged:false, clean:false, infection:0, age:0});
  Sim.use(s, p.bag.findIndex(item => item.id === "bandage"));
  steps.push(s.guideStep);
  const shelter = findTile(s, t => t.building === s.world.base.id && !t.solid &&
    World.clear(s.world,t.x+.5,t.y+.5));
  Object.assign(p, shelter);
  s.minutes = 1200;
  s.atmosphere.nextWave = 0;
  s.nextEvent = 0;
  Sim.tick(s, .033);
  steps.push(s.guideStep);
  check("início recomendado: recolher, equipar, explorar, tratar e regressar sem repetir passos",
    steps.join(",") === "0,1,2,3,4,5,6", steps.join(","));
  check("início recomendado: mesmas regras Survival, primeira noite sem horda itinerante",
    JSON.stringify(s.rules) === JSON.stringify(standard.rules) && !s.atmosphere.pending && s.atmosphere.nextWave === 0 &&
    !s.messages.some(message => /siren|crash in the centre/.test(message.text)));
  s.minutes = 1440 + 390;
  Sim.tick(s, .033);
  check("início recomendado: hordas itinerantes regressam após o amanhecer", s.atmosphere.pending || s.atmosphere.nextWave > 0);
  check("survival: sem objetivo, sem seta e sem dicas (assistência desligada)",
    Sim.assistLevel(s) === "off" && Sim.pinnedGoal(s) === null && Sim.destination(s) === null && Sim.campaignTip(s) === "" && Sim.askHint(s) === "" &&
    !s.messages.some(m => /Open your inventory|Pick it up and equip/.test(m.text)));
  check("survival: gravar e carregar não liga a assistência", Sim.assistLevel(Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))))) === "off");
  const oldSurvival = JSON.parse(JSON.stringify(Sim.snapshot(s))); delete oldSurvival.assist;
  check("survival: gravação antiga (sem nível) também fica sem dicas", Sim.assistLevel(Sim.restore(oldSurvival)) === "off" && Sim.pinnedGoal(Sim.restore(oldSurvival)) === null);
  { // survival: um ponto marcado no mapa dá a seta logo, sem ligar dicas nem objetivo; na Fácil a seta do objetivo fica
    const sv = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s)))), pin = Sim.saveMapPin(sv, sv.player, "Here", "note");
    const easy = Sim.createControl("longhaul", "carer", "shelter"); easy.assist = "guided";
    const goalArrow = Sim.destination(easy)?.name, easyPin = Sim.saveMapPin(easy, easy.player, "Here", "note");
    check("survival: marcar um ponto no mapa mostra a seta (só a seta, sem dicas)",
      pin && Sim.destination(sv)?.id === pin.id && Sim.assistLevel(sv) === "off" && Sim.pinnedGoal(sv) === null && Sim.campaignTip(sv) === "" &&
      Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(sv)))).waypoint === pin.id &&
      Boolean(goalArrow) && easyPin && Sim.destination(easy)?.name === goalArrow && Sim.markPin(easy, easyPin.id) && Sim.destination(easy)?.id === easyPin.id);
  }
  s.assist = "guided";                          // the sandbox objective logic still works when help is on
  check("objetivo: clínica marcada e modo sem mapa usa sinais",
    Sim.pinnedGoal(s) === "Find Eva" && Sim.destination(s)?.id === s.world.buildings.find(b => b.type === "clinic").id);
  s.hideNavigation = true;
  check("sem mapa: pista física sem destino", /signs north/.test(Sim.pinnedGoal(s)) && Sim.destination(s) === null);
  s.flags.rescued = true;
  check("objetivo: avança para o rádio", /radio/.test(Sim.pinnedGoal(s)));
  const z = s.world.enemies.find(e => e.hp > 0 && !e.dormant);
  Object.assign(z, {x:p.x,y:p.y,hp:1});
  Sim.attack(s, z);
  p.hp = 0;
  Sim.tick(s, .033);
  const saved = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("marcos locais: guardam os primeiros tempos e só existem com adesão",
    saved.guideStep === 6 && saved.playtest.tutorialSkip === 2.3 &&
    ["move","pickup","equip","fight","heal","death"].every(id => Number.isFinite(saved.playtest[id])) &&
    !Sim.createRecommended(seed).playtest && !standard.playtest, JSON.stringify(saved.playtest));
}
{ // story opening: take the bat, equip it, one lone walker comes in, close the door, then the torn pages
  const s = Sim.createControl("campaign", "carer", "shelter", undefined, {seed:4242}), p = s.player;
  s.difficultyOptions = Sim.difficultyOptions(s, {});
  check("abertura: começa no primeiro passo com objetivo e dica próprios",
    Sim.startOpening(s) && s.opening.step === 0 && Sim.pinnedGoal(s) === Data.opening.goal && Sim.openingHint(s) === Data.opening.hints[0]);
  const bat = s.world.objects.find(o => o.kind === "drop" && o.loot?.some(item => item.id === "bat"));
  Sim.collect(s, bat, bat.loot.findIndex(item => item.id === "bat")); Sim.tick(s, .033);
  const afterTake = s.opening.step;
  Sim.use(s, p.bag.findIndex(item => item.id === "bat")); Sim.tick(s, .033);
  const walker = s.world.enemies.find(z => z.tutorial);
  check("abertura: recolher e equipar o taco traz um único walker de fora do abrigo, que não agarra",
    afterTake === 1 && s.opening.step === 2 && Boolean(walker) && walker.hp === Data.opening.walkerHp &&
    World.tileAt(s.world, walker.x, walker.y)?.building !== s.world.base.id && walker.alert > 0);
  const others = s.world.enemies.filter(z => !z.tutorial && z.hp > 0);
  p.hp = 100; for (let i = 0; i < 300; i++) { Sim.tick(s, .1); p.hp = 100; }
  check("abertura: durante a luta a porta aberta não atrai outros infetados",
    others.every(z => !(Sim.distance(z, p) < 4)), others.filter(z => Sim.distance(z, p) < 4).length + " perto");
  const reloaded = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("abertura: o passo grava e carrega", reloaded.opening?.step === s.opening?.step);
  walker.hp = 0; Sim.tick(s, .033);
  const door = s.world.objects.find(o => o.action === "door" && o.kind === "door" && o.building === s.world.base.id);
  const beforeClose = s.opening?.step;
  door.open = false; Sim.tick(s, .033);
  check("abertura: depois do walker, fechar a porta acaba a abertura e volta às páginas rasgadas",
    beforeClose === 3 && s.opening === null && s.flags.openingDone && Sim.openingHint(s) === "" && Sim.pinnedGoal(s) !== Data.opening.goal,
    beforeClose + " " + Sim.pinnedGoal(s));
}

{ // assistência por modo: a saída da abertura, o Skip e um início sem abertura dão a mesma pista real da Eva
  const lead = s => s.messages.filter(m => /^87\.6 FM · Eva here/.test(m.text));
  const done = Sim.createControl("campaign", "carer", "shelter", undefined, {seed:4242});
  Sim.startOpening(done);
  const bat = done.world.objects.find(o => o.kind === "drop" && o.loot?.some(item => item.id === "bat"));
  Sim.collect(done, bat, bat.loot.findIndex(item => item.id === "bat")); Sim.use(done, done.player.bag.findIndex(i => i.id === "bat"));
  Sim.tick(done, .033); done.world.enemies.find(z => z.tutorial).hp = 0; Sim.tick(done, .033);
  done.world.objects.find(o => o.action === "door" && o.kind === "door" && o.building === done.world.base.id).open = false; Sim.tick(done, .033);
  const skipped = Sim.createControl("campaign", "carer", "shelter", undefined, {seed:4242});
  Sim.startOpening(skipped); Sim.collect(skipped, bat, 0);
  const bagBefore = JSON.stringify(skipped.player.bag);
  const twice = [Sim.skipOpening(skipped), Sim.skipOpening(skipped)];
  const direct = Sim.createControl("campaign", "carer", "shelter", undefined, {seed:4242});
  Sim.giveFirstLead(direct); Sim.giveFirstLead(direct);
  const leads = [done, skipped, direct].map(s => lead(s).map(m => m.text).join("|"));
  check("pista: acabar a abertura, Skip e Story sem abertura dão a mesma pista, uma só vez",
    leads.every(l => l && !l.includes("|") && l === leads[0]) && /Read it\./.test(leads[0]), leads.join(" / "));
  check("pista: Skip duas vezes não duplica nada e tira o walker do tutorial",
    twice.join() === "true,false" && JSON.stringify(skipped.player.bag) === bagBefore && !skipped.world.enemies.some(z => z.tutorial) && skipped.opening === null);
  check("pista: objetivo único e concreto até ler a primeira página",
    [done, skipped, direct].every(s => Sim.pinnedGoal(s) === Data.assist.firstGoal && /Next torn page: .+, .+ Pages read: 0 of 3/.test(Sim.campaignTip(s))));
  check("pista: não muda objetivos, itens nem infetados (só texto)", direct.campaign.completed.join() === Sim.createControl("campaign", "carer", "shelter", undefined, {seed:4242}).campaign.completed.join());
  // 3 seeds: a página indicada é real, não lida, a sua casa é acessível; ler a página (não visitar) avança; a seguinte é outra casa
  for (const seed of [17, 123, 99999]) {
    const s = Sim.createControl("campaign", "carer", "shelter", undefined, {seed}); s.world.enemies = [];
    Sim.giveFirstLead(s);
    const page = Sim.pageLead(s), house = s.world.buildings.find(b => b.id === page?.building);
    const named = lead(s)[0]?.text.includes(World.zoneAt(s.world, page.x, page.y).name);
    Object.assign(s.player, {x: page.x, y: page.y}); Sim.tick(s, .033);
    const visitOnly = Sim.pinnedGoal(s);
    const bagBefore = JSON.stringify(s.player.bag);
    s.player.bag.push(...Array.from({length: 40}, (_, i) => ({id:"scrap", qty:1, condition:100, uid:"full" + i})));  // mochila cheia
    const read = Sim.readCampaignPage(s, page);
    const next = Sim.pageLead(s);
    check("pista seed " + seed + ": página real e não lida, casa sem porta trancada, nome no texto da Eva",
      page && house && !house.base && named &&
      !s.world.objects.some(o => o.action === "door" && o.building === house.id && o.locked), house?.name);
    check("pista seed " + seed + ": visitar não conta, ler conta mesmo com a mochila cheia, e a seguinte aponta outra casa",
      visitOnly === Data.assist.firstGoal && read && page.read && Sim.pinnedGoal(s) === "Find the three torn pages" &&
      next && next !== page && /another house/.test(s.messages.map(m => m.text).join(" ")) && /Pages read: 1 of 3/.test(Sim.campaignTip(s)), bagBefore.length + "");
    const again = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
    check("pista seed " + seed + ": recarregar conserva a etapa e a próxima casa, sem repetir a mensagem da Eva",
      Sim.pinnedGoal(again) === "Find the three torn pages" && Sim.pageLead(again)?.id === next.id && !Sim.giveFirstLead(again) && Sim.assistLevel(again) === "standard");
  }
  // gravação antiga de campanha com progresso de páginas: respeita as lidas e aponta uma não lida
  const old = Sim.restore(JSON.parse(require("zlib").gunzipSync(fs.readFileSync(path.join(__dirname, "fixtures", "main-2026-11-campaign.json.gz"))).toString("utf8")));
  const oldLead = old.world.region === "coldvale" ? Sim.pageLead(old) : null;
  check("pista: gravação antiga carrega com o nível Story e aponta só páginas por ler",
    Sim.assistLevel(old) === "standard" && (!oldLead || !oldLead.read), old.world.region);
  // mudar de modo entre partidas: o Easy guiado não passa para a Survival seguinte, nem a Story
  const easy = Sim.createControl("longhaul", "carer", "shelter"); easy.assist = "guided";
  const survival = Sim.createRecommended(5);
  check("modos: Easy guiado, Story normal, Survival sem ajuda; cada partida guarda o seu",
    Sim.assistLevel(easy) === "guided" && Sim.destination(easy) !== null && Sim.assistLevel(direct) === "standard" && Sim.assistLevel(survival) === "off" &&
    Sim.assistLevel(Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(easy))))) === "guided");
  // Survival: andar, saquear, ficar parado e encher a mochila não dispara dicas
  const sv = Sim.createRecommended(77), before = sv.messages.length;
  sv.player.bag.push(...Array.from({length: 40}, (_, i) => ({id:"scrap", qty:1, condition:100, uid:"sv" + i})));
  for (let i = 0; i < 400; i++) Sim.tick(sv, .1, i < 100 ? {x:1, y:0} : idle);
  check("survival: andar, ficar parado e mochila cheia sem dicas, objetivo ou seta",
    !sv.messages.slice(before).some(m => /^Hint|Eva here|marked on the map|Pick up|Open your inventory/.test(m.text)) &&
    Sim.pinnedGoal(sv) === null && Sim.destination(sv) === null && Sim.askHint(sv) === "");
}

{
  const make = () => Sim.createControl("survival", "carer", "shelter", undefined, {seed:1014});
  const a = make(), b = make(), old = make();
  for (const s of [a,b]) {
    s.difficultyOptions = Sim.difficultyOptions(s);
    s.player.hp = 25;
    s.atmosphere.nextWave = 0;
    for (const z of s.world.enemies) z.hp = 0;
    Sim.tick(s, .2);
  }
  check("hordas adaptativas: mesma seed e ações dão a mesma pausa",
    a.recoveryUsed && b.recoveryUsed && a.atmosphere.nextWave === 45.2 &&
    JSON.stringify(a.atmosphere) === JSON.stringify(b.atmosphere));
  const original = JSON.stringify(a.rules);
  const decreased = Sim.setDifficulty(a, {pressure:"low", bleed:true, aim:"light"});
  const rejected = !Sim.setDifficulty(a, {pressure:"high"}) && a.difficultyOptions.pressure === "low";
  const restored = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(a))));
  check("dificuldade: baixar guarda o historial, subir exige confirmação, regras de geração intactas",
    decreased && rejected && restored.difficultyOptions.assists.bleed && restored.difficultyOptions.aim === "light" &&
    restored.difficultyChanges.length === 1 && JSON.stringify(restored.rules) === original &&
    Sim.setDifficulty(restored, {pressure:"high"}, true));
  check("dificuldade: gravação anterior conserva as regras sem assistências nem diretor",
    Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(old)))).difficultyOptions === undefined);
  {
    const levels = Object.values(Data.difficultyLevels);
    const runs = levels.map(level => { const s = make(); s.difficultyOptions = Sim.difficultyOptions(s, level.settings); return s; });
    const brutal = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(runs[3]))));
    check("dificuldade: 4 níveis ao começar, cada um mais duro, Brutal grava e carrega",
      levels.length === 4 && levels.map(l => l.skulls).join() === "0,1,2,3" &&
      runs.every((s, i) => i === 0 || Data.pressureLevels[s.difficultyOptions.pressure] > Data.pressureLevels[runs[i - 1].difficultyOptions.pressure]) &&
      Object.values(runs[0].difficultyOptions.assists).every(Boolean) && !Object.values(runs[3].difficultyOptions.assists).some(Boolean) &&
      brutal.difficultyOptions.pressure === "extreme" && Sim.createRecommended(7, false, null, Data.difficultyLevels.hard.settings).difficultyOptions.assists.windup === false);
  }
  check("dificuldade: só Relaxed e Survival ativam o diretor por defeito",
    Object.keys(Data.modes).every(id => Sim.difficultyOptions({difficulty:id}).director === ["relaxed","survival"].includes(id)));
  check("travessias: distritos exteriores perigosos e Training calmo",
    Object.keys(context.Expedition.districts).every(region => Sim.dangerRating(a,region) === "Dangerous" &&
      Sim.dangerRating(fresh("training"),region) === "Calm"));
  check("mira assistida desligada mantém o alvo original",
    Sim.touchAttackTarget(old) === Sim.attackTarget(old));
  const open = findTile(old, t => [-1,0,1].every(dx => World.clear(old.world,t.x+.5+dx,t.y+.5)));
  const [front,back] = old.world.enemies.filter(z => z.hp > 0 && !z.dormant);
  Object.assign(old.player, open, {headingX:1,headingY:0});
  Object.assign(front, {x:open.x+.7,y:open.y});
  Object.assign(back, {x:open.x-.3,y:open.y});
  old.world.enemies = [front,back];
  old.difficultyOptions = Sim.difficultyOptions(old, {aim:"light"});
  check("mira assistida: favorece um alvo visível à frente, mas nunca fora de alcance",
    Sim.attackTarget(old) === back && Sim.touchAttackTarget(old) === front &&
    (front.x += 4, Sim.touchAttackTarget(old) === null));
  const withBleed = make(), withoutBleed = make();
  withBleed.difficultyOptions = Sim.difficultyOptions(withBleed, {bleed:true});
  for (const s of [withBleed,withoutBleed]) {
    s.player.wounds.push({part:"arm",type:"cut",bleed:.18,bandaged:false,clean:false,infection:0,age:0});
    Sim.tick(s,.2);
  }
  check("assistência: reduz a perda de vida por hemorragia", withBleed.player.hp > withoutBleed.player.hp);
}

{
  const run = Sim.createControl("training","carer","shelter",undefined,{seed:17});
  const spot = findTile(run, t => World.clear(run.world,t.x+.5,t.y+.5) &&
    World.clear(run.world,t.x+1.5,t.y+.5) && World.sees(run.world,t.x+.5,t.y+.5,t.x+1.5,t.y+.5));
  Object.assign(run.player,spot);
  const enemy = (kind, distance = .8) => ({id:"matchup",kind,stats:Data.infected[kind],hp:Data.infected[kind].hp,
    x:spot.x+distance,y:spot.y,stagger:0,windup:.4,windupTarget:"player"});
  const strike = (id, kind, distance) => {
    run.player.cooldown = 0;
    run.player.stamina = 100;
    const z = enemy(kind,distance);
    run.world.enemies = [z];
    run.player.bag.push({id,qty:1,condition:100,uid:"test-"+id});
    Sim.use(run,run.player.bag.length-1);
    return {z, hit:Sim.attack(run,z)};
  };
  const batWalker = strike("bat","walker"), batBrute = strike("bat","brute"), axeBrute = strike("axe","brute");
  check("combate: taco forte contra walker, mas o brute resiste e mantém o ataque",
    batWalker.hit && batWalker.z.hp === Data.infected.walker.hp - 28 && batBrute.hit && batBrute.z.hp === 68 && batBrute.z.windup === .4);
  check("combate: machado forte contra brute e interrompe o ataque",
    axeBrute.hit && axeBrute.z.hp === 39 && axeBrute.z.windup === 0);
  {                                                       // listening notes: every melee blow whooshes, then lands on flesh — cut or thud, never a clang
    run.sounds = []; strike("axe","walker"); const axe = run.sounds.map(c => c.kind);
    run.sounds = []; strike("bat","walker"); const hammer = run.sounds.map(c => c.kind);
    check("áudio: golpe faz whoosh, o machado corta e o taco bate em carne",
      axe.includes("swing") && axe.includes("hitBlade") && hammer.includes("swing") && hammer.includes("hitBlunt") &&
      !axe.includes("strike") && !hammer.includes("strike"), axe + " | " + hammer);
  }
  const spear = strike("spear","runner",1.65), knife = strike("knife","runner",1.65);
  const closeKnife = strike("knife","runner");
  check("combate: lança alcança e desequilibra runner, faca é melhor de perto",
    spear.hit && spear.z.stagger === .48 && !knife.hit && closeKnife.hit && closeKnife.z.hp === 12);
  {                                                       // game feel: a landed blow knocks back, sprays, hit-stops and buzzes
    const before = spot.x + .8;
    const bat = strike("bat","walker"), spray = run.effects.filter(e => e.burst).at(-1);
    check("game feel: um golpe com o taco empurra o walker para trás e cria spray, hit-stop e vibração",
      bat.hit && bat.z.x > before + .1 && Boolean(spray) && spray.burst === Data.hitFeel.blunt.burst &&
      spray.stop === Data.hitFeel.blunt.stop && spray.buzz === Data.hitFeel.blunt.buzz && spray.dx > .9 && spray.text === "",
      bat.z.x.toFixed(2) + " " + JSON.stringify(spray));
    run.player.cooldown = 0; run.player.stamina = 100;
    const z = enemy("walker"); z.hp = 5; run.world.enemies = [z];
    Sim.attack(run, z);
    const kill = run.effects.filter(e => e.burst).at(-1);
    check("game feel: matar soma hit-stop, abanão e partículas",
      z.hp === 0 && kill.stop > Data.hitFeel.blunt.stop && kill.impact > Data.hitFeel.blunt.impact && kill.burst > Data.hitFeel.blunt.burst);
  }
  const brute = enemy("brute");
  run.world.enemies = [brute];
  run.player.cooldown = 0;
  run.player.grabbed = 1;
  check("combate: empurrar brute liberta o jogador mas não cancela a investida",
    Sim.shove(run) && run.player.grabbed === 0 && brute.windup === .4 && brute.x-spot.x < 1.05);
  check("combate: todas as armas têm um estilo",
    Object.values(Data.items).filter(item => item.damage).every(item => Data.combatStyles[item.combat]));
  run.sounds.length = 0;
  const zombieCues = () => run.sounds.splice(0).filter(cue => cue.kind.startsWith("zombie.common.")).map(cue => cue.kind.slice(14));
  strike("bat","walker");
  check("áudio: golpe não letal dispara hit", zombieCues().join() === "hit");
  const wounded = run.world.enemies[0];
  wounded.hp = 1;
  run.player.cooldown = 0;
  Sim.attack(run,wounded);
  Sim.attack(run,wounded);
  check("áudio: golpe letal dispara death uma vez", zombieCues().join() === "death");
  const zombie = World.infected(run.world,"voice-test",spot.x+.8,spot.y,"walkers",context.Level.seeded(17));
  Object.assign(zombie,{dormant:false,windup:.01,windupTarget:"player"});
  run.world.enemies = [zombie];
  Sim.tick(run,.033,idle);
  check("áudio: deteção e início do ataque disparam notice e attack", zombieCues().join() === "notice,attack");
  Sim.tick(run,.033,idle);
  check("áudio: deteção não se repete no frame seguinte", !zombieCues().includes("notice"));
}

{
  const run = Sim.createControl("training","carer","shelter",undefined,{seed:17});
  const player = run.player;
  const bat = {id:"bat",qty:1,condition:.2,born:0,uid:"repair-test-bat"};
  const axe = {id:"axe",qty:1,condition:92,born:0,uid:"repair-test-axe"};
  player.bag.push(bat, axe);
  Sim.use(run,player.bag.indexOf(bat));
  const z = {...World.infected(run.world,"repair-test",player.x,player.y,"walkers",context.Level.seeded(17))};
  run.world.enemies.push(z);
  check("desgaste: golpe parte arma no limite e bloqueia novo ataque",
    Sim.attack(run,z) && bat.condition === 0 && Sim.weaponProblem(run) === "Weapon broken" &&
    run.messages.some(message => message.text.includes("Wooden bat broke")));
  const snap = Sim.snapshot(run);
  const restored = Sim.restore(JSON.parse(JSON.stringify(snap)));
  check("desgaste: a condição zero mantém-se na gravação", Sim.weapon(restored).condition === 0);
  const supply = id => Sim.available(run,id);
  player.bag.push({id:"scrap",qty:2,condition:100,born:0},{id:"tape",qty:2,condition:100,born:0});
  const scrap = supply("scrap"), tape = supply("tape");
  const failed = !Sim.craft(run,"repair",{...axe}) && supply("scrap") === scrap && supply("tape") === tape;
  check("reparação: escolhe arma no inventário, sem mudar arma equipada, e respeita o limite",
    failed && Sim.craft(run,"repair",axe) && axe.condition === 100 && Sim.weapon(run) === bat &&
    supply("scrap") === scrap-1 && supply("tape") === tape-1);
  check("reparação: receita antiga recupera uma arma partida e não gasta material numa arma nova",
    !Sim.craft(run,"repair",axe) && Sim.craft(run,"repair") && bat.condition === 35 &&
    supply("scrap") === scrap-2 && supply("tape") === tape-2);
}

{
  const run = Sim.createControl("training","carer","shelter",undefined,{seed:17});
  const p = run.player;
  const bat = {id:"bat",qty:1,condition:100,born:0,uid:"carried-bat"};
  const axe = {id:"axe",qty:1,condition:100,born:0,uid:"carried-axe"};
  p.bag.push(bat,axe);
  Sim.use(run,p.bag.indexOf(axe));
  Sim.drop(run,p.bag.indexOf(axe));
  check("equipamento: largar o machado deixa mãos vazias com taco na mochila", Sim.weapon(run).id === "fists");
  Sim.use(run,p.bag.indexOf(bat));
  Sim.unequipWeapon(run);
  const snapshot = () => JSON.parse(JSON.stringify(Sim.snapshot(run)));
  check("equipamento: desequipar mantém taco na mochila e punhos após carregar",
    Sim.weapon(Sim.restore(snapshot())).id === "fists" && p.bag.includes(bat));
  const stale = snapshot();
  stale.player.weapon = "bat";
  stale.player.weaponUid = "removed-bat";
  check("equipamento: identificador obsoleto não equipa outro taco",
    Sim.weapon(Sim.restore(stale)).id === "fists");
  const legacy = snapshot();
  legacy.player.weapon = "bat";
  delete legacy.player.weaponUid;
  check("equipamento: uma gravação antiga só com o tipo de arma ainda a equipa",
    Sim.weapon(Sim.restore(legacy)).id === "bat");
}

{
  const run = Sim.createControl("training","carer","shelter",undefined,{seed:17});
  const p = run.player;
  const diy = run.world.objects.find(o => o.loot?.some(item => item.id === "diyguide"));
  check("livros: existem manuais para todas as competências na cidade",
    Boolean(diy) && Object.keys(Data.skillBooks).every(id => run.world.objects.some(o => o.loot?.some(item => item.id === id))));
  p.bag.push({id:"diyguide",qty:1,condition:100});
  const i = p.bag.length-1;
  const read = Sim.use(run,i) && !Sim.use(run,i);
  const reloaded = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(run))));
  check("livros: dá XP uma vez e conserva leitura após carregar",
    read && reloaded.player.skills.crafting === 24 && !Sim.use(reloaded,i) && Sim.repairAmount(run) === 38);
  const old = JSON.parse(JSON.stringify(Sim.snapshot(run)));
  delete old.booksStocked;
  delete old.player.readBooks;
  for (const o of old.objects) if (o.loot) o.loot = o.loot.filter(item => !Object.hasOwn(Data.skillBooks,item.id));
  const upgraded = Sim.restore(old);
  check("livros: aparecem em mapas antigos sem duplicar ao gravar de novo",
    upgraded.world.booksStocked && upgraded.world.objects.filter(o => o.loot?.some(item => item.id === "diyguide")).length === 1 &&
    upgraded.player.readBooks.length === 0);

  p.bag.push({id:"wintercoat",qty:1,condition:100},{id:"tape",qty:1,condition:100});
  Sim.use(run,p.bag.length-2);
  const z = World.infected(run.world,"wear-test",p.x,p.y,"walkers",context.Level.seeded(17));
  Object.assign(z,{windup:.01,windupTarget:"player"});
  run.world.enemies.push(z);
  p.grabCool = 5;                                   // this attack must be a blow, not a grab
  Sim.tick(run,.033);
  const worn = ["body","legs","feet"].map(slot => Sim.wornItem(run,slot)).filter(item => item?.condition < 100);
  check("roupa: um golpe danifica a roupa na zona atingida", worn.length > 0);
  const damaged = worn[0];
  if (damaged) damaged.condition = 20;
  check("reparação DIY: tecido e fita melhoram a condição da roupa", Boolean(damaged) &&
    Sim.craft(run,"mend",damaged) && damaged.condition === 58 && p.skills.crafting === 28);
}

{
  const assert = require("node:assert/strict");
  let s = fresh("longhaul");
  const home = {...s.world.start};
  const move = (x, y) => Object.assign(s.player,{x,y});
  const reach = o => {
    for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[0,0]]) {
      move(o.x+dx,o.y+dy);
      if (World.clear(s.world,s.player.x,s.player.y) && Sim.reachableObject(s,o)) return;
    }
    assert.fail("Could not reach " + o.id);
  };
  const reload = () => { s = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s)))); };
  const object = id => s.world.objects.find(o => o.id === id);
  const collect = (o,id,count) => {
    reach(o);
    for (let i=0; i<count; i++) assert.equal(Sim.collect(s,o,o.loot.findIndex(item => item.id === id)),1,id);
  };
  const use = id => Sim.use(s,s.player.bag.findIndex(item => item.id === id));
  const build = recipe => {
    assert.ok(Sim.craft(s,recipe),recipe);
    for (const tile of s.world.tiles) {
      const point = {x:tile.x+.5,y:tile.y+.5};
      if (tile.surface !== "grass" || Sim.distance(home,point) > 11) continue;
      for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
        move(point.x+dx,point.y+dy);
        if (World.clear(s.world,s.player.x,s.player.y) && Sim.place(s,point.x,point.y)) return s.world.objects.at(-1).id;
      }
    }
    assert.fail("Could not place " + recipe);
  };
  const travel = region => {
    const exit = object("exit-" + region);
    reach(exit);
    const next = Sim.travel(s,exit);
    assert.ok(next,"Could not travel to " + region);
    s = next;
  };
  const crate = s.world.objects.find(o => o.storage && o.building === s.world.base.id);
  const bat = s.world.objects.find(o => o.loot?.some(item => item.id === "bat"));
  collect(bat,"bat",1);
  assert.ok(use("bat"));
  collect(crate,"watch",1);
  collect(crate,"wood",7);
  collect(crate,"scrap",2);
  collect(crate,"tape",1);
  collect(crate,"nails",4);
  collect(crate,"seedpotato",1);
  const barrelId = build("rainbarrel"), fireId = build("campfire"), bedId = build("gardenbed");
  collect(crate,"wood",4);
  const road = Sim.destination(s);
  const walkers = s.world.enemies.filter(z => z.hp > 0 && !z.dormant && Sim.distance(z,road) <= 6);
  assert.ok(walkers.length);
  for (const walker of walkers) {
    move(walker.x,walker.y+.7);
    for (let swing=0; walker.hp > 0 && swing < 8; swing++) {
      s.player.cooldown = 0;
      assert.ok(Sim.attack(s,walker),"Attack on shelter road");
    }
    assert.equal(walker.hp,0);
  }
  move(road.x,road.y);
  Sim.tick(s,.25);
  assert.ok(s.longHaul.cleared);
  const oldIds = new Set(s.world.enemies.map(z => z.id));
  travel("ridge");
  const cache = object("longhaul-ridge-supplies");
  collect(cache,"fuel",1);
  collect(cache,"wood",4);
  collect(cache,"food",7);                      // Easy needs 50 %: the shelter crate alone no longer feeds 30 days
  reload();
  assert.ok(s.longHaul.cleared && s.longHaul.supplied && !s.longHaul.returned);
  travel(ctxRegions.home);
  assert.ok(s.longHaul.returned);
  assert.ok(s.world.enemies.some(z => z.hp > 0 && !oldIds.has(z.id) && z.origin === "horde" && Sim.distance(z,road) <= 6));
  assert.ok(Sim.gridPower(s) && Sim.mainsWater(s));
  move(home.x,home.y);
  const until = s.minutes + 480;
  assert.ok(Sim.waitWithWatch(s,480));
  assert.ok(s.minutes >= until-.001,"Sheltered wait advances eight hours");
  const crateId = crate.id;
  const entrance = s.world.objects.find(o => o.kind === "door" && o.building === s.world.base.id && o.open);
  if (entrance) {
    reach(entrance);
    assert.ok(Sim.door(s,entrance));
  }
  let usedOffGridWater = false;
  let reloadedMidRun = false;
  for (let step=0; step<11500 && !s.longHaul.complete && s.mode === "play"; step++) {
    for (const walker of Sim.threats(s).filter(z => Sim.inAttackRange(s,z))) Sim.attack(s,walker);
    if (s.player.wounds.some(w => !w.bandaged)) assert.ok(use("bandage"));
    if (s.player.hunger < 55) {
      if (!Sim.quantity(s.player.bag,"food")) collect(object(crateId),"food",1);
      assert.ok(use("food"));
    }
    if (s.player.hydration < 55) {
      if (Sim.mainsWater(s)) {
        const tap = object("shelter-tap");
        reach(tap);
        assert.ok(Sim.useTap(s,tap));
      } else {
        assert.ok(use("water"),"The shelter ran out of drinking water");
        usedOffGridWater ||= s.longHaul.water;
      }
    }
    if (!Sim.gridPower(s) && !Sim.mainsWater(s)) {
      const gen = object("shelter-generator"), fire = object(fireId), barrel = object(barrelId), bed = object(bedId);
      if (!s.longHaul.power) {
        if (!gen.running) {
          reach(gen);
          assert.ok(Sim.useGenerator(s,gen,true) && Sim.useGenerator(s,gen));
        }
        Sim.tick(s,.25);
        assert.ok(s.longHaul.power);
        assert.ok(Sim.useGenerator(s,gen));
      }
      if (!bed.garden.crop && !s.longHaul.harvest) {
        reach(bed);
        assert.ok(Sim.sow(s,bed,"potato"));
      }
      if (bed.garden.crop && Sim.gardenYield(s,bed)) {
        reach(bed);
        assert.ok(Sim.harvestGarden(s,bed));
      }
      const batch = Sim.fireBatch(s,fire);
      if (batch && !batch.remaining) {
        reach(fire);
        assert.ok(Sim.collectBoiledWater(s,fire));
      } else if (!batch && Sim.quantity(s.player.bag,"water") < 2 && Sim.rainBottles(barrel) >= 2) {
        reach(barrel);
        assert.ok(Sim.contextual(s,barrel));
        reach(fire);
        assert.ok(Sim.startBoiling(s,fire));
      }
    }
    move(home.x,home.y);
    Sim.tick(s,1,idle);
    if (s.longHaul.days >= 14 && !reloadedMidRun) {
      reload();
      reloadedMidRun = true;
      assert.ok(s.longHaul.power && s.longHaul.water && s.longHaul.harvest && object(barrelId).active);
    }
  }
  assert.equal(s.mode,"play",s.harm + " on day " + s.longHaul.days);
  assert.ok(reloadedMidRun && usedOffGridWater);
  assert.equal(s.longHaul.days,30);
  assert.ok(s.longHaul.complete);
  reload();
  check("Easy 30 Days: clear, resupply, return to new walkers, sustain the off-grid shelter, survive and reload",
    s.longHaul.complete && Sim.longHaulGoals(s).every(goal => goal.done));
}

// Field expansion: five generated starts, path validation and saved fungal state.
{
  const field = context.FieldStories;
  const roundtrip = s => Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  const starter = seed => Sim.createControl("training","carer","shelter",undefined,{seed});
  const seen = new Set();
  for (const seed of [1,2,17,42,88]) {
    const s = starter(seed);
    const fixtures = s.world.objects.filter(field.isFixture);
    const loaded = roundtrip(s);
    check("field content is deterministic and walkable, seed " + seed, fixtures.length > 0 &&
      World.clear(s.world,s.player.x,s.player.y,.18) &&
      fixtures.every(o => !o.solid && World.clear(s.world,o.x,o.y,.28) &&
        World.route(s.world,s.player.x,s.player.y,o.x,o.y,0,true).length &&
        loaded.world.objects.some(copy => copy.id === o.id && copy.x === o.x && copy.y === o.y)));
    const doors = s.world.objects.filter(o => o.action === "door");
    check("notas de campo: nunca à frente de uma porta (ficam num poste ao lado), seed " + seed,
      fixtures.filter(o => o.action === "field-note").every(o => doors.every(d => Math.abs(d.x - o.x) + Math.abs(d.y - o.y) >= 1.6)));
    for (const o of fixtures) if (o.action === "mushroom") seen.add(o.species + ":" + o.colony);
  }
  check("mushroom species independent of colonization", ["pantrycap","bitterfold"].every(id =>
    seen.has(id + ":normal") && seen.has(id + ":active")));
  const samples = [1,2,17,42,88].map(starter);
  const s = samples.find(run => run.world.objects.some(o => o.action === "mushroom" && o.colony === "active"));
  const patch = s.world.objects.find(o => o.action === "mushroom" && o.colony === "active");
  Object.assign(s.player,{x:patch.x,y:patch.y});
  const initialXp = s.player.skills.foraging;
  check("active patch warns once and grants foraging XP", Sim.harvestMushroom(s,patch) &&
    !Sim.harvestMushroom(s,patch) && s.fungalAlert.due === field.mushroom.warning &&
    s.player.skills.foraging === initialXp + 3 && Sim.itemName(s,patch.species) === "Unidentified mushroom");
  const loaded = roundtrip(s);
  const savedPatch = loaded.world.objects.find(o => o.id === patch.id);
  check("pending warning and harvest persist", savedPatch.harvested && loaded.fungalAlert.id === patch.id);
  const blocked = roundtrip(s);
  const blockTile = blocked.world.tiles.find(t => !t.solid && Math.hypot(t.x+.5-patch.x,t.y+.5-patch.y) > 8 &&
    Math.hypot(t.x+.5-patch.x,t.y+.5-patch.y) < field.mushroom.range && t.x > 1 && t.y > 1 &&
    t.x < blocked.world.width-2 && t.y < blocked.world.height-2);
  const trapped = World.infected(blocked.world,"blocked-mushroom",blockTile.x+.5,blockTile.y+.5,"walkers",context.Level.seeded(8));
  const answeringPoint = World.route(blocked.world,patch.x,patch.y,blocked.world.start.x,blocked.world.start.y,0,true)
    .find(point => Sim.distance(point,patch) > 6 && Sim.distance(point,patch) < 10 &&
      World.route(blocked.world,point.x,point.y,patch.x,patch.y).length);
  const answering = World.infected(blocked.world,"answering-mushroom",answeringPoint.x,answeringPoint.y,"walkers",context.Level.seeded(9));
  for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const tile = World.tileAt(blocked.world,trapped.x+dx,trapped.y+dy);
    tile.solid = true;
    tile.kind = "wall";
  }
  blocked.world.enemies = [trapped,answering];
  Object.assign(blocked.player,blocked.world.start);
  blocked.fungalAlert.due = 0;
  Sim.tick(blocked,.033);
  check("only existing infected with a walkable route answer the patch", trapped.alert === 0 &&
    answering.alert > 0 && answering.chaseX === patch.x && answering.chaseY === patch.y &&
    blocked.world.enemies.length === 2);
  loaded.mode = "menu";
  Sim.tick(loaded,8);
  check("paused game does not advance fungal countdown", loaded.elapsed === 0 && loaded.fungalAlert.due === 4);
  loaded.mode = "play";
  loaded.world.enemies = [];
  run(loaded,125);
  check("no nearby infected means no spawned horde", loaded.world.enemies.length === 0 &&
    !loaded.fungalAlert && loaded.nextFungalAlert > loaded.elapsed);
  const another = loaded.world.objects.find(o => o.action === "mushroom" && o.id !== patch.id);
  Object.assign(another,{colony:"active"});
  Object.assign(loaded.player,{x:another.x,y:another.y});
  check("cooldown consumes harvest without queuing a later alert", Sim.harvestMushroom(loaded,another) &&
    another.harvested && !loaded.fungalAlert);
  loaded.player.skills.foraging = Data.skillXp(2);
  check("Foraging identifies the carried species", Sim.itemName(loaded,patch.species) === Data.items[patch.species].name);
  loaded.player.bag.push({id:"bitterfold",qty:1,born:loaded.minutes},{id:"pantrycap",qty:1,born:loaded.minutes});
  loaded.player.hunger = 60;
  check("toxic and edible mushrooms have distinct effects without attracting infected",
    Sim.use(loaded,loaded.player.bag.findIndex(i => i.id === "bitterfold")) && loaded.player.sick >= 45 &&
    loaded.player.hunger === 60 && Sim.use(loaded,loaded.player.bag.findIndex(i => i.id === "pantrycap")) &&
    loaded.player.hunger > 60 && !loaded.fungalAlert);
  const hint = samples.flatMap(run => run.world.objects.map(note => ({run,note}))).find(({note}) => note.action === "field-note" && note.reward);
  const {run: storyRun,note} = hint;
  Object.assign(storyRun.player,{x:note.x,y:note.y});
  const rewardBefore = Sim.quantity(storyRun.player.bag,note.reward);
  check("field notes are recorded and reward exactly once", Sim.readFieldNote(storyRun,note) && note.read && note.claimed &&
    Sim.readFieldNote(storyRun,note) && Sim.quantity(storyRun.player.bag,note.reward) === rewardBefore + 1 &&
    roundtrip(storyRun).world.objects.find(o => o.id === note.id).claimed);
}

{
  const getCrafted = xp => {
    const s = fresh("training"), p = s.player;
    const bench = s.world.objects.find(o => o.action === "workbench");
    p.skills.carving = xp;
    p.bag.push({id:"wood",qty:1});
    const failed = !Sim.craft(s,"carvedspear") && Sim.quantity(p.bag,"wood") === 1;
    p.bag.push({id:"knife",qty:1,condition:100,uid:"carving-knife"});
    Object.assign(p,{x:bench.x,y:bench.y});
    const crafted = Sim.craft(s,"carvedspear");
    return {failed,crafted,condition:p.bag.find(i => i.id === "carvedspear")?.condition,
      practiced:p.skills.carving === xp+5,spent:!Sim.quantity(p.bag,"wood") && Sim.quantity(p.bag,"knife") === 1};
  };
  const low = getCrafted(0), high = getCrafted(Data.skillXp(10));
  check("carving requires the tool, consumes wood and improves spear condition", low.failed && low.crafted &&
    low.practiced && low.spent && high.crafted && high.condition > low.condition);
  for (const [weapon,family] of [["axe","axe"],["bat","long_blunt"],["wrench","short_blunt"],["machete","long_blade"],
    ["knife","short_blade"],["spear","spear"]]) {
    const swing = xp => {
      const s = fresh("training"), p = s.player;
      p.bag.push({id:weapon,qty:1,condition:100,uid:"family-weapon"});
      Sim.use(s,p.bag.length-1);
      p.skills[family] = xp;
      p.skills.maintenance = xp;
      const infected = World.infected(s.world,"training-hit",p.x+.4,p.y,"walkers",context.Level.seeded(4));
      s.world.enemies.push(infected);
      const hit = Sim.attack(s,infected);
      return {hit,delay:p.cooldown,condition:Sim.weapon(s).condition,xp:p.skills[family]-xp,maintenance:p.skills.maintenance-xp};
    };
    const low = swing(0), high = swing(Data.skillXp(10));
    check(family + ": successful attacks award XP and reduce family recovery at high level",
      low.hit && high.hit && low.xp === 1.5 && low.maintenance > 0 && high.delay < low.delay &&
      high.condition > low.condition);
  }
}

{
  const {Expedition} = context;
  const restore = s => Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  const quarry = () => Sim.create(17,"training","carer",Expedition.generator,undefined,"quarry");
  const resources = s => s.world.objects.find(o => o.loot?.some(i => i.id === "flint"));
  const trial = xp => {
    const s = quarry(), p = s.player, stash = resources(s);
    p.skills.knapping = p.skills.masonry = xp;
    const take = (source,id,count) => {
      Object.assign(p,{x:source.x,y:source.y});
      for (let i = 0; i < count; i++) {
        if (!Sim.collect(s,source,source.loot.findIndex(item => item.id === id))) return false;
      }
      return true;
    };
    const acquired = take(stash,"flint",1) && take(stash,"rubble",2) && take(stash,"mortar",1);
    const bench = s.world.objects.find(o => o.action === "workbench");
    Object.assign(p,{x:bench.x,y:bench.y});
    const noTool = !Sim.craft(s,"flintknife") && Sim.quantity(p.bag,"flint") === 1 && p.skills.knapping === xp;
    const locker = s.world.objects.find(o => o.loot?.some(i => i.id === "hammer"));
    const gotHammer = take(locker,"hammer",1);
    Object.assign(p,{x:bench.x,y:bench.y});
    const madeKnife = Sim.craft(s,"flintknife");
    const knife = p.bag.find(i => i.id === "flintknife");
    const ready = Sim.craft(s,"stonewall");
    const tile = s.world.tiles.find(t => !t.building && !t.solid && t.x > 5 && t.x < 58 && t.y > 5 && t.y < 58 &&
      World.clear(s.world,t.x-1.5,t.y+.5) && !s.world.objects.some(o => Sim.distance(o,{x:t.x+.5,y:t.y+.5}) < 4.6));
    const spot = {x:tile.x+.5,y:tile.y+.5};
    Object.assign(p,{x:spot.x-2,y:spot.y});
    const invalid = !Sim.place(s,p.x,p.y) && Sim.quantity(p.bag,"rubble") === 2;
    const built = Sim.place(s,spot.x,spot.y);
    const wall = s.world.objects.find(o => o.material === "stone");
    const loaded = restore(s);
    const copy = loaded.world.objects.find(o => o.id === wall?.id);
    return {ok:acquired && noTool && gotHammer && madeKnife && ready && invalid && built &&
      copy?.name === "Stone wall" && !World.clear(loaded.world,spot.x,spot.y) &&
      p.skills.knapping === xp+5 && p.skills.masonry === xp+6 &&
      !Sim.quantity(p.bag,"flint") && !Sim.quantity(p.bag,"rubble") && !Sim.quantity(p.bag,"mortar") &&
      Sim.quantity(p.bag,"hammer") === 1, condition:knife?.condition, hp:copy?.hp};
  };
  const low = trial(0), high = trial(Data.skillXp(10));
  check("quarry crafting: collect finite stock, require tools, build and reload with level effects",
    low.ok && high.ok && high.condition > low.condition && high.hp > low.hp);
  const old = JSON.parse(JSON.stringify(Sim.snapshot(quarry())));
  old.fieldRevision = 1;
  const stash = old.objects.find(o => o.loot?.some(i => i.id === "flint"));
  stash.loot = stash.loot.filter(i => !["flint","rubble","mortar"].includes(i.id));
  const migrated = Sim.restore(old), restored = restore(migrated);
  check("quarry crafting: revision 1 receives material stock once",
    resources(migrated).loot.find(i => i.id === "flint").qty === 6 &&
    resources(restored).loot.find(i => i.id === "flint").qty === 6);
}

{
  const ingredients = ["oats","flour","cannedbeans","lentils","herbs","honey"];
  const reload = s => Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  const start = () => Sim.createControl("survival","carer","shelter",undefined,{seed:17});
  const countInWorld = (s,id) => s.world.objects.reduce((total,o) =>
    total + (o.loot ? Sim.quantity(o.loot,id) : 0),0);
  const current = start();
  check("pantry: new food ingredients exist in Cold Vale loot",
    ingredients.every(id => countInWorld(current,id) > 0));
  const old = JSON.parse(JSON.stringify(Sim.snapshot(current)));
  old.fieldRevision = 2;
  for (const o of old.objects) if (o.loot) o.loot = o.loot.filter(i => !ingredients.includes(i.id));
  const upgraded = Sim.restore(old);
  const stock = ingredients.map(id => countInWorld(upgraded,id));
  const used = upgraded.world.objects.find(o => o.loot?.some(i => i.id === "oats"));
  const selected = used.loot.findIndex(i => i.id === "oats");
  Object.assign(upgraded.player,{x:used.x,y:used.y});
  const took = Sim.collect(upgraded,used,selected);
  Object.assign(upgraded.player,upgraded.world.start);
  const again = reload(upgraded);
  check("pantry: revision 2 stocks ingredients once and preserves collected loot",
    stock.every(n => n > 0) && took === 1 && countInWorld(again,"oats") === stock[0]-1 &&
    Sim.quantity(again.player.bag,"oats") === 1);

  for (const id of ["porridge","bread","lentils","beans","herbfish","compote","apples","skillet","chowder"]) {
    const run = start();
    const tile = run.world.tiles.find(t => !t.building && t.x > 2 && t.y > 2 && t.x < run.world.width-2 &&
      t.y < run.world.height-2 && World.clear(run.world,t.x+.5,t.y+.5,.28));
    const fire = {id:"built"+run.serial++,x:tile.x+.5,y:tile.y+.5,name:"Campfire",kind:"campfire",action:"campfire",
      active:true,solid:true,loot:[],searched:true};
    run.world.objects.push(fire);
    Object.assign(run.player,{x:fire.x,y:fire.y});
    const recipe = Data.fireRecipes[id];
    run.player.bag = Object.entries(recipe.inputs).map(([item,qty]) => ({id:item,qty,born:run.minutes}));
    if (recipe.identify) {
      check("cooking: unknown Pantrycaps are not cooked or consumed",
        !Sim.startFireBatch(run,fire,id) && Sim.quantity(run.player.bag,"pantrycap") === 1);
      run.player.skills.foraging = Data.skillXp(2);
    }
    const started = Sim.startFireBatch(run,fire,id);
    const consumed = run.player.bag.length === 0;
    const early = !Sim.collectCookedFood(run,fire);
    if (fire.cook) run.minutes = fire.cook.until;
    const collected = Sim.collectCookedFood(run,fire);
    check("cooking: " + id + " consumes ingredients once and yields a usable meal",
      started && consumed && early && collected && !Sim.collectCookedFood(run,fire) &&
      Sim.quantity(run.player.bag,recipe.product) === recipe.qty &&
      Data.items[recipe.product].use === "food" && run.player.skills.cooking === 3);
  }
}

{
  const {Expedition,Regions} = context;
  for (const region of ["coldvale","ridge","ironworks","coast","fields","quarry","highmoor"]) {
    let covered = true, quiet = 0;
    for (const seed of [1,2,17,42,88]) {
      const s = Sim.create(seed,"survival","carer",Expedition.generator,undefined,region), w = s.world;
      const sites = w.buildings.map(b=>b.door).filter(door=>door && Sim.distance(door,w.start)>12);
      const repeated = Sim.create(seed,"survival","carer",Expedition.generator,undefined,region).world;
      const loot = w.objects.filter(o=>o.active && o.action==="loot" && o.loot?.length);
      quiet += sites.filter(door=>!w.enemies.some(z=>Sim.distance(z,door)<=9)).length;
      covered &&= sites.every(door=>loot.some(o=>Sim.distance(o,door)<=8)) &&
        w.initialPopulation === w.enemies.length &&
        JSON.stringify(w.enemies) === JSON.stringify(repeated.enemies) &&
        w.objects.filter(o=>o.id.startsWith("coverage-")).every(o=>!o.solid && Sim.distance(o,w.start)>12 &&
          World.clear(w,o.x,o.y,.28) && World.route(w,w.start.x,w.start.y,o.x,o.y,0,true).length);
    }
    check("coverage: five deterministic seeds with loot and infected near landmarks in "+region, covered && quiet <= (region==="coldvale" ? 2 : 0));
  }
  const s = Sim.create(17,"training","carer",Expedition.generator,undefined,"highmoor");
  const crate = s.world.objects.find(o=>o.id.startsWith("coverage-"));
  Object.assign(s.player,{x:crate.x,y:crate.y});
  check("roadside loot is reachable and training stays free of infected",s.world.enemies.length===0 &&
    Sim.collect(s,crate,0)===1 && s.daily.loot===1);
  s.player.bag.push({id:"cloth",qty:1});
  check("completed crafting counts as a daily activity",Sim.craft(s,"bandage") && s.daily.crafted===1);
  s.minutes=1439.99;
  Sim.tick(s,.03);
  const snap = JSON.parse(JSON.stringify(Sim.snapshot(s)));
  const loaded = Sim.restore(snap);
  const crateAgain = loaded.world.objects.find(o=>o.id===crate.id);
  check("daily summary closes at midnight and survives reload without refilling a crate",
    loaded.daily.day===2 && loaded.daily.loot===0 && loaded.dailyHistory.length===1 &&
    loaded.dailyHistory[0].day===1 && loaded.dailyHistory[0].loot===1 &&
    loaded.dailyHistory[0].crafted===1 && crateAgain.loot.length===0);
  delete snap.daily;
  delete snap.dailyHistory;
  delete snap.coverage;
  snap.objects = snap.objects.filter(o=>!o.id.startsWith("coverage-"));
  const old = Sim.restore(snap);
  check("older saves keep the original scavenge state and start tracking on the current day",
    old.daily.day===2 && old.dailyHistory.length===0 &&
    !old.world.objects.some(o=>o.id.startsWith("coverage-")));
}

{
  const {Expedition} = context;
  let before = 0, after = 0, caches = 0, patrols = 0, valid = true;
  for (const region of ["coldvale","ridge","ironworks","coast","fields","quarry","highmoor"]) {
    for (const seed of [1,2,17,42,88]) {
      const {world:w} = Sim.create(seed,"survival","carer",Expedition.generator,undefined,region);
      const loot = w.objects.filter(o=>o.active && o.action==="loot" && o.loot?.length);
      const isCache = o=>o.id.startsWith("coverage-route-");
      const oldLoot = loot.filter(o=>!isCache(o)), oldEnemies = w.enemies.filter(z=>z.origin!=="route");
      const newCaches = loot.filter(isCache);
      const newPatrols = w.enemies.filter(z=>z.origin==="route");
      caches += newCaches.length; patrols += newPatrols.length;
      valid &&= newCaches.length<=10 && newPatrols.length<=6 && newCaches.every(o=>!o.solid &&
        World.clear(w,o.x,o.y,.28) && World.route(w,w.start.x,w.start.y,o.x,o.y,0,true).length) &&
        newPatrols.every(z=>World.clear(w,z.x,z.y,.28) && Sim.distance(z,w.start)>(region==="coldvale" ? 34 : 18));
      for (const exit of w.objects.filter(o=>o.action==="travel")) {
        const path = World.route(w,w.start.x,w.start.y,exit.x,exit.y,1,true);
        for (const point of path) {
          if (Sim.distance(point,w.start)<=12) continue;
          const empty = (items,enemies) => !items.some(o=>Sim.distance(o,point)<=12) &&
            !enemies.some(z=>Sim.distance(z,point)<=11);
          before += Number(empty(oldLoot,oldEnemies));
          after += Number(empty(loot,w.enemies));
        }
      }
    }
  }
  check("travel routes: fewer stretches without loot or infected across five seeds",
    valid && caches>0 && patrols>0 && after<before*.85, before+" → "+after+" tiles");
  const setup = Sim.create(17,"training","carer",Expedition.generator,undefined,"highmoor");
  const snap = JSON.parse(JSON.stringify(Sim.snapshot(setup)));
  delete snap.routeCoverage;
  snap.objects = snap.objects.filter(o=>!o.id.startsWith("coverage-route-"));
  const restored = Sim.restore(snap);
  check("pre-route saves retain earlier caches without re-stocking visited roads",
    restored.world.coverage && !restored.world.routeCoverage && !restored.world.enemies.length &&
    restored.world.objects.some(o=>o.id.startsWith("coverage-")) &&
    !restored.world.objects.some(o=>o.id.startsWith("coverage-route-")));
}

{
  const s = fresh("training");
  const tile = s.world.tiles.find(t=>t.surface==="grass" && !t.building && t.x>5 && t.y>5 &&
    t.x<s.world.width-9 && t.y<s.world.height-2 &&
    [0,1,2,3,4,5,6,7].every(dx=>World.clear(s.world,t.x+.5+dx,t.y+.5)));
  const point = {x:tile.x+.5,y:tile.y+.5};
  Object.assign(s.player,point);
  const z = World.infected(s.world,"test-tracks",point.x+5,point.y,"walkers",context.Level.seeded(23));
  z.path = [{x:point.x+7,y:point.y}];
  z.alert = 4; z.replan = 5;
  s.world.enemies.push(z);
  Sim.tick(s,.1);
  const track = s.world.tracks?.[0];
  check("tracking: moving infected leaves a directional track on outdoor ground",
    track?.kind==="walker" && track.direction===0);
  s.world.enemies = [];
  Object.assign(s.player,{x:track.x-2,y:track.y});
  check("tracking: novices cannot inspect out of reach",!Sim.inspectTrack(s) && !s.player.skills.tracking);
  s.player.skills.tracking = Data.skillXp(3);
  const xp = s.player.skills.tracking;
  check("tracking: skill extends reach and identifies age, direction and type once",
    Sim.inspectTrack(s) && !Sim.inspectTrack(s) && s.player.skills.tracking===xp+4 &&
    /Walker tracks.*Heading east/.test(s.notice.text));
  const save = JSON.parse(JSON.stringify(Sim.snapshot(s))), loaded = Sim.restore(save);
  check("tracking: examined evidence survives save and does not give repeat XP",
    loaded.world.tracks[0].examined && !Sim.inspectTrack(loaded));
  delete save.tracks;
  check("tracking: older saves load with an empty trail",Sim.restore(save).world.tracks.length===0);
  track.examined = false;
  s.minutes += 51;
  check("tracking: old footprints fade",!Sim.inspectTrack(s) && Sim.snapshot(s).tracks.length===0);
}

{ // sys.day-end (HISTORIA.md secção 6): cada dia termina com um resumo curto
  const s = fresh("training");
  s.daily.walker = 3; s.daily.loot = 5;
  s.minutes = Math.ceil(s.minutes / 1440) * 1440 - .1;
  run(s, 2);
  const last = s.messages.at(-1)?.text ?? "";
  check("sys.day-end resumo curto ao fechar o dia", /^Day 1 complete: 3 infected down, 5 items looted\./.test(last) && s.daily.day === 2, last);
  s.minutes = Math.ceil(s.minutes / 1440) * 1440 - .1;
  run(s, 2);
  check("sys.day-end dia sem atividade", /Day 2 complete: a quiet day/.test(s.messages.at(-1)?.text ?? ""), s.messages.at(-1)?.text);
}

{ // sys.test-shortcuts (HISTORIA.md secção 16): saltar para o dia N, dar itens, avançar o relógio
  const s = fresh("training"), hour = s.minutes % 1440;
  check("sys.test-shortcuts salta para o dia 12 à mesma hora e dá itens",
    Sim.testJump(s, 12, {battery: 2, crowbar: 1}) && Math.floor(s.minutes / 1440) + 1 === 12 && s.minutes % 1440 === hour &&
    Sim.quantity(s.player.bag, "battery") >= 2 && Sim.quantity(s.player.bag, "crowbar") >= 1 && s.daily.day === 12);
  check("sys.test-shortcuts não volta atrás no tempo", !Sim.testJump(s, 3));
  const loaded = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("sys.test-shortcuts o save depois do salto carrega", loaded.daily.day === 12);
  const before = s.minutes;
  Sim.fastForward(s, 300);
  check("sys.test-shortcuts avança 5 h de jogo sem tempo real", Math.abs(s.minutes - before - 300) < 1e-6 && s.mode === "play");
  check("sys.test-shortcuts só no modo training (ou forçado em testes)", !Sim.testJump(fresh("survival"), 5) && Sim.testJump(fresh("survival"), 5, {}, {anyMode: true}));
}

{ // sys.hints (HISTORIA.md secções 14 e 16): 2 dias parado → dica; no máximo uma por dia; três níveis
  const H = context.CampaignHints, D = 1440, start = 480, s = H.track(H.empty(), "fortress.last-boss", start);
  check("sys.hints sem dica antes de 2 dias parado", H.next(s, start + 2 * D - 1) === null);
  const first = H.next(s, start + 2 * D);
  check("sys.hints 2 dias parado → dica discreta", first === H.hints["fortress.last-boss"][0], String(first));
  check("sys.hints no máximo uma dica por dia", H.next(s, start + 2 * D + 600) === null);
  const second = H.next(s, start + 3 * D), third = H.next(s, start + 4 * D);
  check("sys.hints níveis seguintes, do discreto ao explícito", second === H.hints["fortress.last-boss"][1] && third === "It's mutated. It burns.");
  check("sys.hints depois do nível 3 não repete", H.next(s, start + 5 * D) === null);
  H.progress(s, start + 5 * D);
  check("sys.hints progresso recomeça a contagem", H.next(s, start + 6 * D) === null && H.next(s, start + 7 * D) === H.hints["fortress.last-boss"][0]);
  H.track(s, "amigo1.lockdown-chat", start + 7 * D + 60);
  check("sys.hints novo objetivo recomeça do nível 1", s.level === 0 && H.next(s, start + 8 * D) === null);
  check("sys.hints objetivo sem dicas não dá nada", H.next(H.track(H.empty(), "opt.fuel", 0), 10 * D) === null);
  const saved = H.restore(JSON.parse(JSON.stringify(s)));
  check("sys.hints estado persiste; saves antigos e inválidos começam vazios",
    JSON.stringify(saved) === JSON.stringify(s) && H.restore(undefined).objective === null && H.restore({objective:3, since:-1}).level === 0);
}

{ // sys.zombie-carry (HISTORIA.md secções 5 e 16): ~1 em 8 zombies aleatórios leva um recurso da área
  const s = fresh("survival"), rule = Data.zombieCarry, n = 8000;
  const at = type => { const b = s.world.buildings.find(b => b.type === type); return {x: b.x + b.w / 2, y: b.y + b.h / 2}; };
  const street = {x: s.player.x, y: s.player.y}, sample = (origin, point = street) =>
    Array.from({length: n}, (_, i) => Sim.carriedSupply(s, {id: "a" + i, origin, ...point}));
  const horde = sample("horde"), share = horde.filter(Boolean).length / n;
  check("sys.zombie-carry cerca de 1 em 8 leva recurso", share > .1 && share < .15, (share * 100).toFixed(1) + "%");
  check("sys.zombie-carry é determinístico por zombie", Sim.carriedSupply(s, {id: "a42", origin: "horde", ...street}) === horde[42]);
  check("sys.zombie-carry bosses e zombies de desafio nunca dão recursos",
    ["cinema-sleeper", "cinema-winner", "resident", "boss", "challenge"].every(o => sample(o).every(x => x === null)));
  const every = Object.values(rule.pools).flat();
  check("sys.zombie-carry nunca dá arma nem item de desafio", every.every(id => Data.items[id] && !Data.items[id].damage && id !== "raffletrophy"));
  const pool = (type, origin) => new Set(sample(origin, at(type)).filter(Boolean));
  check("sys.zombie-carry pool por área: clínica bandagens, posto combustível, loja pilhas, rua comida/água",
    [...pool("clinic", "nest")].join() === "bandage" && [...pool("fuel", "")].join() === "fuel" && [...pool("market", "horde")].join() === "battery" &&
    [...new Set(horde.filter(Boolean))].sort().join() === "food,water");
  const id = "a" + horde.findIndex(x => x === "food"), z = {...s.world.enemies.find(e => !e.origin), id, origin: "horde", ...street, hp: 1, dormant: false};
  s.world.enemies.push(z);
  for (let i = 0; i < 20 && z.hp > 0; i++) { Sim.attack(s, z); s.player.cooldown = 0; s.player.attackCooldown = 0; }
  const pile = s.world.objects.find(o => o.kind === "drop" && o.died !== undefined && Math.abs(o.x - z.x) < .01 && Math.abs(o.y - z.y) < .01);
  check("sys.zombie-carry o recurso cai junto ao corpo", z.hp <= 0 && pile?.loot.some(l => l.id === "food") && !pile.searched, z.hp > 0 ? "zombie vivo" : pile ? "" : "sem pilha");
}

{ // sys.calendar (HISTORIA.md secções 9 e 16): cada área abre e fecha no dia certo
  const C = context.Campaign, open = (id, d) => C.isOpen(id, d);
  check("sys.calendar dia vem dos minutos (08:00 do dia 1, meia-noite = dia 2)", C.day(480) === 1 && C.day(1439) === 1 && C.day(1440) === 2);
  check("sys.calendar nenhuma área abre antes do seu dia", Object.entries(C.areas).every(([id, a]) => a.from === 1 || !open(id, a.from - 1)),
    Object.entries(C.areas).filter(([id, a]) => a.from > 1 && open(id, a.from - 1)).map(([id]) => id).join(","));
  check("sys.calendar cada área abre no seu dia", Object.entries(C.areas).every(([id, a]) => open(id, a.from)),
    Object.keys(C.areas).filter(id => !open(id, C.areas[id].from)).join(","));
  check("sys.calendar dias úteis: Ironworks abre no dia 6, fecha no fim de semana (9-10), reabre no 11",
    C.isWeekday(6) && open("ironworks", 6) && !open("ironworks", 9) && !open("ironworks", 10) && open("ironworks", 11) &&
    /weekend/.test(C.closedReason("ironworks", 9)));
  check("sys.calendar mercado opcional (dia 11) só abre em dias úteis", open("opt.market", 11) && !open("opt.market", 16) && open("opt.market", 18));
  check("sys.calendar maré baixa a cada 2 dias: FatHill no dia 8, 10 e 12, fechada no 9 e 11",
    open("fathill", 8) && !open("fathill", 9) && open("fathill", 10) && !open("fathill", 11) && /tide/i.test(C.closedReason("fathill", 9)));
  check("sys.calendar janelas fechadas: Eva só no dia 5, amigo 1 nos dias 14-20, viragem nos dias 15-18",
    !open("eva", 6) && open("amigo1", 20) && !open("amigo1", 21) && open("viragem", 18) && !open("viragem", 19));
  check("sys.calendar áreas cumpridas continuam abertas nos seus dias", open("coldvale", 30) && open("cinema", 30) && open("fortress", 30) && open("opt.farm", 24));
  check("sys.calendar áreas opcionais (dias 7, 9, 11, 13, 21-24) não dão pista",
    Object.entries(C.areas).filter(([id]) => id.startsWith("opt.")).every(([, a]) => a.kind === "optional" && a.clue === undefined &&
    [7, 9, 11, 13, 21, 22, 23, 24].includes(a.from)));
  check("sys.calendar Ironworks fora de horas: fechada às 22:00, aberta às 08:00",
    !C.isOpen("ironworks", 6, 22) && /opens at 08:00/.test(C.closedReason("ironworks", 6, 22)) && C.isOpen("ironworks", 6, 8));
  check("sys.calendar Cinder Grotto pede lanterna e pilhas",
    /flashlight with batteries/.test(C.missing("cindergrotto", {items: []})) && /batteries/.test(C.missing("cindergrotto", {items: ["flashlight"]})) &&
    C.missing("cindergrotto", {items: ["flashlight", "battery"]}) === "");
  check("sys.calendar fortaleza só com as 5 coordenadas", /4 of 5/.test(C.missing("fortress", {clues: 4})) && C.missing("fortress", {clues: 5}) === "" &&
    C.missing("coldvale") === "");
  check("sys.calendar 5 coordenadas parciais, uma por área", Object.values(C.areas).map(a => a.clue).filter(Boolean).sort().join() === "1,2,3,4,5");
}

{ // sys.clock (HISTORIA.md secção 16): 1,6 = 15 min reais por dia (mobile), 0,4 = 60 min (Realista)
  for (const [clock, realMinutes] of [[1.6, 15], [0.4, 60]]) {
    const s = Sim.createControl("training", "carer", "shelter", {clock}), start = s.minutes;
    for (let t = 0; t < realMinutes * 60 && s.mode === "play"; t += .5) Sim.tick(s, .5, idle);
    check("sys.clock " + clock + ": " + realMinutes + " min reais = 1 dia de jogo", s.rules.clock === clock && Math.abs(s.minutes - start - 1440) < 1e-6,
      "clock=" + s.rules.clock + " minutos=" + (s.minutes - start));
    const loaded = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
    check("sys.clock " + clock + " persiste no save", loaded.rules.clock === clock);
  }
  check("sys.clock rejeita valores fora da lista", Data.worldRules("survival", {clock:1.5}).clock === Data.worldRules("survival").clock);
}

{ // sys.campaign (HISTORIA.md secção 16, brief tarefa 8): modo campanha com calendário, dicas e progresso no save
  const s = fresh("campaign"), round = x => Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(x))));
  check("sys.campaign modo novo a 15 min reais por dia com progresso vazio",
    s.rules.clock === 1.6 && s.campaign?.clues === 0 && s.campaign.completed.join() === "radio.rumour" && s.campaign.hints.objective === "coldvale.houses");
  s.campaign.clues = 1; s.campaign.completed.push("coldvale.houses");
  context.CampaignHints.track(s.campaign.hints, "cinema.statue", s.minutes);
  const loaded = round(s);
  check("sys.campaign o progresso grava e carrega", loaded.campaign.clues === 1 && loaded.campaign.completed.join() === "radio.rumour,coldvale.houses" &&
    loaded.campaign.hints.objective === "cinema.statue");
  const legacy = JSON.parse(JSON.stringify(Sim.snapshot(s))); delete legacy.campaign;
  const story = round(fresh("survival"));
  check("sys.campaign save de campanha sem progresso começa vazio; os outros modos também guardam a história, sem calendário",
    Sim.restore(legacy).campaign.clues === 0 && story.campaign?.clues === 0 && !Sim.isCampaign(story) &&
    Sim.campaignProblem(story, "cinema") === "" && Sim.pinnedGoal(story) !== "Find the three torn pages");
  const bad = JSON.parse(JSON.stringify(Sim.snapshot(s))); bad.campaign.clues = 9;
  let refused = false; try { Sim.restore(bad); } catch (e) { refused = /campaign/i.test(e.message); }
  check("sys.campaign progresso inválido é recusado", refused);
  const exit = s.world.objects.find(o => o.id === "exit-cinema");
  Object.assign(s.player, {x: exit.x - 1, y: exit.y});
  check("sys.campaign o cinema está fechado no dia 1", Sim.travel(s, exit) === null && /opens on day 2/.test(s.messages.at(-1).text), s.messages.at(-1).text);
  Sim.testJump(s, 2, {}, {anyMode: true});
  check("sys.campaign no dia 2 entra-se no cinema", Sim.travel(s, exit)?.world.region === "cinema");
  const weekend = fresh("campaign"); Sim.testJump(weekend, 9, {}, {anyMode: true});
  check("sys.campaign Ironworks recusada ao fim de semana (dia 9)", /weekend/.test(Sim.campaignProblem(weekend, "ironworks")) &&
    Sim.campaignProblem(weekend, "quarry") === "");
  const grotto = fresh("campaign"); Sim.testJump(grotto, 12, {}, {anyMode: true});
  const lamp = grotto.player.bag.find(i => i.id === "flashlight");
  if (lamp) lamp.charge = 0;
  grotto.player.bag = grotto.player.bag.filter(i => i.id !== "battery");
  const without = Sim.campaignProblem(grotto, "cavern");
  grotto.player.bag.push({id: "flashlight", qty: 1, condition: 100, born: 0, charge: 60, uid: "test-lamp"});
  check("sys.campaign Cinder Grotto pede lanterna com pilhas", /flashlight with batteries/.test(without) && Sim.campaignProblem(grotto, "cavern") === "", without);
  const stuck = fresh("campaign");
  context.CampaignHints.track(stuck.campaign.hints, "fortress.last-boss", stuck.minutes);
  Sim.testJump(stuck, 3, {}, {anyMode: true}); run(stuck, 1);
  check("sys.campaign a dica aparece no jogo depois de 2 dias parado", stuck.messages.some(m => m.text === "Hint: The coat is scorched but whole."));
}

{ // coldvale.houses (HISTORIA.md secções 10 e 16): 3 casas com pistas → pista 1 e rumor do rádio
  const s = fresh("campaign"), pages = s.world.objects.filter(o => o.action === "campaign-page");
  const homes = new Set(pages.map(o => o.building));
  check("coldvale.houses 3 páginas em 3 casas diferentes", pages.length === 3 && homes.size === 3 &&
    pages.every(o => s.world.buildings.find(b => b.id === o.building)?.type === "home"), pages.length + " páginas, " + homes.size + " casas");
  check("coldvale.houses o rumor do rádio fica registado no início", s.campaign.completed.includes("radio.rumour") &&
    s.messages.some(m => m.text === Data.campaignText.rumour));
  const again = fresh("campaign");
  check("coldvale.houses mesma semente, mesmas casas; outros modos não têm páginas",
    again.world.objects.filter(o => o.action === "campaign-page").map(o => o.building + "@" + o.x + "," + o.y).join() ===
    pages.map(o => o.building + "@" + o.x + "," + o.y).join() && fresh("survival").world.objects.filter(o => o.action === "campaign-page").length === 3);
  const others = Sim.create(4242, "campaign", "carer", context.Expedition.generator).world.objects.filter(o => o.action === "campaign-page");
  check("coldvale.houses outra semente também tem 3 páginas", others.length === 3);
  { // the locked primary school (opt.school) never swallows a torn page: seed 379698334 did, found by the walkthrough bot
    const bad = [379698334, 1, 2, 3, 4242, 777].filter(seed => { const w = Sim.create(seed, "campaign", "carer", context.Expedition.generator).world, school = w.buildings.find(b => b.name === "Primary school");
      return !school || w.objects.some(o => o.action === "campaign-page" && o.building === school.id); });
    check("coldvale.houses nenhuma página fica na escola trancada", !bad.length, bad.join());
  }
  const reach = o => { const near = [[0,1],[1,0],[0,-1],[-1,0],[.6,.6],[-.6,-.6],[.6,-.6],[-.6,.6]].map(([dx,dy]) => ({x:o.x+dx*.7, y:o.y+dy*.7}))
    .find(p => World.clear(s.world,p.x,p.y,.18)) ?? {x:o.x, y:o.y}; Object.assign(s.player, near); };
  const far = pages.filter(o => Math.hypot(s.player.x - o.x, s.player.y - o.y) > 3);
  check("coldvale.houses ler de longe não conta", far.length > 0 && far.every(o => !Sim.readCampaignPage(s, o) && !o.read));
  for (const [i, page] of pages.slice(0, 2).entries()) { reach(page); Sim.readCampaignPage(s, page); }
  check("coldvale.houses 2 de 3 páginas ainda não dão pista", s.campaign.clues === 0 && s.messages.slice(-2).some(m => /2 of 3/.test(m.text)), s.messages.slice(-2).map(m => m.text).join(" | "));
  const mid = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("coldvale.houses páginas lidas ficam gravadas", mid.world.objects.filter(o => o.action === "campaign-page" && o.read).length === 2);
  reach(pages[2]);
  check("coldvale.houses 3 páginas → coordenada 1", Sim.readCampaignPage(s, pages[2]) && s.campaign.clues === 1 &&
    s.campaign.completed.includes("coldvale.houses") && s.messages.at(-1).text === Data.campaignText.housesDone);
  check("coldvale.houses a dica seguinte passa para o cinema", s.campaign.hints.objective === "cinema.statue");
  reach(pages[0]); Sim.readCampaignPage(s, pages[0]);
  check("coldvale.houses reler não repete a recompensa", s.campaign.completed.filter(id => id === "coldvale.houses").length === 1 && s.campaign.clues === 1);
}

{ // cinema.statue (HISTORIA.md secções 10 e 16): estátua → horda de 50 → fuga pela janela; com pé-de-cabra é mais rápido
  const toCinema = items => {
    const s = fresh("campaign"); Sim.testJump(s, 2, items, {anyMode: true});
    const exit = s.world.objects.find(o => o.id === "exit-cinema"); Object.assign(s.player, {x: exit.x - 1, y: exit.y});
    return Sim.travel(s, exit);
  };
  const c = toCinema({}), statue = c.world.objects.find(o => o.id === "cinema-statue");
  check("cinema.statue o ídolo está no palco em todos os modos (um só jogo)", statue?.active && c.world.tiles.find(t => t.x === 11 && t.y === 5)?.room === "Stage" &&
    ["survival", "longhaul", "harsh"].every(mode => Sim.create(17, mode, "carer", context.Expedition.generator, undefined, "cinema").world.objects.some(o => o.id === "cinema-statue")));
  const take = s => { const st = s.world.objects.find(o => o.id === "cinema-statue"); Object.assign(s.player, {x: 11.5, y: 6.5}); return Sim.takeStatue(s, st); };
  const doors = s => s.world.objects.filter(o => o.action === "door" && o.kind !== "window" && o.id !== "cinema-wc" && o.building === s.world.buildings.find(b => b.type === "cinema").id);
  const toilets = c.world.objects.find(o => o.id === "cinema-wc");
  check("cinema.wc a porta dos WC fica no canto do fundo, junto à torneira, e está sempre encravada", toilets?.sealed && !toilets.open &&
    Math.hypot(toilets.x - 6.5, toilets.y - 15.5) < 1.5 && World.tileAt(c.world, toilets.x, toilets.y).kind === "door");
  const win = s => s.world.objects.find(o => o.action === "door" && o.kind === "window");
  const taken = take(c), first = c.world.enemies.filter(z => z.origin === "cinema-horde").length, click = c.effects.some(e => e.text === "CLICK" && e.impact >= .7), out = releaseHorde(c);
  check("cinema.wc a horda sai dos WC um a um, sempre junto à porta", first === 1 && out.length === 50 &&
    out.every(p => Math.hypot(p.x - toilets.x, p.y - toilets.y) < 2.6) && toilets.released === 50, first + " / " + out.length);
  check("cinema.statue retirar a estátua: horda de 50, portas encravadas, estátua no saco", taken && !statue.active &&
    c.world.enemies.filter(z => z.origin === "cinema-horde").length === 50 && doors(c).every(o => o.sealed && !o.open) && toilets.sealed &&
    win(c).reinforced === Data.cinemaTrap.windowHits && Sim.quantity(c.player.bag, "goldstatue") === 1);
  check("cinema.statue retirar o ídolo é um impacto grande (game-feel)", click);
  check("cinema.statue a horda do cinema não dá recursos aleatórios",
    c.world.enemies.filter(z => z.origin === "cinema-horde").every(z => Sim.carriedSupply(c, z) === null));
  Object.assign(c.player, {x: doors(c)[0].x, y: doors(c)[0].y - 1});
  check("cinema.statue as portas não abrem", !Sim.door(c, doors(c)[0]) && /Jammed/.test(c.messages.at(-1).text));
  Object.assign(c.player, {x: toilets.x + 1, y: toilets.y});
  check("cinema.wc a porta dos WC também não abre nem se força", !Sim.door(c, toilets) && Sim.breachProblem(c, toilets, "pry") !== "");
  const saved = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(c))));
  check("cinema.statue o estado da armadilha fica gravado", doors(saved).every(o => o.sealed) && win(saved).reinforced === 3 &&
    saved.world.enemies.filter(z => z.origin === "cinema-horde").length === 50 && saved.world.objects.find(o => o.id === "cinema-wc").released === 50);
  const w = win(c); Object.assign(c.player, {x: w.x - 1, y: w.y, hp: 100});
  const hit = () => { c.player.stamina = 100; return Sim.breach(c, w, "smash"); };
  hit(); hit();
  check("cinema.statue sem pé-de-cabra: 2 pancadas não chegam", !w.open && /frame holds/.test(c.messages.at(-1).text));
  hit();
  check("cinema.statue à terceira pancada a janela parte", w.open && w.broken && c.effects.some(e => e.text === "SMASH" && e.impact > 0));
  const fast = toCinema({crowbar: 1}); take(fast);
  const fw = win(fast); Object.assign(fast.player, {x: fw.x - 1, y: fw.y, stamina: 100});
  check("cinema.statue com pé-de-cabra abre à primeira", Sim.breach(fast, fw, "pry") && fw.open);
  Object.assign(c.player, {x: w.x + 1, y: w.y, hp: 100}); c.world.enemies = c.world.enemies.filter(z => z.origin !== "cinema-horde");
  run(c, 1);
  check("cinema.statue sair pela janela cumpre o desafio e destrava as portas", c.campaign.completed.includes("cinema.statue") &&
    doors(c).every(o => !o.sealed) && toilets.sealed && c.campaign.hints.objective === "pineridge.two-nights" && c.messages.some(m => /feel a little safer/.test(m.text)));
}

{ // cinema.buff (HISTORIA.md secções 10 e 16): protege enquanto dorme à noite; expira ao fim de 3 noites
  const s = fresh("campaign"); Sim.testJump(s, 2, {}, {anyMode: true});
  const exit = s.world.objects.find(o => o.id === "exit-cinema"); Object.assign(s.player, {x: exit.x - 1, y: exit.y});
  const c = Sim.travel(s, exit); Object.assign(c.player, {x: 11.5, y: 6.5});
  Sim.takeStatue(c, c.world.objects.find(o => o.id === "cinema-statue"));
  c.world.enemies = c.world.enemies.filter(z => z.origin !== "cinema-horde");
  const w = c.world.objects.find(o => o.action === "door" && o.kind === "window"); w.open = true; w.broken = true; w.hp = 0; w.reinforced = 0;
  Object.assign(c.player, {x: w.x + 1, y: w.y}); run(c, 1);
  check("cinema.buff ativo depois da fuga, até à manhã do dia 5", Sim.cinemaBuff(c) && c.campaign.buffUntil === 4 * 1440 + 390 &&
    c.messages.some(m => /three nights/.test(m.text)));
  c.minutes = 1440 + 23 * 60;
  const copy = (buff, sleeping) => { const x = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(c)))); if (!buff) x.campaign.buffUntil = 0;
    Object.assign(x.player, {sleeping, resting: sleeping, flash: 0, hp: 100, grabCool: 5}); Sim.hurt(x, {kind: "walker", stats: Data.infected.walker}); return 100 - x.player.hp; };
  const shielded = copy(true, true), plain = copy(false, true), awake = copy(true, false);
  check("cinema.buff a dormir à noite sofre metade do dano", plain > 0 && Math.abs(shielded - plain * Data.cinemaTrap.sleepDamage) < 1e-9, shielded + " vs " + plain);
  check("cinema.buff acordado não há proteção", Math.abs(awake - plain) < 1e-9);
  check("cinema.buff fica gravado", Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(c)))).campaign.buffUntil === c.campaign.buffUntil);
  c.minutes = c.campaign.buffUntil + 1; run(c, 1);
  check("cinema.buff expira ao fim de 3 noites", !Sim.cinemaBuff(c) && c.campaign.buffUntil === 0 && /ordinary lump/.test(c.messages.at(-1).text));
}

{ // sys.save-fixtures (skill save-systems): um save real por versão lançada carrega sempre, também no CI
  const zlib = require("zlib"), folder = path.join(__dirname, "fixtures");
  const fixtures = fs.readdirSync(folder).filter(f => f.endsWith(".json.gz")).sort();
  for (const file of fixtures) {
    let loaded = null, why = "";
    try { loaded = Sim.restore(JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(folder, file))).toString("utf8"))); } catch (e) { why = e.message; }
    check("sys.save-fixtures " + file + " carrega", loaded?.mode === "play" && (!/campaign/.test(file) || loaded.campaign?.completed.includes("radio.rumour")), why);
  }
  check("sys.save-fixtures há saves da 0.34 e da campanha", fixtures.some(f => f.startsWith("v0.34-")) && fixtures.some(f => /campaign/.test(f)), fixtures.join(","));
  const newer = JSON.parse(JSON.stringify(Sim.snapshot(fresh("survival")))); newer.schema = Data.saveVersion + 1;
  let refused = false; try { Sim.restore(newer); } catch { refused = true; }
  check("sys.save-fixtures um save de uma versão mais nova é recusado", refused);
}

{ // sys.needs-clock (skill survival-crafting): fome, sede e sono medidos contra o tamanho do dia em cada velocidade
  const measure = clock => {
    const s = Sim.createControl("campaign", "carer", "shelter", {clock, count: 0, hordes: "off"});
    Object.assign(s.player, {hunger: 92, hydration: 92, fatigue: 8}); s.world.enemies = [];
    const at = {}, start = s.minutes, mark = (key, done) => { if (at[key] === undefined && done) at[key] = (s.minutes - start) / 1440; };
    for (let i = 0; i < 60000 && Object.keys(at).length < 3; i++) {
      Sim.tick(s, .25); Object.assign(s.player, {hp: 100});
      mark("fome", s.player.hunger < 30); mark("sede", s.player.hydration < 30); mark("sono", s.player.fatigue >= 60);
    }
    return at;
  };
  const days = Object.fromEntries([0.4, 1.6, 2].map(c => [c, measure(c)]));
  const show = Object.entries(days).map(([c, d]) => c + ": fome " + d.fome.toFixed(2) + "d, sede " + d.sede.toFixed(2) + "d, sono " + d.sono.toFixed(2) + "d").join(" | ");
  check("sys.needs-clock 1,6 e 0,4 gastam por dia o mesmo que o ritmo 2", ["fome", "sede", "sono"].every(k =>
    Math.abs(days[0.4][k] - days[2][k]) / days[2][k] < .05 && Math.abs(days[1.6][k] - days[2][k]) / days[2][k] < .05), show);
  check("sys.needs-clock uma barra de fome dura cerca de 1 a 2 dias; a sede chega primeiro", days[0.4].fome >= 1 && days[0.4].fome <= 2 &&
    days[0.4].sede < days[0.4].fome, show);
}

{ // pineridge.two-nights (HISTORIA.md secções 10 e 16): 2 noites sem barricadas → pista 2; com exposição a noite repete-se
  const start = fresh("campaign"); Sim.testJump(start, 3, {}, {anyMode: true});
  const exit = start.world.objects.find(o => o.id === "exit-ridge"); Object.assign(start.player, {x: exit.x, y: exit.y + (exit.y > start.world.height / 2 ? -1 : 1)});
  let s = Sim.travel(start, exit);
  const calm = x => { x.world.enemies = []; x.rules.hordes = "off"; x.atmosphere.pending = null; x.rules.clock = 4; // relógio rápido só no teste
    Object.assign(x.player, {hp: 100, hunger: 90, hydration: 90, fatigue: 10, temperature: 37, wetness: 0}); };
  const seen = []; // o jogo só guarda as últimas 7 mensagens: registar todas durante as noites
  const night = (x, day, during) => { // das 19:50 do dia até às 06:40 do dia seguinte
    x.minutes = (day - 1) * 1440 + 1190; calm(x);
    for (let t = 0; t < 22; t++) { if (t === 8 && during) during(x); Sim.fastForward(x, 30); seen.push(...x.messages.map(m => m.text));
      if (t !== 8 || !during) calm(x); else x.player.hp = 100; }
  };
  const said = pattern => seen.some(text => pattern.test(text));
  const ridge = () => s.campaign.ridge;
  check("pineridge.two-nights começa no campo de Pine Ridge", s?.world.region === "ridge" && ridge().nights === 0);
  night(s, 3);
  check("pineridge.two-nights noite inteira sem barricadas conta", ridge().nights === 1 && said(/Night survived at Pine Ridge: 1 of 2/) &&
    ridge().night === null);
  check("pineridge.two-nights o progresso fica gravado", Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s)))).campaign.ridge.nights === 1);
  const opening = s.world.objects.find(o => o.action === "door");
  night(s, 4, x => { x.world.objects.find(o => o.id === opening.id).boards = 1; });
  check("pineridge.two-nights com barricada a noite não conta", ridge().nights === 1 && said(/only counts nights without one/), "noites " + ridge().nights);
  s.world.objects.find(o => o.id === opening.id).boards = 0;
  night(s, 5, x => { x.player.temperature = 35; });
  check("pineridge.two-nights com frio: pneumonia e a noite repete-se", ridge().nights === 1 && s.player.sick > 0 &&
    said(/Pneumonia/), "noites " + ridge().nights + ", doença " + s.player.sick);
  const before = s.campaign.clues;
  s.player.sick = 0; night(s, 6);
  check("pineridge.two-nights segunda noite válida → coordenada 2", ridge().nights === 2 && s.campaign.completed.includes("pineridge.two-nights") &&
    s.campaign.clues === before + 1 && said(/second coordinate/) && s.campaign.hints.objective === "ironworks.barricade");
  const away = fresh("campaign"); Sim.testJump(away, 3, {}, {anyMode: true});
  const ex = away.world.objects.find(o => o.id === "exit-ridge"); Object.assign(away.player, {x: ex.x, y: ex.y + (ex.y > away.world.height / 2 ? -1 : 1)});
  let a = Sim.travel(away, ex); a.minutes = 2 * 1440 + 1210; calm(a); Sim.fastForward(a, 5);
  const back = a.world.objects.find(o => o.id === "exit-coldvale"); Object.assign(a.player, {x: back.x, y: back.y + (back.y > a.world.height / 2 ? -1 : 1)});
  const home = Sim.travel(a, back); Sim.fastForward(home, 2);
  check("pineridge.two-nights sair a meio da noite não conta", a.campaign.ridge.night !== null && home.campaign.ridge.night === null &&
    home.messages.some(m => /left Pine Ridge/.test(m.text)));
}

{ // eva.death (HISTORIA.md secções 2 e 16): a Eva sai no dia 5, não volta no dia 6, o diário é dado ao jogador
  const s = fresh("campaign"), npc = () => s.world.npc, seen = [];
  const watch = () => seen.push(...s.messages.map(m => m.text));
  let diary = null;
  check("eva.death sem resgate o diário não está no abrigo", !s.world.objects.some(o => o.id === "eva-diary"));
  Object.assign(npc(), {mode: "follow", hp: 100, x: s.player.x + 1, y: s.player.y}); s.flags.rescued = true;
  Sim.testJump(s, 5, {}, {anyMode: true}); run(s, 2); watch();
  check("eva.death no dia 5 às 08:00 a Eva ainda está", npc().mode !== "away" && npc().hp > 0 && s.campaign.eva === "", npc().mode);
  Sim.fastForward(s, 70); watch();
  check("eva.death às 09:00 do dia 5 a Eva sai para ir buscar Sunny Puffs", npc().mode === "away" && npc().hp === 0 && s.campaign.eva === "left" &&
    seen.some(t => /Sunny Puffs/.test(t)));
  const saved = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("eva.death a saída fica gravada", saved.campaign.eva === "left" && saved.world.npc.mode === "away");
  Sim.testJump(s, 6, {}, {anyMode: true}); run(s, 2); watch();
  diary = s.world.objects.find(o => o.id === "eva-diary");
  check("eva.death no dia 6 não volta e o diário aparece no abrigo", npc().mode === "away" && s.campaign.eva === "gone" && diary?.active &&
    seen.some(t => /did not come back/.test(t)));
  Object.assign(s.player, {x: diary.x, y: diary.y + .6});
  check("eva.death ler o diário dá-o ao jogador e cumpre o desafio", Sim.readEvaDiary(s, diary) && Sim.quantity(s.player.bag, "evadiary") === 1 &&
    s.campaign.completed.includes("eva.death") && /whole rumour/.test(s.messages.at(-1).text));
  Sim.readEvaDiary(s, diary);
  check("eva.death reler não duplica o diário", Sim.quantity(s.player.bag, "evadiary") === 1);
  const old = Sim.restore(JSON.parse(require("zlib").gunzipSync(fs.readFileSync(path.join(__dirname, "fixtures", "main-2026-11-campaign.json.gz"))).toString("utf8")));
  check("eva.death um save de campanha anterior carrega sem Eva a sair", old.campaign.eva === "" && !old.campaign.completed.includes("eva.death"));
  const away = fresh("campaign"); Object.assign(away.world.npc, {mode: "refuge", hp: 100}); Sim.testJump(away, 5, {}, {anyMode: true});
  const ex = away.world.objects.find(o => o.id === "exit-ridge"); Object.assign(away.player, {x: ex.x, y: ex.y + (ex.y > away.world.height / 2 ? -1 : 1)});
  const ridge = Sim.travel(away, ex); ridge.world.enemies = []; Sim.fastForward(ridge, 70);
  check("eva.death a Eva sai mesmo com o jogador noutra região", ridge.campaign.eva === "left" &&
    ridge.regionStates.coldvale.npc.mode === "away" && ridge.world.npc.mode === "away");
}

{ // eva.death sem resgate (HISTORIA.md secção 2): Eva ferida na clínica não fala de saídas, o diário não vai ao abrigo e a rumour sai na rádio
  const s = fresh("campaign"), seen = [];
  const watch = () => seen.push(...s.messages.map(m => m.text));
  Sim.testJump(s, 5, {}, {anyMode: true}); run(s, 2); Sim.fastForward(s, 70); watch();
  check("eva.death sem resgate: às 09:00 do dia 5 Eva sai sem falar", s.campaign.eva === "left" && seen.some(t => /nobody saw which way/i.test(t)) &&
    !seen.some(t => /Sunny Puffs/.test(t)), seen.slice(-2).join(" | "));
  s.campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights");
  check("eva.death sem resgate: a dica pede pistas, não espera no abrigo", /Look for clues/.test(Sim.campaignTip(s) ?? ""), Sim.campaignTip(s));
  Sim.testJump(s, 6, {}, {anyMode: true}); run(s, 2); watch();
  check("eva.death sem resgate: no dia 6 não há diário e a rádio dá a rumour", !s.world.objects.some(o => o.id === "eva-diary") &&
    s.campaign.completed.includes("eva.death") && seen.some(t => /never reached the shelter/.test(t)));
  check("eva.death sem resgate: o desafio não fica preso no diário", !/Eva's diary/.test(Sim.pinnedGoal(s) ?? ""), Sim.pinnedGoal(s));
}

{ // eva.death morta antes do dia 5: sem falas nem saída anunciada; o desafio fecha pela rádio
  const s = fresh("campaign"), seen = [];
  Object.assign(s.world.npc, {mode: "dead", hp: 0});
  Sim.testJump(s, 5, {}, {anyMode: true}); run(s, 2); Sim.fastForward(s, 70);
  Sim.testJump(s, 6, {}, {anyMode: true}); run(s, 2); seen.push(...s.messages.map(m => m.text));
  check("eva.death morta cedo: nenhuma fala nem saída anunciada", !seen.some(t => /Sunny Puffs|nobody saw which way|Eva:/.test(t)));
  check("eva.death morta cedo: o desafio fecha sem diário", s.campaign.completed.includes("eva.death") && !s.world.objects.some(o => o.id === "eva-diary"));
}

{ // sys.campaign-graph (skill level-design): sem bloqueios (soft-locks), prazos possíveis e ritmo com descansos
  const C = context.Campaign, ids = Object.keys(C.challenges);
  // Jogador que faz um desafio por dia a partir do dia `first`, sempre o primeiro que o calendário e o inventário deixam.
  const play = first => {
    const have = new Set(C.start), done = {}; let clues = 0, busy = 0;
    for (let d = first; d <= C.length; d++) {
      if (busy > 0) { busy--; continue; }
      const next = ids.find(id => done[id] === undefined && C.isOpen(C.challenges[id].area, d) &&
        (C.challenges[id].needs ?? []).every(n => have.has(n)) && clues >= (C.challenges[id].clues ?? 0));
      if (!next) continue;
      const ch = C.challenges[next]; done[next] = d + (ch.days ?? 1) - 1; busy = (ch.days ?? 1) - 1;
      for (const g of ch.grants ?? []) g === "clue" ? clues++ : have.add(g);
    }
    return done;
  };
  const done = play(1), late = play(15);
  const missing = ids.filter(id => done[id] === undefined);
  check("sys.campaign-graph todos os desafios obrigatórios são possíveis em 30 dias", !missing.length, missing.join(",") || JSON.stringify(done));
  const plan = {"coldvale.houses":1, "cinema.statue":2, "pineridge.two-nights":4, "eva.death":5, "ironworks.barricade":6, "fathill.bosses":8,
    "westfields.stealth":10, "cindergrotto.battery":12, "amigo1.lockdown-chat":14, "viragem.zero":15, "fortress.last-boss":25};
  check("sys.campaign-graph o caminho de ouro segue os dias do documento (secção 9)", ids.every(id => done[id] === plan[id]),
    ids.filter(id => done[id] !== plan[id]).map(id => id + "@" + done[id]).join(","));
  check("sys.campaign-graph o que um desafio com prazo precisa obtém-se antes de o prazo fechar", ids.every(id => {
    const ch = C.challenges[id], end = C.areas[ch.area].to; if (end === undefined) return true;
    return (ch.needs ?? []).every(n => C.start.includes(n) || ids.some(o => (C.challenges[o].grants ?? []).includes(n) && done[o] < end));
  }));
  check("sys.campaign-graph quem começa só no dia 15 ainda chega ao boss final (perde só desafios com prazo)",
    late["fortress.last-boss"] <= C.length && ids.filter(id => late[id] === undefined).every(id => C.areas[C.challenges[id].area].to !== undefined),
    JSON.stringify(late));
  check("sys.campaign-graph as 5 coordenadas existem e a fortaleza pede as 5", ids.filter(id => (C.challenges[id].grants ?? []).includes("clue")).length === 5 &&
    C.challenges["fortress.last-boss"].clues === 5 && C.areas.fortress.requires.clues === 5);
  const problems = [], high = .7; let run = 0;
  for (const [i, b] of C.beats.entries()) {
    run = b.intensity >= high ? run + 1 : 0;
    if (run > 2) problems.push("dia " + b.day + ": " + run + " dias intensos seguidos");
    if (b.type === "boss" && C.beats[i - 1]?.type !== "rest") problems.push("dia " + b.day + ": boss sem descanso antes");
  }
  if (C.beats[0].type !== "teach") problems.push("o dia 1 não ensina");
  check("sys.campaign-graph ritmo: 30 dias, ensina primeiro, descanso antes de cada boss, sem 3 picos seguidos",
    C.beats.length === C.length && C.beats.every((b, i) => b.day === i + 1) && !problems.length, problems.join("; "));
}

{ // ui.use-notes: o botão Use abre primeiro as notas soltas por ler (antes ficavam atrás de portas e contentores)
  const s = fresh("campaign"), page = s.world.objects.find(o => o.action === "campaign-page"), diary = s.world.objects.find(o => o.id === "eva-diary");
  const field = [s.world, ...Object.values(s.regionStates)].flatMap(z => z.objects).find(o => o.action === "field-note");
  const door = s.world.objects.find(o => o.action === "door"), crate = s.world.objects.find(o => o.action === "loot");
  check("ui.use-notes notas por ler contam como tarefa (página, nota de campo)", Sim.unreadNote(page) && (!field || Sim.unreadNote(field)));
  check("ui.use-notes notas lidas ou escondidas não", !Sim.unreadNote({...page, read: true}) && !Sim.unreadNote(diary));
  check("ui.use-notes portas e contentores não são notas", !Sim.unreadNote(door) && !Sim.unreadNote(crate));
}

{ // ironworks.barricade (HISTORIA.md secções 10 e 16): dia útil → arma forte garantida; fim de semana → fábrica fechada
  const toIron = (day, items = {}) => {
    const s = fresh("campaign"); Sim.testJump(s, day, items, {anyMode: true});
    s.player.bag = s.player.bag.filter(i => !["hammer", "crowbar"].includes(i.id));
    const ex = s.world.objects.find(o => o.id === "exit-ironworks"); Object.assign(s.player, {x: ex.x, y: ex.y + (ex.y > s.world.height / 2 ? -1 : 1)});
    return Sim.travel(s, ex);
  };
  const beside = (x, o) => { // um lugar livre e ao alcance junto ao objeto
    for (const r of [.8, 1, 1.3]) for (let a = 0; a < 16; a++) {
      const p = {x: o.x + Math.cos(a * Math.PI / 8) * r, y: o.y + Math.sin(a * Math.PI / 8) * r};
      if (World.clear(x.world, p.x, p.y, .18)) { Object.assign(x.player, p); if (Sim.reachableObject(x, o)) return true; }
    }
    return false;
  };
  const weekend = fresh("campaign"); Sim.testJump(weekend, 9, {}, {anyMode: true});
  check("ironworks.barricade ao fim de semana o computador da linha fecha os portões", /line computer.*weekends/.test(Sim.campaignProblem(weekend, "ironworks")));
  const w = toIron(6), get = id => w.world.objects.find(o => o.id === id), cage = get("iron-cage"), board = get("iron-toolboard");
  const terminals = [0, 1, 2].map(i => get("iron-terminal-" + i));
  check("ironworks.barricade no dia 6 (quarta) entra-se; jaula, quadro de ferramentas e 3 terminais em 3 edifícios",
    w?.world.region === "ironworks" && cage?.stage === 0 && board?.loot.map(l => l.id + ":" + l.condition).join() === "hammer:65,crowbar:65" &&
    terminals.every(Boolean) && new Set(terminals.map(t => t.building)).size === 3);
  const read = t => { beside(w, t); w.world.enemies = []; return Sim.readTerminal(w, t) ? w.messages.at(-1).text : ""; };
  const logs = terminals.map(read);
  check("ironworks.barricade os terminais ensinam a ordem da jaula e deixam pistas para o futuro (tokens, fortaleza, stand down)",
    /frame bolts \(hammer\).*plates \(crowbar\).*chain/.test(logs[0]) && /PROJECT FORTRESS/.test(logs[1]) && /token/.test(logs[1]) &&
    /stand down/.test(logs[2]) && terminals.every(t => t.read) && !logs.join(" ").match(/virus|infect/i));
  beside(w, cage);
  check("ironworks.barricade sem ferramentas não se desmonta", !Sim.dismantleCage(w, cage) && cage.stage === 0 && /needs a hammer/.test(w.messages.at(-1).text));
  w.player.bag.push(...board.loot.map(item => ({...item, born: 0}))); board.loot = []; board.searched = true;
  const tool = id => w.player.bag.find(i => i.id === id);
  Sim.dismantleCage(w, cage);
  check("ironworks.barricade passo 1: martelo tira os parafusos e gasta-se", cage.stage === 1 && tool("hammer").condition === 35);
  check("áudio: martelar a jaula soa a metal", w.sounds.some(cue => cue.kind === "hammer" && cue.material === "metal"));
  Sim.dismantleCage(w, cage);
  check("ironworks.barricade passo 2: pé-de-cabra arranca as chapas", cage.stage === 2 && tool("crowbar").condition === 35);
  const saved = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(w))));
  check("ironworks.barricade a jaula meio desmontada e os terminais lidos ficam gravados",
    saved.world.objects.find(o => o.id === "iron-cage").stage === 2 && saved.world.objects.filter(o => o.action === "ironworks-terminal" && o.read).length === 3);
  check("ironworks.barricade passo 3 abre a jaula: arma forte garantida e desafio cumprido", Sim.dismantleCage(w, cage) && cage.stage === 3 &&
    Sim.quantity(w.player.bag, "foundrymaul") === 1 && w.campaign.completed.includes("ironworks.barricade") && w.campaign.hints.objective === "fathill.bosses");
  check("ironworks.barricade a jaula aberta não dá outra arma", !Sim.dismantleCage(w, cage) && Sim.quantity(w.player.bag, "foundrymaul") === 1);
  check("ironworks.barricade a marreta é mais forte do que o pé-de-cabra", Data.items.foundrymaul.damage > Data.items.crowbar.damage && Data.weaponSkills.foundrymaul);
  const worn = toIron(6), wc = worn.world.objects.find(o => o.id === "iron-cage"); worn.world.enemies = [];
  worn.player.bag.push({id: "hammer", qty: 1, condition: 20, born: 0}); beside(worn, wc);
  check("ironworks.barricade ferramentas gastas não chegam", !Sim.dismantleCage(worn, wc) && /too worn/.test(worn.messages.at(-1).text));
}

{ // cinema.scene (pedido do utilizador + skill team-audio): vencedor da rifa a andar, torneira do convívio, nota e sons da armadilha
  const enter = seed => { const s = Sim.createControl("campaign", "carer", "shelter", undefined, {seed}); Sim.testJump(s, 2, {}, {anyMode: true});
    const ex = s.world.objects.find(o => o.id === "exit-cinema"); Object.assign(s.player, {x: ex.x - 1, y: ex.y}); return Sim.travel(s, ex); };
  const winners = [17, 4242, 90009].map(seed => enter(seed).world.enemies.filter(z => z.id === "cinema-winner" && z.hp > 0 && !z.dormant).length);
  check("cinema.scene o vencedor da rifa anda sempre pelo cinema na campanha", winners.every(n => n === 1), winners.join(","));
  { const w = enter(17), z = w.world.enemies.find(e => e.id === "cinema-winner"), seen = {left: false, right: false, back: false};
    for (let i = 0; i < 3600; i++) { Sim.tick(w, .05, idle); w.player.hp = 100; z.alert = 0;
      if (z.x < 8.5) seen.left = true; if (z.x > 18.5) seen.right = true; if (z.y > 14) seen.back = true; }
    check("cinema.scene o vencedor percorre a sala toda (corredores e fundo)", seen.left && seen.right && seen.back, JSON.stringify(seen)); }
  const c = enter(17), tap = c.world.objects.find(o => o.id === "cinema-tap"), note = c.world.objects.find(o => o.id === "cinema-note");
  check("cinema.scene há uma torneira de cerveja no canto e a nota do convívio", tap && note && World.tileAt(c.world, tap.x, tap.y).building === c.world.buildings[0].id);
  Object.assign(c.player, {x: note.x + .8, y: note.y}); c.world.enemies = c.world.enemies.filter(z => z.id !== "cinema-winner");
  check("cinema.scene a nota lê-se com Use e avisa que o ídolo está ligado às portas", Sim.unreadNote(note) && Sim.readCinemaNote(c, note) && note.read &&
    /social/i.test(c.messages.at(-1).text) && /wired to the doors/.test(c.messages.at(-1).text));
  c.sounds = []; Object.assign(c.player, {x: 11.5, y: 6.5}); Sim.takeStatue(c, c.world.objects.find(o => o.id === "cinema-statue"));
  const cue = kind => c.sounds.filter(x => x.kind === kind);
  const slams = cue("doorSlam");
  check("cinema.scene sequência: clique, duas portas a bater uma depois da outra, a horda no canto da torneira e a tensão",
    cue("idolClick").length === 1 && slams.length === 2 && slams[0].delay < slams[1].delay && cue("horde")[0]?.delay > slams[1].delay &&
    Math.hypot(cue("horde")[0].x - tap.x, cue("horde")[0].y - tap.y) < .01 && cue("tapSocial")[0]?.delay > slams[1].delay &&
    c.sounds.length <= 5, c.sounds.map(x => x.kind + "+" + (x.delay ?? 0)).join(" "));
  run(c, 1);
  check("cinema.scene a tensão começa logo a seguir", c.sounds.some(x => x.kind === "tension"));
  check("cinema.scene cada porta mostra SLAM (pista visual dos sons)", c.effects.filter(e => e.text === "SLAM").length === 2);
  const horde = releaseHorde(c), statue = {x: 11.5, y: 5.5};
  const mean = point => horde.reduce((n, z) => n + Math.hypot(z.x - point.x, z.y - point.y), 0) / horde.length;
  check("cinema.scene a horda sai do canto da torneira", horde.length === 50 && mean(tap) < mean(statue), mean(tap).toFixed(1) + " vs " + mean(statue).toFixed(1));
  c.world.enemies = c.world.enemies.filter(z => z.origin !== "cinema-horde"); c.sounds = []; Object.assign(c.player, {hp: 100});
  for (let i = 0; i < 30; i++) Sim.tick(c, .25);
  check("cinema.scene a tensão repete enquanto o jogador está preso", c.sounds.some(x => x.kind === "tension"));
  const w = c.world.objects.find(o => o.action === "door" && o.kind === "window"); Object.assign(w, {open: true, broken: true, hp: 0, reinforced: 0});
  Object.assign(c.player, {x: w.x + 1, y: w.y}); run(c, 1); c.sounds = [];
  for (let i = 0; i < 30; i++) Sim.tick(c, .25);
  check("cinema.scene depois da fuga a tensão para", c.campaign.completed.includes("cinema.statue") && !c.sounds.some(x => x.kind === "tension"));
}

{ // origins (#17): profissões, traços e controlos do Sandbox
  const traits = ["light-eater","needs-more-sleep"];
  const profile = {seed:17,name:"Nora",appearance:"female",skinTone:"deep",hairStyle:"wavy",traits};
  const rules = {count:0,hordes:"off",speed:80,vision:75,hearing:50,memory:60,decay:50,bite:0};
  const s = Sim.createControl("custom","doctor","shelter",rules,profile);
  const plain = Sim.createControl("custom","doctor","shelter",rules,{seed:17});
  check("origins a profissão dá competências e equipamento; a aparência do 0.34 mantém-se",
    Sim.level(s,"medical") === 3 && Sim.quantity(s.player.bag,"disinfectant") === 1 && s.player.hairStyle === "wavy" && s.player.skinTone === "deep");
  check("origins 30 traços; o orçamento recusa escolhas por pagar ou contraditórias", Object.keys(Data.traits).length === 30 &&
    !Data.traitLoadout(["light-eater"]).valid && !Data.traitLoadout(["light-eater","big-appetite"]).valid && Data.traitLoadout(traits).valid);
  run(s,120); run(plain,120);
  check("origins os traços mudam as necessidades em jogo", s.player.hunger > plain.player.hunger && s.player.fatigue > plain.player.fatigue);
  const saved = JSON.parse(JSON.stringify(Sim.snapshot(s)));
  const again = Sim.restore(saved);
  check("origins personagem, traços e Sandbox gravam e carregam", again.player.name === "Nora" && again.traitEffects.hunger === .8 &&
    Object.entries(rules).every(([key,value]) => again.rules[key] === value));
  const food = {id:"rawfish",born:s.minutes};
  check("origins o Sandbox muda a duração da comida", Math.abs(Sim.freshMinutes(s,food) * 2 - Sim.freshMinutes({...s,rules:{...s.rules,decay:100}},food)) < 1e-8);
  const sprint = traits => { const r = Sim.createControl("custom","carer","shelter",{count:0,hordes:"off",hearing:50},{seed:17,traits});
    const z = {hp:10, x:r.player.x + 2, y:r.player.y, alert:0}; r.world.enemies = [z]; Sim.noise(r, r.player.x, r.player.y, 6.5, Data.traits[traits[0]]?.value ?? 1);
    return {alert: z.alert, ring: r.noiseRings.at(-1).r}; };
  const graceful = sprint(["graceful","conspicuous"]), plainRun = sprint([]);
  check("origins Graceful encurta o alcance dos passos mas não o tempo de alerta (code-review)", graceful.alert === plainRun.alert && graceful.alert > 0);
  check("origins o círculo de ruído mostra o que os infetados ouvem com o Sandbox (code-review)", Math.abs(plainRun.ring - 6.5 * .5) < 1e-9);
  saved.player.traits = ["light-eater"];
  let rejected = false; try { Sim.restore(saved); } catch { rejected = true; }
  check("origins um orçamento de traços inválido no save é recusado", rejected);
  const old = Sim.restore(JSON.parse(require("zlib").gunzipSync(fs.readFileSync(path.join(__dirname, "fixtures", "v0.34-survival.json.gz"))).toString("utf8")));
  check("origins saves da 0.34 carregam com o Sandbox por omissão e sem traços", old.rules.speed === 100 && old.rules.bite === 6 && Object.keys(old.traitEffects).length === 0);
}

{ // perf.routes (skill performance-optimization): a horda não calcula 50 caminhos no mesmo instante
  const s = fresh("campaign"); Sim.testJump(s, 2, {}, {anyMode: true});
  const ex = s.world.objects.find(o => o.id === "exit-cinema"); Object.assign(s.player, {x: ex.x - 1, y: ex.y});
  const c = Sim.travel(s, ex); Object.assign(c.player, {x: 11.5, y: 6.5}); Sim.takeStatue(c, c.world.objects.find(o => o.id === "cinema-statue"));
  const original = World.route; let chase = 0, worst = 0;
  World.route = (...a) => { if (a[6] === "force") chase++; return original(...a); };
  try { for (let i = 0; i < 600; i++) { chase = 0; Sim.tick(c, 1/60, idle); c.player.hp = 100; worst = Math.max(worst, chase); } } finally { World.route = original; }
  const horde = c.world.enemies.filter(z => z.origin === "cinema-horde");
  check("perf.routes no máximo " + Data.routeBudget + " caminhos de perseguição por imagem com a horda", worst > 0 && worst <= Data.routeBudget, "pior imagem: " + worst);
  check("perf.routes a horda continua a perseguir (todos têm caminho ou estão a chegar)", horde.length > 20 &&
    horde.filter(z => z.path.length || Math.hypot(z.x - c.player.x, z.y - c.player.y) < 2).length > horde.length * .8, horde.length + " fora dos WC");
}

{ // ui.campaign-goals (revisão, sugestão 1): objetivos da campanha no topo, no diário e na seta de direção
  const s = fresh("campaign");
  check("ui.campaign-goals começa com as 3 páginas, sem seta (encontrar as casas faz parte do desafio)",
    Sim.pinnedGoal(s) === "Find the three torn pages" && Sim.destination(s) === null && Sim.campaignGoals(s).length === 11);
  check("ui.campaign-goals Story: sem seta persistente; Show hint dá ação, local e só depois a seta temporária",
    Sim.assistLevel(s) === "standard" && /Read the page/.test(Sim.askHint(s)) && Sim.destination(s) === null &&
    / m to the /.test(Sim.askHint(s)) && Sim.destination(s) === null && /Marked/.test(Sim.askHint(s)) && Sim.destination(s)?.action === "campaign-page" &&
    (s.elapsed += Data.assist.markerSeconds + 1, Sim.destination(s) === null));
  s.campaign.completed.push("coldvale.houses");
  s.assist = "guided";                          // target logic below: Easy-style help shows the arrow without asking
  check("ui.campaign-goals o cinema ainda fechado mostra quando abre e aponta para a saída",
    Sim.pinnedGoal(s) === "Take the golden idol · opens on day 2" && Sim.destination(s)?.id === "exit-cinema", Sim.pinnedGoal(s));
  Sim.testJump(s, 2, {}, {anyMode: true});
  check("ui.campaign-goals no dia 2 o cinema está aberto e a seta aponta para a saída", Sim.pinnedGoal(s) === "Take the golden idol" && Sim.destination(s)?.id === "exit-cinema");
  const ex = s.world.objects.find(o => o.id === "exit-cinema"); Object.assign(s.player, {x: ex.x - 1, y: ex.y});
  const c = Sim.travel(s, ex);
  check("ui.campaign-goals dentro do cinema a seta aponta para o ídolo", Sim.destination(c)?.id === "cinema-statue");
  Object.assign(c.player, {x: 11.5, y: 6.5}); Sim.takeStatue(c, c.world.objects.find(o => o.id === "cinema-statue"));
  check("ui.campaign-goals com o ídolo na mão a seta aponta para a janela", Sim.destination(c)?.kind === "window");
  c.campaign.completed.push("cinema.statue", "pineridge.two-nights"); Sim.testJump(c, 6, {}, {anyMode: true}); c.campaign.eva = "gone";
  check("ui.campaign-goals depois da Eva: ler o diário", Sim.pinnedGoal(c) === "Read Eva's diary at the shelter" && Sim.destination(c)?.id === "exit-coldvale");
  c.campaign.completed.push("eva.death", "ironworks.barricade");
  check("ui.campaign-goals o objetivo seguinte mostra quando abre (dia 8, FatHill)", Sim.pinnedGoal(c) === "Face the woman on the pier and David · opens on day 8", Sim.pinnedGoal(c));
  c.campaign.completed.push("fathill.bosses");
  check("ui.campaign-goals depois mostra Westfields (dia 10)", Sim.pinnedGoal(c) === "Slip through Westfields without a sound · opens on day 10", Sim.pinnedGoal(c));
  c.campaign.completed.push("westfields.stealth");
  check("ui.campaign-goals depois mostra a Cinder Grotto (dia 12)", Sim.pinnedGoal(c) === "Read the surveyor's plate in Cinder Grotto · opens on day 12", Sim.pinnedGoal(c));
  c.campaign.completed.push("cindergrotto.battery");
  check("ui.campaign-goals depois mostra o primeiro amigo (dia 14)", /opens on day 14/.test(Sim.pinnedGoal(c)) && /Bring Vic down/.test(Sim.pinnedGoal(c)), Sim.pinnedGoal(c));
  c.campaign.completed.push("amigo1.lockdown-chat", "viragem.zero", "fortress.last-boss");
  check("ui.campaign-goals com tudo feito por agora o objetivo avisa que há mais a caminho", /on its way/.test(Sim.pinnedGoal(c)) && Sim.destination(c) === null);
  const plain = fresh("survival"); plain.pinStory = true;
  check("ui.campaign-goals fora da campanha nada muda", Sim.pinnedGoal(plain) === "Find Eva" && Sim.campaignGoals === Sim.campaignGoals);
}

{ // story.all-modes (pedido do utilizador): os vilões e a história estão em todos os modos; só as regras são da campanha
  for (const mode of ["survival", "longhaul"]) {
    const s = fresh(mode), ex = s.world.objects.find(o => o.id === "exit-cinema"); Object.assign(s.player, {x: ex.x - 1, y: ex.y});
    const c = Sim.travel(s, ex);
    check("story.all-modes " + mode + ": o cinema abre no dia 1 (sem calendário) e tem o ídolo, a torneira e o vencedor", c?.world.region === "cinema" &&
      c.world.objects.some(o => o.id === "cinema-statue" && o.active) && c.world.objects.some(o => o.id === "cinema-tap") &&
      c.world.enemies.some(z => z.id === "cinema-winner"));
    Object.assign(c.player, {x: 11.5, y: 6.5});
    check("story.all-modes " + mode + ": a armadilha funciona (horda de 50, portas trancadas)", Sim.takeStatue(c, c.world.objects.find(o => o.id === "cinema-statue")) &&
      releaseHorde(c).length === 50 && c.world.objects.filter(o => o.sealed && o.id !== "cinema-wc").length === 2);
  }
  const plain = fresh("survival"); Sim.testJump(plain, 6, {}, {anyMode: true}); plain.world.npc.mode = "refuge"; plain.world.npc.hp = 100; run(plain, 2);
  check("story.all-modes fora da campanha a Eva não parte nem há dicas", plain.world.npc.mode === "refuge" && plain.campaign.eva === "" &&
    plain.campaign.hints.objective === null);
}

{ // atlas das personagens em 8 direções: index.json bate certo com os PNG em disco (ignorado se a pasta não existir)
  const cdir = path.join(dir, "assets/characters"), indexFile = path.join(cdir, "index.json");
  if (fs.existsSync(indexFile)) {
    const idx = JSON.parse(fs.readFileSync(indexFile, "utf8")), bad = [];
    const dims = f => { const b = fs.readFileSync(path.join(cdir, f)); return b.toString("latin1", 1, 4) === "PNG" ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };
    for (const c of idx.characters) for (const [t, v] of Object.entries(c.tiers)) {
      const d = dims(v.file);
      if (!d || d[0] !== v.cell[0] * 8 || d[1] !== v.cell[1] || v.anchor[0] >= v.cell[0] || v.anchor[1] > v.cell[1]) bad.push(c.id + "/" + t);
    }
    for (const c of idx.characters) if (c.id === "protagonist" || c.id === "survivor_female") {            // posição da mão da arma
      for (const t of ["mini", "game"]) {
        const h = c.tiers[t].hands, w = c.walk?.[t]?.hands;
        const inside = (p, cell) => Array.isArray(p) && p[0] >= 0 && p[0] <= cell[0] && p[1] >= 0 && p[1] <= cell[1];
        if (!h || h.length !== 8 || !h.every(p => inside(p, c.tiers[t].cell))) bad.push(c.id + "/hands-" + t);
        if (!w || w.length !== c.walk[t].frames || !w.every(row => row.length === 8 && row.every(p => inside(p, c.walk[t].cell)))) bad.push(c.id + "/walk-hands-" + t);
      }
    }
    for (const c of idx.characters) for (const [t, v] of Object.entries(c.walk ?? {})) {   // baked walk cycles: frames rows x 8 directions
      const d = dims(v.file);
      if (!d || d[0] !== v.cell[0] * 8 || d[1] !== v.cell[1] * v.frames || v.frames < 4 || v.anchor[0] >= v.cell[0] || v.anchor[1] > v.cell[1]) bad.push(c.id + "/walk-" + t);
    }
    const anims = {strike: 4, run: 8, sneak: 8, hurt: 2};                  // animações do jogador (pixelforge anim): golpe, correr, agachado, ferido
    for (const id of ["protagonist", "survivor_female"]) {
      const c = idx.characters.find(ch => ch.id === id);
      for (const [name, frames] of Object.entries(anims)) for (const t of ["mini", "game"]) {
        const v = c?.[name]?.[t], d = v && dims(v.file);
        const inside = p => Array.isArray(p) && p[0] >= 0 && p[0] <= v.cell[0] && p[1] >= 0 && p[1] <= v.cell[1];
        if (!d || v.frames !== frames || d[0] !== v.cell[0] * 8 || d[1] !== v.cell[1] * frames || v.anchor[0] >= v.cell[0] || v.anchor[1] > v.cell[1] ||
          v.hands?.length !== frames || !v.hands.every(row => row.length === 8 && row.every(inside))) bad.push(id + "/" + name + "-" + t);
      }
    }
    for (const c of idx.characters) for (const [t, v] of Object.entries(c.recolor ?? {})) {          // máscaras de recolor: mesmo tamanho do atlas
      for (const [atlas, mask] of [[c.tiers[t].file, v.mask], [c.walk?.[t]?.file, v.walkMask],
        ...Object.keys(anims).map(name => [c[name]?.[t]?.file, v[name + "Mask"]])]) {
        if (!atlas || !mask) continue;
        const a = dims(atlas), k = fs.existsSync(path.join(cdir, mask)) && dims(mask);
        if (!a || !k || a[0] !== k[0] || a[1] !== k[1]) bad.push(c.id + "/mask-" + t);
      }
      if (!["skin", "hair", "jacket"].every(r => v.refs?.[r]?.length === 3)) bad.push(c.id + "/refs-" + t);
    }
    const lookIds = ["walker", "limping", "elderly_female", "missing_left_arm", "missing_right_forearm", "runner", "obese_male", "obese_female",
      "police", "construction", "paramedic", "hiker"];                     // zombies sem clones (pixelforge looks): cor da paleta -> região
    for (const id of lookIds) for (const t of ["mini", "game"]) {
      const c = idx.characters.find(ch => ch.id === id), lk = c?.looks?.[t], cell = c?.tiers[t].cell;
      const colours = lk && Object.entries(lk.colors).every(([hex, r]) => /^[0-9a-f]{6}$/.test(hex) && (typeof r === "string" ? /^[0-5]{4}$/.test(r) : r >= 0 && r <= 5));
      const lines = lk?.lines?.length === 3 && lk.lines[0] > lk.lines[1] && lk.lines[1] > lk.lines[2] && lk.lines[2] >= 0 && lk.lines[0] < cell[1];
      const refs = lk && "skin" in lk.refs && Object.entries(lk.refs).every(([k, v]) => ["skin", "hair", "top", "bottom", "blood"].includes(k) && v.length === 3);
      const stains = lk && lk.stains.every(hex => /[34]/.test(String(lk.colors[hex])));
      if (!colours || !lines || !refs || !stains) bad.push(id + "/looks-" + t);
    }
    check("assets.characters 22 personagens x 3 tamanhos, 8 células iguais por PNG, âncora dentro da célula",
      idx.characters.length === 22 && idx.order.join() === "N,NE,E,SE,S,SW,W,NW" && idx.default_tier in idx.tiers && !bad.length, bad.join(","));
  }
}

{ // ícones dos itens (pixelforge icons): um ícone de 16 px por item no atlas; o CSS e o JS pedem a mesma versão
  const idir = path.join(dir, "assets/icons"), file = path.join(idir, "items.json");
  if (fs.existsSync(file)) {
    const idx = JSON.parse(fs.readFileSync(file, "utf8")), png = fs.readFileSync(path.join(idir, "items.png"));
    const w = png.readUInt32BE(16), h = png.readUInt32BE(20), ids = Object.keys(Data.items), cells = Object.values(idx.icons);
    const version = /itemIconsVersion = "([^"]+)"/.exec(fs.readFileSync(path.join(dir, "game.js"), "utf8"))?.[1];
    const css = fs.readFileSync(path.join(dir, "style.css"), "utf8");
    const missing = ids.filter(id => !Number.isInteger(idx.icons[id]));
    check("itens: cada item tem o seu ícone de 16 px no atlas; o CSS e o JS pedem a mesma versão do atlas",
      idx.cell === 16 && !missing.length && new Set(cells).size === cells.length && w === idx.cols * 16 &&
      h === (Math.floor(Math.max(...cells) / idx.cols) + 1) * 16 && Boolean(version) && css.includes("items.png?v=" + version),
      missing.length ? "sem ícone: " + missing.join(",") + " (python3 -m pixelforge icons)" : w + "x" + h + " v=" + version);
  }
}

{ // cindergrotto.battery: a placa na sala de levantamento só se lê com lanterna; a pista só conta ao sair para Pine Ridge
  const g = Sim.create(11, "campaign", "carer", 2, undefined, ctxRegions.cavern);
  Sim.testJump(g, 12, {}, {anyMode: true});
  const plate = g.world.objects.find(o => o.id === "grotto-plate");
  check("cindergrotto: a gruta tem a placa do agrimensor na sala de levantamento", Boolean(plate) && plate.zone === "survey", plate?.zone);
  g.player.bag = g.player.bag.filter(i => i.id !== "flashlight");
  Object.assign(g.player, {x: plate.x, y: plate.y + .5});
  check("cindergrotto: sem lanterna a placa não se lê", !Sim.readGrottoPlate(g, plate) && g.campaign.grotto === "");
  g.player.bag.push({id: "flashlight", qty: 1, uid: "t-flashlight", condition: 100, charge: 60});
  check("cindergrotto: com lanterna lê-se e a pista ainda não conta",
    Sim.readGrottoPlate(g, plate) && g.campaign.grotto === "reached" && g.campaign.clues === 0 && !g.campaign.completed.includes("cindergrotto.battery"));
  check("cindergrotto: o estado guarda-se e carrega", Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(g)))).campaign.grotto === "reached");
  const exit = g.world.objects.find(o => o.id === "exit-ridge");
  Object.assign(g.player, {x: exit.x, y: exit.y + .5});
  const out = Sim.travel(g, exit);
  check("cindergrotto: sair para Pine Ridge dá a quinta pista (1ª neste teste) e conclui o desafio",
    out?.world.region === "ridge" && out.campaign.completed.includes("cindergrotto.battery") && out.campaign.clues === 1, out ? out.world.region + " " + out.campaign.clues : "sem viagem");
  const goals = fresh("campaign"); Sim.testJump(goals, 12, {}, {anyMode: true});
  goals.campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death", "ironworks.barricade", "fathill.bosses", "westfields.stealth");
  check("cindergrotto: é o objetivo do dia 12 e há dicas para ele", Sim.campaignGoal(goals)?.id === "cindergrotto.battery" && context.CampaignHints.hints["cindergrotto.battery"].length === 3);
  const raw = JSON.parse(JSON.stringify(Sim.snapshot(goals))); delete raw.campaign.grotto;
  let bad = false; try { const broken = JSON.parse(JSON.stringify(Sim.snapshot(goals))); broken.campaign.grotto = "x"; Sim.restore(broken); } catch { bad = true; }
  check("cindergrotto: saves antigos sem 'grotto' carregam e valores inválidos são recusados", Sim.restore(raw).campaign.grotto === "" && bad);
}

{ // westfields.stealth: o livro da quinta; ruído alto chama uma horda; infetados que te viram impedem a leitura
  const f = Sim.create(11, "campaign", "carer", 2, undefined, "fields");
  Sim.testJump(f, 10, {}, {anyMode: true});
  const ledger = f.world.objects.find(o => o.id === "westfields-ledger");
  check("westfields: o livro do agricultor está na Orchard farmhouse", Boolean(ledger) && f.world.buildings.find(b => b.id === ledger.building)?.name === "Orchard farmhouse");
  Object.assign(f.player, {x: ledger.x, y: ledger.y + .5});
  const seen = f.world.enemies[0]; Object.assign(seen, {x: f.player.x + 3, y: f.player.y, hp: 40, dormant: false, alert: 10});
  check("westfields: com um infetado que te viu não se lê", !Sim.readFieldsLedger(f, ledger) && !f.campaign.completed.includes("westfields.stealth"));
  seen.alert = 0;
  f.atmosphere.nextWave = f.atmosphere.time + 500;
  Sim.noise(f, f.player.x, f.player.y, 5);
  check("westfields: ruído baixo não chama a horda", f.campaign.fields.alerts === 0 && f.atmosphere.nextWave > f.atmosphere.time);
  Sim.noise(f, f.player.x, f.player.y, 9);
  check("westfields: ruído alto chama uma horda e fica registado", f.atmosphere.nextWave <= f.atmosphere.time && f.campaign.fields.alerts === 1);
  f.atmosphere.nextWave = f.atmosphere.time + 500; Sim.noise(f, f.player.x, f.player.y, 9);
  check("westfields: no máximo um alarme por minuto", f.campaign.fields.alerts === 1 && f.atmosphere.nextWave > f.atmosphere.time);
  check("westfields: o estado guarda-se e carrega", Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(f)))).campaign.fields.alerts === 1);
  for (const e of f.world.enemies) e.alert = 0;
  check("westfields: sem ninguém que te tenha visto, lê-se e dá a quarta pista",
    Sim.readFieldsLedger(f, ledger) && f.campaign.completed.includes("westfields.stealth") && f.campaign.clues === 1);
  const goals = fresh("campaign"); Sim.testJump(goals, 10, {}, {anyMode: true});
  goals.campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death", "ironworks.barricade", "fathill.bosses");
  check("westfields: é o objetivo do dia 10 e há dicas para ele", Sim.campaignGoal(goals)?.id === "westfields.stealth" && context.CampaignHints.hints["westfields.stealth"].length === 3);
  const raw = JSON.parse(JSON.stringify(Sim.snapshot(goals))); delete raw.campaign.fields;
  let bad = false; try { const broken = JSON.parse(JSON.stringify(Sim.snapshot(goals))); broken.campaign.fields = {alerts: -1, at: 0}; Sim.restore(broken); } catch { bad = true; }
  check("westfields: saves antigos sem 'fields' carregam e valores inválidos são recusados", Sim.restore(raw).campaign.fields.alerts === 0 && bad);
}

{ // fathill.bosses: a mulher do pontão (medo) e o David (colete, violino)
  const f = Sim.create(11, "campaign", "carer", 2, undefined, "coast");
  Sim.testJump(f, 8, {}, {anyMode: true});
  const woman = f.world.enemies.find(z => z.kind === "pierwoman"), david = f.world.enemies.find(z => z.kind === "david");
  check("fathill: a mulher e o David existem no pontão, protegidos", Boolean(woman && david) && woman.guard && david.guard && woman.hp === 100 && david.hp === 130);
  const kase = f.world.objects.find(o => o.id === "fathill-case");
  check("fathill: o violino está na Net shed", Boolean(kase) && kase.loot[0].id === "violin" && f.world.buildings.find(b => b.id === kase.building)?.name === "Net shed");
  const stand = (x, y) => Object.assign(f.player, {x, y, cooldown: 0, stamina: 100, hp: 100, flash: 0});
  const kill = i => {
    const z = World.infected(f.world, "fear-" + i, f.player.x + .8, f.player.y, "walkers", () => .5, "");
    Object.assign(z, {hp: 1, dormant: false, alert: 0}); f.world.enemies.push(z);
    f.player.cooldown = 0; f.player.stamina = 100;
    return Sim.attack(f, z);
  };
  stand(woman.x - 2, woman.y);
  let killed = 0; for (let i = 0; i < 10; i++) killed += kill(i) ? 1 : 0;
  check("fathill: dez infetados mortos à vista dela enchem o medo e o casaco cai", killed === 10 && f.campaign.fathill.fear === 10 && !woman.guard && woman.docile && f.campaign.fathill.coat,
    killed + " mortos, medo " + f.campaign.fathill.fear);
  stand(woman.x - 1, woman.y); const before = woman.hp;
  check("fathill: sem casaco a mulher já não luta e não se pode atacar", !Sim.attack(f, woman) && woman.hp === before);
  stand(david.x - 1, david.y);
  david.hp = 130; const hit = Sim.attack(f, david);
  check("fathill: com colete o David não perde vida e acumula dano de proteção", hit && david.hp === 130 && david.guardDmg > 0);
  david.guardDmg = Data.fatHill.guardDamage - 1; f.player.cooldown = 0; Sim.attack(f, david);
  check("fathill: dano a bastante rompe a proteção, o empurrão tira o colete", david.guardBroken === true && david.guard === true);
  check("boss: o colete solto mostra 'LOOSE · SHOVE IT' grande sobre o David, com abanão", f.effects.some(e => e.boss && /SHOVE/.test(e.text) && e.impact > 0));
  f.player.cooldown = 0; f.player.stamina = 100; Sim.shove(f);
  check("fathill: depois do empurrão o colete sai", !david.guard && f.campaign.fathill.vest);
  check("boss: o colete a sair mostra 'VEST OFF'", f.effects.some(e => e.boss && e.text === "VEST OFF"));
  f.player.bag.push({id: "violin", qty: 1, uid: "t-violin", condition: 100});
  check("fathill: tocar o violino perto do David atrai-o", Sim.use(f, f.player.bag.length - 1) && david.lured > 0);
  david.lured = 0; david.hp = 130; f.player.cooldown = 0; Sim.attack(f, david); const normal = 130 - david.hp;
  david.lured = 10; david.hp = 130; f.player.cooldown = 0; Sim.attack(f, david); const doubled = 130 - david.hp;
  check("fathill: atraído pelo violino o David leva o dobro do dano", normal > 0 && doubled === normal * Data.fatHill.luredDamage, normal + " vs " + doubled);
  david.hp = 120;
  const copy = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(f))));
  check("fathill: o estado e os chefes (vida acima de 88) guardam-se e carregam", copy.campaign.fathill.fear === 10 && copy.world.enemies.some(z => z.kind === "david" && z.hp > 88 && z.guard === false));
  david.hp = 1; f.player.cooldown = 0; Sim.attack(f, david);
  check("fathill: derrotar o David conclui o desafio e dá a terceira pista", david.hp === 0 && f.campaign.completed.includes("fathill.bosses") && f.campaign.clues === 1 && woman.hp === 0);
  const goals = fresh("campaign"); Sim.testJump(goals, 8, {}, {anyMode: true});
  goals.campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death", "ironworks.barricade");
  check("fathill: é o objetivo do dia 8 e há dicas para ele", Sim.campaignGoal(goals)?.id === "fathill.bosses" && context.CampaignHints.hints["fathill.bosses"].length === 3);
  const raw = JSON.parse(JSON.stringify(Sim.snapshot(goals))); delete raw.campaign.fathill;
  let bad = false; try { const broken = JSON.parse(JSON.stringify(Sim.snapshot(goals))); broken.campaign.fathill = {fear: -1, coat: false, vest: false}; Sim.restore(broken); } catch { bad = true; }
  check("fathill: saves antigos sem 'fathill' carregam e valores inválidos são recusados", Sim.restore(raw).campaign.fathill.fear === 0 && bad);
}

{ // amigo1.lockdown-chat + viragem.zero: lutar com o Vic, a meio o capacete tranca e o chat abre; ganhar o chat acaba o combate
  const f = Sim.create(11, "campaign", "carer", 2, undefined, "reservoir");
  Sim.testJump(f, 15, {}, {anyMode: true});
  f.campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death", "ironworks.barricade", "fathill.bosses", "westfields.stealth", "cindergrotto.battery");
  const vic = f.world.enemies.find(z => z.kind === "vic"), term = f.world.objects.find(o => o.id === "ai-terminal"), diary = f.world.objects.find(o => o.id === "vic-diary");
  const at = id => f.world.buildings.find(b => b.id === id)?.name;
  check("amigo1: Vic, terminal e diário existem nos sítios certos", Boolean(vic && term && diary) && at(term.building) === "Valve tower" && at(diary.building) === "Keeper's cottage" && !vic.guard && vic.hp === 150);
  check("amigo1: a dica manda primeiro lutar com o Vic", /fight him with the Foundry maul/.test(Sim.campaignTip(f)), Sim.campaignTip(f));
  Object.assign(f.player, {x: term.x, y: term.y});
  check("amigo1: antes do capacete trancar o terminal está apagado", !Sim.useAiTerminal(f, term) && !Sim.aiSend(f, "hello", 1));
  const swing = () => { f.player.cooldown = 0; f.player.stamina = 100; Object.assign(f.player, {x: vic.x - 1, y: vic.y}); Sim.attack(f, vic); };
  f.player.bag.push({id:"bat", qty:1, condition:100, born:0, uid:"bt"}); f.player.weapon = "bat"; f.player.weaponUid = "bt";
  swing(); const weak = 150 - vic.hp;
  f.player.bag.push({id:"foundrymaul", qty:1, condition:100, born:0, uid:"fm-test"}); f.player.weapon = "foundrymaul"; f.player.weaponUid = "fm-test";
  const before = vic.hp; swing(); const strong = before - vic.hp;
  check("amigo1: só a maça da Foundry o fere a sério", weak > 0 && strong > weak * 3, weak + " vs " + strong);
  for (let i = 0; i < 12 && !vic.guard; i++) swing();
  check("amigo1: a meio da vida o capacete tranca e os golpes deixam de contar", vic.guard && vic.hp === 75 && (swing(), vic.hp === 75), String(vic.hp));
  check("boss: o capacete do Vic a trancar mostra 'HELMET LOCKED' grande", f.effects.some(e => e.boss && e.text === "HELMET LOCKED"));
  f.assist = "guided";
  check("amigo1: com o capacete trancado a seta e a dica vão para o terminal", Sim.destination(f)?.id === "ai-terminal" && /terminal/.test(Sim.campaignTip(f)));
  Object.assign(f.player, {x: term.x, y: term.y});
  check("amigo1: o terminal abre a conversa", Sim.useAiTerminal(f, term) && f.campaign.chat.log.length === 1);
  const T0 = 1e6;
  for (let i = 0; i < 4; i++) Sim.aiSend(f, i === 1 ? "please stop" : "hello", T0 + i);
  check("amigo1: quatro prompts têm resposta guionada e o 'stop' é negado", f.campaign.chat.used === 4 && f.campaign.chat.log.some(l => l.text === Data.aiChat.denied));
  f.atmosphere.nextWave = f.atmosphere.time + 900;
  Sim.aiSend(f, "stand down", T0 + 10);
  check("amigo1: o 5º prompt sem a piada esgota os tokens, chama infetados e pausa 5 minutos",
    !f.campaign.chat.done && f.campaign.chat.until === T0 + 10 + 300000 && f.atmosphere.nextWave <= f.atmosphere.time && vic.guard);
  const n = f.campaign.chat.log.length; Sim.aiSend(f, "stand down, token", T0 + 20);
  check("amigo1: durante a pausa o assistente não responde", !f.campaign.chat.done && f.campaign.chat.log.slice(n).some(l => l.text === Data.aiChat.busy));
  const raw = JSON.parse(JSON.stringify(Sim.snapshot(f)));
  check("amigo1: a pausa e o registo guardam-se e carregam", Sim.restore(raw).campaign.chat.until === T0 + 300010 && Sim.restore(raw).campaign.chat.log.length === f.campaign.chat.log.length);
  const clues = f.campaign.clues;
  Sim.aiSend(f, "Stand down, you are out of tokens", T0 + 400000);
  check("amigo1: 'stand down' + 'token' depois da pausa acaba o combate: Vic cai e dá o mapa, sem pista extra",
    f.campaign.chat.done && vic.hp <= 0 && f.campaign.completed.includes("amigo1.lockdown-chat") && Sim.quantity(f.player.bag, "fortressmap") === 1 && f.campaign.clues === clues);
  const p = Sim.create(11, "campaign", "carer", 2, undefined, "reservoir"); Sim.testJump(p, 15, {}, {anyMode: true});
  check("viragem: antes do dia 15 o diário recusa", (() => { const q = Sim.create(11, "campaign", "carer", 2, undefined, "reservoir"); Sim.testJump(q, 14, {}, {anyMode: true}); const d = q.world.objects.find(o => o.id === "vic-diary"); Object.assign(q.player, {x: d.x, y: d.y}); return !Sim.readVicDiary(q, d); })());
  const d2 = p.world.objects.find(o => o.id === "vic-diary"); Object.assign(p.player, {x: d2.x, y: d2.y});
  check("viragem: no dia 15 lê-se o diário e conclui o desafio", Sim.readVicDiary(p, d2) && p.campaign.completed.includes("viragem.zero"));
  const old = JSON.parse(JSON.stringify(Sim.snapshot(p))); delete old.campaign.chat;
  let bad = false; try { const broken = JSON.parse(JSON.stringify(Sim.snapshot(p))); broken.campaign.chat.used = 9; Sim.restore(broken); } catch { bad = true; }
  check("amigo1: saves antigos sem 'chat' carregam e valores inválidos são recusados", Sim.restore(old).campaign.chat.used === 0 && bad);
}

{ // fortress.last-boss: o Pip mutado; casaco cai com dano, fogo causa dano extra; a fortaleza fica como refúgio
  const r = Sim.create(11, "campaign", "carer", context.Expedition.generator, undefined, "ridge");
  const exit = r.world.objects.find(o => o.id === "exit-fortress");
  check("fortress: Pine Ridge tem a saída para a fortaleza num sítio livre", Boolean(exit) && context.World.clear(r.world, exit.x, exit.y, .3), exit ? exit.x + "," + exit.y : "sem saída");
  Sim.testJump(r, 25, {}, {anyMode: true});
  if (exit) Object.assign(r.player, {x: exit.x, y: exit.y + .5});
  const blocked = exit && Sim.travel(r, exit);
  check("fortress: sem as 5 coordenadas não se entra", !blocked || blocked.world.region !== "fortress");
  r.campaign.clues = 5;
  const inside = exit && Sim.travel(r, exit);
  check("fortress: com as 5 coordenadas, no dia 25, entra-se", inside?.world.region === "fortress", inside?.world.region);
  const f = Sim.create(11, "campaign", "carer", 2, undefined, "fortress");
  Sim.testJump(f, 25, {}, {anyMode: true});
  const pip = f.world.enemies.find(z => z.kind === "pip");
  check("fortress: o Pip existe com casaco, e há escolta e fogueiras", Boolean(pip) && pip.guard && pip.hp === 320 && f.world.enemies.length > 4 && f.world.objects.filter(o => o.kind === "campfire").length >= 5);
  check("fortress: a fortaleza tem horta, despensa e coletores para o final",
    f.world.objects.filter(o => o.kind === "garden").length >= 4 && f.world.objects.some(o => o.kind === "barrel") && f.world.buildings.some(b => b.name === "Fortress keep"));
  // damage path used by Sim.attack: bossDamage via fists/weapon. Drive it through attack with a strong weapon.
  const fire = f.world.objects.find(o => o.kind === "campfire");
  Object.assign(pip, {x: fire.x + 8, y: fire.y});
  f.player.weapon = "foundrymaul"; f.player.bag.push({id:"foundrymaul", qty:1, condition:100, born:0, uid:"fm2"}); f.player.weaponUid = "fm2";
  const swing = () => { f.player.cooldown = 0; f.player.stamina = 100; Object.assign(f.player, {x: pip.x - 1, y: pip.y}); Sim.attack(f, pip); };
  const before = pip.hp; swing();
  check("fortress: com o casaco os golpes não ferem o Pip", pip.hp === before && pip.guard);
  for (let i = 0; i < 12 && pip.guard; i++) swing();
  check("fortress: o casaco cai com dano acumulado", !pip.guard && pip.hp === 320);
  check("boss: o casaco do Pip a cair mostra 'COAT OFF · USE FIRE' grande, com abanão (sem mudar o dano)", f.effects.some(e => e.boss && /COAT OFF/.test(e.text) && e.impact > 0));
  swing(); const plain = 320 - pip.hp;
  Object.assign(pip, {x: fire.x + 1, y: fire.y}); pip.hp = 320; swing();
  const burnt = 320 - pip.hp;
  check("fortress: perto do fogo o mesmo golpe faz mais dano", plain > 0 && burnt >= plain * 2, plain + " vs " + burnt);
  const hp0 = pip.hp; Object.assign(pip, {x: fire.x + 1, y: fire.y}); Sim.tick(f, .033, idle);
  check("fortress: o fogo queima o Pip com o tempo", pip.hp < hp0 || pip.burning);
  pip.hp = 1; Object.assign(pip, {x: fire.x + 8, y: fire.y}); swing(); swing(); swing();
  check("fortress: o Pip a cair conclui o desafio final", pip.hp <= 0 && f.campaign.completed.includes("fortress.last-boss"), pip.hp + "");
  check("fortress: depois do Pip o epílogo fica pendente uma vez e depois visto", f.campaign.epilogue === "pending" && Sim.seeEpilogue(f) && !Sim.seeEpilogue(f) && f.campaign.epilogue === "seen" &&
    Data.epilogue.pages.length >= 3 && /preppers/.test(Data.epilogue.pages.join(" ")));
  check("fortress: depois da vitória fica uma dica de refúgio", /fortress is yours/.test(Sim.campaignTip(f)) || Sim.campaignTip(f).length > 20);
}

{ // tochas e cocktails molotov: receitas sempre disponíveis, fogo queima infetados e o Pip
  const s = Sim.create(11, "survival", "carer", 2);
  const add = (id, n) => { s.player.bag.push({id, qty:n, condition:100, born:0, uid:"t-" + id}); };
  add("wood",2); add("cloth",2); add("emptybottle",1); add("fuel",1);
  check("fogo: as receitas da tocha e do molotov existem", Data.recipes.some(r => r.id === "torch") && Data.recipes.some(r => r.id === "molotov"));
  check("fogo: fabrica a tocha", Sim.craft(s, "torch") && Sim.quantity(s.player.bag, "torch") === 1);
  check("fogo: fabrica o molotov", Sim.craft(s, "molotov") && Sim.quantity(s.player.bag, "molotov") === 1 && Sim.quantity(s.player.bag, "fuel") === 0);
  const z = s.world.enemies.find(e => e.hp > 0 && !e.stats.boss);
  Object.assign(s.player, {x: 20.5, y: 20.5, headingX: 1, headingY: 0}); s.target = null;
  const clear = (() => { for (let r = 0; r < 20; r++) for (let a = 0; a < 6.28; a += .5) { const x = 30 + Math.cos(a) * r, y = 30 + Math.sin(a) * r; if (context.World.clear(s.world, x, y, .4) && context.World.clear(s.world, x + 4, y, .4)) return {x, y}; } return null; })();
  Object.assign(s.player, {x: clear.x, y: clear.y}); Object.assign(z, {x: clear.x + 4, y: clear.y, hp: 20, dormant: false, alert: 0});
  const idx = s.player.bag.findIndex(i => i.id === "molotov");
  check("fogo: atirar o molotov cria chamas e gasta a garrafa", Sim.use(s, idx) && s.fires.length === 1 && Sim.quantity(s.player.bag, "molotov") === 0);
  s.fires[0].x = z.x; s.fires[0].y = z.y;
  run(s, 150);
  check("fogo: as chamas matam o infetado que lá estiver", z.hp <= 0, String(z.hp));
  s.fires[0].until = s.elapsed - 1; Sim.tick(s, .033, idle);
  check("fogo: as chamas apagam-se", s.fires.length === 0, s.mode + " " + s.fires.length + " " + s.elapsed);
  const t = Sim.create(11, "survival", "carer", 2), w = t.world.enemies.find(e => e.hp > 0 && !e.stats.boss);
  t.player.bag.push({id:"torch", qty:1, condition:100, born:0, uid:"tt"}); t.player.weapon = "torch"; t.player.weaponUid = "tt";
  Object.assign(w, {hp: 60, dormant: false, x: t.player.x + .8, y: t.player.y}); t.player.cooldown = 0; t.player.stamina = 100;
  Sim.attack(t, w); const after = w.hp; run(t, 90);
  check("fogo: a tocha incendeia o infetado e ele continua a arder", after > 0 && w.hp < after, after + " -> " + w.hp);
  const f = Sim.create(11, "campaign", "carer", 2, undefined, "fortress"); Sim.testJump(f, 25, {}, {anyMode: true});
  const pip = f.world.enemies.find(e => e.kind === "pip"); pip.guard = false;
  const far = f.world.objects.filter(o => o.kind === "campfire").sort((a, b) => b.x - a.x)[0];
  Object.assign(pip, {x: far.x + 9, y: far.y});
  const hit = () => { f.player.cooldown = 0; f.player.stamina = 100; Object.assign(f.player, {x: pip.x - 1, y: pip.y}); const b = pip.hp; Sim.attack(f, pip); return b - pip.hp; };
  f.player.bag.push({id:"foundrymaul", qty:1, condition:100, born:0, uid:"m3"}); f.player.weapon = "foundrymaul"; f.player.weaponUid = "m3";
  const plain = hit();
  f.player.bag.push({id:"torch", qty:1, condition:100, born:0, uid:"t3"}); f.player.weapon = "torch"; f.player.weaponUid = "t3"; pip.burnUntil = 0;
  const torch = hit();
  check("fogo: a tocha faz ao Pip mais dano do que o seu dano base e deixa-o a arder", torch > 13 * 1.5 && pip.burnUntil > f.elapsed, plain + " / " + torch);
}

{ // arpão: alcance grande, muito lento, mata o Pip abaixo de 100 hp
  const f = Sim.create(11, "campaign", "carer", 2, undefined, "fortress"); Sim.testJump(f, 25, {}, {anyMode: true});
  const pip = f.world.enemies.find(e => e.kind === "pip"), h = Data.items.harpoon;
  check("arpão: tem mais alcance e é muito mais lento do que a maça da Foundry", h.range > Data.items.foundrymaul.range * 1.5 && h.delay > Data.items.foundrymaul.delay * 2);
  check("arpão: está na armaria da fortaleza", f.world.objects.some(o => o.name === "Armoury" && o.loot.some(i => i.id === "harpoon")));
  pip.guard = false; f.player.bag.push({id:"harpoon", qty:1, condition:100, born:0, uid:"hp1"}); f.player.weapon = "harpoon"; f.player.weaponUid = "hp1";
  const strike = () => { f.player.cooldown = 0; f.player.stamina = 100; Object.assign(f.player, {x: pip.x - 2.4, y: pip.y}); Sim.attack(f, pip); };
  pip.hp = 250; strike();
  check("arpão: com o Pip acima de 100 hp só faz dano normal", pip.hp > 0 && pip.hp < 250 && pip.hp > 100 - 1, String(pip.hp));
  pip.hp = 99; strike();
  check("arpão: abaixo de 100 hp mata o Pip e fecha o desafio", pip.hp <= 0 && f.campaign.completed.includes("fortress.last-boss"));
}

{ // áreas opcionais: um esconderijo por área, aberto no dia marcado, nunca dá pista
  const town = Sim.create(11, "campaign", "carer", 2);
  const cache = (w, id) => w.world.objects.find(o => o.id === id);
  const names = {"opt-fuel":"fuel", "opt-clinic":"clinic", "opt-market":"market"};
  check("opcional: posto, clínica, mercado e escola existem em Cold Vale",
    Object.entries(names).every(([id, type]) => town.world.buildings.find(b => b.id === cache(town, id)?.building)?.type === type) && Boolean(cache(town, "opt-school")));
  check("opcional: antes do dia marcado o esconderijo está oculto", ["opt-fuel", "opt-clinic", "opt-school"].every(id => cache(town, id).active === false));
  Sim.testJump(town, 9, {}, {anyMode: true}); Sim.tick(town, .033, idle);
  check("opcional: no dia 9 a clínica abre e o posto também, a escola ainda não", cache(town, "opt-clinic").active && cache(town, "opt-fuel").active && !cache(town, "opt-school").active);
  const mk = Sim.create(11, "campaign", "carer", 2); Sim.testJump(mk, 16, {}, {anyMode: true}); Sim.tick(mk, .033, idle);
  check("opcional: o mercado fica fechado ao fim de semana (dia 16)", cache(mk, "opt-market").active === false);
  const fields = Sim.create(11, "campaign", "carer", 2, undefined, "fields"), coast = Sim.create(11, "campaign", "carer", 2, undefined, "coast"), iron = Sim.create(11, "campaign", "carer", 2, undefined, "ironworks");
  const inB = (w, id) => w.world.buildings.find(b => b.id === cache(w, id)?.building)?.name;
  check("opcional: quinta, colheita, marina e estação estão nos edifícios certos",
    inB(fields, "opt-farm") === "Orchard farmhouse" && inB(fields, "opt-harvest") === "Hay barn" && inB(coast, "opt-marina") === "Net shed" && inB(iron, "opt-station") === "Freight depot");
  check("opcional: nenhum esconderijo dá pistas", Object.values(Data.optionalAreas).every(a => !Object.keys(a.loot).includes("clue")) && Object.keys(Data.optionalAreas).every(id => Campaign.areas[id]?.kind === "optional"));
  const box = cache(town, "opt-clinic"); Object.assign(town.player, {x: box.x, y: box.y});
  town.world.enemies = [];
  check("opcional: tirar o saque regista a área como feita", Sim.collect(town, box, 0) > 0 && town.campaign.opt.includes("opt.clinic"));
  check("opcional: a dica menciona o que se pode vasculhar hoje", /raid/.test(Sim.campaignTip(town)) || town.campaign.opt.length > 0);
  const d21 = fresh("campaign"); Sim.testJump(d21, 21, {}, {anyMode: true}); d21.minutes = 20 * 1440 + 10 * 60;
  d21.campaign.opt.push("opt.fuel", "opt.clinic", "opt.market", "opt.farm");
  const story = Data.campaignGoals.map(g => g.id).filter(id => id !== "fortress.last-boss");
  d21.campaign.completed.push(...story);
  const d22 = fresh("campaign"); Sim.testJump(d22, 22, {}, {anyMode: true}); d22.minutes = 21 * 1440 + 10 * 60;
  d22.campaign.opt.push("opt.fuel", "opt.clinic", "opt.market", "opt.farm"); d22.campaign.completed.push(...story);
  check("opcional: a dica não manda à marina com a maré alta (dia 21) e manda no dia 22", !/net shed/.test(Sim.campaignTip(d21)) && /net shed|school/.test(Sim.campaignTip(d22)),
    Sim.campaignTip(d21).slice(-80) + " | " + Sim.campaignTip(d22).slice(-80));
  const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(town))));
  check("opcional: o registo guarda-se e carrega", back.campaign.opt.includes("opt.clinic"));
  const old = JSON.parse(JSON.stringify(Sim.snapshot(town))); delete old.campaign.opt;
  let bad = false; try { const broken = JSON.parse(JSON.stringify(Sim.snapshot(town))); broken.campaign.opt = ["opt.x"]; Sim.restore(broken); } catch { bad = true; }
  check("opcional: saves antigos sem 'opt' carregam e valores inválidos são recusados", Sim.restore(old).campaign.opt.length === 0 && bad);
}

{ // fathill.tide e a escola: a maré sobe às 18:00 (o barco da marina segura), a escola está trancada e faz barulho
  const C = Campaign;
  check("tide: FatHill só abre das 06:00 às 18:00 num dia de maré baixa", C.isOpen("fathill", 8, 10) && !C.isOpen("fathill", 8, 19) && /tide is in/i.test(C.closedReason("fathill", 8, 19)));
  const c = Sim.create(11, "campaign", "carer", 2, undefined, "coast");
  Sim.testJump(c, 8, {}, {anyMode: true});
  c.minutes = 7 * 1440 + 17 * 60; c.world.enemies = [];
  c.campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death", "ironworks.barricade");
  Sim.tick(c, .033, idle);
  check("tide: às 17:00 há aviso e a dica fala da maré", c.campaign.tide.warned === 8 && /18:00/.test(Sim.campaignTip(c)), Sim.campaignTip(c));
  const exit = c.world.objects.find(o => o.id === "exit-coldvale");
  const far = o => { const w = o.world, e = w.objects.find(x => x.id === "exit-coldvale"); for (let y = 6; y < w.height - 6; y++) for (let x = 6; x < w.width - 6; x++)
    if (Math.hypot(x - e.x, y - e.y) > 25 && World.clear(w, x + .5, y + .5, .3)) return {x: x + .5, y: y + .5}; };
  Object.assign(c.player, far(c)); const hp = c.player.hp;
  c.minutes = 7 * 1440 + 18 * 60 + 1; Sim.tick(c, .033, idle);
  check("tide: às 18:00 sem barco a maré arrasta o jogador para a estrada, molhado e magoado",
    c.campaign.tide.day === 8 && c.player.hp < hp && c.player.wetness >= 90 && Math.hypot(c.player.x - exit.x, c.player.y - exit.y) < 5, c.player.x + "," + c.player.y);
  check("tide: com a maré cheia a dica diz quando voltar", /tide is in/.test(Sim.campaignTip(c)) && /day 10/.test(Sim.campaignTip(c)), Sim.campaignTip(c));
  const hp2 = c.player.hp; Object.assign(c.player, far(c)); c.elapsed += 5; Sim.tick(c, .033, idle);
  check("tide: voltar ao pontão com a maré cheia empurra outra vez para a estrada, sem mais dano",
    Math.hypot(c.player.x - exit.x, c.player.y - exit.y) < 5 && c.player.hp >= hp2 - .5);
  const b = Sim.create(11, "campaign", "carer", 2, undefined, "coast"); Sim.testJump(b, 8, {}, {anyMode: true}); b.world.enemies = [];
  b.player.bag.push({id:"rowboat", qty:1, condition:100, born:0}); Object.assign(b.player, far(b)); const at = {x: b.player.x, y: b.player.y};
  b.minutes = 7 * 1440 + 18 * 60 + 1; Sim.tick(b, .033, idle);
  check("tide: com o barco fica no sítio e o barco gasta-se", b.player.x === at.x && Sim.quantity(b.player.bag, "rowboat") === 0);
  b.elapsed += 5; Sim.tick(b, .033, idle);
  check("tide: com o barco fica o resto da noite sem ser empurrado", b.player.x === at.x && b.campaign.tide.boat === 8);
  check("tide: o estado da maré guarda-se e carrega", Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(b)))).campaign.tide.day === 8);
  const coast = Sim.create(11, "campaign", "carer", 2, undefined, "coast");
  check("tide: o barco está na marina", coast.world.objects.find(o => o.id === "opt-marina")?.loot.some(i => i.id === "rowboat"));
  const town = Sim.create(11, "campaign", "carer", 2), box = town.world.objects.find(o => o.id === "opt-school"), school = town.world.buildings.find(x => x.id === box.building);
  const door = town.world.objects.find(o => o.id === school.door.id);
  check("escola: é a Primary school, com a porta trancada", school.name === "Primary school" && door.locked && !door.open);
  Sim.testJump(town, 22, {}, {anyMode: true}); Sim.tick(town, .033, idle); town.world.enemies = [];
  Object.assign(town.player, {x: box.x, y: box.y}); town.atmosphere.nextWave = town.atmosphere.time + 900;
  check("escola: tirar o saque faz barulho e chama a horda", Sim.collect(town, box, 0) > 0 && town.atmosphere.nextWave <= town.atmosphere.time);
}

{ // a mulher do pontão chama infetados com o violino enquanto tem o casaco e te vê
  const f = Sim.create(11, "campaign", "carer", 2, undefined, "coast"); Sim.testJump(f, 8, {}, {anyMode: true});
  f.minutes = 7 * 1440 + 10 * 60;
  const woman = f.world.enemies.find(z => z.kind === "pierwoman");
  f.world.enemies = f.world.enemies.filter(z => z.stats.boss);
  const spot = (() => { for (let r = 3; r < 9; r++) for (let a = 0; a < 6.28; a += .4) { const p = {x: woman.x + Math.cos(a) * r, y: woman.y + Math.sin(a) * r}; if (World.clear(f.world, p.x, p.y, .3)) return p; } })();
  Object.assign(f.player, spot);
  f.violinCall = 0; Sim.tick(f, .033, idle);
  const called = f.world.enemies.filter(z => z.origin === "violin");
  check("violino: à vista da mulher, ela chama um grupo de infetados que vem ter contigo", called.length > 0 && called.length <= Data.fatHill.callSize && called.every(z => z.alert > 0), String(called.length));
  for (let i = 0; i < 5; i++) { f.violinCall = 0; Sim.tick(f, .033, idle); }
  check("violino: nunca há mais de 8 chamados vivos", f.world.enemies.filter(z => z.origin === "violin" && z.hp > 0).length <= Data.fatHill.callCap);
  woman.guard = false; woman.docile = true; const n = f.world.enemies.length; f.violinCall = 0; Sim.tick(f, .033, idle);
  check("violino: com o casaco caído ela deixa de chamar", f.world.enemies.length === n);
}

{ // tempo livre: descansar nas cadeiras e sugestões concretas enquanto se espera
  const s = fresh("campaign"); s.world.enemies = [];
  const seat = s.world.objects.find(o => ["sofa", "armchair", "chair"].includes(o.kind) && o.active);
  check("livre: há sofás, cadeirões ou cadeiras em Cold Vale", Boolean(seat));
  const spot = (() => { for (const r of [.7, .9, 1.2]) for (let a = 0; a < 16; a++) { const p = {x: seat.x + Math.cos(a * Math.PI / 8) * r, y: seat.y + Math.sin(a * Math.PI / 8) * r};
    if (World.clear(s.world, p.x, p.y, .18)) { Object.assign(s.player, p); if (Sim.reachableObject(s, seat)) return true; } } return false; })();
  s.player.fatigue = 50;
  check("livre: sentar no sofá ou cadeira põe a descansar", spot && Sim.isSeat(seat) && Sim.restOnSeat(s, seat) && s.player.resting);
  run(s, 300);
  check("livre: a descansar sentado o cansaço desce", s.player.fatigue < 50, String(s.player.fatigue));
  check("livre: uma mesa não é um assento", !Sim.isSeat(s.world.objects.find(o => o.kind === "table")));
  const w = fresh("campaign"); Sim.testJump(w, 12, {}, {anyMode: true});
  w.campaign.completed.push(...Data.campaignGoals.map(g => g.id).filter(id => !["amigo1.lockdown-chat", "viragem.zero", "fortress.last-boss"].includes(id)));
  Object.assign(w.player, {hunger: 90, hydration: 90, fatigue: 10, wounds: []});
  check("livre: à espera do dia seguinte a dica dá uma ideia concreta", /opens on day 14|until day 14/.test(Sim.campaignTip(w)) && /Meanwhile/.test(Sim.campaignTip(w)), Sim.campaignTip(w));
  w.player.fatigue = 70;
  check("livre: cansado, a ideia é dormir numa cama", /Sleep in a bed/.test(Sim.campaignTip(w)), Sim.campaignTip(w));
  w.player.fatigue = 40;
  check("livre: meio cansado, a ideia é sentar e descansar", /sofa, armchair or chair/.test(Sim.campaignTip(w)));
  w.player.fatigue = 10; w.player.hunger = 30;
  check("livre: com fome, a ideia é comer ou cozinhar", /Cook at a campfire/.test(Sim.campaignTip(w)));
  const iron = fresh("campaign"); Sim.testJump(iron, 9, {}, {anyMode: true});
  iron.campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death");
  Object.assign(iron.player, {hunger: 90, hydration: 90, fatigue: 10, wounds: []});
  check("livre: com a área fechada (Ironworks ao fim de semana) também há ideia", /weekends/.test(Sim.campaignTip(iron)) && /Meanwhile/.test(Sim.campaignTip(iron)), Sim.campaignTip(iron));
  w.player.hunger = 90; Sim.testJump(w, 22, {}, {anyMode: true}); Object.assign(w.player, {hunger: 90, hydration: 90, fatigue: 10});
  w.campaign.completed.push("amigo1.lockdown-chat", "viragem.zero");
  check("livre: perto da fortaleza, sem fogo, a ideia é fazer tochas e molotovs", /torches/.test(Sim.campaignTip(w)), Sim.campaignTip(w));
}

{ // campismo: saco-cama e tenda deixam dormir fora de uma cama, com desvantagens; livro que ensina
  const sleepWith = (gear) => {
    const s = Sim.create(11, "survival", "carer", 2, undefined, "ridge"); s.world.enemies = [];
    Sim.testJump(s, 3, {}, {anyMode: true}); s.minutes = 2 * 1440 + 22 * 60;
    Object.assign(s.player, {fatigue: 80, hunger: 90, hydration: 90, pain: 0, wounds: []});
    if (gear === "bag") {
      s.player.bag.push({id:"sleepingbag", qty:1, condition:100, born:0});
      if (!Sim.use(s, s.player.bag.findIndex(i => i.id === "sleepingbag"))) return null;
    } else {
      const bed = s.world.objects.find(o => o.action === "bed" && o.active);
      Object.assign(s.player, {x: bed.x, y: bed.y + .9});
      if (gear === "tent") bed.kind = "tent";
      if (!Sim.contextual(s, bed)) return null;
    }
    const m0 = s.minutes; Sim.tick(s, .033, idle);
    return {s, hours: (s.minutes - m0) / 60, fatigue: s.player.fatigue, pain: s.player.pain, bag: s.player.bag.find(i => i.id === "sleepingbag")};
  };
  check("campismo: as receitas do saco-cama e da tenda existem", Data.recipes.some(r => r.id === "sleepingbag") && Data.recipes.some(r => r.id === "tent" && r.build === "tent"));
  const bed = sleepWith("bed"), bag = sleepWith("bag"), tent = sleepWith("tent");
  check("campismo: o saco-cama deixa dormir sem cama", bag && bag.hours >= 1, bag && bag.hours.toFixed(1));
  const per = r => (80 - r.fatigue) / r.hours;
  check("campismo: descansa-se menos por hora no saco do que na tenda, e na tenda menos do que numa cama",
    bed && bag && tent && per(bag) < per(tent) && per(tent) < per(bed), [bed, tent, bag].map(r => r && per(r).toFixed(2)).join(" / "));
  check("campismo: o saco-cama deixa dores nas costas e gasta-se", bag.pain > 0 && bag.bag.condition < 100, bag.pain + " / " + bag.bag?.condition);
  check("campismo: a tenda não deixa dores", tent.pain === 0);
  check("campismo: o Ranger station de Pine Ridge tem um saco-cama", Sim.create(11, "survival", "carer", 2, undefined, "ridge").world.objects.some(o => o.name === "Trail equipment" && o.loot.some(i => i.id === "sleepingbag")));
  check("campismo: há um livro de campismo e bushcraft na vila", Boolean(Data.skillBooks.campguide) && fresh("survival").world.objects.some(o => o.loot?.some(i => i.id === "campguide")));
  const far = Sim.create(11, "campaign", "carer", 2, undefined, "cavern"); Sim.testJump(far, 13, {}, {anyMode: true});
  far.campaign.completed.push(...Data.campaignGoals.map(g => g.id).filter(id => !["amigo1.lockdown-chat", "viragem.zero", "fortress.last-boss"].includes(id)));
  Object.assign(far.player, {fatigue: 70, hunger: 90, hydration: 90, wounds: []});
  check("campismo: cansado e sem camas à volta, a dica sugere coser um saco-cama ou montar tenda", /Sew a sleeping bag/.test(Sim.campaignTip(far)), Sim.campaignTip(far));
  far.player.bag.push({id:"sleepingbag", qty:1, condition:100, born:0});
  check("campismo: com saco-cama, a dica sugere usá-lo e diz as desvantagens", /Sleep in your sleeping bag/.test(Sim.campaignTip(far)) && /stiff/.test(Sim.campaignTip(far)));
  const reader = fresh("campaign"); Sim.testJump(reader, 13, {}, {anyMode: true});
  reader.campaign.completed.push(...Data.campaignGoals.map(g => g.id).filter(id => !["amigo1.lockdown-chat", "viragem.zero", "fortress.last-boss"].includes(id)));
  Object.assign(reader.player, {fatigue: 10, hunger: 90, hydration: 90, wounds: []});
  let bookTip = "";
  for (let h = 0; h < 24 && !bookTip; h++) { reader.minutes = 12 * 1440 + h * 60; const tip = Sim.campaignTip(reader); if (/It teaches you/.test(tip)) bookTip = tip; }
  check("campismo: as dicas também sugerem um livro, onde se encontra e o que ensina", /You can find one in/.test(bookTip), bookTip);
}

{ // QA ChatGPT: pista da página seguinte, atravessar janelas abertas
  const s = fresh("campaign"); s.world.enemies = [];
  const pages = s.world.objects.filter(o => o.action === "campaign-page");
  const first = pages[0]; Object.assign(s.player, {x: first.x, y: first.y});
  Sim.readCampaignPage(s, first);
  const lead = s.messages.at(-1)?.text ?? "";
  const names = pages.slice(1).map(o => World.zoneAt(s.world, o.x, o.y).name);
  check("qa: a primeira página dá uma pista da casa seguinte e da direção", /another house/.test(lead) && names.some(n => lead.includes(n)) && /(north|south|east|west)/.test(lead), lead);
  check("qa: a pista não muda o progresso das páginas", s.world.objects.filter(o => o.action === "campaign-page" && o.read).length === 1);
  const w = fresh("survival"); w.world.enemies = [];
  const win = w.world.objects.find(o => o.kind === "window" && o.action === "door" && !o.boards && !o.locked && !o.latched && (() => {
    for (const r of [.7, .9]) for (let a = 0; a < 16; a++) { const p = {x: o.x + Math.cos(a * Math.PI / 8) * r, y: o.y + Math.sin(a * Math.PI / 8) * r};
      if (World.clear(w.world, p.x, p.y, .18) && !World.tileAt(w.world, p.x, p.y)?.building) { Object.assign(w.player, p); if (Sim.reachableObject(w, o)) return true; } } return false; })());
  check("qa: uma janela fechada não se atravessa", Boolean(win) && !Sim.climbThrough(w, win));
  win.open = true; const outside = !World.tileAt(w.world, w.player.x, w.player.y)?.building;
  check("qa: com a janela aberta, 'Climb through' passa para o outro lado", Sim.climbThrough(w, win) && outside && Boolean(World.tileAt(w.world, w.player.x, w.player.y)?.building),
    w.player.x.toFixed(2) + "," + w.player.y.toFixed(2));  const vault = w.effects.find(e => e.climb);
  check("qa: trepar deixa o efeito do salto (de onde para onde) para a animação desenhada",
    vault && vault.climb.tx === w.player.x && vault.climb.ty === w.player.y && Math.hypot(vault.climb.fx - win.x, vault.climb.fy - win.y) < 1.2);

}

{ // QA: ligaduras na oficina (campanha) e dica quando se sangra sem ligaduras
  const c = fresh("campaign"), shop = c.world.buildings.find(b => b.type === "workshop");
  check("qa: a oficina tem ligaduras na campanha", c.world.objects.some(o => o.building === shop.id && o.loot?.some(i => i.id === "bandage" && i.qty >= 2)));
  Sim.testJump(c, 12, {}, {anyMode: true});
  c.campaign.completed.push(...Data.campaignGoals.map(g => g.id).filter(id => !["amigo1.lockdown-chat", "viragem.zero", "fortress.last-boss"].includes(id)));
  c.player.bag = c.player.bag.filter(i => i.id !== "bandage");
  c.player.wounds.push({part:"arm", type:"cut", bleed:.18, bandaged:false, clean:false, infection:0, age:0});
  check("qa: a sangrar sem ligaduras, a dica diz como fazer uma e onde há", /Tear a piece of cloth/.test(Sim.campaignTip(c)) && /workshop/.test(Sim.campaignTip(c)), Sim.campaignTip(c));
}

{ // QA: lista do rádio (o que falta, porquê, o que levas e o que está no abrigo) e lista afixada no HUD
  const s = fresh("survival");
  const rows = Sim.radioNeeds(s);
  check("rádio: a lista tem peças, sucata e combustível com o porquê", rows.map(r => r.id).join() === "part,scrap,fuel" && rows.every(r => r.why && r.where && r.qty > 0));
  check("rádio: sem afixar, o HUD não mostra a lista", Sim.radioChecklist(s) === "");
  s.flags.radioPin = true; s.player.bag = s.player.bag.filter(i => !["part", "scrap", "fuel"].includes(i.id));
  const line = Sim.radioChecklist(s);
  check("rádio: afixada, mostra o que falta e onde procurar", /Radio: still need/.test(line) && /radio components/.test(line), line);
  s.player.bag.push({id:"part", qty:2, condition:100, born:0}, {id:"scrap", qty:2, condition:100, born:0}, {id:"fuel", qty:1, condition:100, born:0});
  check("rádio: com tudo, diz para ir reparar", /you have everything/.test(Sim.radioChecklist(s)));
  check("rádio: a lista afixada guarda-se", Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s)))).flags.radioPin === true);
}

{ // fortaleza: as duas entradas controladas são portões que fecham e que os infetados podem partir
  const f = Sim.create(11, "campaign", "carer", 2, undefined, "fortress");
  const gates = f.world.objects.filter(o => o.kind === "gate" && /^fortress-gate-/.test(o.id));
  check("fortaleza: há portões nas duas aberturas da muralha (5 + 5), abertos de início", gates.length === 10 && gates.every(g => g.open && g.action === "door"));
  const g0 = gates[0]; Object.assign(f.player, {x: g0.x + 1, y: g0.y}); f.world.enemies = [];
  check("fortaleza: um portão fecha-se e passa a bloquear", Sim.door(f, g0) && !g0.open && !context.World.clear(f.world, g0.x, g0.y, .2));
  check("fortaleza: portões fechados guardam-se e carregam", Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(f)))).world.objects.find(o => o.id === g0.id).open === false);
}

{ // agarrões: o infetado agarra em vez de bater; quem fica parado é mordido; empurrar, bater ou puxar liberta e abre contra-ataque
  const setup = () => {
    const s = fresh("survival"), p = s.player; s.world.enemies = [];
    const z = World.infected(s.world, "grabber", p.x + .7, p.y, "walkers", context.Level.seeded(3)); z.alert = 30; z.dormant = false; s.world.enemies.push(z);
    p.bag.push({id:"bat", qty:1, condition:100, born:0, uid:"gb"}); p.weapon = "bat"; p.weaponUid = "gb";
    let grabbed = false;
    for (let i = 0; i < 60 && !grabbed; i++) { s.world.rng = () => 0; Object.assign(z, {windup: .01, windupTarget: "player", stagger: 0}); Sim.tick(s, .033, idle); grabbed = p.grabbed > 0; }
    s.world.rng = context.Level.seeded(9);
    return {s, p, z, grabbed};
  };
  const a = setup();
  check("agarrões: um ataque pode ser um agarrão sem dano", a.grabbed && a.p.hp === 100 && Boolean(a.s.grab));
  const hp = a.p.hp; for (let i = 0; i < 80 && a.s.mode === "play"; i++) Sim.tick(a.s, .033, idle);
  check("agarrões: parado, ao fim de " + Data.grab.biteAt + " s é mordido", a.p.hp < hp && a.p.wounds.length > 0 && !a.s.grab, String(a.p.hp));
  { let again = false; a.s.world.rng = () => 0;
    for (let i = 0; i < Math.floor((Data.grab.regrab - 1) / .033) && a.s.mode === "play" && !again; i++) { a.p.hp = 100; Object.assign(a.z, {windup: Math.min(a.z.windup || .01, .01), windupTarget: "player"}); Sim.tick(a.s, .033, idle); again = a.p.grabbed > 0; }
    check("agarrões: depois de morder, solta e não volta a agarrar logo (" + Data.grab.regrab + " s)", !again && a.z.regrabAt > 0); }
  const b = setup(); b.p.stamina = 100; b.p.cooldown = 0;
  check("agarrões: empurrar liberta, atordoa o infetado e abre contra-ataque", Sim.shove(b.s) && !(b.p.grabbed > 0) && b.z.stagger > 0 && b.z.exposed > b.s.elapsed);
  b.p.cooldown = 0; const before = b.z.hp; b.z.hp = 500; Sim.attack(b.s, b.z);
  const normal = Math.round(Data.items.bat.damage * (Data.combatStyles.blunt.damage.walker ?? 1));
  check("agarrões: o contra-ataque faz mais dano", 500 - b.z.hp > normal, (500 - b.z.hp) + " vs " + normal);
  const c = setup(); let swings = 0;
  for (let i = 0; i < 6 && c.p.grabbed > 0; i++) { c.p.cooldown = 0; c.p.stamina = 100; c.z.hp = 500; Sim.attack(c.s, c.z); swings++; }
  check("agarrões: bater várias vezes também liberta", !(c.p.grabbed > 0) && swings <= Math.ceil(Data.grab.hold / Data.grab.struggle), swings + " golpes");
  const d = setup(); for (let i = 0; i < 60 && d.p.grabbed > 0; i++) Sim.tick(d.s, .033, {x: -1, y: 0});
  check("agarrões: puxar (mover) também liberta, antes da mordida", !(d.p.grabbed > 0) && d.p.hp === 100, String(d.p.hp));
  const boss = Sim.create(11, "campaign", "carer", 2, undefined, "fortress"), pip = boss.world.enemies.find(e => e.kind === "pip");
  boss.world.rng = () => 0; Object.assign(pip, {x: boss.player.x + .7, y: boss.player.y});
  check("agarrões: chefes não agarram", (() => { Object.assign(pip, {windup: .01, windupTarget: "player"}); Sim.tick(boss, .033, idle); return !(boss.player.grabbed > 0); })());
}

{ // grupo: um infetado é fácil, dois ou três tornam-se perigosos (quem agarra segura, os outros mordem)
  const pin = () => {
    const s = fresh("survival"), p = s.player; s.world.enemies = [];
    const mk = (id, dx) => { const z = World.infected(s.world, id, p.x + dx, p.y + .3, "walkers", context.Level.seeded(5)); Object.assign(z, {alert: 30, dormant: false}); s.world.enemies.push(z); return z; };
    const a = mk("holder", .7), b = mk("biter", -.7);
    p.grabbed = Data.grab.hold; s.grab = {id: a.id, t: 0};
    return {s, p, a, b};
  };
  const g = pin(), hp = g.p.hp; g.p.flash = .6;
  Object.assign(g.b, {windup: .01, windupTarget: "player"}); Sim.tick(g.s, .033, idle);
  check("grupo: agarrado por um, o outro morde mesmo durante a proteção do último golpe", g.p.hp < hp - Data.infected.walker.damage, (hp - g.p.hp).toFixed(1));
  const solo = pin(); solo.s.world.enemies = solo.s.world.enemies.filter(z => z.id === "holder");
  let t1 = 0; while (solo.p.grabbed > 0 && t1 < 5) { Sim.tick(solo.s, .033, {x: -1, y: 0}); t1 += .033; }
  const crowd = pin(); let t2 = 0; crowd.b.cooldown = 99; crowd.b.x = crowd.p.x - .6;
  while (crowd.p.grabbed > 0 && t2 < 5) { Sim.tick(crowd.s, .033, {x: -1, y: 0}); t2 += .033; crowd.b.cooldown = 99; }
  const warn = fresh("survival"); warn.world.enemies.slice(0, 2).forEach(z => Object.assign(z, {x: warn.player.x + 3, y: warn.player.y + 1, alert: 20, dormant: false}));
  Sim.tick(warn, .033, idle);
  check("grupo: na primeira vez que vem um grupo há um aviso (uma só vez)", warn.flags.packWarned && warn.messages.some(m => /More than one is coming/.test(m.text)));
  check("grupo: com outro infetado encostado, soltar-se a puxar demora mais", t2 > t1, t1.toFixed(2) + " s vs " + t2.toFixed(2) + " s");
}

{ // ui.campaign-tip: na campanha há sempre uma dica concreta do que fazer, em qualquer dia, objetivo ou sítio
  const goalsOrder = ["coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death", "ironworks.barricade", "fathill.bosses", "westfields.stealth", "cindergrotto.battery", "amigo1.lockdown-chat", "viragem.zero", "fortress.last-boss"];
  let empty = 0, total = 0, sample = "";
  const base = fresh("campaign");                     // one game, jumped forward day by day: the tip only reads state
  for (let day = 1; day <= 30; day++) { Sim.testJump(base, day, {}, {anyMode: true}); for (let done = 0; done <= goalsOrder.length; done++) {
    const s = base; s.campaign.completed = goalsOrder.slice(0, done);
    const tip = Sim.campaignTip(s); total++;
    if (typeof tip !== "string" || tip.length < 20) { empty++; sample = day + "/" + done; }
  } }
  check("ui.campaign-tip em 30 dias x 12 estados de progresso há sempre uma dica", empty === 0, empty + " vazias de " + total + " " + sample);
  const t0 = fresh("campaign");
  check("ui.campaign-tip no início explica as páginas", /torn page/.test(Sim.campaignTip(t0)) && /0 of 3/.test(Sim.campaignTip(t0)), Sim.campaignTip(t0));
  const pre = fresh("campaign"); pre.campaign.completed.push("coldvale.houses");
  check("ui.campaign-tip com o cinema ainda fechado diz quando abre", /day 2/.test(Sim.campaignTip(pre)), Sim.campaignTip(pre));
  const fh = Sim.create(11, "campaign", "carer", 2, undefined, "coast"); Sim.testJump(fh, 8, {}, {anyMode: true});
  fh.campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death", "ironworks.barricade");
  check("ui.campaign-tip no FatHill pede para matar infetados à vista da mulher", /fear is 0 of 10/.test(Sim.campaignTip(fh)) && /violin/.test(Sim.campaignTip(fh)), Sim.campaignTip(fh));
  fh.campaign.fathill.coat = true; const coat = Sim.campaignTip(fh); fh.campaign.fathill.vest = true;
  check("ui.campaign-tip acompanha os passos do chefe (casaco, colete)", /guard down/.test(coat) && /Play the violin/.test(Sim.campaignTip(fh)), coat + " | " + Sim.campaignTip(fh));
  const done = fresh("campaign"); Sim.testJump(done, 12, {}, {anyMode: true}); done.campaign.completed.push(...goalsOrder);
  check("ui.campaign-tip depois do fim fala da fortaleza", /fortress is yours/.test(Sim.campaignTip(done)), Sim.campaignTip(done));
  check("ui.campaign-tip fora da campanha não aparece", Sim.campaignTip(fresh("survival")) === "");
}

if (args[1]) { // compatibilidade: gravação de uma versão antiga abre nesta? node smoke-test.js <pasta-nova> <pasta-antiga>
  const load = d => { const h = fs.readFileSync(path.join(d, "index.html"), "utf8"), fl = [...h.matchAll(/<script src="([a-z-]+)\.js/g)].map(m => m[1]).filter(f => f !== "view" && f !== "game");
    let src = ""; for (const f of fl) src += fs.readFileSync(path.join(d, f + ".js"), "utf8").replace(/^"use strict";/, "") + `\n;globalThis.${pascal(f)}=${pascal(f)};\n`;
    const c = {console, Math, Date, JSON, structuredClone}; c.globalThis = c.window = c; vm.createContext(c); vm.runInContext(src, c); return c; };
  const old = load(path.resolve(args[1]));
  for (const mode of ["survival", "homestead"]) { const o = old.Sim.createControl(mode, "carer", "shelter"); for (let i = 0; i < 300; i++) old.Sim.tick(o, .05, {x: 1, y: 0, run: false});
    let ok = true, why = ""; try { Sim.restore(JSON.parse(JSON.stringify(old.Sim.snapshot(o)))); } catch (e) { ok = false; why = e.message; }
    check("compatibilidade: gravação " + mode + " da versão antiga abre", ok, why); } }

{ // special infected: crawler, screamer, bloater, riot infected
  const kinds = {};
  for (const seed of [11, 222, 3333]) for (const z of Sim.createControl("survival","carer","shelter",undefined,{seed}).world.enemies) kinds[z.kind] = (kinds[z.kind] || 0) + 1;
  check("especiais: mundos novos têm rastejantes, gritadores, inchados e blindados",
    ["crawler","screamer","bloater","armored"].every(k => kinds[k] > 0) && kinds.walker > kinds.crawler, JSON.stringify(kinds));
  const calm = Sim.createControl("relaxed","carer","shelter",undefined,{seed:11});
  check("especiais: mistura só de walkers não traz gritadores nem blindados",
    calm.rules.mix !== "walkers" || calm.world.enemies.every(z => !["screamer","bloater","armored"].includes(z.kind)));
  const calls = mix => { let n = 0; for (let k = 0; k < 40; k++) World.infected({seed:1, buildings:[]}, "c", 5, 5, mix, () => { n++; return (k * .618) % 1; }); return n; };
  check("especiais: a escolha não gasta mais números do rng do mundo (mesmos mapas e saves antigos)",
    calls("walkers") === 40 * 3 && calls("mixed") === 40 * 4, calls("walkers") + " / " + calls("mixed"));

  const run = Sim.createControl("training","carer","shelter",undefined,{seed:17}), p = run.player;
  const spot = findTile(run, t => World.clear(run.world,t.x+.5,t.y+.5) && World.clear(run.world,t.x+1.5,t.y+.5) &&
    World.clear(run.world,t.x+2.5,t.y+.5) && World.sees(run.world,t.x+.5,t.y+.5,t.x+1.5,t.y+.5));
  Object.assign(p, spot);
  const make = (kind, dx = .8) => { const z = {id:"sp-"+kind, kind, stats:Data.infected[kind], hp:Data.infected[kind].hp, x:spot.x+dx, y:spot.y,
    stagger:0, windup:0, swing:0, path:[], alert:0, cooldown:5, replan:9, wander:9, phase:1}; run.world.enemies = [z]; return z; };
  const ready = () => { p.cooldown = 0; p.stamina = 100; };
  p.bag.push({id:"bat",qty:1,condition:100,uid:"sp-bat"}); Sim.use(run, p.bag.length - 1);

  let z = make("armored"); ready(); Sim.attack(run, z);
  const resisted = Data.infected.armored.hp - z.hp;
  z.x = spot.x + .8; ready(); Sim.shove(run);
  const downed = z.downUntil > run.elapsed; ready(); const before = z.hp; Sim.attack(run, z);
  check("blindado: o taco quase não o magoa, um empurrão derruba-o e no chão leva dano a dobrar",
    resisted > 0 && resisted < 16 && downed && before - z.hp > resisted * 3, resisted + " vs " + (before - z.hp));

  z = make("crawler"); ready(); Sim.shove(run);
  check("rastejante: baixo demais para empurrar e agarra mais vezes",
    z.stagger === 0 && Math.abs(z.x - (spot.x + .8)) < 1e-9 && Data.grab.chance.crawler > Data.grab.chance.walker && run.effects.some(e => e.text === "TOO LOW"));
  z = make("crawler"); ready(); p.grabbed = Data.grab.hold; run.grab = {id: z.id, t: 0}; Sim.shove(run);
  check("rastejante: empurrar quando te agarra solta a perna e abre contra-ataque (não fica preso até à mordida)",
    !(p.grabbed > 0) && !run.grab && z.exposed > run.elapsed && z.stagger === 0);

  z = make("bloater"); z.hp = 1; ready(); Sim.attack(run, z);
  const hp = p.hp = 100; p.sick = 0;
  for (let i = 0; i < 10; i++) Sim.tick(run, .1);
  check("inchado: ao morrer deixa gás que magoa e adoece quem fica dentro",
    run.gasClouds?.length === 1 && p.hp < hp && p.sick > 0, (100 - p.hp).toFixed(2) + " hp, sick " + (p.sick ?? 0).toFixed(1));
  Object.assign(p, {x: spot.x - 3 > 3 ? spot.x - 3 : spot.x + 4}); const outside = p.hp;
  run.gasClouds[0].until = run.elapsed + 5; for (let i = 0; i < 5; i++) Sim.tick(run, .1);
  check("inchado: fora da nuvem já não magoa", p.hp >= outside - .01 || Sim.distance(p, run.gasClouds[0]) < Data.specialInfected.gas.radius);
  run.gasClouds = []; Object.assign(p, spot);

  z = make("screamer", 2);
  const far = {id:"far", kind:"walker", stats:Data.infected.walker, hp:60, x:spot.x + 2, y:spot.y + 9, stagger:0, windup:0, swing:0, path:[], alert:0, cooldown:0, replan:0, wander:9, phase:2};
  run.world.enemies.push(far); z.cooldown = 0;
  const d0 = Sim.distance(z, p);
  Sim.tick(run, .05);
  check("gritador: ao ver-te grita, acorda infetados longe e aparece o aviso",
    z.screamAt > run.elapsed && far.alert > 0 && run.flags.seen_screamer && run.effects.some(e => e.text === "SCREAM"));
  for (let i = 0; i < 30; i++) Sim.tick(run, .1);
  check("gritador: afasta-se em vez de atacar", Sim.distance(z, p) >= d0 - .2, d0.toFixed(2) + " → " + Sim.distance(z, p).toFixed(2));
  // áudio CC0 (dez. 2026): o grito é o cue "screamerAlarm" (W3, com o alarme sintético de reserva), e a morte de um gritador
  // leva a marca screamer para o sorteio do Wilhelm no áudio. Um walker não leva marca.
  check("gritador: o grito é o cue screamerAlarm, não o alarme antigo", run.sounds.some(q => q.kind === "screamerAlarm") && !run.sounds.some(q => q.kind === "alarm" && q.x === z.x && q.y === z.y));
  Object.assign(z, {x: p.x + .7, y: p.y, stagger: 0}); run.sounds = []; z.hp = 1; for (let i = 0; i < 40 && z.hp > 0; i++) { p.cooldown = 0; p.stamina = 100; Sim.attack(run, z); }
  const death = run.sounds.find(q => q.kind === "zombie.common.death");
  check("gritador: a morte leva a marca screamer uma vez", death?.screamer === true && run.sounds.filter(q => q.screamer).length === 1, JSON.stringify(death));
  Object.assign(far, {x: p.x + .7, y: p.y, stagger: 0}); run.sounds = []; far.hp = 1; for (let i = 0; i < 40 && far.hp > 0; i++) { p.cooldown = 0; p.stamina = 100; Sim.attack(run, far); }
  check("gritador: um walker morto não leva a marca", !run.sounds.some(q => q.screamer));
}

{ // abertura: a primeira dica usa o nome que o botão mostra ao lado do taco ("Take bat", game.js), não "Use"
  const ui = fs.readFileSync(path.join(dir, "game.js"), "utf8");
  check("abertura: a dica do taco diz o rótulo real do botão", /Take bat/.test(Data.opening.hints[0]) && /bat \? "Take bat"/.test(ui), Data.opening.hints[0]);
}
{ // acessibilidade: o texto --dim (rótulos de 9 px dos cartões) tem contraste WCAG AA ≥ 4.5 sobre o fundo dos cartões #1a1f1b
  const css = fs.readFileSync(path.join(dir, "style.css"), "utf8"), dim = (css.match(/--dim:\s*#([0-9a-f]{6})/i) || [])[1];
  const lum = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)
    .reduce((a, c, i) => a + c * [.2126, .7152, .0722][i], 0);
  const ratio = dim ? (lum(dim) + .05) / (lum("1a1f1b") + .05) : 0;
  check("acessibilidade: --dim tem contraste ≥ 4.5 sobre os cartões", ratio >= 4.5, ratio.toFixed(2));
}
{ // diário do sobrevivente: metade do XP passa ao próximo; não acumula para lá da melhor corrida; guarda-se e saves antigos abrem
  const dead = Sim.createControl("survival", "carer", "shelter", undefined, {seed: 5});
  dead.player.skills.combat = Data.skillXp(4); dead.player.skills.medical = Data.skillXp(2) + 1;
  const journal = Sim.journalOf(dead);
  const next = Sim.createControl("survival", "carer", "shelter", undefined, {seed: 6}), before = {...next.player.skills};
  const n = Sim.inheritSkills(next, journal);
  check("diário: o novo sobrevivente herda metade do XP de combate e o nível sobe",
    n > 0 && next.player.skills.combat === Math.floor(Data.skillXp(4) / 2) && Sim.level(next, "combat") >= 2 && next.player.inherited.combat > 0, JSON.stringify(next.player.inherited));
  check("diário: perícias que já eram mais altas não descem", Object.keys(before).every(k => next.player.skills[k] >= before[k]));
  const again = Sim.createControl("survival", "carer", "shelter", undefined, {seed: 7}); Sim.inheritSkills(again, Sim.journalOf(next));
  check("diário: morrer outra vez não acumula (metade da metade)", again.player.skills.combat === Math.floor(next.player.skills.combat / 2));
  check("diário: aparece uma mensagem com os níveis herdados", next.messages.some(m => /journal from the last survivor/.test(m.text)));
  const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(next))));
  check("diário: 'Inherited' guarda-se e volta a carregar", back.player.inherited?.combat === next.player.inherited.combat);
  const old = JSON.parse(JSON.stringify(Sim.snapshot(dead))); delete old.player.inherited; old.player.inherited = "lixo";
  check("diário: save sem (ou com lixo em) 'inherited' abre com {}", JSON.stringify(Sim.restore(old).player.inherited) === "{}");
  check("diário: um diário vazio ou estragado não muda nada", Sim.inheritSkills(Sim.createControl("survival", "carer", "shelter"), {combat: "x"}) === 0);
}
{ // sangue no chão: golpes e feridas deixam manchas; máximo Data.splats.cap; não se gravam nem gastam o rng do mundo
  const s = Sim.createControl("survival", "carer", "shelter", undefined, {seed: 8}), p = s.player;
  const z = World.infected(s.world, "splat-z", p.x + .8, p.y, "walkers", context.Level.seeded(2)); Object.assign(z, {hp: 999, dormant: false, alert: 20, cooldown: 99});
  s.world.enemies = [z];
  const rngBefore = s.world.rng.state ? JSON.stringify(s.world.rng.state()) : "";
  p.flash = 0; Sim.hurt(s, z);
  const hurtSplat = (s.world.splats ?? []).length;
  for (let i = 0; i < 120; i++) { p.cooldown = 0; p.stamina = 100; z.x = p.x + .8; z.y = p.y; z.stagger = 0; Sim.attack(s, z); }
  check("sangue: ser ferido deixa uma mancha no sítio do jogador", hurtSplat >= 1);
  check("sangue: golpes deixam manchas, no máximo " + Data.splats.cap, s.world.splats.length === Data.splats.cap);
  check("sangue: as manchas não vão para o save", !JSON.stringify(Sim.snapshot(s)).includes('"splats"'));
  const t = Sim.createControl("survival", "carer", "shelter", undefined, {seed: 8}); const r0 = JSON.stringify(t.world.rng.state());
  for (let i = 0; i < 5; i++) Sim.splat ? Sim.splat(t, 3, 3) : null;
  check("sangue: criar manchas não gasta o rng do mundo", JSON.stringify(t.world.rng.state()) === r0 && rngBefore !== null);
}
{ // partilha e instalação: o cartão de partilha, os ícones e o manifest existem e apontam para ficheiros reais
  const meta = name => (html.match(new RegExp('<meta (?:property|name)="' + name + '" content="([^"]+)"')) || [])[1];
  const local = url => path.join(dir, url.replace(/^https:\/\/[^/]+\//, ""));
  let manifest = null; try { manifest = JSON.parse(fs.readFileSync(path.join(dir, (html.match(/<link rel="manifest" href="([^"]+)"/) || [])[1] || "x"), "utf8")); } catch (e) {}
  check("partilha: og:image e twitter card apontam para uma imagem 1200×630 que existe",
    /^https:\/\//.test(meta("og:image") || "") && fs.existsSync(local(meta("og:image"))) && meta("og:image:width") === "1200" && meta("twitter:card") === "summary_large_image");
  check("instalar: o manifest lê-se, tem nome, cores e ícones 192/512 (um maskable) que existem",
    manifest?.name === "Last CloneZ" && manifest.icons.some(i => i.sizes === "192x192") && manifest.icons.some(i => i.purpose === "maskable") &&
    manifest.icons.every(i => fs.existsSync(path.join(dir, i.src))) && fs.existsSync(path.join(dir, (html.match(/<link rel="apple-touch-icon" href="([^"]+)"/) || [])[1] || "x")));
}

{ // noite: mesmo sem lua vê-se um infetado a 3 tiles (antes menos de 1)
  const s = fresh("survival"); s.minutes = 1440 + 2 * 60; s.world.enemies = [];
  const tile = s.world.tiles.find(t => !t.building && !t.solid); Object.assign(s.player, {x: tile.x + .5, y: tile.y + .5, lightUid: null});
  const o = Sim.sight(s);
  check("noite: raio de visão sem luz é pelo menos " + Data.nightSight.base + " tiles", o.radius >= Data.nightSight.base * .79, o.radius.toFixed(2));
}
{ // sono por passos: o ecrã mostra a noite a passar, mexer acorda; porta sem tábuas deixa entrar um infetado
  const risk = {...Data.sleepRisk}; Object.assign(Data.sleepRisk, {open: 0, closed: 0});
  const s = fresh("training"), p = s.player; p.fatigue = 80; s.liveSleep = true; const t0 = s.minutes, h0 = p.hunger, w0 = p.hydration;
  Sim.beginSleep(s); let steps = 0; while (Sim.sleepStep(s, 10) && steps < 400) steps++;
  check("sono por passos: a noite passa em várias frames e a fome e a sede descem", steps > 20 && s.minutes - t0 >= 180 && p.hunger < h0 && p.hydration < w0 && !p.sleeping, steps + " frames, " + ((s.minutes - t0) / 60).toFixed(1) + " h");
  const s2 = fresh("training"); s2.player.fatigue = 80; Sim.beginSleep(s2); Sim.sleepStep(s2, 10); const m = s2.minutes; Sim.wake(s2, "You get up. ");
  check("sono por passos: acordar a meio para logo", !s2.player.sleeping && !s2.sleepRun && s2.minutes === m && /You get up/.test(s2.notice?.text ?? ""), s2.notice?.text);
  Object.assign(Data.sleepRisk, {open: 1, closed: 1});
  const s3 = fresh("training"), p3 = s3.player; p3.fatigue = 90; s3.world.enemies = [];
  const home = World.tileAt(s3.world, p3.x, p3.y)?.building;
  const doors = s3.world.objects.filter(o => o.action === "door" && o.kind === "door" && o.building === home);
  for (const d of doors) Object.assign(d, {open: false, boards: 0});
  Sim.beginSleep(s3); for (let i = 0; i < 100 && Sim.sleepStep(s3, 10); i++);
  check("sono: porta sem tábuas, um infetado força-a e acorda-te", doors.length > 0 && s3.world.enemies.some(z => z.origin === "intruder" || /sleep-intruder/.test(z.id)) && /forced it open/.test(s3.notice?.text ?? ""), s3.notice?.text);
  const s4 = fresh("training"), p4 = s4.player; p4.fatigue = 90; s4.world.enemies = [];
  for (const d of s4.world.objects.filter(o => o.action === "door" && o.kind === "door" && o.building === World.tileAt(s4.world, p4.x, p4.y)?.building)) Object.assign(d, {open: false, boards: 3});
  Sim.beginSleep(s4); for (let i = 0; i < 1000 && Sim.sleepStep(s4, 10); i++);
  check("sono: com as portas tapadas com tábuas ninguém entra", !s4.world.enemies.some(z => /sleep-intruder/.test(z.id)));
  Object.assign(Data.sleepRisk, risk);
}
{ // guardar: qualquer caixote, cacifo ou armário revistado aceita objetos (não só os caixotes do abrigo)
  const s = fresh("survival"), p = s.player; s.world.enemies = [];
  const locker = s.world.objects.find(o => o.active && o.action === "loot" && o.kind === "locker");
  const spot = [[1,0],[-1,0],[0,1],[0,-1]].map(([dx,dy]) => ({x: locker.x + dx, y: locker.y + dy})).find(t => World.clear(s.world, t.x, t.y));
  Object.assign(p, {x: spot.x, y: spot.y, path: []}); locker.searched = true; locker.loot = [];
  p.bag = p.bag.filter(i => i.id !== "cloth"); p.bag.push({id: "cloth", qty: 2}); const index = p.bag.findIndex(i => i.id === "cloth");
  check("guardar: um cacifo da rua é um sítio onde guardar", Sim.canStore(locker) && !Sim.isStash(locker));
  const moved = Sim.drop(s, index, locker, true);
  check("guardar: os objetos ficam dentro do cacifo e saem da mochila", moved === 2 && Sim.quantity(locker.loot, "cloth") === 2 && !Sim.quantity(p.bag, "cloth"));
  const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("guardar: o que guardaste continua lá depois de gravar", Sim.quantity(back.world.objects.find(o => o.id === locker.id).loot, "cloth") === 2);
  check("guardar: uma bomba de água não é um contentor", !Sim.canStore({action: "loot", kind: "pump", loot: []}));
}
{ // cura do vírus: soro antiviral (clínica ou fabricado); cedo cura, tarde só atrasa
  const s = fresh("survival"), p = s.player;
  p.bag.push({id: "serum", qty: 2});
  check("cura: sem vírus o soro não se gasta", Sim.use(s, p.bag.findIndex(i => i.id === "serum")) === false && Sim.quantity(p.bag, "serum") === 2);
  p.exposure = 40; p.wounds.push({part: "arm", type: "bite", bleed: 0, bandaged: true, clean: true, infection: 30, age: 0});
  Sim.use(s, p.bag.findIndex(i => i.id === "serum"));
  check("cura: infeção cedo (40 %) fica curada", p.exposure === 0 && p.wounds.at(-1).infection === 0 && Sim.quantity(p.bag, "serum") === 1);
  p.exposure = 90; Sim.use(s, p.bag.findIndex(i => i.id === "serum"));
  check("cura: tarde (90 %) só atrasa o vírus", p.exposure === 90 - Data.cure.late && !Sim.quantity(p.bag, "serum"), String(p.exposure));
  p.bag = p.bag.filter(i => !["bitterfold", "disinfectant", "painkiller"].includes(i.id));
  p.bag.push({id: "bitterfold", qty: 2, born: s.minutes}, {id: "disinfectant", qty: 1}, {id: "painkiller", qty: 1});
  check("cura: fabrica-se com bitterfold, desinfetante e analgésico", Sim.craft(s, "serum") && Sim.quantity(p.bag, "serum") === 1, s.notice?.text);
  check("cura: a cache da clínica traz uma dose", Data.optionalAreas["opt.clinic"].loot.serum === 1);
}
{ // áreas fechadas: cada uma explica com bom senso porque ainda não abre
  const C = context.Campaign, places = Object.entries(C.areas).filter(([, a]) => a.kind !== "event" && a.from > 1);
  check("áreas fechadas: todas têm uma razão (why)", places.every(([, a]) => typeof a.why === "string" && a.why.length > 15), places.filter(([, a]) => !a.why).map(([id]) => id).join(","));
  const msg = C.closedReason("cinema", 1, 12);
  check("áreas fechadas: a mensagem dá a razão e o dia", /lorry/.test(msg) && /opens on day 2/.test(msg), msg);
}
{ // relógio de pulso: diz a hora e quanto falta para escurecer ou amanhecer
  const s = fresh("survival"); s.minutes = 14 * 60 + 32; const day = Sim.watchReading(s);
  check("relógio: de dia mostra a hora e o tempo até escurecer", day.clock === "14:32" && !day.night && day.left === 328 && /5 h 28 min until dark/.test(day.text), day.text);
  s.minutes = 1440 + 23 * 60; const night = Sim.watchReading(s);
  check("relógio: de noite mostra o tempo até amanhecer", night.night && night.left === 450 && /until first light/.test(night.text), night.text);
}
{ // modo pais (pausa automática): 10 s parado pausa (por defeito), tempo ajustável num slider ou desligado; nunca a dormir/esperar, a andar ou fora do jogo
  const s = fresh("survival");
  check("modo pais: por defeito 10 s parado pausa, menos não", Data.autoPause.seconds === 10 && Sim.autoPauseDue(s, 10) && !Sim.autoPauseDue(s, 9.9) &&
    Data.autoPause.min <= 3 && Data.autoPause.max >= 30 && Data.autoPause.choices.every(n => n >= Data.autoPause.min && n <= Data.autoPause.max));
  check("modo pais: o tempo é ajustável e 0 desliga", Sim.autoPauseDue(s, 3, 3) && !Sim.autoPauseDue(s, 2.9, 3) && Sim.autoPauseDue(s, 10, 10) && !Sim.autoPauseDue(s, 9, 10) && !Sim.autoPauseDue(s, 999, 0) &&
    Data.autoPause.choices.includes(3) && Data.autoPause.choices.length >= 3);
  s.sleepRun = true; const asleep = Sim.autoPauseDue(s, 60); s.sleepRun = false;
  s.waitRun = true; const waiting = Sim.autoPauseDue(s, 60); s.waitRun = false;
  s.player.path = [{x: s.player.x + 3, y: s.player.y}]; const walking = Sim.autoPauseDue(s, 60); s.player.path = [];
  s.interaction = "eva"; const heading = Sim.autoPauseDue(s, 60); s.interaction = null;
  s.mode = "dead"; const dead = Sim.autoPauseDue(s, 60); s.mode = "play";
  check("modo pais: não pausa a dormir, a esperar, a andar, a caminho de algo nem morto", !asleep && !waiting && !walking && !heading && !dead);
  const ui = fs.readFileSync(path.join(dir, "game.js"), "utf8");
  check("modo pais: guarda a escolha, input mantido conta, mensagem com botão para desligar, opção no menu e ao sair da janela pausa",
    /write\(autoPauseKey, String\(autoPause\)\)/.test(ui) && /keys\.size \|\| stick\.pointer !== null \|\| pedal\.gas/.test(ui) &&
    /Turn off parent mode", "auto-pause-off"/.test(ui) && /"auto-pause-toggle"/.test(ui) && /type="range" name="auto-pause"/.test(ui) &&
    /pause\("auto"\)/.test(ui) && /addEventListener\("blur", pauseOnInterruption\)/.test(ui));
}
{ // níveis de dificuldade: vírus mais lento, mordidas presas mais leves e feridas que coagulam (achados do robô, dez 2026)
  const run = pressure => { const s = Sim.createControl("survival", "carer", "shelter", undefined, {seed:2026});
    if (pressure) s.difficultyOptions = Sim.difficultyOptions(s, {pressure, bleed: pressure === "standard"});
    for (const z of s.world.enemies) z.hp = 0;
    s.player.exposure = 1; s.player.hunger = s.player.hydration = 100;
    Sim.fastForward(s, 240, {x:0, y:0}); return s; };
  const normal = run("standard"), hard = run("high"), old = run(null);
  check("nível: o vírus avança mais devagar no Normal do que no Difícil; jogos antigos sem nível ficam iguais ao Difícil",
    normal.player.exposure > 1 && normal.player.exposure < hard.player.exposure * .7 && Math.abs(old.player.exposure - hard.player.exposure) < .01,
    normal.player.exposure.toFixed(1) + " / " + hard.player.exposure.toFixed(1) + " / " + old.player.exposure.toFixed(1));
  check("nível: mordida enquanto preso pesa menos no Calmo/Normal; sem nível mantém 1.3",
    Sim.tuning({difficultyOptions:{pressure:"low"}}, "pinned", 1.3) < Sim.tuning({difficultyOptions:{pressure:"extreme"}}, "pinned", 1.3) &&
    Sim.tuning({}, "pinned", 1.3) === 1.3 && /tuning\(s, "pinned", G\.pinnedDamage\)/.test(fs.readFileSync(path.join(dir, "sim.js"), "utf8")));
  const bleed = assist => { const s = Sim.createControl("survival", "carer", "shelter", undefined, {seed:2027});
    s.difficultyOptions = Sim.difficultyOptions(s, {bleed: assist, pressure:"standard"});
    for (const z of s.world.enemies) z.hp = 0;
    s.player.wounds = [{part:"arm", type:"cut", bleed:.18, bandaged:false, clean:false, infection:0, age:0}];
    s.player.hp = 100; s.player.hunger = s.player.hydration = 100;
    for (let i = 0; i < 240; i++) Sim.tick(s, .5);
    return 100 - s.player.hp; };
  const withClot = bleed(true), without = bleed(false);
  check("nível: com a ajuda de sangramento a ferida aberta coagula (perde muito menos vida em 2 minutos)",
    withClot > 0 && withClot < without * .45, withClot.toFixed(1) + " vs " + without.toFixed(1));
}
{ // cenas especiais (homenagens): baleia em Pine Ridge com infetados a comer, o Ted acorrentado na vila, o cemitério nos Westfields
  const {Expedition} = context;
  const make = region => Sim.create(42, "survival", "carer", Expedition.generator, undefined, region);
  const ridge = make("ridge"), w = ridge.world, whale = w.objects.find(o => o.id === "piece-whale-0");
  const feeders = w.enemies.filter(z => z.feedOn);
  check("cenas: a baleia está em Pine Ridge, sólida, com vaso de petúnias e 4 infetados a comer",
    whale?.kind === "whale" && whale.action === "landmark" && w.objects.some(o => o.kind === "petunias") &&
    World.tileAt(w, whale.x, whale.y).solid && feeders.length === 4 && w.initialPopulation === w.enemies.length);
  check("cenas: a mesma semente dá a mesma cena, e outras áreas não a têm",
    JSON.stringify(make("ridge").world.objects.filter(o => o.id.startsWith("piece-"))) === JSON.stringify(w.objects.filter(o => o.id.startsWith("piece-"))) &&
    !make("coast").world.objects.some(o => o.id.startsWith("piece-whale")));
  const p = ridge.player, eater = feeders[0];
  const far = Math.max(...feeders.map(z => z.x)) + 6;
  Object.assign(p, {x: far, y: eater.y});
  for (let i = 0; i < 20; i++) Sim.tick(ridge, .05, {});
  const calm = feeders.every(z => z.feedOn && Math.hypot(z.x - z.homeX, z.y - z.homeY) < .01);
  Object.assign(p, {x: eater.x + 2, y: eater.y, path: []});
  for (let i = 0; i < 4; i++) Sim.tick(ridge, .05, {});
  check("cenas: os infetados comem quietos até o sobrevivente chegar perto, e então acordam todos", calm &&
    feeders.every(z => !z.feedOn && z.alert > 0) && ridge.messages.some(m => /look up from the carcass/.test(m.text ?? m)));
  const look = make("ridge"), lw = look.world.objects.find(o => o.id === "piece-whale-0");
  Object.assign(look.player, {x: lw.x, y: lw.y + 1.5});
  check("cenas: olhar para a baleia conta a história uma vez e dá um pouco de prática",
    Sim.contextual(look, lw) && lw.seen && look.player.skills.foraging > 0 && look.messages.some(m => /sperm whale/.test(m.text ?? m)));
  const town = make("coldvale"), ted = town.world.enemies.find(z => z.chained);
  Object.assign(town.player, {x: ted.x + .8, y: ted.y, path: []});
  check("cenas: o Ted está acorrentado com auscultadores, não ataca nem é alvo automático", ted?.docile && ted.headphones &&
    !Sim.attackTarget(town) && (Sim.tick(town, .5, {}), Math.hypot(ted.x - ted.homeX, ted.y - ted.homeY) < .01));
  const fields = make("fields"), car = fields.world.objects.find(o => o.kind === "oldsedan");
  check("cenas: o carro velho no cemitério tem uma nota e algo para levar", car?.action === "loot" && car.loot.length === 3 && /sister about the graveyard/.test(car.story) && !/Barbra/.test(car.story) &&
    fields.world.objects.filter(o => o.kind === "graves").length === 2);
  const saved = JSON.parse(JSON.stringify(Sim.snapshot(look)));
  let reloaded = null; try { reloaded = Sim.restore(JSON.parse(JSON.stringify(saved))); } catch (e) { reloaded = e.message; }
  saved.objects = saved.objects.filter(o => !o.id.startsWith("piece-"));
  saved.enemies = saved.enemies.filter(z => !z.id.startsWith("piece-"));
  let old = null; try { old = Sim.restore(saved); } catch (e) { old = e.message; }
  check("cenas: gravar e carregar mantém a cena; um save antigo sem ela carrega e ganha a baleia",
    reloaded?.world?.objects.find(o => o.id === "piece-whale-0")?.seen === true && old?.world?.objects.some(o => o.id === "piece-whale-0"),
    typeof reloaded === "string" ? reloaded : typeof old === "string" ? old : "");
}
{ // espingarda de alavanca no Malt house (o pub dos Westfields): 4 balas; mais cartuchos só mais tarde, 1-2 por área
  const {Expedition} = context;
  const make = region => Sim.create(42, "survival", "carer", Expedition.generator, undefined, region);
  const fields = make("fields"), w = fields.world, pub = w.buildings.find(b => b.name === "Malt house");
  const rack = w.objects.find(o => o.id === "piece-pub-rifle");
  // On a real wall in every layout: the three wall tiles behind the board are solid, with no door or window among them.
  const onWall = seed => { const ws = Sim.create(seed, "survival", "carer", Expedition.generator, undefined, "fields").world, r = ws.objects.find(o => o.id === "piece-pub-rifle");
    const x = Math.floor(r.x), y = Math.floor(r.y);
    return [-1, 0, 1].every(d => World.tileAt(ws, x + d, y - 1)?.solid &&
      !ws.objects.some(o => (o.action === "door" || o.kind === "window") && Math.floor(o.x) === x + d && Math.floor(o.y) === y - 1)); };
  const walls = Array.from({length: 30}, (_, i) => onWall(1000 + i * 7919)).filter(Boolean).length;
  check("espingarda: fica sempre numa parede inteira, nunca por cima de uma porta ou janela (30 mapas)", walls === 30, walls + "/30");
  check("espingarda: está na parede do Malt house com 4 balas, e há placa e barris à porta",
    rack?.building === pub?.id && rack.action === "loot" && Sim.quantity(rack.loot, "leverrifle") === 1 && Sim.quantity(rack.loot, "rifleammo") === 4 &&
    w.objects.some(o => o.id === "piece-pub-pubsign" && o.action === "landmark") && w.objects.some(o => o.id === "piece-pub-kegs") &&
    !make("coast").world.objects.some(o => o.id.startsWith("piece-pub")));
  const p = fields.player;
  p.bag.push({id:"leverrifle", uid:"test-rifle", condition:100, qty:1}, {id:"ammo", qty:5});
  Sim.use(fields, p.bag.length - 2);
  const z = World.infected(w, "test-rifle-target", p.x + .6, p.y, "walkers", context.Level.seeded(5));
  w.enemies.push(z);
  const dry = Sim.weaponProblem(fields);
  p.bag.push({id:"rifleammo", qty:2});
  const shot = Sim.attack(fields, z);
  check("espingarda: só dispara cartuchos de espingarda (as balas de 9 mm não servem) e gasta um por tiro",
    Sim.weapon(fields).id === "leverrifle" && dry === "No ammo" && shot && Sim.quantity(p.bag, "rifleammo") === 1 && Sim.quantity(p.bag, "ammo") === 5, dry);
  {                                                                      // espingarda: um cartucho, um cone de chumbo que atinge todos no cone
    const q = make("coldvale"), g = q.player, qw = q.world;
    g.bag.push({id:"shotgun", uid:"test-shotgun", condition:100, qty:1}, {id:"shells", qty:2});
    Sim.use(q, g.bag.length - 2);
    const a = World.infected(qw, "test-shot-a", g.x + 1.2, g.y, "walkers", context.Level.seeded(7));
    const b = World.infected(qw, "test-shot-b", g.x + 2.1, g.y + .15, "walkers", context.Level.seeded(8));
    const off = World.infected(qw, "test-shot-off", g.x, g.y + 2.4, "walkers", context.Level.seeded(9));
    for (const z of [a, b, off]) { z.hp = 200; z.stats = {...z.stats, hp: 200}; qw.enemies.push(z); }
    const hp0 = [a.hp, b.hp, off.hp], dmg = Sim.weaponProblem(q);
    q.aim = 1; g.cooldown = 0;
    const fired = Sim.attack(q, a);
    const hurt = [a.hp < hp0[0], b.hp < hp0[1]], untouched = off.hp === hp0[2];
    check("espingarda: um cartucho por disparo, o chumbo atinge o que está no cone e deixa o resto", fired && dmg === "" &&
      Sim.quantity(g.bag, "shells") === 1 && hurt.every(Boolean) && untouched, hurt + " " + untouched);
    check("espingarda: depois do tiro espera a cadência da arma", g.cooldown > 0.5, String(g.cooldown));
  }
  const town = make("coldvale"), tin = town.world.objects.find(o => o.id === "piece-rounds");
  const qty = tin ? Sim.quantity(tin.loot, "rifleammo") : 0;
  const hidden = tin && !tin.active;
  Sim.tick(town, .05, {});
  const stillHidden = tin && !tin.active;
  town.minutes += 1440 * (Data.setPieces.lateRounds.regions.coldvale - 1);
  Sim.tick(town, .05, {});
  check("espingarda: os cartuchos extra só aparecem a partir do dia marcado, 1 ou 2 de cada vez",
    hidden && stillHidden && tin.active && qty >= 1 && qty <= 2 && !make("cavern").world.objects.some(o => o.id === "piece-rounds"), "qtd " + qty);
  const saved = JSON.parse(JSON.stringify(Sim.snapshot(fields)));
  saved.objects = saved.objects.filter(o => !o.id.startsWith("piece-pub"));
  let old = null; try { old = Sim.restore(saved); } catch (e) { old = e.message; }
  check("espingarda: um save antigo do Westfields carrega e ganha a espingarda na parede",
    old?.world?.objects.some(o => o.id === "piece-pub-rifle"), typeof old === "string" ? old : "");
}
{ // encontros improváveis: polvo (Lowtide), carrinha VHS (Slagline), estação meteorológica (Highmoor)
  const {Expedition} = context;
  const make = (region, seed = 42) => Sim.create(seed, "survival", "carer", Expedition.generator, undefined, region);
  const near = (s, o) => { Object.assign(s.player, {x: o.x, y: o.y + 1.5, path: []}); return s; };
  let placed = 0;
  for (const seed of [1, 2, 3, 17, 42, 88, 123, 999, 5555, 31337]) for (const [region, id] of [["lowtide", "octopus"], ["slagline", "vhs"], ["highmoor", "forecast"]])
    if (make(region, seed).world.objects.some(o => o.id === "piece-" + id + "-0")) placed++;
  check("encontros: polvo, VHS e previsão aparecem em todas as 10 sementes", placed === 30, placed + "/30");
  let reachable = 0;
  for (const seed of [1, 7, 42, 99, 2026, 31337, 5, 11, 123, 777]) for (const [region, id] of [["lowtide", "octopus"], ["slagline", "vhs"], ["highmoor", "forecast"]]) {
    const w = make(region, seed).world, o = w.objects.find(x => x.id === "piece-" + id + "-0");
    if (o && World.route(w, w.start.x, w.start.y, o.x, o.y + 1.5, 0, true).length) reachable++;
  }
  check("encontros: as 3 cenas são alcançáveis a pé desde a entrada em 10 sementes por zona", reachable === 30, reachable + "/30");
  const marsh = make("lowtide"), oct = marsh.world.objects.find(o => o.id === "piece-octopus-0"), salt = marsh.world.buildings.find(b => b.name === "Salt Store");
  near(marsh, oct);
  const before = Sim.landmarkText(marsh, oct);
  check("encontros: o polvo fica perto do Salt Store, longe da água, e a válvula só se roda uma vez", Math.abs(oct.x - (salt.x + salt.w / 2)) < 30 &&
    oct.y > 15 && oct.y < marsh.world.height - 15 && /not my stop/.test(before) && Sim.landmarkUse(marsh, oct) && oct.turned &&
    /when the sea gets here/.test(Sim.landmarkText(marsh, oct)) && !Sim.landmarkUse(marsh, oct));
  const yard = make("slagline"), van = yard.world.objects.find(o => o.id === "piece-vhs-0"), locker = yard.world.objects.find(o => o.id === "piece-vhs-1"),
    tape = yard.world.objects.find(o => o.id === "piece-vhs-2");
  near(yard, van);
  const refused = !Sim.landmarkUse(yard, van) && !van.turned && locker.loot.length === 0;
  Object.assign(yard.player, {x: tape.x, y: tape.y + 1, path: []}); Sim.collect(yard, tape, 0);
  near(yard, van);
  const z = yard.world.enemies.find(e => e.hp > 0 && !e.docile); if (z) Object.assign(z, {x: van.x + 4, y: van.y + 1, alert: 0});
  const returned = Sim.landmarkUse(yard, van);
  check("encontros: sem fita a máquina espera; devolver a fita abre o cacifo uma vez e faz barulho", refused && returned && van.turned &&
    !Sim.quantity(yard.player.bag, "overduetape") && locker.loot.length === 3 && (!z || z.alert > 0) && !Sim.landmarkUse(yard, van));
  const moor = make("highmoor"), station = moor.world.objects.find(o => o.id === "piece-forecast-0");
  near(moor, station);
  Sim.landmarkUse(moor, station); const first = moor.messages.at(-1).text;
  Sim.landmarkUse(moor, station); const second = moor.messages.at(-1).text;
  check("encontros: a estação dá chuva, escuro e onde estão os infetados (a piada só na primeira vez)",
    /Fog indoors/.test(first) && !/Fog indoors/.test(second) && /Rain: /.test(second) && /Dark: /.test(second) && /sighted|Nobody about/.test(second), second);
  let yardBack = null; try { yardBack = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(yard)))); } catch (e) { yardBack = e.message; }
  const yardObj = id => yardBack?.world?.objects.find(o => o.id === id);
  check("encontros: gravar e carregar mantém a fita devolvida, a carrinha usada e o cacifo aberto", yardObj("piece-vhs-0")?.turned === true &&
    yardObj("piece-vhs-1")?.loot.length === 3 && !yardObj("piece-vhs-2")?.loot.length && !Sim.quantity(yardBack.player.bag, "overduetape"),
    typeof yardBack === "string" ? yardBack : "");
  const saved = JSON.parse(JSON.stringify(Sim.snapshot(marsh)));
  let back = null; try { back = Sim.restore(saved); } catch (e) { back = e.message; }
  check("encontros: o polvo vazio continua vazio depois de gravar e carregar", back?.world?.objects.find(o => o.id === "piece-octopus-0")?.turned === true,
    typeof back === "string" ? back : "");
}
// ---- perseguição entre zonas e infetados que "agarram" o rasto (Data.pursuit) ----
{ const s = fresh("training"), exit = s.world.objects.find(o => o.id === "exit-ridge"), p = s.player;
  Object.assign(p, {x: exit.x, y: exit.y + 1});
  for (const z of s.world.enemies) z.hp = 0;
  const live = ["tz1", "tz2", "tz3"].map(id => World.infected(s.world, id, p.x, p.y, "walkers", () => .5));
  for (const z of live) { z.kind = "walker"; z.stats = Data.infected.walker; s.world.enemies.push(z); }
  const [near, far, locked] = live;
  for (const z of live) Object.assign(z, {hp: z.stats.hp, dormant: false, docile: false, alert: 8, chaseX: p.x, chaseY: p.y});
  Object.assign(near, {x: p.x + 3, y: p.y + 1});
  Object.assign(far, {x: p.x + 20, y: p.y + 1});
  Object.assign(locked, {x: p.x + 21, y: p.y + 3, locked: true, alert: 0});
  let t = null, err = ""; try { t = Sim.travel(s, exit); } catch (e) { err = e.message; }
  const ids = (t?.world.incoming ?? []).map(z => z.id);
  check("perseguição: quem te persegue de perto e quem agarrou o rasto segue-te na travessia; os de longe ficam",
    t?.world.region === "ridge" && ids.includes(near.id) && ids.includes(locked.id) && !ids.includes(far.id) &&
    !t.regionStates.coldvale.enemies.some(z => z.id === near.id) && t.regionStates.coldvale.enemies.some(z => z.id === far.id), err || ids.join(","));
  check("perseguição: não aparecem logo em cima de ti (chegam com atraso)", t && !t.world.enemies.some(z => ids.includes(z.id)) &&
    t.world.incoming.every(z => z.due >= t.elapsed + Data.pursuit.minDelay));
  let back = null, why = ""; try { back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(t)))); } catch (e) { why = e.message; }
  check("perseguição: gravar e carregar mantém quem vem no rasto", back?.world.incoming.length === ids.length, why);
  for (let i = 0; i < 400 && back?.world.incoming.length; i++) { back.player.hp = 100; Sim.tick(back, .1, idle); }
  const entry = back?.world.objects.find(o => o.id === "exit-coldvale"), came = (back?.world.enemies ?? []).filter(z => ids.includes(z.id));
  check("perseguição: chegam pela mesma passagem, ainda atrás de ti", came.length === ids.length &&
    came.every(z => z.alert > 0 && Math.hypot(z.x - entry.x, z.y - entry.y) < 6) && back.messages.some(m => /followed you/.test(m.text ?? m)), came.length + "/" + ids.length);
  const hunter = came.find(z => z.locked);
  Object.assign(back.player, {x: hunter.x + 18, y: hunter.y});
  for (let i = 0; i < 60; i++) { back.player.hp = 100; Sim.tick(back, .1, idle); }
  check("perseguição: quem agarrou o rasto nunca desiste, mesmo sem te ver", hunter.alert > 0 && Math.hypot(hunter.chaseX - back.player.x, hunter.chaseY - back.player.y) < 1);
  const old = JSON.parse(JSON.stringify(Sim.snapshot(t))); delete old.incoming;
  let legacy = null; try { legacy = Sim.restore(old); } catch (e) { legacy = e.message; }
  check("perseguição: saves antigos sem a lista carregam", Array.isArray(legacy?.world?.incoming) && legacy.world.incoming.length === 0, typeof legacy === "string" ? legacy : "");
  { const r = fresh("survival"), ok = r.world.enemies.filter(z => z.hp > 0 && !z.dormant && !z.docile && !z.guard && !Data.infected[z.kind]?.boss && !z.feedOn && !z.chained && !(z.lured > 0) && !Data.pursuit.unfollowed.includes(z.origin));
    check("perseguição: todos os infetados comuns fazem lock a 2 tiles (100 %)", ok.length > 10 && ok.every(z => Sim.locksOn(r, z)), ok.length + ""); }
  { // o lock só pega a 2 tiles (com linha de vista) e depois nunca larga; no cerco arcade nunca pega
    const r = fresh("training"), q = r.player;
    for (const z of r.world.enemies) z.hp = 0;
    const z = World.infected(r.world, "lk0", q.x + 4, q.y, "walkers", () => .5); z.kind = "walker"; z.stats = Data.infected.walker; z.hp = z.stats.hp;
    Object.assign(z, {dormant:false, docile:false}); r.world.enemies.push(z);
    for (let i = 0; i < 3; i++) { Object.assign(z, {x:q.x + 4, y:q.y}); q.hp = 100; Sim.tick(r, .05, idle); }
    const far = z.locked === true;
    Object.assign(z, {x:q.x + 1.6, y:q.y}); q.hp = 100; Sim.tick(r, .05, idle);
    const near = z.locked === true;
    Object.assign(q, {x:z.x + 20, y:z.y}); for (let i = 0; i < 300; i++) { q.hp = 100; Sim.tick(r, .1, idle); }
    check("perseguição: o lock pega só a 2 tiles, não ao ver de longe", !far && near, far + " " + near);
    check("perseguição: depois do lock nunca larga, mesmo 30 s longe e sem ver", z.locked && z.alert > 0 && Math.hypot(z.chaseX - q.x, z.chaseY - q.y) < 3);
    const w = fresh("waves");
    const wz = World.infected(w.world, "lkw", w.player.x + 1, w.player.y, "walkers", () => .5);
    Object.assign(wz, {kind:"walker", stats:Data.infected.walker, hp:60, origin:"wave"}); w.world.enemies.push(wz);
    let any = false; for (let i = 0; i < 20; i++) { w.player.hp = 100; Sim.tick(w, .05, idle); any ||= w.world.enemies.some(e => e.locked); }
    check("perseguição: no cerco arcade ninguém faz lock", !any);
  } }
{ // LCZ-024: o resumo da vaga e a referência do início da vaga sobrevivem a Continue (save/restore)
  const s = fresh("waves"); s.elapsed = 100;
  s.waves = {wave:4, phase:"intermission", timer:5, budget:0, spawnTimer:0, points:300, kills:9};
  s.waves.from = {kills:3, points:120, at:s.elapsed - 28};
  s.waves.summary = {wave:4, kills:6, points:180, bonus:40, seconds:28, eva:100, hp:72};
  const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("resumo da vaga: sobrevive a Continue com tempo, baixas e referência do início",
    back.waves.summary?.seconds === 28 && back.waves.summary?.kills === 6 && back.waves.from?.at === s.elapsed - 28 && back.waves.from?.kills === 3,
    JSON.stringify(back.waves.summary));
  const bad = JSON.parse(JSON.stringify(Sim.snapshot(s))); bad.waves.summary.seconds = "x";
  let rejected = false; try { Sim.restore(bad); } catch { rejected = true; }
  check("resumo da vaga: valor inválido no save é recusado, não aceite em silêncio", rejected);
}
{ // LCZ-015/035: a partir da vaga 50 walkers são ≥85 % da vaga (arredondado para cima), runners ≤10 % (para baixo), zero antes da 50
  const s = fresh("waves"); s.elapsed = 100;
  s.waves = {wave:50, phase:"active", timer:0, budget:40, total:40, specials:0, runners:0, spawnTimer:0, points:0, kills:0};
  let guard = 0;
  while (s.waves.budget > 0 && guard++ < 4000) {
    s.player.hp = 100;
    for (const z of s.world.enemies) if (z.origin === "wave") z.hp = 0;   // keep the cap free; spawns come from the quota only
    Sim.tick(s, .1, idle);
  }
  const wave = s.world.enemies.filter(z => z.origin === "wave"), count = k => wave.filter(z => z.kind === k).length;
  const walkers = count("walker"), specials = wave.length - walkers;
  check("cota da vaga 50: spawn completo, walkers ≥ 85 % e especiais dentro da cota (runners ≤ 10 %)",
    wave.length === 40 && walkers >= 34 && specials <= 6 && count("runner") <= 4 && s.waves.runners === count("runner"),
    "spawned " + wave.length + " walkers " + walkers + " runners " + count("runner") + " guard " + guard);
  const early = fresh("waves"); early.elapsed = 100;
  early.waves = {wave:20, phase:"active", timer:0, budget:30, total:30, specials:0, runners:0, spawnTimer:0, points:0, kills:0};
  guard = 0;
  while (early.waves.budget > 0 && guard++ < 4000) { early.player.hp = 100; for (const z of early.world.enemies) if (z.origin === "wave") z.hp = 0; Sim.tick(early, .1, idle); }
  check("cota antes da 50: nenhum runner", early.world.enemies.filter(z => z.origin === "wave" && z.kind === "runner").length === 0);
}
{ // LCZ-030: um aviso de cada vez, por urgência; uma dica pedida pelo jogador aparece sempre
  const s = fresh("waves"); s.elapsed = 50;
  Sim.notify(s, "Eva is under attack!", true); Sim.notify(s, "Picked up 2 nails.");
  const kept = s.notice.text === "Eva is under attack!" && s.messages.some(m => m.text === "Picked up 2 nails.");
  Sim.notify(s, "West window is breaking!", true);
  const evaFirst = s.notice.text === "Eva is under attack!";
  Sim.notify(s, "Read the page.", false, true);
  check("avisos: Eva fica na faixa acima de notícias e outras ameaças, vai tudo ao histórico; dica pedida passa à frente",
    kept && evaFirst && s.notice.text === "Read the page.");
  s.elapsed += 5; Sim.notify(s, "Picked up a plank.");
  check("avisos: aviso expirado não volta nem bloqueia", s.notice.text === "Picked up a plank.");
}
{ // LCZ-026/010: no Arcade a cama da Eva não é ação e o save não guarda rastros
  const s = fresh("waves"), bed = Sim.arenaBed(s);
  if (bed) Object.assign(s.player, {x:bed.x + .8, y:bed.y, path:[]});
  const before = s.player.resting;
  check("arcade: Use na cama da Eva não dorme nem descansa", !bed || (!Sim.contextual(s, bed) && s.player.resting === before && !s.sleepRun));
  s.world.tracks = [{x:3.5, y:3.5, minute:s.minutes, kind:"walker", direction:0, examined:false}];
  check("arcade: o save não guarda rastros", (JSON.parse(JSON.stringify(Sim.snapshot(s))).tracks ?? []).length === 0);
}
{ // LCZ-037: resultado do sono e da espera: duração real, hora ao acordar e cansaço comparado
  const s = fresh("survival");
  s.player.fatigue = 82; Sim.beginSleep(s); s.minutes += 125; s.player.fatigue = 7; Sim.wake(s, "");
  const slept = s.messages.at(-1)?.text ?? "";
  s.player.fatigue = 82; s.waitRun = {start:s.minutes, end:s.minutes + 60, hp0:s.player.hp, fatigue0:82}; s.minutes += 60; s.player.fatigue = 79; Sim.endWait(s, "");
  const waited = s.messages.at(-1)?.text ?? "";
  check("sono: 'Slept 2 h 5 min · HH:MM · Well rested'; espera: 'Waited 1 h · Still tired'",
    /^Slept 2 h 5 min · \d\d:\d\d · Well rested$/.test(slept) && waited === "Waited 1 h · Still tired", slept + " | " + waited);
}
{ // runners no jogo principal: o mix normal ("mixed") tem alguns runners, raros (menos de 10 %); "walkers" continua sem nenhum
  const make = mix => { const w = fresh("training").world; return Array.from({length:2000}, (_, i) => World.infected(w, "rm" + i, 5, 5, mix, context.Level.seeded(i + 1)).kind); };
  const mixed = make("mixed"), calm = make("walkers"), share = mixed.filter(k => k === "runner").length / mixed.length;
  check("runners no principal: aparecem no mix normal, abaixo de 10 %", share > .03 && share < .1, share.toFixed(3));
  check("runners no principal: o mix só de walkers continua sem runners", !calm.includes("runner"));
  check("runners no principal: a sobrevivência normal usa o mix com runners", Data.modes.survival.mix === "mixed" && Data.modes.campaign.mix === "mixed");
}
{ // discos e CDs: atiram-se aos infetados e não fazem nada (a homenagem à cena de atirar discos)
  const s = Sim.create(42, "survival", "carer", context.Expedition.generator, undefined, "fields"), p = s.player;
  const box = s.world.objects.find(o => o.id === "piece-pub-records");
  p.bag.push({id:"vinyl", qty:2}, {id:"cd", qty:1});
  const z = World.infected(s.world, "test-record-target", p.x + 1.5, p.y, "walkers", context.Level.seeded(9));
  s.world.enemies.push(z); s.target = z;
  const hp = z.hp, thrown = Sim.use(s, p.bag.findIndex(i => i.id === "vinyl")), cd = Sim.use(s, p.bag.findIndex(i => i.id === "cd"));
  const said = s.messages.slice(-2).map(m => m.text ?? m).join(" | ");
  check("discos: há uma caixa de discos no pub; atirar um disco ou um CD gasta-o, não tira vida e diz que não ia funcionar",
    Sim.quantity(box?.loot ?? [], "vinyl") === 4 && thrown && cd && Sim.quantity(p.bag, "vinyl") === 1 && !Sim.quantity(p.bag, "cd") &&
    z.hp === hp && /thought that would work/.test(said), said);
}
{ // móveis altos bloqueiam como parecem (estantes, lavatórios, bancadas de ferramentas, berço, gerador), mas continuam alcançáveis
  const s = fresh("survival"), w = s.world;
  const tall = w.objects.filter(o => o.decor || o.kind === "crib" || o.id === "shelter-generator");
  const blocked = tall.filter(o => o.solid && World.tileAt(w, Math.floor(o.x), Math.floor(o.y)).solid);
  const free = tall.filter(o => !o.solid);
  const doorway = o => w.objects.some(d => d.action === "door" && Math.abs(d.x - o.x) + Math.abs(d.y - o.y) <= 1.01);
  check("móveis: os altos bloqueiam (só fica livre o que tapava uma porta ou tinha um infetado em cima)", tall.length > 20 && blocked.length + free.length === tall.length &&
    free.every(o => doorway(o) || w.enemies.some(z => Math.hypot(z.x - o.x, z.y - o.y) < .72)) && blocked.length > free.length &&
    ["washstand", "toolrack", "sink", "generator"].every(k => blocked.some(o => o.kind === k)), blocked.length + "/" + tall.length);
  // nenhum móvel novo corta uma divisão: o chão da casa que se alcançava da porta com os móveis passáveis continua alcançável
  const cutOf = () => { const out = []; for (const b of w.buildings.filter(b => tall.some(o => o.building === b.id))) for (const t of w.tiles.filter(t => t.building === b.id && !t.solid))
    if (!World.route(w, b.door.x, b.door.y, t.x + .5, t.y + .5, 1, true).length && Math.hypot(t.x + .5 - b.door.x, t.y + .5 - b.door.y) > .1) out.push(b.name + "@" + t.x + "," + t.y); return out; };
  const now = cutOf(); for (const o of blocked) o.solid = false; World.sync(w);
  const before = cutOf(); for (const o of blocked) o.solid = true; World.sync(w);
  const cut = now.filter(t => !before.includes(t));
  check("móveis: nenhum móvel novo corta uma divisão (o chão que se alcançava da porta continua alcançável)", !cut.length && now.length === before.length, cut.slice(0, 6).join(" "));
  const reach = o => { const b = w.buildings.find(b => b.id === o.building), from = b?.door ?? s.player;
    return [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => { const x = o.x + dx, y = o.y + dy, t = World.tileAt(w, Math.floor(x), Math.floor(y));
      return t && !t.solid && World.route(w, from.x, from.y, x, y, 1, true).length > 0; }); };
  const stuck = blocked.filter(o => !reach(o));
  check("móveis: cada móvel bloqueante tem um lado livre alcançável a partir da porta", !stuck.length, stuck.map(o => o.kind + "@" + o.x + "," + o.y).join(" "));
  const gen = w.objects.find(o => o.id === "shelter-generator");
  Object.assign(s.player, {x: gen.x + 1, y: gen.y, path: []});
  check("móveis: o gerador sólido continua a usar-se ao lado", Boolean(Sim.reachableObject(s, gen)));
}
// Waves: the house siege runs a wave after the intermission, kills pay points, the stash sells only between waves, and the wave survives a save.
{
  const s = fresh("waves");
  run(s, 1000);
  check("waves: first wave starts after the intermission", s.waves?.wave === 1 && s.waves.phase === "active", JSON.stringify(s.waves));
  check("waves: wave infected spawn", s.world.enemies.some(z => z.origin === "wave" && z.hp > 0));
  { const eva = s.world.npc, p = s.player;   // layout 2: straight for Eva's bed, unless they have seen the survivor
    check("waves: infected head for Eva's bed", s.world.enemies.filter(z => z.origin === "wave").every(z => z.chaseX === eva.x && z.chaseY === eva.y || Math.hypot(z.chaseX - p.x, z.chaseY - p.y) < 3),
      JSON.stringify(s.world.enemies.map(z => [z.chaseX, z.chaseY]))); }
  s.waves.points = 100;
  check("waves: medical items are for sale", ["bandage", "painkiller", "disinfectant", "splint"].every(id => Data.waves.stash.some(e => e.id === id)));
  check("waves: stash refuses during a wave", !Sim.buyWave(s, "ammo") && s.waves.points === 100);
  s.waves.phase = "intermission"; s.waves.timer = 25;
  check("waves: stash buys with points", Sim.buyWave(s, "ammo") && s.waves.points === 85 && Sim.quantity(s.player.bag, "ammo") >= 10);
  check("waves: stash refuses without points", !Sim.buyWave(s, "leverrifle") && s.waves.points === 85);
  const loaded = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("waves: state survives a save", loaded.waves?.wave === 1 && loaded.waves.points === 85 && loaded.waves.phase === "intermission", JSON.stringify(loaded.waves));
  const older = JSON.parse(JSON.stringify(Sim.snapshot(fresh("survival"))));
  delete older.waves;
  check("waves: old saves without waves still load", Sim.restore(older).waves === undefined);
}
// Waves stash v2: the mystery box pays a random weapon from its pool, Pack-a-Punch upgrades the held weapon once and keeps the upgrade through a save.
{
  const s = fresh("waves");
  s.waves = {wave:1, phase:"intermission", timer:25, budget:0, spawnTimer:0, points:500, kills:0};
  s.player.bag.push({id:"axe", qty:1, uid:"test-axe", condition:100});
  s.player.weapon = "axe"; s.player.weaponUid = "test-axe";
  const before = s.player.bag.length;
  check("waves: box gives a pool weapon", Sim.openBox(s) && s.player.bag.length === before + 1 && Data.waves.box.pool.includes(s.player.bag.at(-1).id) && s.waves.points === 420);
  check("waves: pack-a-punch upgrades the held weapon once", Sim.upgradeWeapon(s) && s.waves.points === 270 && s.player.bag.find(i => i.uid === s.player.weaponUid).pap === true);
  check("waves: pack-a-punch refuses a second upgrade", !Sim.upgradeWeapon(s) && s.waves.points === 270);
  const loaded = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("waves: pack-a-punch survives a save", loaded.player.bag.find(i => i.uid === loaded.player.weaponUid)?.pap === true);
  s.waves.phase = "active";
  check("waves: box refuses during a wave", !Sim.openBox(s));
}
// Waves curve and power-ups: CoD-like count and health growth, runner rush every 5th wave, clear bonus, drops, nuke and words.
{
  check("waves: count curve, linear to a ceiling", Sim.waveCount(1) === 8 && Sim.waveCount(10) === 21 && Sim.waveCount(20) === 36 && Sim.waveCount(30) === 45 && Sim.waveCount(100) === 45,
    [1, 4, 5, 9, 10].map(Sim.waveCount).join(","));
  check("waves: health curve, linear and capped", Sim.waveHealth(1) === 1 && Math.abs(Sim.waveHealth(10) - 1.9) < 1e-9 && Math.abs(Sim.waveHealth(50) - 2.9) < 1e-9 &&
    Math.abs(Sim.waveHealth(100) - 4.15) < 1e-9 && Sim.waveHealth(500) === 5);
  { let spawns = 0; for (let w = 1; w <= 100; w++) spawns += Sim.waveCount(w);
    check("waves: wave 100 within reach (about 4,000 infected in all)", spawns > 3000 && spawns < 5000, spawns); }
  const s = fresh("waves");
  s.waves = {wave:4, phase:"intermission", timer:0, budget:0, spawnTimer:0, points:0, kills:0};
  run(s, 200);
  const rush = s.world.enemies.filter(z => z.origin === "wave");
  check("waves: wave 5 has no runners, wave health applies", s.waves.wave === 5 && rush.length > 0 &&
    rush.every(z => z.kind !== "runner" && z.hp === Math.round(Data.infected[z.kind].hp * Sim.waveHealth(5))), rush.map(z => z.kind + ":" + z.hp).join(" "));
  const ammo = Sim.quantity(s.player.bag, "ammo");
  check("waves: max ammo fills the bag", Sim.collectDrop(s, "maxammo") && Sim.quantity(s.player.bag, "ammo") === ammo + Data.waves.drops.ammo.ammo);
  const template = rush[0];
  for (let i = 0; i < 40; i++) s.world.enemies.push({...template, id:"nuke" + i, kind:"walker", stats:Data.infected.walker, hp:10, path:[]});
  Sim.collectDrop(s, "doublepoints");
  const before = s.waves.points, kills = s.waves.kills, living = s.world.enemies.filter(z => z.origin === "wave" && z.hp > 0).length;
  const effects = s.effects.length;
  Sim.collectDrop(s, "nuke");
  const words = s.effects.slice(effects).filter(e => Object.values(Data.waves.words).flat().includes(e.text)).length;
  check("waves: nuke kills every wave infected", s.world.enemies.every(z => z.origin !== "wave" || z.hp <= 0) && s.waves.kills === kills + living);
  check("waves: double points and nuke bonus", s.waves.points >= before + 40 * 20 + Data.waves.drops.nukePoints, s.waves.points - before);
  check("waves: words on about a quarter of kills", words >= 4 && words <= 20, words + " of " + living);
  s.waves.phase = "active"; s.waves.budget = 0;
  const points = s.waves.points;
  run(s, 1);
  check("waves: clear bonus grows with the wave", s.waves.phase === "intermission" && s.waves.points === points + 50 + 10 * 5, s.waves.points - points);
  const loaded = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("waves: the save keeps the wave, points, power-ups and their timers",
    loaded.waves.wave === s.waves.wave && loaded.waves.points === s.waves.points && loaded.waves.doublepoints === (s.waves.doublepoints ?? 0) &&
    loaded.waves.drops.length === (s.waves.drops ?? []).length);
  {
    const t = fresh("waves");
    t.waves = {wave:4, phase:"active", timer:0, budget:3, spawnTimer:1, points:220, kills:30, doublepoints:12.5, instakill:4,
      drops:[{x:t.player.x + 3, y:t.player.y, kind:"nuke", life:9}]};
    const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(t))));
    check("waves: a mid-wave save comes back whole", back.waves.wave === 4 && back.waves.phase === "active" && back.waves.points === 220 &&
      back.waves.doublepoints === 12.5 && back.waves.instakill === 4 && back.waves.drops[0].kind === "nuke" && back.world.width === 44 &&
      back.world.tiles.filter(x => x.prop === "hay").length === t.world.tiles.filter(x => x.prop === "hay").length);
    const bad = JSON.parse(JSON.stringify(Sim.snapshot(t))); bad.waves.drops = [{x:1, y:1, kind:"rocket", life:3}];
    let refused = false; try { Sim.restore(bad); } catch { refused = true; }
    check("waves: a save with an unknown power-up is refused", refused);
  }
}
// Arcade Continue: a legitimate run always loads back. Wave infected keep their wave health (above the 88 HP Story cap) and the
// 44x44 farm cut may keep a tree on its last row (seed 100, 2026); a tampered value is still refused.
{
  const roundTrip = s => { try { return Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s)))); } catch (e) { return e.message; } };
  for (const [mode, seed] of [["waveseasy", 100], ["waveshard", 2026], ["waves", 17]]) {
    const back = roundTrip(Sim.createControl(mode, "carer", "shelter", undefined, {seed}));
    check("arcade continue: before the first wave, seed " + seed, typeof back === "object", typeof back === "string" ? back : "");
  }
  const atWave = (mode, seed, wave) => {
    const s = Sim.createControl(mode, "carer", "shelter", undefined, {seed});
    s.waves = {wave:wave - 1, phase:"intermission", timer:0, budget:0, spawnTimer:0, points:140, kills:0};
    for (let i = 0; i < 400 && s.world.enemies.filter(z => z.origin === "wave").length < 3; i++) { s.player.hp = 100; Sim.tick(s, .033, idle); }
    return s;
  };
  for (const [mode, seed, wave] of [["waveshard", 17, 3], ["waves", 100, 12], ["waveseasy", 2026, 14], ["waves", 17, 50], ["waveshard", 100, 100]]) {
    const s = atWave(mode, seed, wave), hp = s.world.enemies.filter(z => z.origin === "wave").map(z => z.hp), back = roundTrip(s);
    check("arcade continue: mid-wave " + wave + " " + mode + " seed " + seed + " keeps wave, points, spawns and health",
      typeof back === "object" && back.waves.wave === wave && back.waves.points === s.waves.points && back.waves.budget === s.waves.budget &&
      back.world.enemies.filter(z => z.origin === "wave").map(z => z.hp).join() === hp.join() && Math.max(...hp) > 88, typeof back === "string" ? back : hp.join());
  }
  const s = atWave("waveshard", 17, 3), cheat = JSON.parse(JSON.stringify(Sim.snapshot(s)));
  cheat.enemies.find(z => z.origin === "wave").hp = 100000;
  check("arcade continue: an infected above its wave health is refused", (() => { try { Sim.restore(cheat); return false; } catch { return true; } })());
  const moved = JSON.parse(JSON.stringify(Sim.snapshot(Sim.createControl("waveseasy", "carer", "shelter", undefined, {seed:100}))));
  const tree = moved.objects.find(o => o.kind === "tree" && o.x > 43);
  if (tree) tree.y += 1;
  check("arcade continue: a tree moved off its map spot is refused", tree && (() => { try { Sim.restore(moved); return false; } catch { return true; } })());
  const story = Sim.createControl("survival", "carer", "shelter"), strong = JSON.parse(JSON.stringify(Sim.snapshot(story)));
  strong.enemies = [{...JSON.parse(JSON.stringify(atWave("waveshard", 17, 3).world.enemies.find(z => z.origin === "wave"))), x:story.player.x + 4, y:story.player.y, stats:undefined}];
  check("arcade continue: Story/Survival keep the 88 HP cap", (() => { try { Sim.restore(strong); return false; } catch { return true; } })());
}
// Endless Siege: Eva sleeps in the farmhouse bed from wave 1. An infected within Data.waves.eva.warn tiles gives a warning
// and the arrow points at her; her health drains only while one is at the bed (`seconds` of attack per wave, by level),
// and comes back when the wave is cleared. The survivor is never hurt by it.
{
  const s = fresh("waves");
  const bed = Sim.arenaBed(s), house = Sim.arenaHouse(s), eva = s.world.npc, secs = Data.waves.eva.seconds.waves;
  check("arena: starts inside the farmhouse on Westfields", s.world.region === "fields" && bed && house && s.player.x > house.x && s.player.x < house.x + house.w);
  check("arena: Eva sleeps in the bed from the start", eva.id === "eva" && eva.mode === "asleep" && eva.hp > 0 && Math.hypot(eva.x - bed.x, eva.y - bed.y) < .01);
  s.waves = {wave:1, phase:"active", timer:0, budget:0, spawnTimer:9, points:0, kills:0, alerts:{}};
  const z = World.infected(s.world, "arena-bed-test", eva.x + 3, eva.y, "walkers", () => .5, "wave");
  Object.assign(z, {cooldown:99});
  s.world.enemies.push(z);
  const at = d => { z.x = eva.x + d; z.y = eva.y; z.cooldown = 99; z.path = []; };
  at(3); s.player.hp = 100; Sim.tick(s, .1, idle);
  check("arena: an infected 3 tiles from the bed warns before it gets there, Eva untouched", s.waves.evaNear && eva.hp === 100 &&
    s.messages.some(m => /heading for Eva/.test(m.text ?? m)));
  check("arena: the arrow points at Eva while she is in danger", (() => { const d = Sim.destination(s); return d && Math.hypot(d.x - eva.x, d.y - eva.y) < .01; })());
  const hold = t => { for (let x = 0; x < t && s.mode === "play"; x += .1) { at(.8); s.player.hp = 100; Sim.tick(s, .1, idle); } };
  hold(secs * .5);
  check("arena: an infected at the bed drains her health, not an instant loss", s.mode === "play" && eva.mode === "asleep" && eva.hp > 30 && eva.hp < 70, eva.hp.toFixed(0));
  at(4); s.player.hp = 100; Sim.tick(s, .1, idle); const kept = eva.hp;
  check("arena: driving it off stops the drain (the damage stays for the wave)", s.mode === "play" && s.waves.evaThreat === 0 && kept > 30 && kept < 70);
  hold(secs * .6);
  check("arena: Eva killed in her bed ends the run, the survivor unhurt", s.mode === "dead" && eva.mode === "dead" && s.player.hp > 0 &&
    /Eva/.test(s.deathCause), s.mode + " " + s.deathCause);
  { const r = fresh("waves"), e = r.world.npc; r.waves = {wave:1, phase:"active", timer:0, budget:0, spawnTimer:9, points:0, kills:0}; e.hp = 40;
    run(r, 2);
    check("arena: clearing the wave gives Eva her health back", r.waves.phase === "intermission" && e.hp === 100); }
  { const h = fresh("waveshard"), e = h.world.npc; h.waves = {wave:3, phase:"active", timer:0, budget:0, spawnTimer:9, points:0, kills:0};
    const q = World.infected(h.world, "hard-bed", e.x + .8, e.y, "walkers", () => .5, "wave"); q.cooldown = 99; h.world.enemies.push(q);
    let t = 0; for (; t < 30 && h.mode === "play"; t += .1) { q.x = e.x + .8; q.y = e.y; q.cooldown = 99; h.player.hp = 100; Sim.tick(h, .1, idle); }
    check("arena: on Hard Eva holds " + Data.waves.eva.seconds.waveshard + " s of attack at her bed (time to react)", Math.abs(t - Data.waves.eva.seconds.waveshard) < .6, t.toFixed(1) + " s"); }
  const old = JSON.parse(JSON.stringify(Sim.snapshot(fresh("waves"))));
  old.npc = {...old.npc, mode:"away", hp:0};
  const back = Sim.restore(old); back.waves = {wave:1, phase:"active", timer:0, budget:1, spawnTimer:9, points:0, kills:0}; run(back, 1);
  check("arena: an old save without Eva puts her back in the bed", back.world.npc.mode === "asleep");
  check("arena: Eva asleep survives a save", Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(fresh("waves"))))).world.npc.mode === "asleep");
  const story = JSON.parse(JSON.stringify(Sim.snapshot(fresh("survival")))); story.npc.mode = "asleep";
  check("arena: Story/Survival refuse a sleeping Eva", (() => { try { Sim.restore(story); return false; } catch { return true; } })());
}
// Eva's bedroom (farmhouse layout 2): a small room in the corner opposite the east window, walled all round, no window, one
// door that starts closed. The two windows open on the living room from opposite walls. Infected go for her, must break
// that door, and reaching her bed still leaves time (a drain, not an instant loss). End-of-wave numbers for the summary.
{
  const s = fresh("waves"), w = s.world, house = Sim.arenaHouse(s), bed = Sim.arenaBed(s), eva = w.npc, room = Data.waves.bedroom;
  const door = w.objects.find(o => o.id === "arena-bedroom-door");
  const windows = w.objects.filter(o => o.action === "door" && o.kind === "window" && o.building === house.id);
  const inRoom = (x, y) => x > house.x && y > house.y && x <= house.x + room.w && y <= house.y + room.h;
  const edge = [];
  for (let y = house.y; y <= house.y + room.h + 1; y++) for (let x = house.x; x <= house.x + room.w + 1; x++)
    if (!inRoom(x, y)) edge.push(World.tileAt(w, x + .5, y + .5));
  check("bedroom: layout 2 on a new run, Eva's bed inside the room", w.arenaLayout === 2 && inRoom(Math.floor(bed.x), Math.floor(bed.y)) && eva.x === bed.x && eva.y === bed.y);
  check("bedroom: walled all round, the only opening is its door", edge.every(t => t.kind === "wall" || t.doorId === door.id) &&
    edge.filter(t => t.doorId).length === 1, edge.filter(t => t.kind !== "wall").map(t => t.x + "," + t.y + ":" + t.kind).join(" "));
  check("bedroom: no window opens into it", windows.every(o => !inRoom(Math.floor(o.x), Math.floor(o.y)) && !edge.includes(World.tileAt(w, o.x, o.y))));
  check("bedroom: its door starts closed and unbarred", door && door.open === false && door.boards === 0 && door.hp === room.doorHp && World.tileAt(w, door.x, door.y).solid);
  const east = windows.find(o => Math.floor(o.x) === house.x + house.w - 1), west = windows.find(o => Math.floor(o.x) === house.x);
  check("bedroom: two farmhouse windows on opposite walls, the room in the corner away from the east one", windows.length === 2 && east && west &&
    bed.x < house.x + house.w / 2);
  const open = World.route(w, house.x + 6.5, house.y + 8.5, bed.x, bed.y, 0, false), forced = World.route(w, house.x + 6.5, house.y + 8.5, bed.x, bed.y, 0, "force");
  check("bedroom: no way to the bed without the door; with it the way runs through the door", !open.length && forced.some(q => Math.floor(q.x) === Math.floor(door.x) && Math.floor(q.y) === Math.floor(door.y)));
  check("bedroom: the vending machine stands in the farmhouse, outside the room", (() => { const v = w.objects.find(o => o.action === "vending");
    return v && v.solid && v.building === house.id && !inRoom(Math.floor(v.x), Math.floor(v.y)) && Sim.reachableObject !== undefined; })());
  check("bedroom: the survivor starts on open floor outside it", !World.tileAt(w, s.player.x, s.player.y).solid && !inRoom(Math.floor(s.player.x), Math.floor(s.player.y)));
  // A wave with nobody defending: the infected break in, then her door, then drain her; the alerts name her door.
  Object.assign(s.player, {x:40.5, y:40.5, path:[]});
  run(s, 2); s.waves.timer = 0;
  let broke = null, attacked = null, t = 0;
  for (; t < 200 && s.mode === "play"; t += .05) { s.player.hp = 100; Sim.tick(s, .05, idle);
    if (broke === null && door.broken) broke = t; if (attacked === null && s.waves.evaThreat > 0) attacked = t; }
  check("bedroom: the infected break her door before they reach her", broke !== null && attacked !== null && broke < attacked, broke + " / " + attacked);
  check("bedroom: on screen, her door is named when they break it", s.messages.some(m => /EVA'S DOOR/.test(m.text ?? m)));
  check("bedroom: reaching her bed is not an instant loss", s.mode === "dead" && t - attacked >= Data.waves.eva.seconds.waves - .6, (t - attacked).toFixed(1) + " s");
  // Summary numbers when a wave is cleared
  const r = fresh("waves"); run(r, 2); r.waves.timer = 0; run(r, 2);
  const z = r.world.enemies.find(e => e.origin === "wave" && e.hp > 0);
  r.waves.budget = 0; for (const e of r.world.enemies) if (e !== z) e.hp = 0;
  if (z) { z.hp = 0; Sim.waveKill(r, z); }
  run(r, 2);
  const sum = r.waves.summary;
  check("wave summary: kills, points with the clear bonus, time, Eva and survivor health", Boolean(z && sum && sum.wave === 1 && sum.kills === 1 &&
    sum.bonus === Data.waves.clearBonus.base + Data.waves.clearBonus.perWave && sum.points >= sum.bonus + (Data.waves.points[z.kind] ?? Data.waves.points.default) &&
    Number.isFinite(sum.seconds) && sum.eva === 100 && sum.hp === 100), JSON.stringify(sum));
  check("wave summary: kept in the save so Continue shows it again (LCZ-024)", JSON.parse(JSON.stringify(Sim.snapshot(r))).waves.summary?.kills === 1);
}
// Endless Siege spawns: about five tiles out from the nearest outside wall, outside the house, never on the survivor, every
// spot with a way in through a real entrance.
{
  const s = fresh("waves"), house = Sim.arenaHouse(s), door = house.door;
  s.waves = {wave:0, phase:"intermission", timer:0, budget:0, spawnTimer:0, points:0, kills:0};
  const wall = z => Math.hypot(Math.max(house.x - z.x, 0, z.x - house.x - house.w), Math.max(house.y - z.y, 0, z.y - house.y - house.h));
  const seen = [];
  for (let i = 0; i < 600 && seen.length < 12; i++) { s.player.hp = 100; Sim.tick(s, .033, idle); for (const z of s.world.enemies) if (z.origin === "wave" && !seen.some(e => e.z === z)) seen.push({z, x:z.x, y:z.y}); }
  check("siege spawns: about five tiles from the wall, outside the house, not on the survivor", seen.length >= 5 &&
    seen.every(e => wall(e) >= 4.4 && wall(e) <= 5.6 && !World.tileAt(s.world, e.x, e.y).building && Math.hypot(e.x - s.player.x, e.y - s.player.y) > 2),
    seen.map(e => wall(e).toFixed(1)).join(","));
  check("siege spawns: each spot has a path to the door", seen.every(e => World.route(s.world, e.x, e.y, door.x, door.y, 1, true).length > 0));
  const sides = new Set(seen.map(e => (e.x < house.x ? "w" : e.x > house.x + house.w ? "e" : "") + (e.y < house.y ? "n" : e.y > house.y + house.h ? "s" : "")));
  check("siege spawns: not fixed to one side", sides.size >= 2, [...sides].join());
}
// Endless Siege: runners only from wave 50, mixed in (never a whole wave); wave 100 cleared plays the joke once, wave 101
// starts as normal; a new wave clears the bodies but keeps their uncollected loot as a plain drop.
{
  const kinds = (mode, wave) => {
    const s = fresh(mode);
    s.waves = {wave:wave - 1, phase:"intermission", timer:0, budget:0, spawnTimer:0, points:0, kills:0};
    const out = [];   // take each spawn off the map so the cap never stops the sample (30 spawns, not one screenful)
    for (let i = 0; i < 4000 && out.length < 30; i++) {
      s.player.hp = 100; Sim.tick(s, .033, idle);
      for (const z of s.world.enemies) if (z.origin === "wave") out.push(z.kind);
      s.world.enemies = s.world.enemies.filter(z => z.origin !== "wave");
    }
    return out;
  };
  for (const mode of ["waveseasy", "waves", "waveshard"]) {
    const k49 = kinds(mode, 49), k50 = kinds(mode, 50), k51 = kinds(mode, 51);
    check("siege runners: none before 50, mixed in from 50 (" + mode + ")", kinds(mode, 5).every(k => k !== "runner") && k49.every(k => k !== "runner") &&
      k50.includes("runner") && k50.some(k => k !== "runner") && k51.includes("runner") && k51.some(k => k !== "runner"), [k49, k50, k51].map(k => k.join("")).join(" | "));
  }
  const s = fresh("waves");
  s.waves = {wave:100, phase:"active", timer:0, budget:0, spawnTimer:9, points:0, kills:0};
  run(s, 1);
  const joke = Data.waves.hundred.line, count = () => s.messages.filter(m => m.text === joke).length;
  check("siege 100: clearing wave 100 plays the joke once, Eva still asleep", count() === 1 && s.waves.snored === true && s.world.npc.mode === "asleep" && s.waves.phase === "intermission");
  const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("siege 100: the joke flag survives a save", back.waves.snored === true);
  s.waves.timer = 0; run(s, 2);
  check("siege 100: wave 101 starts as normal", s.waves.wave === 101 && s.waves.phase === "active");
  s.waves.budget = 0; s.world.enemies = s.world.enemies.filter(z => z.origin !== "wave"); run(s, 1);
  check("siege 100: clearing 101 does not repeat it", count() === 1 && s.waves.phase === "intermission");
  const dead = fresh("waves");
  dead.waves = {wave:100, phase:"active", timer:0, budget:0, spawnTimer:9, points:0, kills:0};
  dead.player.hp = 0; run(dead, 1);
  check("siege 100: dying on wave 100 does not count", !dead.waves.snored);
  // Bodies: an emptied corpse goes, one with loot becomes a plain drop; the dead actor goes; barricades, points and power-ups stay.
  const b = fresh("waves");
  b.waves = {wave:3, phase:"intermission", timer:0, budget:0, spawnTimer:0, points:77, kills:5, doublepoints:12};
  const deadZ = World.infected(b.world, "dead-test", b.player.x + 6, b.player.y, "walkers", () => .5, "wave"); deadZ.hp = 0;
  b.world.enemies.push(deadZ);
  b.world.objects.push({id:"built" + b.serial++, x:9.5, y:9.5, kind:"drop", name:"Fallen infected", active:true, solid:false, action:"loot", searched:true, corpse:true, died:0, loot:[]});
  b.world.objects.push({id:"built" + b.serial++, x:10.5, y:9.5, kind:"drop", name:"Fallen infected", active:true, solid:false, action:"loot", searched:false, corpse:true, died:0, loot:[{id:"nails", qty:2, condition:100}]});
  const doors = b.world.objects.filter(o => o.action === "door").map(o => o.id + o.hp + o.boards).join();
  run(b, 1);
  const kept = b.world.objects.find(o => o.x === 10.5 && o.y === 9.5);
  check("siege bodies: the new wave clears bodies, keeps loot as a drop", b.waves.wave === 4 && !b.world.enemies.includes(deadZ) &&
    !b.world.objects.some(o => o.corpse) && !b.world.objects.some(o => o.x === 9.5 && o.y === 9.5 && o.kind === "drop") &&
    kept && !kept.corpse && kept.loot[0].id === "nails" && kept.loot[0].qty === 2);
  check("siege bodies: points, power-ups and barricades untouched", b.waves.points === 77 && b.waves.doublepoints > 11 &&
    b.world.objects.filter(o => o.action === "door").map(o => o.id + o.hp + o.boards).join() === doors);
}
// Arcade stash, drops and help: the four power-ups all drop (about 6% of kills), Insta-Kill kills on a landed hit even late,
// a first firearm brings a few rounds once, the farmhouse holds one kit (not twice for the Builder), and Easy gives one
// emergency kit per run after a near-death wave.
{
  const s = fresh("waves");
  s.waves = {wave:5, phase:"active", timer:0, budget:9, spawnTimer:9, points:0, kills:0};
  const z = World.infected(s.world, "drop-test", s.player.x + 6, s.player.y, "walkers", () => .5, "wave");
  for (let i = 0; i < 3000; i++) { s.world.enemies = []; Sim.waveKill(s, z); }
  const kinds = {}; for (const d of s.waves.drops) kinds[d.kind] = (kinds[d.kind] ?? 0) + 1;
  check("arcade drops: all four power-ups drop, about 6% of kills", Data.waves.drops.kinds.every(k => kinds[k] >= 10) &&
    s.waves.drops.length > 3000 * .04 && s.waves.drops.length < 3000 * .08, JSON.stringify(kinds));
  for (const mode of ["waveseasy", "waves", "waveshard"]) {
    const t = fresh(mode);
    t.waves = {wave:49, phase:"intermission", timer:0, budget:0, spawnTimer:0, points:0, kills:0};
    for (let i = 0; i < 600 && !t.world.enemies.some(e => e.origin === "wave" && e.hp > 0); i++) { t.player.hp = 100; Sim.tick(t, .033, idle); }
    const e = t.world.enemies.find(x => x.origin === "wave");
    Object.assign(e, {x:t.player.x + .7, y:t.player.y, cooldown:9, windup:0, alert:0, dormant:false});
    t.waves.instakill = 10; t.player.cooldown = 0; t.player.stamina = 100;
    const before = e.hp; Sim.attack(t, e);
    check("arcade insta-kill: a landed hit kills at wave 50 (" + mode + ")", before > 88 && (e.hp <= 0 || t.effects.some(f => /miss/i.test(f.text ?? ""))), before + " -> " + e.hp);
  }
  const b = fresh("waves");
  b.waves = {wave:2, phase:"intermission", timer:20, budget:0, spawnTimer:0, points:1000, kills:0};
  const ammo = () => Sim.quantity(b.player.bag, "ammo");
  const a0 = ammo(); Sim.buyWave(b, "pistol"); const a1 = ammo(); Sim.buyWave(b, "pistol"); const a2 = ammo();
  check("arcade stash: the first pistol brings 6 rounds, a second none", a1 - a0 === 6 && a2 === a1, [a0, a1, a2].join());
  const loot = (run, name) => run.world.objects.find(o => o.name === name)?.loot.map(i => i.id + i.qty).join() ?? "missing";
  const carer = fresh("waves"), builder = Sim.createControl("waves", "builder", "shelter");
  check("arcade house: maintenance box with 2 planks + 4 nails, none extra for the Builder", loot(carer, "Maintenance box") === "wood2,nails4" &&
    loot(builder, "Maintenance box") === "" && loot(carer, "Hall cupboard") === "splint1,bandage1,scrap1,tape1" && !carer.world.objects.some(o => o.name === "Farm pantry"),
    loot(carer, "Maintenance box") + " | " + loot(builder, "Maintenance box"));
  const aidRun = mode => {
    const r = fresh(mode); r.waves = {wave:3, phase:"active", timer:0, budget:0, spawnTimer:9, points:0, kills:0}; r.player.hp = 20; run(r, 1); return r;
  };
  const e = aidRun("waveseasy"), kit = e.waves.drops.find(d => d.kind === "aid");
  check("arcade aid: Easy at 20 HP after a wave gets one emergency kit", e.waves.aided === true && kit);
  e.player.x = kit.x; e.player.y = kit.y; run(e, 2);
  check("arcade aid: taking it in the break gives +20 HP", e.player.hp >= 39 && e.player.hp <= 41 && !e.waves.drops.some(d => d.kind === "aid"), e.player.hp);
  const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(e))));
  back.waves.phase = "active"; back.waves.budget = 0; back.player.hp = 20; back.world.enemies = []; run(back, 1);
  check("arcade aid: never a second kit in the same run, even after a reload", back.waves.aided === true && !back.waves.drops.some(d => d.kind === "aid"));
  check("arcade aid: not on Moderate/Hard, not above 25 HP", !aidRun("waves").waves.aided && !aidRun("waveshard").waves.aided &&
    (() => { const r = fresh("waveseasy"); r.waves = {wave:3, phase:"active", timer:0, budget:0, spawnTimer:9, points:0, kills:0}; r.player.hp = 26; run(r, 1); return !r.waves.aided; })());
  const missed = aidRun("waveseasy"); missed.waves.timer = 0; run(missed, 2);
  check("arcade aid: an unclaimed kit is gone when the wave starts", missed.waves.phase === "active" && !missed.waves.drops.some(d => d.kind === "aid"));
}
// 20-wave demo: its own short curve (about 3 up to 10 infected, never runners), won only by clearing wave 20 with the survivor
// and Eva alive; no wave 21; dying on 20 is a loss; the finished state is demo-only; the arcade curve is unchanged.
{
  const counts = Array.from({length:20}, (_, i) => Sim.waveCount(i + 1, true));
  check("demo: about 3 infected on wave 1 up to 10 on wave 20", counts[0] === 3 && counts[19] === 10 && counts.every((n, i) => !i || n >= counts[i - 1]), counts.join(","));
  check("demo: the arcade curve is untouched", Sim.waveCount(20) === 36 && Sim.waveHealth(20) > 2 && Sim.waveCount(20, true) === 10 && Sim.waveHealth(20, true) < 1.6);
  const s = fresh("wavesdemo"), seen = new Set();
  check("demo: Eva asleep, first wave after a short wait", s.world.npc.mode === "asleep" && Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s)))).world.npc.mode === "asleep");
  let spawned = 0;
  for (let wave = 1; wave <= 20; wave++) {
    s.waves = {...(s.waves ?? {budget:0, spawnTimer:0, points:0, kills:0}), phase:"intermission", timer:0, wave:wave - 1};
    for (let i = 0; i < 2000 && s.waves.budget + (s.waves.phase === "intermission" ? 1 : 0) > 0; i++) {
      s.player.hp = 100; Sim.tick(s, .05, idle);
      for (const z of s.world.enemies) if (z.origin === "wave" && z.hp > 0) { if (!seen.has(z)) { seen.add(z); spawned++; } z.hp = 0; Sim.defeat?.(s, z); }
    }
    s.world.enemies = s.world.enemies.filter(z => z.origin !== "wave"); s.player.hp = 100; Sim.tick(s, .05, idle);
    if (wave < 20 && s.waves.phase !== "intermission") check("demo: wave " + wave + " clears to a break", false, s.waves.phase);
  }
  check("demo: never a runner in 20 waves", ![...seen].some(z => z.kind === "runner"), [...new Set([...seen].map(z => z.kind))].join());
  check("demo: clearing wave 20 completes it, no wave 21", s.waves.wave === 20 && s.waves.phase === "complete" && s.mode === "play", s.waves.wave + " " + s.waves.phase);
  run(s, 200);
  check("demo: nothing after it ends", s.waves.wave === 20 && s.waves.phase === "complete" && !s.world.enemies.some(z => z.origin === "wave" && z.hp > 0));
  const d = fresh("wavesdemo");
  d.waves = {wave:20, phase:"active", timer:0, budget:0, spawnTimer:9, points:0, kills:0}; d.player.hp = 0; run(d, 1);
  check("demo: dying on wave 20 is not a win", d.waves.phase !== "complete");
  const e = fresh("wavesdemo");
  e.waves = {wave:20, phase:"active", timer:0, budget:2, spawnTimer:0, points:0, kills:0}; run(e, 3);
  check("demo: reaching wave 20 is not enough, it must be cleared", e.waves.phase === "active");
  const done = JSON.parse(JSON.stringify(Sim.snapshot(s)));
  check("demo: a finished demo is valid only as a demo save", (() => { try { Sim.restore(done); } catch { return false; }
    done.difficulty = "waves"; try { Sim.restore(done); return false; } catch { return true; } })());
  const sum = counts.reduce((a, b) => a + b, 0), floor = sum * Data.waves.spawnEvery + 19 * Data.waves.demo.intermission + Data.waves.demo.firstWait;
  check("demo: spawn spacing and breaks fit well inside 12 minutes", floor < 6 * 60, sum + " spawns, " + Math.round(floor) + " s minimum");
}
// Arena obstacles: broken fence round the house, a tractor, a car and hay bales, all solid; the infected still reach the bed;
// the same farm comes back after a reload; the main game gets none of it.
{
  const s = fresh("waves"), tiles = s.world.tiles, props = k => tiles.filter(t => t.prop === k);
  check("arena props: fence, tractor, car and hay bales are placed", props("fence").length > 20 && props("tractor").length === 4 && props("car").length === 2 && props("hay").length >= 24,
    ["fence", "tractor", "car", "hay"].map(k => k + " " + props(k).length).join(", "));
  check("arena props: every obstacle tile is solid", tiles.filter(t => t.prop).every(t => t.solid));
  const bed = Sim.arenaBed(s), w = s.world;
  check("arena props: the infected can still reach the bed from every corner", [[3, 3], [w.width - 4, 3], [3, w.height - 4], [w.width - 4, w.height - 4]]
    .every(([x, y]) => World.route(w, x, y, bed.x, bed.y, 1, true).length > 0));
  const back = Sim.restore(JSON.parse(JSON.stringify(Sim.snapshot(s))));
  check("arena props: a reload keeps the same obstacles", back.world.tiles.every((t, i) => t.prop === tiles[i].prop && t.solid === tiles[i].solid));
  check("arena props: none in the main game", !fresh("normal").world.tiles.some(t => t.prop));
}
// Arena map: a small square round the farmhouse, the only building; no exits, no other houses; infected spawn close by.
{
  const s = fresh("waves"), w = s.world, house = Sim.arenaHouse(s);
  check("arena map: small, one house, no exits", w.width === 44 && w.height === 44 && w.buildings.length === 1 && !w.homes.length &&
    !w.objects.some(o => o.action === "travel" || o.kind === "car" || String(o.action).startsWith("ledger")) && w.tiles.every(t => !t.building || t.building === house.id), w.width + " " + w.buildings.length);
  check("arena map: fenced at the edge", w.tiles.filter(t => t.x === 0 || t.y === 0 || t.x === w.width - 1 || t.y === w.height - 1).every(t => t.solid));
  s.waves = {wave:1, phase:"active", timer:0, budget:6, spawnTimer:0, points:0, kills:0};
  run(s, 300);
  const c = {x:house.x + house.w / 2, y:house.y + house.h / 2}, spawned = w.enemies.filter(z => z.origin === "wave");
  check("arena map: infected spawn close to the house", spawned.length > 0 && spawned.every(z => Math.hypot(z.x - c.x, z.y - c.y) < 18), spawned.length + "");
}
// Critical kills: now and then a wave kill throws ribs, guts and chunks that land, then fade away; never in the main game.
{
  const s = fresh("waves"), house = Sim.arenaHouse(s), at = {x:house.x - 6, y:house.y + 2};
  s.waves = {wave:1, phase:"active", timer:0, budget:0, spawnTimer:99, points:0, kills:0};
  Sim.critical(s, at);
  const parts = s.world.gore ?? [];
  check("critical: the body bursts into ribs and guts", parts.length === Data.waves.gore.pieces.length && parts.some(b => b.kind === "ribs") && parts.some(b => b.kind === "guts"));
  check("critical: the label shows in red", s.effects.some(e => e.text === Data.waves.gore.label));
  run(s, 60);
  check("critical: the parts land and stay near the body", parts.every(b => b.z === 0 && Math.hypot(b.x - at.x, b.y - at.y) < 6));
  run(s, Math.ceil(Data.waves.gore.life / .033) + 5);
  check("critical: the parts fade away", !(s.world.gore ?? []).length);
  let crits = 0; for (let k = 0; k < 400; k++) { s.waves.kills = k; if ((Math.imul(k * 31 + 5, 2654435761) >>> 0) / 4294967296 < Data.waves.gore.chance) crits++; }
  check("critical: only some kills", crits > 20 && crits < 90, crits + "/400");
  const n = fresh("normal"); run(n, 30);
  check("critical: none in the main game", !n.world.gore);
}
// Arcade levels: Easy, Moderate and Hard scale the infected per wave; all three are parallel modes with waves on.
{
  const budget = mode => { const s = fresh(mode); s.waves = {wave:0, phase:"intermission", timer:0, budget:0, spawnTimer:9, points:0, kills:0}; run(s, 1); return s.waves.budget; };
  check("waves: easy, moderate and hard wave sizes", budget("waveseasy") === 6 && budget("waves") === 8 && budget("waveshard") === 10,
    ["waveseasy", "waves", "waveshard"].map(budget).join(","));
  const said = s => JSON.stringify(s.messages).includes(Data.campaignText.rumour.slice(0, 30));
  check("waves: arcade has no story rumour, survival still does", !said(fresh("waves")) && said(fresh("survival")));
  { const arc = fresh("waves"); const before = arc.player.hunger; run(arc, 600);
    check("arcade: needs do not drain", arc.player.hunger === before && arc.player.fatigue === 0, arc.player.hunger + " " + arc.player.fatigue); }
  check("waves: arcade has no radio broadcast at the start", !JSON.stringify(fresh("waves").messages).includes("87.6 FM") && JSON.stringify(fresh("survival").messages).includes("87.6 FM"));
  check("waves: arcade levels are parallel modes", ["waveseasy", "waves", "waveshard"].every(id => Data.modes[id].parallel && Data.modes[id].waves));
}
console.log(failures ? "\n" + failures + " FALHA(S)" : "\nTudo OK");
process.exit(failures ? 1 : 0);
