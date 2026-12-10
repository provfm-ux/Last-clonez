// Teste de desempenho/regressão do renderer SEM browser (usa um canvas simulado que conta operações).
// Uso:  node tests/render-test.js [pasta-do-jogo=game] [--quiet]
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const args = process.argv.slice(2).filter(a => a !== "--quiet"), quiet = process.argv.includes("--quiet");
const dir = path.resolve(args[0] || "game");
const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
const files = [...html.matchAll(/<script src="([a-z-]+)\.js/g)].map(m => m[1]).filter(f => f !== "game");
const pascal = f => f.split("-").map(w => w[0].toUpperCase() + w.slice(1)).join("");
const counts = {};
let heldWeapon = null, heldWeaponAt = null;
const heldDraws = [];                                                  // centres of every held-weapon sprite drawn
const infectedFrames = [], survivorFrames = [], charDraws = [], charRequests = [], fxDraws = [];
const lookDraws = [];                                                       // zombie looks: recoloured sheets drawn (canvas.look = "file|look")
const putLog = [];                                                          // every putImageData (recoloured atlases)
let fakePixels = null;                                                      // (image, w, h) -> pixel data for getImageData, or null: no pixels
const bagPigments = new Set(["#3b2822","#c4875e","#985b40","#714534","#513629","#e0b784"]);
const bagPixels = [];
let lastTranslate = null;
const rotations = [];
const smokeFrames = [], canopyPositions = [], rippleFrames = [], propSprites = [], pieceBlits = {};
let beamOpacity = 1;
let sheetsLoading = false;
const labelTexts = [];
let lastBlit = null;
let spriteAlphas = null;                                                    // when an array: globalAlpha of each sprite blit and fillRect
let opLog = null;                                                           // when an array: order of label texts and sprite blits                                                  // images report their size but are still downloading
const mk = owner => new Proxy({globalAlpha:1, savedAlpha:[]}, {
  get(t, k) { if (k in t) return t[k]; if (k === "canvas") return {width: 1280, height: 720}; if (k === "measureText") return () => ({width: 10});
    if (k === "getImageData" && fakePixels) return (x, y, w, h) => { counts[k] = (counts[k] || 0) + 1; return {data: fakePixels(t.drawn, w, h)}; };
    if (k === "createImageData") return (width,height) => ({data:new Uint8ClampedArray(width*height*4)});
    if (k === "createRadialGradient" || k === "createLinearGradient") return () => { counts[k] = (counts[k] || 0) + 1; return {addColorStop() {}}; };
    return (...args) => {
      counts[k] = (counts[k] || 0) + 1;
      if (k === "fillText") labelTexts.push({text: args[0], alpha: t.globalAlpha, at: t.at});
      if (k === "translate") t.at = args;                                   // a label's anchor: marker() translates to it
      if (opLog && (k === "fillText" || k === "drawImage" && args.length === 9)) opLog.push(k === "fillText" ? "text:" + args[0] : "sprite");
      if (spriteAlphas && (k === "drawImage" && args.length === 9 || k === "fillRect")) spriteAlphas.push(t.globalAlpha);
      if (k === "drawImage" && args.length === 3) t.drawn = args[0];          // what getImageData reads back
      if (k === "putImageData" && owner) owner.pixels = args[0].data;
      if (k === "putImageData") putLog.push(args[0].data);
      if (k === "fillRect" && (t.fillStyle === "#afc1c66b" || t.fillStyle === "#879fa840")) rippleFrames.push(args);
      if (k === "fillRect" && bagPigments.has(t.fillStyle)) bagPixels.push(t.fillStyle);
      if (k === "translate" && !lastTranslate) lastTranslate = args;
      if (k === "rotate") rotations.push(args[0]);
      if (k === "save") t.savedAlpha.push(t.globalAlpha);
      if (k === "restore") t.globalAlpha = t.savedAlpha.pop() ?? 1;
      if (k === "drawImage" && args.length === 5) {
        if (args[0]?.width === 16 && args[0]?.height === 12) smokeFrames.push(args.slice(1));
        if (args[0]?.width === 104 && args[0]?.height === 104) counts.windowGlow = (counts.windowGlow ?? 0) + 1;
        if (args[0]?.width === 68 && args[0]?.height === 68) counts.fireWindow = (counts.fireWindow ?? 0) + 1;
        if (args[0]?.width === 206 && args[0]?.height === 206) counts.fireGlow = (counts.fireGlow ?? 0) + 1;
        if (args[0]?.width === 144 && args[0]?.height === 144) counts.mist = (counts.mist ?? 0) + 1;
        if (args[0]?.width === 256 && args[0]?.height === 256 && args[1] === -10) {
          counts.warmBeam = (counts.warmBeam ?? 0) + 1;
          beamOpacity = t.globalAlpha;
        }
      }
      if (k === "drawImage" && args.length === 3 && args[0]?.width === 54 && args[0]?.height === 61) canopyPositions.push(args[1]);
      if (k === "drawImage" && args.length === 3) { const key = args[0]?.width + "x" + args[0]?.height; pieceBlits[key] = (pieceBlits[key] || 0) + 1; }
      if (k === "drawImage" && args.length === 3 && args[0]?.width === 72 && args[0]?.height === 64) {
        counts.furnitureBlit = (counts.furnitureBlit || 0) + 1;
        propSprites.push(args[0]);
      }
      if (k === "drawImage" && args.length === 5) lastBlit = args;
      if (k === "drawImage" && args.length === 3 && args[0]?.width === 36 && args[0]?.height === 36) { heldWeapon = args[0]; heldWeaponAt = [args[1], args[2]]; heldDraws.push([args[1] + 18, args[2] + 18]); }
      if (k === "drawImage" && args.length === 9 && args[3] === 24 && args[4] === 40) {
        infectedFrames.push(args.slice(1, 7));
      }
      if (k === "drawImage" && args.length === 9 && typeof args[0]?._s === "string" && args[0]._s.includes("assets/characters/")) charDraws.push(args);
      if (k === "drawImage" && args.length === 9 && args[3] === 64 && args[4] === 48) fxDraws.push(Object.assign(args, {at: t.at}));   // a cell of the fx atlas
      if (k === "drawImage" && args.length === 9 && typeof args[0]?.look === "string") lookDraws.push(args);
      if (k === "drawImage" && args.length === 9 && args[3] === 36 && args[4] === 48) {
        counts.actorBlit = (counts.actorBlit || 0) + 1;
        survivorFrames.push(args.slice(1, 3).join(","));
      }
    }; },
  set(t, k, v) { if (k === "globalCompositeOperation" && v === "lighter") counts.lighter = (counts.lighter || 0) + 1; t[k] = v; return true; }});
const mkCanvas = () => { const canvas = {width: 0, height: 0, getContext: () => mk(canvas), getBoundingClientRect: () => ({left: 0, top: 0, width: 1280, height: 720}), style: {}, clientWidth: 160}; return canvas; };
const worldCanvas = mkCanvas();
const context = {console, Math: Object.assign(Object.create(Math), {random: (() => { let s = 3; return () => (s = s * 16807 % 2147483647) / 2147483647; })()}), Date, JSON, structuredClone, devicePixelRatio: 1,
  Image: class { naturalWidth = 672; naturalHeight = 800; get complete() { return !sheetsLoading; } },
  ResizeObserver: class { observe() {} }, document: {getElementById: id => id === "world" ? worldCanvas : id === "micro-zombie-atlas" ? {href:"micro-zombies.png"} : mkCanvas(), createElement: () => mkCanvas()}};
context.globalThis = context.window = context; vm.createContext(context);
let source = ""; for (const f of files) source += fs.readFileSync(path.join(dir, f + ".js"), "utf8").replace(/^"use strict";/, "") + `\n;globalThis.${pascal(f)}=${pascal(f)};\n`;
vm.runInContext(source, context);
const {Sim, View, World} = context;

let failures = 0;
const check = (name, ok, detail = "") => { if (!ok) failures++; if (ok && quiet) return; console.log((ok ? "PASS " : "FAIL ") + name + (detail ? "  [" + detail + "]" : "")); };
const reset = () => { for (const k of Object.keys(counts)) delete counts[k]; };
const per = (fn, n = 1) => { reset(); fn(n); return Object.fromEntries(Object.entries(counts).map(([k, v]) => [k, v / n])); };

const s = Sim.createControl("survival", "carer", "shelter"); View.prepare(s.world);
{ // Wreckage: burnt cars and litter in town, on open ground only, never on an exit or door, same list every time (view only).
  const list = View.dressing(s.world), wrecks = list.filter(d => d.kind.startsWith("w-wreck")), litter = list.filter(d => d.id.startsWith("litter-"));
  const doors = s.world.objects.filter(o => o.action === "door" || o.action === "travel");
  const ok = list.filter(d => d.id.startsWith("wreck-") || d.id.startsWith("litter-")).every(d => { const t = World.tileAt(s.world, d.x, d.y);
    return t && !t.solid && !t.building && !doors.some(o => Math.abs(o.x - d.x) < 1 && Math.abs(o.y - d.y) < 1); });
  check("wreckage: burnt cars and litter on open streets", wrecks.length >= 2 && litter.length >= 30 && ok, wrecks.length + " cars, " + litter.length + " litter");
}
{ // Autumn palette: grass turns ochre (red above blue, hue shifted from green), greys lose their green cast, alpha kept.
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), grass = rgb(View.autumn("#45553a")), asphalt = rgb(View.autumn("#484d43"));
  check("autumn palette: grass dries to ochre, asphalt stays grey", grass[0] > grass[2] + 20 && grass[0] >= grass[1] - 12 &&
    Math.max(...asphalt) - Math.min(...asphalt) < 14 && View.autumn("#10171090").endsWith("90"), grass + " / " + asphalt);
}
const home = s.world.buildings.find(b => b.compact);
const corner = home && context.World.tileAt(s.world, home.x, home.y);
const doorstep = home && context.World.tileAt(s.world, home.x - 1, home.y);
const wilderness = s.world.tiles.find(t => t.surface === "grass" && s.world.buildings.every(b =>
  b.type !== "home" || t.x < b.x - 2 || t.x >= b.x + b.w + 2 || t.y < b.y - 2 || t.y >= b.y + b.h + 2));
check("sangue no terreno: limitado à zona das casas",
  corner?.nearHome === true && doorstep?.nearHome === true && wilderness && !wilderness.nearHome);
check("paredes: o canto liga as duas paredes sem sobressair",
  corner?.wallOutline.some(([x]) => x === 1) &&
  corner.wallOutline.some(([, y]) => y === 1) &&
  corner.wallOutline.every(([x, y]) => x > 0 && y > 0));
const first = per(() => View.render(s, 0, 1 / 60));
s.blueprint = "test";
const point = View.locate(640 + 32 * 1.12, 720 * .54 + 16 * 1.12, s);
delete s.blueprint;
check("projeção isométrica 2:1: o centro do tile vizinho converte para o mundo",
  Math.abs(point.x - s.player.x - 1) < 1e-6 && Math.abs(point.y - s.player.y) < 1e-6);
const steady = per(n => { for (let i = 0; i < n; i++) View.render(s, i / 60, 1 / 60); }, 10);
s.fastGround = false; const classic = per(n => { for (let i = 0; i < n; i++) View.render(s, i / 60, 1 / 60); }, 10); s.fastGround = true;
check("chão em cache: frames estáveis não reconstroem blocos", (steady.setTransform || 0) <= 3, "setTransform/frame " + (steady.setTransform || 0).toFixed(1));
check("chão em cache: frame estável faz < 40 % dos polígonos do modo clássico", steady.fill < classic.fill * .4, Math.round(steady.fill) + " vs " + Math.round(classic.fill) + " polígonos/frame");
check("chão em cache: o primeiro frame constrói blocos", (first.setTransform || 0) > 5, (first.setTransform || 0) + " blocos");
const w = s.world, px = Math.floor(s.player.x), py = Math.floor(s.player.y);
for (let y = py - 3; y <= py + 3; y++) for (let x = px - 3; x <= px + 3; x++) w.explored[y * w.width + x] = 1;
const after = per(() => View.render(s, 0, 1 / 60));
check("chão em cache: explorar 7×7 tiles só refaz poucos blocos", (after.setTransform || 0) <= 8, (after.setTransform || 0) + " transformações");
const mode = s.mode; s.mode = "menu"; let err = null; try { View.render(s, 0, 1 / 60); View.render(s, 0, 1 / 60); } catch (e) { err = e.message; } s.mode = mode;
check("menu: desenha sem erros", err === null, err ?? "");
const hop = (st, id) => { const e = st.world.objects.find(o => o.id === "exit-" + id); Object.assign(st.player, {x: e.x, y: e.y + (e.y > st.world.height / 2 ? -1 : 1)}); for (const z of st.world.enemies) z.hp = 0; return Sim.travel(st, e) ?? st; };
for (const [host, deep] of [["ridge", "cavern"], ["ironworks", "quarry"], ["fields", "reservoir"], ["coast", "lighthouse"]]) {
  let st = s; err = null; try { st = hop(hop(st, host), deep); View.prepare(st.world); for (let i = 0; i < 5; i++) { Sim.tick(st, .05, {x: 1, y: 0, run: false}); View.render(st, i / 60, 1 / 60); } } catch (e) { err = e.message; }
  check("região " + deep + ": desenha sem erros", err === null && st.world.region === deep, err ?? st.world.region); }
const mm = {width: 160, height: 160, getContext: () => mk(), clientWidth: 160};
for (let i = 0; i < w.explored.length; i++) if (i % 5 < 2) w.explored[i] = 1;
const m1 = per(() => View.minimap(mm, s)), m2 = per(n => { for (let i = 0; i < n; i++) View.minimap(mm, s); }, 5);
check("minimapa: repetições não redesenham os tiles", (m2.fillRect || 0) <= 2 && m1.fillRect > 100, Math.round(m1.fillRect) + " → " + (m2.fillRect || 0) + " fillRect");
// ---- visual "Dark pixel" (v0.30): mundo a baixa resolução + tom escuro + micro detalhe/sangue em cache ----
{ const d = Sim.createControl("survival", "carer", "shelter"); View.prepare(d.world); d.look = "dark"; let e = null;
  try { for (let i = 0; i < 6; i++) View.render(d, i / 60, 1 / 60); } catch (x) { e = x.stack.split("\n").slice(0, 2).join(" | "); }
  check("dark pixel: desenha sem erros", e === null, e ?? "");
  const dsteady = per(n => { for (let i = 0; i < n; i++) View.render(d, i / 60, 1 / 60); }, 10);
  check("dark pixel: personagens usam os sprites do atlas", (dsteady.actorBlit || 0) > 0);
  check("dark pixel: frame estável não reconstrói blocos", (dsteady.setTransform || 0) < 12, (dsteady.setTransform || 0).toFixed(1) + " setTransform/frame");
  check("dark pixel: usa um buffer de baixa resolução (drawImage do buffer)", (dsteady.drawImage || 0) >= 1, (dsteady.drawImage || 0) + " drawImage/frame");
  const ww = d.world, cx = Math.floor(d.player.x), cy = Math.floor(d.player.y);
  for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) ww.explored[y * ww.width + x] = 1;
  const rebuilt = per(() => View.render(d, 0, 1 / 60));
  check("dark pixel: explorar refaz poucos blocos", (rebuilt.setTransform || 0) < 30, (rebuilt.setTransform || 0) + " transformações");
  d.world.objects.push({id: "built9001", x: d.player.x + 2, y: d.player.y + 1, kind: "drop", name: "Fallen infected", active: true, solid: false, action: "loot", searched: true, corpse: true, died: 0, loot: []});
  e = null; try { View.render(d, 0, 1 / 60); } catch (x) { e = x.message; } check("dark pixel: cadáver com poça de sangue desenha sem erros", e === null, e ?? "");
  d.look = "fast"; e = null; try { View.render(d, 0, 1 / 60); View.minimap({width: 160, height: 160, getContext: () => mk(), clientWidth: 160}, d); } catch (x) { e = x.message; }
  check("dark pixel: voltar a Fast/Classic e desenhar o minimapa funciona (contexto restaurado)", e === null, e ?? ""); }
{
  const d = Sim.createControl("survival", "carer", "shelter");
  const z = d.world.enemies[0];
  Object.assign(z, {x:d.player.x, y:d.player.y, headingX:1, headingY:0,
    dormant:false, moving:false, phase:4, flash:0, windup:0, swing:0});
  d.world.enemies = [z];
  d.mode = "menu";
  d.look = "dark";
  View.prepare(d.world);
  const pose = () => {
    infectedFrames.length = 0;
    View.render(d, 0, 1 / 60);
    return infectedFrames[0];
  };
  const idle = pose();
  z.moving = true;
  const walk = pose();
  z.x += .22;
  const step = pose();
  z.windup = .1; d.player.x = z.x + 2;                 // winding up, it turns to the survivor (here the way it was heading)
  const attack = pose();
  z.flash = .2; z.windup = 0;
  z.headingX = -1;
  const hit = pose();
  check("dark pixel: infectado anima e espelha a mesma variante",
    idle?.[1] === 40 && walk?.[1] === 240 && step?.[0] === walk[0] + 24 &&
    attack?.[1] === 440 && hit?.[1] === 720 && hit[0] === 648 - idle[0] &&
    idle[5] === walk[5] && step[5] === attack[5] && attack[5] === hit[5]);
  Object.assign(z,{moving:false,flash:0,windup:0});
  const views = [[1,1],[1,0],[1,-1],[0,-1],[-1,-1]].map(([headingX,headingY]) => {
    Object.assign(z,{headingX,headingY});
    return pose()?.[1];
  });
  check("dark pixel: infectado tem vistas distintas de frente, costas, perfil e três quartos",
    views.every((row,index) => row === index * 40));
}
{
  const d = Sim.createControl("survival", "carer", "shelter");
  d.world.enemies = [];
  d.world.npc.ridingVehicle = true;
  d.look = "dark";
  View.prepare(d.world);
  const pose = (clock = 0) => {
    survivorFrames.length = 0;
    View.render(d, clock, 1 / 60);
    return survivorFrames[0];
  };
  const idle = pose();
  const breath = pose(.6);
  d.player.moving = true;
  const walk = pose();
  d.running = true;
  const run = pose();
  d.quiet = true;
  const sneak = pose();
  d.player.moving = false;
  d.player.resting = true;
  const rest = pose();
  d.player.resting = false;
  d.player.swing = .16;
  const windup = pose();
  d.player.swing = .1;
  const strike = pose();
  d.player.swing = 0;
  d.player.flash = .3;
  const hit = pose();
  const poses = [idle, breath, walk, run, sneak, rest, windup, strike, hit];
  check("dark pixel: poses distintas do sobrevivente usam células em cache",
    poses.every(Boolean) && new Set(poses).size === poses.length && pose() === hit);

  Object.assign(d.player,{flash:0,moving:true});
  d.quiet = d.running = false;
  const directions = [[1,1],[-1,-1],[1,0],[0,-1],[1,-1],[-1,1],[0,1],[-1,0]].map(([headingX,headingY]) => {
    Object.assign(d.player,{headingX,headingY});
    return pose();
  });
  Object.assign(d.player,{headingX:1,headingY:1});
  check("dark pixel: marcha usa oito orientações de acordo com a projeção no ecrã",
    directions.every(Boolean) && new Set(directions).size === directions.length && pose() === directions[0]);
  const packPoses = [[1,1],[1,-1],[-1,1],[-1,-1]].map(([headingX,headingY]) => {
    Object.assign(d.player,{headingX,headingY,backpack:false});
    const without = pose();
    d.player.backpack = true;
    return [without,pose()];
  });
  check("dark pixel: mochila fica tapada de frente e de lado, visível de costas",
    packPoses.every(([without,withPack],index) => Boolean(without) && Boolean(withPack) &&
      (index === 3 ? without !== withPack : without === withPack)));
  Object.assign(d.player,{headingX:-1,headingY:-1,backpack:true,moving:true});
  d.player.gear.body = "raincoat";
  const bagSignature = () => {
    bagPixels.length = 0;
    pose();
    return bagPixels.sort().join(",");
  };
  const walkingBag = bagSignature();
  Object.assign(d.player,{moving:false,resting:true});
  const restingBag = bagSignature();
  Object.assign(d.player,{resting:false,swing:.10});
  const strikingBag = bagSignature();
  check("dark pixel: mochila traseira mantém os mesmos pixels e cores em marcha, repouso e ataque",
    Boolean(walkingBag) && walkingBag === restingBag && walkingBag === strikingBag);
  Object.assign(d.player,{headingX:1,headingY:1,swing:0,gear:{...d.player.gear,body:null}});
  const styles = [pose()];
  for (const [key,value] of Object.entries({skinTone:"deep",hairColor:"auburn",hairStyle:"wavy",jacketColor:"burgundy"})) {
    d.player[key] = value;
    styles.push(pose());
  }
  check("dark pixel: pele, cabelo e casaco selecionados alteram o sprite",
    styles.every(Boolean) && new Set(styles).size === styles.length && pose() === styles.at(-1));
}
{
  const interior = Sim.createControl("survival", "carer", "shelter"), world = interior.world;
  const house = world.buildings.find(b => b.compact);
  const floor = world.tiles.find(t => t.building === house.id && !t.solid);
  Object.assign(interior.player, {x:floor.x + .5, y:floor.y + .5});
  interior.look = "dark";
  world.explored.fill(1);
  View.prepare(world);
  View.render(interior, 0, 1 / 60);
  const furniture = per(() => View.render(interior, 1 / 60, 1 / 60));
  check("dark pixel: interior desenha vários móveis a partir do cache", (furniture.furnitureBlit || 0) >= 4);
}
{
  const run = Sim.createControl("training", "carer", "shelter");
  run.look = "dark";
  View.prepare(run.world);
  heldWeapon = null;
  View.render(run,0,1/60);
  check("the starting bat has a ground sprite", Sim.weapon(run).id === "fists" && Boolean(heldWeapon));
  const bat = run.world.objects.find(o => o.kind === "drop" && o.loot.some(i => i.id === "bat"));
  bat.active = false;
  heldWeapon = null;
  View.render(run,0,1/60);
  check("an unarmed survivor has no held weapon sprite", heldWeapon === null);
  const weapons = Object.keys(context.Data.items).filter(id => context.Data.items[id].damage);
  const sprites = weapons.map(id => {
    run.player.bag.push({id, qty:1, uid:"render-" + id, condition:100});
    Sim.use(run, run.player.bag.length - 1);
    heldWeapon = null;
    View.render(run, 0, 1 / 60);
    return heldWeapon;
  });
  check("dark pixel: cada arma equipada tem um sprite distinto", sprites.every(Boolean) && new Set(sprites).size === weapons.length);
  const carry = heldWeapon;
  run.target = {hp:1,x:run.player.x+.5,y:run.player.y};
  View.render(run, 0, 1 / 60);
  check("dark pixel: arma empunhada ao apontar tem pose diferente de transporte",
    run.target && heldWeapon && heldWeapon !== carry);
  run.target = null;
  run.swingVisual = {weapon:"bat", dx:1, dy:0};
  run.player.swing = .17;
  View.render(run, 0, 1 / 60);
  const raised = heldWeapon;
  run.player.swing = .08;
  View.render(run, 0, 1 / 60);
  check("dark pixel: a arma muda de pose durante o ataque", heldWeapon && raised !== heldWeapon);
  run.swingVisual.weapon = "fists";
  heldWeapon = null;
  View.render(run, 0, 1 / 60);
  check("dark pixel: empurrar não mostra um golpe de arma", heldWeapon === null);
}
if (!quiet) console.log("\nOperações por frame (jogo parado): " + Math.round(Object.values(steady).reduce((a, b) => a + b, 0)) + " (clássico: " + Math.round(Object.values(classic).reduce((a, b) => a + b, 0)) + ")");
const cinema = Sim.create(17,"survival","carer",6,undefined,"cinema");
Object.assign(cinema.player,{x:13.5,y:12.5});
Sim.tick(cinema,.03);
View.prepare(cinema.world);
const auditorium = per(() => View.render(cinema,0,.016));
check("Oxford auditorium renders with the shared renderer", auditorium.fill > 0);
const shadow = context.Afterlife.start(cinema,.1,.6);
context.Afterlife.tick(shadow,.1,{x:0,y:0});
const limited = per(() => View.renderAfterlife(shadow));
shadow.blind = true;
const blind = per(() => View.renderAfterlife(shadow));
check("afterlife draws a small field without filters or gradient passes",
  limited.fill <= 90 && blind.fill < limited.fill &&
  !limited.createRadialGradient && !limited.createLinearGradient);
{ // rasto de cheiro: pontos espalhados ao longo do caminho, sem seta (antes: pegadas + seta)
  const keep = {guide: shadow.guidePath, blind: shadow.blind}; shadow.blind = false;
  shadow.guidePath = []; const none = per(() => View.renderAfterlife(shadow));
  shadow.guidePath = [1,2,3,4].map(i => ({x: shadow.player.x + i, y: shadow.player.y}));
  const scent = per(() => View.renderAfterlife(shadow));
  const dots = (scent.fillRect || 0) - (none.fillRect || 0);
  check("afterlife: rasto de cheiro desenha vários pontos (3 por passo) e nenhuma seta", dots >= 12 && (scent.stroke || 0) === (none.stroke || 0), dots + " rects");
  shadow.guidePath = keep.guide; shadow.blind = keep.blind;
}
shadow.clock = 1;
const intro = per(() => View.renderAfterlife(shadow));
shadow.blind = false;
const clean = per(() => View.renderAfterlife(shadow));
shadow.trail = [0,1,2,3].map(i => ({x:shadow.player.x+i*.2,y:shadow.player.y,at:shadow.clock}));
shadow.drops = [{x:shadow.player.x,y:shadow.player.y,part:"ear",at:0}];
const gory = per(() => View.renderAfterlife(shadow));
check("afterlife draws the blood trail and dropped parts with plain rects", gory.fillRect >= clean.fillRect+8 && !gory.createLinearGradient);
check("afterlife draws its decay clock and title card as plain text", (intro.fillText || 0) >= 3 && (limited.fillText || 0) >= 2);
const borough = Sim.create(17,"training","carer",7,undefined,"southbank");
View.prepare(borough.world);
const districtDraw = per(() => View.render(borough,0,.016));
check("outer district shares the isometric renderer",districtDraw.fill > 0);
{
  const run = Sim.createControl("survival","carer","shelter",undefined,{seed:17});
  const window = run.world.objects.find(o => o.active && o.kind === "window" && o.building);
  const {player} = run;
  Object.assign(player,{x:window.x+1,y:window.y+1,headingX:0,headingY:1});
  run.world.explored.fill(1);
  run.minutes = 1260;
  run.weather = "Rain";
  run.visualAtmosphere = "full";
  View.prepare(run.world);
  const lamp = player.bag.findIndex(item => item.id === "flashlight");
  player.bag[lamp].charge = 4;
  Sim.use(run,lamp);
  const powered = per(() => View.render(run,.2,.016));
  const dim = beamOpacity;
  View.render(run,.6,.016);
  check("lanterna quente: sprite recortado pela geometria e cintila com bateria fraca",
    powered.warmBeam === 1 && powered.clip >= 1 && beamOpacity !== dim && beamOpacity < 1);
  run.reduceFlicker = true;
  View.render(run,.8,.016);
  check("reduzir cintilação estabiliza a lanterna", beamOpacity === 1);
  run.minutes += 1440*run.rules.powerDays;
  const unpowered = per(() => View.render(run,1,.016));
  check("janelas: brilho com rede e desaparece após corte", powered.windowGlow > 0 && !unpowered.windowGlow);
  const power = run.world.objects.find(o => o.id === "shelter-generator");
  Object.assign(power,{x:window.x,y:window.y,running:true,fuel:25});
  const generator = per(() => View.render(run,1,.016));
  check("janelas: gerador em funcionamento volta a iluminar janelas próximas", generator.windowGlow > 0);
  power.running = false;
  run.world.objects.push({kind:"campfire",x:player.x,y:player.y,active:true});
  const fire = per(() => View.render(run,1,.016));
  check("fogueira no exterior: luz no chão e brilho fraco perto da janela após corte", fire.fireGlow > 0 && fire.fireWindow > 0);

  run.look = "dark";
  run.reduceFlicker = false;
  run.world.objects.push({kind:"tree",x:player.x,y:player.y,active:true,tint:.25});
  const worldMotion = clock => {
    smokeFrames.length = canopyPositions.length = rippleFrames.length = propSprites.length = 0;
    View.render(run, clock, .016);
    return {smoke:JSON.stringify(smokeFrames), trees:JSON.stringify(canopyPositions), rain:JSON.stringify(rippleFrames), props:[...propSprites]};
  };
  const ambientStart = worldMotion(1), ambientLater = worldMotion(1.85);
  run.reduceFlicker = true;
  const stillStart = worldMotion(1), stillLater = worldMotion(1.85);
  check("dark pixel: fogueira alterna sprites e mantém uma pose com redução de cintilação",
    ambientStart.props.length > 0 && ambientStart.props.some((sprite, index) => sprite !== ambientLater.props[index]) &&
    stillStart.props.length > 0 && stillStart.props.every((sprite, index) => sprite === stillLater.props[index]));
  check("dark pixel: fumo, copas e poças animam, reduzir cintilação desativa o movimento ambiente",
    ambientStart.smoke !== "[]" && ambientStart.smoke !== ambientLater.smoke &&
    ambientStart.trees !== "[]" && ambientStart.trees !== ambientLater.trees &&
    ambientStart.rain !== "[]" && ambientStart.rain !== ambientLater.rain &&
    stillStart.smoke === "[]" && stillLater.smoke === "[]" && stillStart.trees === stillLater.trees &&
    stillStart.rain === "[]" && stillLater.rain === "[]");

  const barrel = {kind:"barrel", x:player.x, y:player.y, active:true, water:0};
  const radio = {kind:"radio", x:player.x, y:player.y, active:true};
  run.world.objects.push(barrel, radio);
  run.flags.radio = false;
  const emptyProps = worldMotion(1).props;
  barrel.water = context.Data.rainCollector.bottleVolume;
  run.flags.radio = true;
  const activeProps = worldMotion(1).props;
  const reusedProps = worldMotion(1).props;
  check("dark pixel: rádio e barril alternam entre sprites em cache",
    emptyProps.length === activeProps.length &&
    emptyProps.filter((sprite, index) => sprite !== activeProps[index]).length === 2 &&
    activeProps.every((sprite, index) => sprite === reusedProps[index]));

  const door = {kind:"door", action:"door", x:player.x, y:player.y, active:true};
  run.world.objects.push(door);
  const closedProps = worldMotion(1).props;
  door.open = true;
  const openProps = worldMotion(1).props;
  door.broken = true;
  const brokenProps = worldMotion(1).props;
  const doorIndex = closedProps.findIndex((sprite, index) => sprite !== openProps[index]);
  check("dark pixel: porta usa sprites próprios para fechar, abrir e quebrar",
    doorIndex >= 0 && new Set([closedProps[doorIndex], openProps[doorIndex], brokenProps[doorIndex]]).size === 3 &&
    worldMotion(1).props[doorIndex] === brokenProps[doorIndex]);

  const cart = {kind:"cart", x:player.x, y:player.y, active:true};
  run.world.objects.push(cart);
  const stockedProps = worldMotion(1).props;
  cart.opened = true;
  const searchedProps = worldMotion(1).props;
  check("dark pixel: carrinho aberto usa sprite próprio em cache",
    stockedProps.length === searchedProps.length &&
    stockedProps.filter((sprite, index) => sprite !== searchedProps[index]).length === 1 &&
    worldMotion(1).props.every((sprite, index) => sprite === searchedProps[index]));

  run.minutes = 19*60;
  for (const look of ["dark","fast","classic"]) {
    run.look = look;
    run.fastGround = look !== "classic";
    run.visualAtmosphere = "full";
    View.render(run,1,.016);
    const full = per(n => { for (let i = 0; i < n; i++) View.render(run,1+i/60,.016); }, 8);
    run.visualAtmosphere = "reduced";
    const reduced = per(() => View.render(run,1,.016));
    run.visualAtmosphere = "off";
    const off = per(() => View.render(run,1,.016));
    check(look + ": Full, Reduced e Off desenham, com menos chuva em Reduced e ambiente original em Off",
      full.warmBeam === 1 && reduced.warmBeam === 1 && !off.warmBeam && !off.windowGlow && !off.mist &&
      reduced.lineTo < full.lineTo && full.createRadialGradient <= off.createRadialGradient);
  }
}
{
  const marsh = Sim.create(17,"training","carer",7,undefined,"lowtide");
  marsh.minutes = 6*60;
  marsh.visualAtmosphere = "full";
  View.prepare(marsh.world);
  const dawn = per(() => View.render(marsh,12,.016));
  check("Lowtide Marsh: neblina leve ao amanhecer", dawn.mist > 0);
  const cave = Sim.create(17,"training","carer",7,undefined,"cavern");
  cave.visualAtmosphere = "full";
  cave.weather = "Rain";
  View.prepare(cave.world);
  const lamp = cave.player.bag.findIndex(item => item.id === "flashlight");
  Sim.use(cave,lamp);
  const under = per(() => View.render(cave,12,.016));
  check("Cinder Grotto: lanterna presente sem chuva ou neblina", under.warmBeam === 1 && !under.mist);
}
{
  const run = Sim.createControl("training","carer","shelter");
  run.player.bag.push({id:"spear",qty:1,condition:100,uid:"portrait-spear"});
  Sim.use(run,run.player.bag.length-1);
  const portrait = mkCanvas();
  portrait.width = portrait.height = 48;
  const equipped = per(() => View.equipmentPortrait(portrait,run));
  check("equipamento: retrato apresenta jogador e arma equipada", equipped.drawImage >= 2);
}
{ // cinema.statue: a estátua desenha-se no palco, barata e sem gradientes, e desaparece depois de apanhada
  const run = Sim.createControl("campaign","carer","shelter"); Sim.testJump(run, 2, {}, {anyMode: true});
  const exit = run.world.objects.find(o => o.id === "exit-cinema"); Object.assign(run.player, {x: exit.x - 1, y: exit.y});
  const c = Sim.travel(run, exit); View.prepare(c.world); Object.assign(c.player, {x: 11.5, y: 7.5}); for (let i = 0; i < 5; i++) Sim.tick(c, .05);
  const statue = c.world.objects.find(o => o.id === "cinema-statue");
  const total = r => Object.entries(r).filter(([k]) => !/Gradient/.test(k)).reduce((n, [, v]) => n + v, 0);
  View.render(c, 0, 1/60);
  const shown = per(() => View.render(c, 0, 1/60)); statue.active = false;
  const gone = per(() => View.render(c, 0, 1/60)); statue.active = true;
  check("cinema.statue estátua desenhada no palco, barata e sem gradientes", total(shown) > total(gone) && total(shown) - total(gone) < 200 &&
    (shown.createRadialGradient ?? 0) === (gone.createRadialGradient ?? 0) && (shown.createLinearGradient ?? 0) === (gone.createLinearGradient ?? 0),
    total(shown) + " vs " + total(gone));
}
{ // game-feel: impactos abanam só o desenho, decaem em tempo real e respeitam "Reduce flicker"
  const run = Sim.createControl("training","carer","shelter"); View.prepare(run.world); run.visualAtmosphere = "full"; run.reduceFlicker = false;
  const frame = dt => { lastTranslate = null; View.render(run, 0, dt); return lastTranslate.slice(); };
  for (let i = 0; i < 30; i++) frame(1/60);
  const rest = frame(1/60);
  run.effects.push({x: run.player.x, y: run.player.y, text: "CLICK", color: "#fff", life: 1, impact: .8});
  frame(.03);
  run.effects.push({x: run.player.x, y: run.player.y, text: "SMASH", color: "#fff", life: 1, impact: .45});
  const hit = frame(1/60);
  check("game-feel dois impactos somam trauma e abanam o ecrã", View.trauma() > .9 && (Math.abs(hit[0] - rest[0]) > .5 || Math.abs(hit[1] - rest[1]) > .5),
    "trauma " + View.trauma().toFixed(2));
  for (let t = 0; t < 1 / 1.2; t += 1/60) frame(1/60);
  const after = frame(1/60);
  check("game-feel o abanão volta a zero em menos de 1/decaimento segundos", View.trauma() === 0 && after[0] === rest[0] && after[1] === rest[1]);
  run.reduceFlicker = true;
  run.effects.push({x: run.player.x, y: run.player.y, text: "CLICK", color: "#fff", life: 1, impact: .8});
  const calm = frame(1/60);
  check("game-feel com Reduce flicker o ecrã não abana", calm[0] === rest[0] && calm[1] === rest[1]);
  run.effects.length = 0;
  const per = fn => { const before = {...counts}; fn(); return Object.fromEntries(Object.keys(counts).map(k => [k, counts[k] - (before[k] || 0)])); };
  const plain = per(() => View.render(run, 0, 1/60));
  run.effects.push({x: run.player.x + 1, y: run.player.y, text: "", life: .3, span: .45, burst: 9, dx: 1, dy: 0, color: "#7a221c", seed: 4});
  const spray = per(() => View.render(run, 0, 1/60));
  check("game-feel o spray de um golpe desenha poucos rects e nenhum texto ou gradiente",
    (spray.fillRect || 0) - (plain.fillRect || 0) === 9 && (spray.fillText || 0) === (plain.fillText || 0) &&
    (spray.createRadialGradient || 0) === (plain.createRadialGradient || 0), ((spray.fillRect || 0) - (plain.fillRect || 0)) + " rects");
  run.effects.length = 0;
}
{ // combat labels sit on top: an actor or roof drawn later in depth order must not cover "In range"
  const r = Sim.createControl("survival", "carer", "shelter"); View.prepare(r.world); const pl = r.player;
  const z = r.world.enemies[0]; Object.assign(z, {kind:"walker", x:pl.x - .6, y:pl.y - .6, hp:40, dormant:false, alert:20, windup:0, swing:0, cooldown:9});
  r.world.enemies = [z]; pl.cooldown = 0; r.look = "dark"; View.render(r, 0, 1/60);
  const reach = Sim.attackTarget(r) === z;
  labelTexts.length = 0; View.render(r, 0, 1/60);
  check("rótulo de combate: um walker ao alcance com arma branca não leva texto (o anel do alvo chega)", reach && !labelTexts.length, labelTexts.map(l => l.text).join(" | "));
  z.downUntil = r.elapsed + 5;
  opLog = []; View.render(r, 0, 1/60); const log = opLog; opLog = null;
  const label = log.findIndex(e => /Down: hit it!$/.test(e)), lastSprite = log.lastIndexOf("sprite");
  check("rótulo de combate: desenhado depois de todos os sprites (não fica tapado pelo jogador ou por telhados)",
    reach && label >= 0 && label > lastSprite, "alvo " + reach + ", rótulo " + label + ", último sprite " + lastSprite);
  check("rótulo de combate: com um infetado ao alcance não há rótulos de objetos por cima", log.filter(e => e.startsWith("text:")).length === 1,
    log.filter(e => e.startsWith("text:")).join(" | "));
}
{ // três silhuetas de loot no chão: arma (a sua arte), um item (o seu ícone do atlas do inventário), vários (um saco atado)
  const r = Sim.createControl("survival", "carer", "shelter"); View.prepare(r.world); r.look = "dark"; r.world.enemies = []; const pl = r.player;
  const per = fn => { const before = {...counts}; fn(); return Object.fromEntries(Object.keys(counts).map(k => [k, counts[k] - (before[k] || 0)])); };
  const drop = loot => ({id:"test-drop", kind:"drop", name:"On the ground", x:pl.x + 1.5, y:pl.y + 1.5, active:true, solid:false, loot});
  const with1 = (o, fn) => { r.world.objects.push(o); try { View.render(r, 0, 1/60); return per(() => View.render(r, 0, 1/60)); } finally { r.world.objects.pop(); } };
  View.render(r, 0, 1/60); const plain = per(() => View.render(r, 0, 1/60));
  const d = (a, k) => (a[k] || 0) - (plain[k] || 0);
  View.setItemIcons(null);
  const boxOne = with1(drop([{id:"bandage", qty:1}]));
  View.setItemIcons({cell:16, cols:12, icons:{bandage:5}});
  const one = with1(drop([{id:"bandage", qty:1}])), pile = with1(drop([{id:"bandage", qty:1}, {id:"water", qty:1}]));
  check("loot: um item no chão desenha o seu ícone (1 blit do atlas), não uma caixa", d(one, "drawImage") === 1 && d(one, "fill") < d(boxOne, "fill"),
    "blits " + d(one, "drawImage") + ", fills " + d(one, "fill") + " vs caixa " + d(boxOne, "fill"));
  check("loot: vários itens são um saco atado (elipses, sem blit), diferente do item único e da caixa", d(pile, "drawImage") === 0 && d(pile, "ellipse") >= 4,
    "elipses " + d(pile, "ellipse") + ", blits " + d(pile, "drawImage"));
  View.setItemIcons(null);
}
{ // afterlife: o corvo volta a desenhar-se quando regressa (fica quieto)
  const dead = Sim.createControl("survival", "carer", "shelter"); View.prepare(dead.world);
  const crow = context.Afterlife.start(dead, .1, .42, "crow"); crow.crowGone = true;
  const per = fn => { const before = {...counts}; fn(); return Object.fromEntries(Object.keys(counts).map(k => [k, counts[k] - (before[k] || 0)])); };
  View.renderAfterlife(crow); const gone = per(() => View.renderAfterlife(crow));
  crow.crowReturn = {until: crow.clock + 3, pecked: false}; const back = per(() => View.renderAfterlife(crow));
  check("afterlife: o corvo volta a ver-se quando regressa", (back.fillRect || 0) > (gone.fillRect || 0), (gone.fillRect || 0) + " -> " + (back.fillRect || 0));
}
{ // bosses: o rótulo diz sempre o nome e a fase; a mudança de fase desenha-se grande, com contorno
  const r = Sim.createControl("survival", "carer", "shelter"); View.prepare(r.world); r.look = "dark"; const pl = r.player;
  const z = r.world.enemies[0];
  Object.assign(z, {kind:"pip", stats:context.Data.infected.pip, hp:320, guard:true, guardDmg:0, x:pl.x + .7, y:pl.y, dormant:false, alert:20, windup:0, swing:0, cooldown:9});
  r.world.enemies = [z]; r.target = z; pl.cooldown = 0;
  const labels = () => { View.render(r, 0, 1/60); labelTexts.length = 0; View.render(r, 0, 1/60); return labelTexts.map(l => l.text); };
  const guarded = labels(); z.guard = false; z.burnUntil = r.elapsed + 5; const burning = labels(); z.burnUntil = 0; const open = labels();
  check("boss: o rótulo mostra nome e fase (Guarded, Burning, Open)", guarded.some(t => /^Pip · Guarded/.test(t)) && burning.some(t => /^Pip · Burning/.test(t)) && open.some(t => /^Pip · Open/.test(t)),
    [guarded, burning, open].map(a => a.join("/")).join(" | "));
  r.effects.push({x:z.x, y:z.y, text:"COAT OFF · USE FIRE", color:"#ff9a4a", life:1.6, span:1.6, impact:.45, boss:true});
  const before = {...counts}; View.render(r, 0, 1/60);
  check("boss: a mudança de fase desenha texto grande com contorno", (counts.strokeText || 0) - (before.strokeText || 0) >= 1);
  r.effects.length = 0;
}
{ // rótulos de objetos: tamanho fixo no ecrã com zoom e meio transparentes quando tapam o sobrevivente
  const r = Sim.createControl("survival", "carer", "shelter"); View.prepare(r.world); r.look = "dark"; r.world.enemies = []; const pl = r.player;
  const crate = r.world.objects.filter(o => o.active && o.kind === "crate").sort((a, b) => Sim.distance(a, pl) - Sim.distance(b, pl))[0];
  Object.assign(pl, {x: crate.x - 1, y: crate.y, path: []}); r.zoom = 3;
  View.render(r, 0, 1/60); labelTexts.length = 0; const scales = counts.scale || 0; View.render(r, 0, 1/60);
  const crateLabel = labelTexts.find(l => /crate/i.test(l.text));
  check("rótulos: por cima do sobrevivente ficam meio transparentes", crateLabel && crateLabel.alpha < .6, crateLabel ? crateLabel.text + " " + crateLabel.alpha : "sem rótulo");
  check("rótulos: com zoom são reduzidos (scale por rótulo)", (counts.scale || 0) - scales >= 2);
}
{ // a dormir: um rótulo diz como acordar
  const r = Sim.createControl("survival", "carer", "shelter"); View.prepare(r.world); r.look = "dark"; r.world.enemies = [];
  r.player.fatigue = 80; Sim.beginSleep(r); labelTexts.length = 0; View.render(r, 0, 1/60);
  check("sono: rótulo 'move to wake' sobre o sobrevivente", labelTexts.some(l => /move to wake/.test(l.text)));
  Sim.wake(r); labelTexts.length = 0; View.render(r, 0, 1/60);
  check("sono: acordado, o rótulo desaparece", !labelTexts.some(l => /move to wake/.test(l.text)));
}
{ // mensagens não tapam o sobrevivente: o rótulo de sono e o rótulo de combate de um infetado à frente ficam acima da cabeça
  const r = Sim.createControl("survival", "carer", "shelter"); View.prepare(r.world); r.look = "dark"; r.world.enemies = []; const pl = r.player;
  r.player.fatigue = 80; Sim.beginSleep(r); labelTexts.length = 0; View.render(r, 0, 1/60);
  const sleepLabel = labelTexts.find(l => /move to wake/.test(l.text));
  const head = (pl.x + pl.y) * 16 - 44;                                     // screen y of the head: feet (halfH 16) minus ~44 px of sprite
  check("mensagens: 'Sleeping' fica acima da cabeça do sobrevivente", sleepLabel && sleepLabel.at[1] + 17 <= head, sleepLabel ? String(sleepLabel.at) : "sem rótulo");
  Sim.wake(r); r.wakePose = null;
  const z = Sim.createControl("survival", "carer", "shelter").world.enemies[0];
  Object.assign(z, {kind:"walker", x:pl.x + .8, y:pl.y + .8, hp:40, dormant:false, alert:20, windup:0, swing:0, cooldown:9});
  z.downUntil = r.elapsed + 5;
  r.world.enemies = [z]; r.target = z; pl.cooldown = 0; View.render(r, 0, 1/60); labelTexts.length = 0; View.render(r, 0, 1/60);
  const combat = labelTexts.find(l => /Down: hit it!$/.test(l.text));
  check("mensagens: o rótulo de combate de um infetado à frente não tapa a cabeça do sobrevivente", combat && combat.at[1] + 17 <= head + 1,
    combat ? combat.text + " " + combat.at + " cabeça " + head.toFixed(1) : "sem rótulo");
}
{ // sangue no chão: 80 manchas custam poucos rects e nenhum polígono ou gradiente a mais
  const r = Sim.createControl("survival", "carer", "shelter"); View.prepare(r.world); r.look = "dark"; View.render(r, 0, 1/60);
  const per1 = fn => { const before = {...counts}; fn(); return Object.fromEntries(Object.keys(counts).map(k => [k, counts[k] - (before[k] || 0)])); };
  const plain = per1(() => View.render(r, 0, 1/60));
  const Data = context.Data; for (let i = 0; i < Data.splats.cap; i++) Sim.splat(r, r.player.x + (i % 9 - 4) * .4, r.player.y + (Math.floor(i / 9) - 4) * .4, i % 2 ? 1 : 1.4);
  const bloody = per1(() => View.render(r, 0, 1/60));
  const rects = (bloody.fillRect || 0) - (plain.fillRect || 0) + (bloody.drawImage || 0) - (plain.drawImage || 0);   // rects, or a pool sprite
  check("sangue no chão: 80 manchas desenham-se com ≤ 5 rects (ou 1 sprite de poça) cada, sem polígonos nem gradientes extra",
    rects > 0 && rects <= 5 * Data.splats.cap && (bloody.fill || 0) === (plain.fill || 0) && (bloody.createRadialGradient || 0) === (plain.createRadialGradient || 0), rects + " rects");
}
{ // infetados especiais: desenham-se (rastejante, gritador, inchado, blindado no chão) e o gás do inchado é barato
  const run = Sim.createControl("training","carer","shelter"); View.prepare(run.world); run.visualAtmosphere = "full";
  const p0 = run.player;
  run.world.enemies = ["crawler","screamer","bloater","armored"].map((kind, i) => ({id:"r"+kind, kind, stats:context.Data.infected[kind], hp:20,
    x:p0.x + 1 + i * .5, y:p0.y + 1, stagger:0, windup:0, swing:0, path:[], alert:0, phase:i, face:1, downUntil: kind === "armored" ? 99 : 0}));
  const per = fn => { const before = {...counts}; fn(); return Object.fromEntries(Object.keys(counts).map(k => [k, counts[k] - (before[k] || 0)])); };
  let ok = true; try { View.render(run, 0, 1/60); } catch (e) { ok = false; console.log(e); }
  const plain = per(() => View.render(run, 0, 1/60));
  run.gasClouds = [{x:p0.x + 1, y:p0.y, until:run.elapsed + 5}];
  const gas = per(() => View.render(run, 0, 1/60));
  check("especiais: os quatro novos infetados desenham-se e o gás custa 3 elipses sem gradientes",
    ok && (gas.ellipse || 0) - (plain.ellipse || 0) === 3 && (gas.createRadialGradient || 0) === (plain.createRadialGradient || 0),
    ((gas.ellipse || 0) - (plain.ellipse || 0)) + " elipses");
  run.gasClouds = [];
}
{ // ironworks: o terminal do computador da linha desenha-se, barato e sem gradientes
  const run = Sim.createControl("campaign","carer","shelter"); Sim.testJump(run, 6, {}, {anyMode: true});
  const ex = run.world.objects.find(o => o.id === "exit-ironworks"); Object.assign(run.player, {x: ex.x, y: ex.y + (ex.y > run.world.height / 2 ? -1 : 1)});
  const w = Sim.travel(run, ex), t = w.world.objects.find(o => o.id === "iron-terminal-0"); View.prepare(w.world); w.world.enemies = [];
  Object.assign(w.player, {x: t.x, y: t.y + 1.2}); for (let i = 0; i < 5; i++) Sim.tick(w, .05);
  const total = r => Object.entries(r).filter(([k]) => !/Gradient/.test(k)).reduce((n, [, v]) => n + v, 0);
  View.render(w, 0, 1/60);
  const shown = per(() => View.render(w, 0, 1/60)); t.active = false;
  const gone = per(() => View.render(w, 0, 1/60)); t.active = true;
  check("ironworks terminal desenhado, barato e sem gradientes", total(shown) > total(gone) && total(shown) - total(gone) < 80 &&
    (shown.createRadialGradient ?? 0) === (gone.createRadialGradient ?? 0) && (shown.createLinearGradient ?? 0) === (gone.createLinearGradient ?? 0),
    total(shown) + " vs " + total(gone));
}
{ // cinema: a torneira de cerveja do convívio desenha-se, barata e sem gradientes
  const run = Sim.createControl("campaign","carer","shelter"); Sim.testJump(run, 2, {}, {anyMode: true});
  const ex = run.world.objects.find(o => o.id === "exit-cinema"); Object.assign(run.player, {x: ex.x - 1, y: ex.y});
  const c = Sim.travel(run, ex), tap = c.world.objects.find(o => o.id === "cinema-tap"); View.prepare(c.world); c.world.enemies = [];
  Object.assign(c.player, {x: tap.x + 1.5, y: tap.y - 1}); for (let i = 0; i < 5; i++) Sim.tick(c, .05);
  const total = r => Object.entries(r).filter(([k]) => !/Gradient/.test(k)).reduce((n, [, v]) => n + v, 0);
  View.render(c, 0, 1/60);
  const shown = per(() => View.render(c, 0, 1/60)); tap.active = false;
  const gone = per(() => View.render(c, 0, 1/60)); tap.active = true;
  check("cinema torneira de cerveja desenhada, barata e sem gradientes", total(shown) > total(gone) && total(shown) - total(gone) < 120 &&
    (shown.createRadialGradient ?? 0) === (gone.createRadialGradient ?? 0), total(shown) + " vs " + total(gone));
}
{ // animation: infected fall over when they die and squash when hit (Dark Pixel look; view only)
  const run = Sim.createControl("survival","carer","shelter"); View.prepare(run.world); run.look = "dark";
  const z = run.world.enemies.find(e => e.hp > 0); Object.assign(z, {x: run.player.x + 1.2, y: run.player.y, flash: 0, dormant: false});
  run.world.enemies = [z];
  const at = clock => per(() => View.render(run, clock, 1/60));
  const tilt = clock => { rotations.length = 0; View.render(run, clock, 1/60); return Math.max(0, ...rotations.map(Math.abs)); };
  at(1);
  z.flash = .2; const hit = at(1.1); z.flash = 0;
  z.flash = .3; const fresh = at(1.15); z.flash = 0;
  z.windup = .2; const windup = tilt(1.2); z.windup = 0; z.swing = .1; const strike = tilt(1.25); z.swing = 0;
  z.hp = 0; const start = tilt(2.05), buckle = tilt(2.05 + .12), bouncing = tilt(2.05 + .3 * .8 + .9 * .7 * .8), lying = tilt(2.9), lying2 = at(3);
  const corpse = {...z, phase: .3}; run.world.enemies = [corpse]; const old = tilt(3);
  check("animation zombie visto vivo cai devagar e acelera (gravidade) até ficar deitado", start > 0 && start < .3 && Math.abs(lying - 1.35) < 1e-6,
    "ângulo " + start.toFixed(2) + " -> " + lying.toFixed(2));
  check("animation corpos que já estavam no chão aparecem logo deitados, com o mesmo sprite", Math.abs(old - 1.35) < 1e-6);
  check("animation morte em 3 tempos: cambaleia para trás, cai, ressalta uma vez", buckle > .05 && buckle < .3 && bouncing > .8 && bouncing < 1.35 * .81 - .05,
    "cambaleio " + buckle.toFixed(2) + ", ressalto " + bouncing.toFixed(2));
  check("animation ataque: inclina-se para trás no balanço e para a frente no golpe", windup > .05 && strike > windup, windup.toFixed(2) + " -> " + strike.toFixed(2));
  check("animation golpe acabado de levar: flash branco (um blit aditivo), só no início", (fresh.lighter ?? 0) >= 1 && !(hit.lighter > 0), (fresh.lighter ?? 0) + " vs " + (hit.lighter ?? 0));
  check("animation a pancada achata o zombie (squash)", (hit.scale ?? 0) > (lying2.scale ?? 0), "scale " + (hit.scale ?? 0) + " vs " + (lying2.scale ?? 0));
}
{ // atlas das personagens em 8 direções: só desenham depois de carregados; a direção escolhe a célula; infetados usam a sua personagem
  const idxFile = path.join(dir, "assets/characters/index.json");
  if (fs.existsSync(idxFile)) {
    const charIndex = JSON.parse(fs.readFileSync(idxFile, "utf8"));
    const sync = v => ({then: f => sync(f(v)), catch: () => sync(v)});   // fetch síncrono: o teste não espera por microtarefas
    context.fetch = () => sync({json: () => charIndex});
    const slowFiles = new Set();                                            // files still downloading: no size yet
    context.Image = class {
      constructor() { this._w = 672; this._h = 800; }
      get naturalWidth() { return slowFiles.has(this._s?.split("/").pop()) ? 0 : this._w; }
      set naturalWidth(v) { this._w = v; }
      get naturalHeight() { return slowFiles.has(this._s?.split("/").pop()) ? 0 : this._h; }
      set naturalHeight(v) { this._h = v; }
      get complete() { return !sheetsLoading; }
      set src(v) {
        this._raw = v; v = this._s = v.split("?")[0]; charRequests.push(v);   // the index fingerprint (?v=) is not part of the file name
        if (v.endsWith("_mask.png")) v = v.replace("_mask.png", ".png");   // a mask has the size of its atlas
        for (const c of charIndex.characters) for (const files of Object.values(c.variants ?? {}))   // a boss variant has the size of its original
          for (const [orig, alt] of Object.entries(files)) if (v.endsWith("/" + alt)) v = v.slice(0, -alt.length) + orig;
        for (const c of charIndex.characters) {
          for (const t of Object.values(c.tiers)) if (v.endsWith("/" + t.file)) { this.naturalWidth = t.cell[0] * 8; this.naturalHeight = t.cell[1]; }
          for (const t of Object.values(c.walk ?? {})) if (v.endsWith("/" + t.file)) { this.naturalWidth = t.cell[0] * 8; this.naturalHeight = t.cell[1] * t.frames; }
          for (const t of Object.values(c.reach ?? {})) if (v.endsWith("/" + t.file)) { this.naturalWidth = t.cell[0] * 8; this.naturalHeight = t.cell[1]; }
          for (const anim of ["run", "sneak", "strike", "strike_bat", "fire_pistol", "hurt", "climb", "death", "death_headless", "grab", "knocked", "scream", "feed", "struggle", "shove", "search"]) for (const t of Object.values(c[anim] ?? {}))
            if (v.endsWith("/" + t.file)) { this.naturalWidth = t.cell[0] * 8; this.naturalHeight = t.cell[1] * t.frames; }
        }
      }
      get src() { return this._raw; }
    };
    {                                                                       // deploys: a failed index is retried later, sheet URLs carry the index fingerprint
      const realFetch = context.fetch, RealDate = context.Date; let asks = 0;
      const fresh = Sim.createControl("survival", "carer", "shelter"); View.prepare(fresh.world);
      const ghost = context.Afterlife.start(fresh, .1, .6, "brains");
      context.fetch = () => { asks++; return sync({ok: false, json: () => null}); };
      View.renderAfterlife(ghost); View.renderAfterlife(ghost);
      const backedOff = asks === 1;
      context.fetch = realFetch; context.Date = class extends RealDate { static now() { return RealDate.now() + 60000; } };
      // first the idle and walk sheets (and masks), the other animations once those are in; playing meanwhile: the veil
      sheetsLoading = true; View.renderAfterlife(ghost);                    // the index arrives, the sheets are still downloading
      const asked = part => charRequests.some(r => r.includes(part));
      const early = [asked("_walk_"), asked("_mini_mask"), asked("_strike_"), asked("_death_")];
      const play = Sim.createControl("survival", "carer", "shelter"); play.mode = "play"; View.prepare(play.world);
      labelTexts.length = 0; View.render(play, 1, 1 / 60);
      const veiled = labelTexts.some(t => t.text === "Loading…");
      sheetsLoading = false; labelTexts.length = 0; View.render(play, 1.1, 1 / 60);
      const later = [asked("_strike_"), asked("_death_")], clear = !labelTexts.some(t => t.text === "Loading…");
      check("arranque: as folhas paradas e de andar pedem-se primeiro, as outras quando essas chegam; a jogar entretanto, o ecrã 'Loading…'",
        early.join() === "true,true,false,false" && veiled && later.join() === "true,true" && clear, JSON.stringify([early, veiled, later, clear]));
      charDraws.length = 0; View.renderAfterlife(ghost); View.renderAfterlife(ghost); context.Date = RealDate;
      const sheet = charDraws.at(-1)?.[0]?.src ?? "";
      check("sprites: sem índice (deploy a meio) tenta de novo mais tarde em vez de desistir; as folhas levam a impressão do índice",
        backedOff && charDraws.length > 0 && /\.png\?v=[a-z0-9]+$/.test(sheet), asks + " pedidos, " + charDraws.length + " sprites, " + sheet);
    }
    {                                                                       // afterlife: a half-loaded sheet is never copied blank for the rest of the game
      const dead = Sim.createControl("survival", "carer", "shelter");
      View.prepare(dead.world);
      const rot = context.Afterlife.start(dead, .1, .6, "rot");
      const body = () => charDraws.filter(a => a[0]._s.includes("limping")).length;
      View.renderAfterlife(context.Afterlife.start(dead, .1, .6, "brains"));   // character index ready, other sheets loaded
      sheetsLoading = true; charDraws.length = 0; View.renderAfterlife(rot);
      const whileLoading = body();
      sheetsLoading = false; charDraws.length = 0; View.renderAfterlife(rot);
      check("afterlife: o corpo espera que a folha de sprites acabe de carregar e depois aparece", whileLoading === 0 && body() > 0,
        "a carregar " + whileLoading + ", depois " + body());
    }
    {                                                                       // afterlife: Grab or Bite raises the arms at once, walking or not
      const dead = Sim.createControl("survival", "carer", "shelter");
      View.prepare(dead.world);
      const run = context.Afterlife.start(dead, .1, .6, "chardonnay");
      const reachDrawn = () => charDraws.some(a => a[0]._s.endsWith("elderly_female_reach_game.png"));
      View.renderAfterlife(run);                                            // first frame: the reach sheet is already asked for
      const asked = charRequests.some(r => r.endsWith("elderly_female_reach_game.png"));
      run.vx = 1; run.vy = 0; run.gesture = {kind: "grab", until: run.clock + 1};
      charDraws.length = 0; View.renderAfterlife(run); View.renderAfterlife(run);
      const walking = reachDrawn();
      run.vx = 0; charDraws.length = 0; View.renderAfterlife(run); View.renderAfterlife(run);
      check("afterlife: agarrar levanta os braços do protagonista, a andar ou parado, e a folha pede-se logo", asked && walking && reachDrawn(),
        "pedida " + asked + ", a andar " + walking + ", parado " + reachDrawn());
    }
    const cs = Sim.createControl("survival", "carer", "shelter");
    const z = cs.world.enemies[0];
    Object.assign(z, {x: cs.player.x + 1, y: cs.player.y, kind: "brute", dormant: false, moving: false, flash: 0, windup: 0, swing: 0});
    cs.world.enemies = [z];
    cs.look = "dark"; View.prepare(cs.world);
    const cellOf = name => { const d = charDraws.filter(a => a[0]._s.includes(name)).at(-1); return d ? d[1] / d[3] : -1; };
    for (let i = 0; i < 4; i++) View.render(cs, i / 60, 1 / 60);
    cs.player.headingX = 1; cs.player.headingY = 0; charDraws.length = 0; View.render(cs, .1, 1 / 60);
    const se = cellOf("protagonist_mini");
    cs.player.headingX = -1; cs.player.headingY = 0; charDraws.length = 0; View.render(cs, .2, 1 / 60);
    const nw = cellOf("protagonist_mini"), brute = cellOf("obese_");
    check("personagens 8 direções: o jogador usa a Protagonista e a direção escolhe a célula (SE=3, NW=7)", se === 3 && nw === 7, "SE " + se + ", NW " + nw);
    check("personagens 8 direções: o infetado grande ('brute') é um obeso (homem ou mulher), não o musculado", brute >= 0 && cellOf("brute_mini") < 0, "célula " + brute);
    { // agarrar: o infetado que segura o jogador vira-se para ele e agarra e morde (folha grab do Pixel Lab, em ciclo),
      // mesmo com o último passo virado para longe
      Object.assign(z, {headingX: 1, headingY: 0, moving: false});
      const grabAt = t => { cs.grab = {id: z.id, t}; cs.player.grabbed = 1; charDraws.length = 0; View.render(cs, .3 + t, 1 / 60);
        const d = charDraws.filter(a => a[0]._s.includes("_grab_mini")).at(-1); return d ? [d[1] / d[3], d[2] / d[4]] : [-1, -1]; };
      grabAt(0); const [cell, f0] = grabAt(0), [, f3] = grabAt(.35), [, f9] = grabAt(.9);
      cs.grab = null; cs.player.grabbed = 0;
      check("agarrar: o infetado que agarra usa a folha grab virado para o jogador (NW=7) e o ciclo avança e repete",
        cell === 7 && f0 === 0 && f3 === 3 && f9 === 1, "célula " + cell + ", frames " + [f0, f3, f9]);
    }
    { // atacar: o infetado com ataque desenhado (Pixel Lab) usa a folha strike, virado para o jogador: braços no ar no aviso
      // (linha 1 na última fração), garra no golpe (linha 2); sem folha fica o reach
      const strikeOf = () => charDraws.filter(a => a[0]._s.includes("_strike_mini") && !a[0]._s.includes("protagonist")).at(-1);
      Object.assign(z, {headingX: 1, headingY: 0, moving: false, windup: .1, swing: 0});
      charDraws.length = 0; View.render(cs, .4, 1 / 60); const wind = strikeOf();
      Object.assign(z, {windup: 0, swing: .15}); charDraws.length = 0; View.render(cs, .5, 1 / 60); const claw = strikeOf();
      Object.assign(z, {swing: 0});
      const at = d => d ? [d[2] / d[4], d[1] / d[3]] : null;
      check("atacar: o infetado levanta os braços e arranha com a folha strike, virado para o jogador (NW=7)",
        JSON.stringify(at(wind)) === "[1,7]" && JSON.stringify(at(claw)) === "[2,7]", "aviso " + at(wind) + ", golpe " + at(claw));
    }
    { // gore (Data.gore, atlas fx): disparo com clarão e fumo, sangue a saltar, cabeça a voar e depois no chão numa poça,
      // e o cadáver sem cabeça recortado acima do pescoço
      const row = r => fxDraws.filter(d => d[2] === r * 48).length;
      const keepFx = cs.effects.slice(), keepSplats = cs.world.splats;
      View.render(cs, .2, 1 / 60);                                            // the fx atlas starts loading on first use
      cs.effects.push({x: cs.player.x, y: cs.player.y, text: "", life: .88, span: .9, shot: {dx: 1, dy: 0}},
        {x: cs.player.x, y: cs.player.y, text: "", life: .6, span: .9, shot: {dx: 1, dy: 0}},
        {x: z.x, y: z.y, text: "", life: .3, span: .45, burst: 6, dx: -1, dy: 0, color: "#8c1a1c", seed: 1},
        {x: z.x, y: z.y, text: "", life: .35, span: .7, head: {n: 1, tx: z.x + 1, ty: z.y, spin: 1}});
      cs.world.splats = [{x: z.x, y: z.y, seed: 5, size: 1.4}, {x: z.x + 1, y: z.y, seed: 6, size: .8, head: 2, at: 0}];
      fxDraws.length = 0; View.render(cs, .3, 1 / 60);
      check("gore: clarão e fumo do tiro, sangue a saltar, cabeça a voar e no chão, poças de sangue (atlas fx)",
        row(0) >= 1 && row(1) >= 1 && row(2) >= 1 && row(3) >= 2 && row(4) >= 2, [0, 1, 2, 3, 4].map(row).join(" "));
      cs.effects.length = 0; cs.effects.push(...keepFx); cs.world.splats = keepSplats;
      Object.assign(z, {windup: 0, swing: 0, moving: false});
      const drawn = () => { charDraws.length = 0; counts.clip = 0; View.render(cs, .6, 1 / 60); return counts.clip; };
      const whole = drawn(); z.headless = true; const cut = drawn(); delete z.headless;
      check("gore: o infetado sem cabeça desenha-se recortado acima do pescoço", cut > whole, whole + " -> " + cut);
      { // a kill falls with the drawn death (Pixel Lab): 8 frames over the fall, then the last frame stays; no rotation
        const keepHp = z.hp; drawn(); z.hp = 0;
        const rowAt = t => { charDraws.length = 0; rotations.length = 0; View.render(cs, t, 1 / 60);
          const d = charDraws.filter(x => x[0]._s.includes("_death_mini")).at(-1); return [d ? d[2] / d[4] : -1, rotations.some(r => Math.abs(r) > .3)]; };
        const rows = [rowAt(5), rowAt(5.4), rowAt(5.79), rowAt(7)];
        z.hp = keepHp;
        check("morte: o infetado cai com a folha death (frames 0 -> 7 em 0,8 s, depois fica deitado), sem rodar o sprite",
          rows[0][0] === 0 && rows[1][0] === 4 && rows[2][0] === 7 && rows[3][0] === 7 && rows.every(r => !r[1]), JSON.stringify(rows));
      }
      // a headless kill falls with the drawn headless death (already without a head: no clip, no rotation)
      const hpWas = z.hp; z.headless = true; drawn(); z.hp = 0;
      const seen = [];
      for (const t of [.7, 1.1, 1.8]) { charDraws.length = 0; rotations.length = 0; counts.clip = 0; View.render(cs, t, 1 / 60);
        const d = charDraws.filter(x => x[0]._s.includes("_death_headless_mini")).at(-1);
        seen.push([d ? d[2] / d[4] : -1, counts.clip, rotations.some(r => Math.abs(r) > .3)]); }
      Object.assign(z, {hp: hpWas}); delete z.headless;
      check("gore: o cadáver sem cabeça cai com a folha death_headless (sem recorte nem rotação) e fica deitado",
        seen[0][0] === 0 && seen[1][0] === 4 && seen[2][0] === 7 && seen.every(r => r[1] === 0 && !r[2]), JSON.stringify(seen));
    }
    { // dormir sem cama, saco nem assento: o sobrevivente deita-se no chão (pose 'lie' do Pixel Lab, rodada ao longo do chão)
      const rests = cs.world.objects.filter(o => o.active && (o.action === "bed" || ["sofa", "armchair", "chair"].includes(o.kind)));
      for (const o of rests) o.active = false;
      const keepZ = cs.world.enemies; cs.world.enemies = [];
      Object.assign(cs.player, {sleeping: true, resting: true, moving: false});
      const lie = () => { charDraws.length = 0; rotations.length = 0; View.render(cs, 2.2, 1 / 60); View.render(cs, 2.3, 1 / 60);
        return charDraws.some(d => /rest_[mf]\.png$|rest_[mf]_/.test(d[0]._s)) && rotations.length > 0; };
      lie(); const asleep = lie();
      Object.assign(cs.player, {sleeping: false, resting: false}); const awake = lie();
      for (const o of rests) o.active = true; cs.world.enemies = keepZ;
      check("dormir: sem cama o sobrevivente dorme deitado no chão; acordado volta a estar de pé", asleep && !awake, asleep + " / " + awake);
    }
    { // trepar: com o efeito `climb` do Sim, o sobrevivente desliza da janela para o outro lado com a folha climb (Pixel Lab)
      const pl = cs.player, keepZ = cs.world.enemies; cs.world.enemies = [];
      const at = (t) => { cs.effects.length = 0;
        cs.effects.push({x: pl.x - 1, y: pl.y, text: "", life: .7 * (1 - t), span: .7, climb: {fx: pl.x - 1, fy: pl.y, tx: pl.x, ty: pl.y}});
        charDraws.length = 0; View.render(cs, 3 + t, 1 / 60); return charDraws.find(d => d[0]._s.includes("_climb_")); };
      at(.1); const early = at(.1), late = at(.8); cs.effects.length = 0; cs.world.enemies = keepZ;
      check("trepar: o sobrevivente usa a folha climb, primeiro frame no início e o fim do salto mais à frente",
        early && late && early[2] / early[4] === 0 && late[2] / late[4] === 6 && late[5] > early[5],
        early && late ? [early[2] / early[4], late[2] / late[4], early[5], late[5]].join(" ") : "sem folha climb");
    }
    { // o sobrevivente: preso luta (struggle), empurra (shove), revista (search) e, morto, cai com a folha death
      const pl = cs.player, keepZ = cs.world.enemies, keepP = {...pl}; cs.world.enemies = [];
      const sheet = (name, t) => { charDraws.length = 0; rotations.length = 0; View.render(cs, t, 1 / 60);
        const d = charDraws.filter(x => x[0]._s.includes(name)).at(-1); return d ? d[2] / d[4] : null; };
      Object.assign(pl, {grabbed: 1}); cs.grab = {id: "nobody", t: 0};
      const struggle = sheet("_struggle_", 5);
      pl.grabbed = 0; delete cs.grab;
      Object.assign(pl, {swing: .09}); const keepSV = cs.swingVisual; cs.swingVisual = {weapon: "fists", dx: 1, dy: 0, shove: true};
      const shove = sheet("_shove_", 5.1);
      pl.swing = 0; cs.swingVisual = keepSV;
      cs.effects.length = 0; cs.effects.push({x: pl.x, y: pl.y, text: "", search: true, life: .4, span: .8});
      const search = sheet("_search_", 5.2); cs.effects.length = 0;
      pl.hp = 0; sheet("_death_", 6); const fallStart = sheet("_death_", 6), fallEnd = sheet("_death_", 8);
      Object.assign(pl, keepP); cs.world.enemies = keepZ;
      check("sobrevivente: luta presa com a folha struggle, empurra com shove (a meio), revista com search (a meio) e morto cai com death até ficar deitado",
        struggle !== null && shove === 4 && search === 4 && fallStart === 0 && fallEnd === 7, JSON.stringify([struggle, shove, search, fallStart, fallEnd]));
    }
    { // Eva: corre quando o sobrevivente corre, recua num golpe (folha hurt) e, morta, cai com a folha death
      const eva = cs.world.npc, keepE = {...eva}, keepZ = cs.world.enemies, keepRun = cs.running; cs.world.enemies = [];
      const sheet = (name, t) => { charDraws.length = 0; rotations.length = 0; View.render(cs, t, 1 / 60);
        const d = charDraws.filter(x => x[0]._s.includes("eva_" + name + "_")).at(-1); return d ? d[2] / d[4] : null; };
      Object.assign(eva, {hp: 100, mode: "follow", ridingVehicle: null, x: cs.player.x + 1, y: cs.player.y + .5, moving: true, flash: 0});
      cs.running = true; sheet("run", 130); eva.x += .05; const run = sheet("run", 130.05);
      cs.running = false; eva.moving = false; eva.flash = .3; const hurt = sheet("hurt", 131);
      eva.flash = 0; sheet("hurt", 132);
      Object.assign(eva, {hp: 0, mode: "dead"}); const fall = sheet("death", 133), lying = sheet("death", 135);
      Object.assign(eva, keepE); cs.world.enemies = keepZ; cs.running = keepRun;
      check("Eva: corre com a folha run, recua com hurt e, morta dos ferimentos, cai com death até ficar deitada",
        run !== null && hurt === 0 && fall === 0 && lying === 7, JSON.stringify([run, hurt, fall, lying]));
    }
    { // rastejante: recua de gatas (hurt), agarra o tornozelo (grab) e, sem cabeça, cai com a folha death_headless
      const z = cs.world.enemies[0], keep = {...z}, keepGrab = cs.grab;
      const sheet = (name, t) => { charDraws.length = 0; rotations.length = 0; View.render(cs, t, 1 / 60);
        const d = charDraws.filter(x => x[0]._s.includes("crawler_" + name + "_")).at(-1); return d ? d[2] / d[4] : null; };
      Object.assign(z, {kind: "crawler", stats: context.Data.infected.crawler ?? z.stats, hp: 30, alert: 20, moving: false, windup: 0, swing: 0,
        flash: .3, x: cs.player.x + 1, y: cs.player.y + 1});
      const hurt = sheet("hurt", 140);
      z.flash = 0; sheet("hurt", 141); cs.grab = {id: z.id, t: .3}; const grab = sheet("grab", 142);
      cs.grab = keepGrab; Object.assign(z, {hp: 0, headless: true}); sheet("death_headless", 143); const dead = sheet("death_headless", 146);
      delete z.headless; Object.assign(z, keep);
      check("rastejante: recua de gatas com hurt, agarra com grab e, sem cabeça, cai com death_headless",
        hurt === 0 && grab === 3 && dead === 7, JSON.stringify([hurt, grab, dead]));
    }
    { // bosses: recuam num golpe (hurt) e, sem cabeça, caem com death_headless; infetados a perseguir correm; numa janela aberta trepam
      const z = cs.world.enemies[0], keep = {...z}, inf = context.Data.infected;
      const sheet = (name, t) => { charDraws.length = 0; rotations.length = 0; View.render(cs, t, 1 / 60);
        const d = charDraws.filter(x => x[0]._s.includes("_" + name + "_")).at(-1); return d ? [d[0]._s.split("/").pop(), d[2] / d[4]] : null; };
      Object.assign(z, {kind: "david", stats: inf.david, hp: inf.david.hp, guard: true, guardDmg: 0, alert: 20, moving: false, windup: 0, swing: 0,
        flash: .3, x: cs.player.x + 2, y: cs.player.y + 2});
      const hurt = sheet("hurt", 150);
      Object.assign(z, {flash: 0, hp: 0, headless: true}); sheet("death_headless", 151); const headless = sheet("death_headless", 154);
      delete z.headless;
      Object.assign(z, {kind: "walker", stats: inf.walker, hp: inf.walker.hp, guard: undefined, alert: 20, moving: true});
      z.x += .05; sheet("run", 155); z.x += .05; const chase = sheet("run", 155.05);
      Object.assign(z, {kind: "brute", stats: inf.brute, hp: inf.brute.hp}); z.x += .05; const bruteRun = sheet("run", 155.1);
      const win = cs.world.objects.find(o => o.kind === "window" && o.action === "door");
      let vault = null;
      if (win) {
        const keepW = {...win}; Object.assign(win, {active: true, open: true, boards: 0});
        const across = win.axis === "x" ? {x: win.x, y: win.y - .1, headingX: 0, headingY: 1} : {x: win.x - .1, y: win.y, headingX: 1, headingY: 0};
        Object.assign(z, {kind: "walker", stats: inf.walker, hp: inf.walker.hp, moving: true, alert: 0, ...across});
        vault = sheet("climb", 156);
        Object.assign(win, keepW);
      }
      Object.assign(z, keep);
      check("bosses e perseguição: o boss recua com hurt e cai sem cabeça com death_headless; o andante a perseguir corre (o brute não); numa janela aberta trepa",
        hurt?.[0].startsWith("david_hurt") && hurt[1] === 0 && headless?.[1] === 7 && chase !== null && bruteRun === null && vault?.[1] === 3,
        JSON.stringify([hurt, headless, chase, bruteRun, vault, Boolean(win)]));
    }
    { // todos os infetados coxeiam (a altura do corpo oscila a andar) e o rastejante fica achatado e avança aos arrancos
      const walkerZ = cs.world.enemies[0], keep = {...walkerZ};
      Object.assign(walkerZ, {kind: "walker", moving: true, alert: 0, x: cs.player.x + 2, y: cs.player.y, stats: context.Data.infected?.walker ?? walkerZ.stats});
      const tops = new Set();
      for (let i = 0; i < 16; i++) { walkerZ.x += .08; walkerZ.y -= .08; charDraws.length = 0; View.render(cs, 1 + i / 60, 1 / 60);
        const d = charDraws.find(a => !a[0]._s.includes("protagonist")); if (d) tops.add(Math.round(d[6])); }
      check("coxear: o infetado a andar sobe e desce no passo", tops.size >= 3, tops.size + " alturas");
      Object.assign(walkerZ, {kind: "crawler", moving: false, alert: 20, x: keep.x, y: keep.y}); charDraws.length = 0; View.render(cs, 2, 1 / 60);
      const cr = charDraws.find(a => a[0]._s.includes("crawler"));
      walkerZ.moving = true; charDraws.length = 0; View.render(cs, 2.1, 1 / 60); View.render(cs, 2.2, 1 / 60);
      const crawl = charDraws.filter(a => a[0]._s.includes("crawler_walk_")).at(-1);
      walkerZ.moving = false;
      check("rastejante: de gatas com a folha desenhada (rastejar a mexer), sem o achatamento antigo",
        cr && Math.abs(cr[8] - cr[4] * cr[7] / cr[3]) < .6 && Boolean(crawl), cr ? cr[8] + " vs " + (cr[4] * cr[7] / cr[3]) + ", crawl " + Boolean(crawl) : "sem desenho");
      // armored shoved over: the drawn fall-and-get-up (no rotation); the runner chasing: the drawn sprint
      const atl = (name, t) => { charDraws.length = 0; rotations.length = 0; View.render(cs, t, 1 / 60);
        const d = charDraws.filter(x => x[0]._s.includes(name)).at(-1); return d ? [d[2] / d[4], rotations.some(r => Math.abs(r) > .5)] : null; };
      Object.assign(walkerZ, {kind: "armored", stats: context.Data.infected.armored, hp: 70, moving: false, alert: 20, x: keep.x, y: keep.y,
        downUntil: cs.elapsed + context.Data.specialInfected.armored.down * .5});
      atl("police_knocked_", 2.4); const knock = atl("police_knocked_", 2.5);
      walkerZ.downUntil = 0;
      Object.assign(walkerZ, {kind: "runner", stats: context.Data.infected.runner, hp: 40, moving: true, alert: 20});
      atl("runner_run_", 2.6); const sprint = atl("runner_run_", 2.7);
      check("derrubado e corrida: o blindado usa a folha knocked a meio (sem rodar), o corredor em perseguição a folha run",
        knock && knock[0] === 4 && !knock[1] && Boolean(sprint), JSON.stringify([knock, sprint]));
      // a blow: the drawn recoil (hurt, 8 frames in .32 s); a screamer screaming; an infected kneeling to eat (feed frames 3-7)
      Object.assign(walkerZ, {kind: "runner", stats: context.Data.infected.runner, hp: 30, moving: false, alert: 20, flash: .3, x: keep.x, y: keep.y});   // not the walker: its plain sheet is the looks test below
      const recoil = atl("_hurt_", 90), recoilLate = atl("_hurt_", 90.2);
      walkerZ.flash = 0; const recovered = atl("_hurt_", 90.6);
      Object.assign(walkerZ, {kind: "screamer", stats: context.Data.infected.screamer ?? walkerZ.stats, screamAt: cs.elapsed + context.Data.specialInfected.scream.every - .35});
      const scream = atl("_scream_", 4);
      delete walkerZ.screamAt;
      Object.assign(walkerZ, {kind: "runner", stats: context.Data.infected.runner, alert: 0, feedOn: {x: walkerZ.x + 1, y: walkerZ.y}});
      const feed = atl("_feed_", 4.5);
      delete walkerZ.feedOn;
      check("dor, grito e comer: o golpe usa a folha hurt (frame 0 e depois mais à frente), o gritador a folha scream e o que come a folha feed (ajoelhado)",
        recoil && recoil[0] === 0 && recoilLate && recoilLate[0] > 0 && !recovered && scream && scream[0] === 3 && feed && feed[0] >= 3 && feed[0] <= 7,
        JSON.stringify([recoil, recoilLate, recovered, scream, feed]));
      Object.assign(walkerZ, keep);
    }
    { // bosses (pixelforge bosses): coat or vest off once the guard breaks, Vic's helmet locked, a little taller, guard bar over the health bar
      const boss = cs.world.enemies[0], keep = {...boss}, inf = context.Data.infected;
      const sheet = () => { charDraws.length = 0; View.render(cs, 3, 1 / 60); return charDraws.find(a => !a[0]._s.includes("protagonist")); };
      const file = d => d ? d[0]._s.split("/").pop() : "";
      Object.assign(boss, {kind: "david", stats: inf.david, hp: inf.david.hp, moving: false, alert: 20, windup: 0, swing: 0, x: cs.player.x + 2, y: cs.player.y + 2, guard: true, guardDmg: 0});
      sheet(); const guarded = sheet();
      boss.guard = false; sheet(); const bare = sheet();
      Object.assign(boss, {kind: "vic", stats: inf.vic, hp: inf.vic.hp, guard: true}); sheet(); const locked = sheet();
      boss.guard = false; const open = sheet();
      check("bosses: David com colete até a guarda partir, depois sem colete; Vic com o capacete trancado usa a variante 'locked'",
        file(guarded) === "david_mini.png" && file(bare) === "david_bare_mini.png" && file(locked) === "friend_locked_mini.png" && file(open) === "friend_mini.png",
        [guarded, bare, locked, open].map(file).join(" "));
      Object.assign(boss, {kind: "pip", stats: {...inf.pip, boss: false}, hp: inf.pip.hp, guard: true}); const plain = sheet();   // same sheet, not a boss
      boss.stats = inf.pip; const pip = sheet();
      const tall = d => d ? d[8] / d[4] : 0;
      check("bosses: desenhados maiores do que um infetado comum", tall(pip) > tall(plain) * 1.08, tall(pip).toFixed(2) + " vs " + tall(plain).toFixed(2));
      check("bosses: todas as variantes do index.json existem", charIndex.characters.every(c => Object.values(c.variants ?? {}).every(f =>
        Object.values(f).every(n => fs.existsSync(path.join(dir, "assets/characters", n))))) && ["woman", "david", "pip", "friend"].every(id =>
        charIndex.characters.find(c => c.id === id)?.variants));
      Object.assign(boss, keep);
    }
    charDraws.length = 0;                                                   // a andar: o ciclo de caminhada é desenhado e muda de linha com o passo
    cs.player.moving = true;
    for (let i = 0; i < 12; i++) { cs.player.x += .12; View.render(cs, .3 + i / 60, 1 / 60); }
    const rows = new Set(charDraws.filter(a => a[0]._s.includes("protagonist_walk_mini")).map(a => a[2] / a[4]));
    check("personagens 8 direções: a andar usa o ciclo de caminhada e muda de frame com o passo", rows.size >= 4, rows.size + " frames distintos");
    {                                                                       // barba sim/não: a máscara 128 é a barba (cor do cabelo ou pele)
      const beardPixels = (file, w, h) => {
        const d = new Uint8ClampedArray(w * h * 4);
        for (let p = 0; p < w * h; p++) d.set(file.endsWith("_mask.png") ? [128, 128, 128, 255] : [70, 55, 45, 255], p * 4);
        return d;
      };
      fakePixels = (img, w, h) => beardPixels(typeof img?._s === "string" ? img._s : "", w, h);
      const tone = (beard, hairColor) => {
        Object.assign(cs.player, {beard, hairColor, skinTone: "light"}); putLog.length = 0;
        for (let i = 0; i < 3; i++) View.render(cs, 20 + i / 60, 1 / 60);
        const d = putLog.at(-1); return d ? [d[0], d[1], d[2]] : null;
      };
      const shaven = tone("none", "blond"), bearded = tone("full", "black"), byLook = tone("default", "auburn");
      const skin = [0xdb, 0xb9, 0x9c], near = (a, b, k) => a && a.every((v, i) => Math.abs(v - b[i] * k) <= b[i] * .15 + 2);
      check("barba: sem barba a zona da barba fica cor de pele, com barba fica da cor do cabelo, por defeito o homem tem barba",
        near(shaven, skin, 1) && bearded && bearded[0] < 80 && byLook && byLook[0] > byLook[2] + 20 && Math.abs(byLook[0] - skin[0]) > 30,
        JSON.stringify({shaven, bearded, byLook}));
      check("barba: a opção existe nos estilos e vem 'por aparência' por defeito",
        context.Data.survivorStyle.beard && context.Data.character({}).beard === "default");
      fakePixels = null; Object.assign(cs.player, {beard: "default", hairColor: "default", skinTone: "medium"});
    }
    cs.player.moving = false;
    check("personagens 8 direções: o jogador pede as máscaras de recolor (pele, cabelo, casaco)",
      charRequests.some(r => r.endsWith("protagonist_mini_mask.png")) && charRequests.some(r => r.endsWith("protagonist_walk_mini_mask.png")),
      charRequests.filter(r => r.includes("mask")).length + " máscaras");
    {                                                                       // a arma vai para a mão do sprite (index.json: hands)
      cs.player.bag.push({id: "bat", qty: 1, uid: "render-hand-bat", condition: 100});
      Sim.use(cs, cs.player.bag.length - 1);
      cs.player.moving = false; cs.player.swing = 0; cs.player.headingX = 1; cs.player.headingY = 0;   // facing SE
      charDraws.length = 0; heldWeapon = null; heldWeaponAt = null;
      View.render(cs, .9, 1 / 60);
      const body = charDraws.filter(a => a[0]._s.endsWith("protagonist_mini.png")).at(-1);
      const hand = charIndex.characters.find(c => c.id === "protagonist").tiers.mini.hands?.[3];
      const ok = Boolean(body && hand && heldWeaponAt) && Math.abs(heldWeaponAt[0] + 18 - (body[5] + hand[0])) <= 1 && Math.abs(heldWeaponAt[1] + 18 - (body[6] + hand[1])) <= 1;
      check("personagens 8 direções: a arma empunhada fica na mão do sprite do jogador", ok,
        body && hand && heldWeaponAt ? "arma " + (heldWeaponAt[0] + 18) + "," + (heldWeaponAt[1] + 18) + " mão " + (body[5] + hand[0]) + "," + (body[6] + hand[1]) : "sem dados");
    }
    {                                                                       // animações do jogador (pixelforge anim): golpe, correr, agachado, ferido
      const p = cs.player, info = charIndex.characters.find(c => c.id === "protagonist");
      const drawn = name => charDraws.filter(a => a[0]._s.endsWith("protagonist_" + name + "_mini.png")).at(-1);
      const row = d => d ? d[2] / d[4] : -1;
      p.moving = false; p.flash = 0; cs.swingVisual = {weapon: "pipe", dx: 1, dy: 0};   // no sheet of its own: the generic strike
      const rows = [], hands = [];
      for (const left of [.17, .1, .03]) {                                  // the swing counts down: raised, swing, follow-through
        p.swing = left; charDraws.length = 0; heldWeaponAt = null; View.render(cs, 1 + left, 1 / 60);
        const d = drawn("strike"), r = row(d), hand = info.strike?.mini.hands[r]?.[3];
        rows.push(r);
        hands.push(Boolean(d && hand && heldWeaponAt) && Math.abs(heldWeaponAt[0] + 18 - (d[5] + hand[0])) <= 1 && Math.abs(heldWeaponAt[1] + 18 - (d[6] + hand[1])) <= 1);
      }
      check("animações do jogador: o golpe usa o atlas de golpe (levantado, golpe, acompanhamento)", rows.join() === "1,2,3", rows.join());
      check("animações do jogador: a arma acompanha a mão em cada frame do golpe", hands.every(Boolean), hands.join());
      // Per-weapon sheets (LCZ-027/028): the bat swings and the pistol fires with their own drawn frames, weapon in the sprite
      // (no held weapon drawn on top), same timing as the generic strike; the shot's flash comes out of the drawn muzzle.
      const batRows = [], batHeld = [];
      cs.swingVisual = {weapon: "bat", dx: 1, dy: 0};
      for (const left of [.17, .1, .03]) {
        p.swing = left; charDraws.length = 0; heldDraws.length = 0; View.render(cs, 1.5 + left, 1 / 60);
        const d = drawn("strike_bat"), r = row(d), hand = info.strike_bat?.mini.hands[r]?.[3], z = d ? d[7] / d[3] : 0;
        const at = d && hand && [d[5] + hand[0] * z, d[6] + hand[1] * z];   // a bat lying on the ground nearby does not count
        batRows.push(r); batHeld.push(Boolean(at) && !drawn("strike") && !heldDraws.some(h => Math.hypot(h[0] - at[0], h[1] - at[1]) <= 2));
      }
      check("animação por arma: o taco usa strike_bat (levantado, contacto, acompanhamento) sem arma desenhada por cima",
        batRows.join() === "1,2,3" && batHeld.every(Boolean), batRows.join() + " " + batHeld.join());
      cs.swingVisual = {weapon: "pistol", dx: 1, dy: 0};
      const gunRows = [];
      for (const left of [.17, .12, .05]) {
        p.swing = left; charDraws.length = 0; heldWeaponAt = null; View.render(cs, 1.8 + left, 1 / 60);
        gunRows.push(row(drawn("fire_pistol")));
      }
      p.swing = .17; cs.effects.push({x: p.x, y: p.y, text: "", life: .9, span: .9, shot: {dx: 1, dy: 0}});
      charDraws.length = 0; fxDraws.length = 0; View.render(cs, 1.99, 1 / 60);
      const gd = drawn("fire_pistol"), tip = info.fire_pistol?.mini.tips?.[0]?.[3], flash = fxDraws.filter(f => f[2] === 0).map(f => ({x: f.at[0], y: f.at[1]}))[0];
      cs.effects.pop();
      const z = gd ? gd[7] / gd[3] : 0;
      const atTip = Boolean(gd && tip && flash) && Math.abs(flash.x - (gd[5] + tip[0] * z)) <= 1.5 && Math.abs(flash.y - (gd[6] + tip[1] * z)) <= 1.5;
      check("animação por arma: a pistola usa fire_pistol (mira, recuo, assentar) e o clarão sai do cano desenhado, uma vez",
        gunRows.join() === "0,1,2" && atTip && fxDraws.filter(f => f[2] === 0).length === 1,
        gunRows.join() + (flash && gd && tip ? " clarão " + flash.x.toFixed(1) + "," + flash.y.toFixed(1) + " cano " + (gd[5] + tip[0] * z).toFixed(1) + "," + (gd[6] + tip[1] * z).toFixed(1) : " sem dados"));
      p.swing = 0; cs.swingVisual = null;
      cs.running = true; p.moving = true; charDraws.length = 0;
      for (let i = 0; i < 10; i++) { p.x += .2; View.render(cs, 2 + i / 60, 1 / 60); }
      const runRows = new Set(charDraws.filter(a => a[0]._s.endsWith("protagonist_run_mini.png")).map(row));
      check("animações do jogador: a correr usa o ciclo de corrida", runRows.size >= 3 && !drawn("walk"), runRows.size + " frames");
      cs.running = false; cs.quiet = true; charDraws.length = 0;
      for (let i = 0; i < 10; i++) { p.x += .08; View.render(cs, 3 + i / 60, 1 / 60); }
      const sneaking = Boolean(drawn("sneak"));
      p.moving = false; charDraws.length = 0; View.render(cs, 3.5, 1 / 60);
      check("animações do jogador: agachado usa o ciclo agachado e, parado, fica de cócoras (frame 0)", sneaking && row(drawn("sneak")) === 0);
      cs.quiet = false; p.flash = .4; charDraws.length = 0; View.render(cs, 4, 1 / 60);
      const hit = row(drawn("hurt"));
      p.flash = .1; charDraws.length = 0; View.render(cs, 4.1, 1 / 60);
      check("animações do jogador: ferido recua e depois recompõe-se", hit === 0 && row(drawn("hurt")) === 1, hit + " -> " + row(drawn("hurt")));
      p.flash = 0;
      // A slow connection: the run sheet's mask is still downloading. The player keeps a sprite (the walk cycle), never the
      // procedural figure; once the mask arrives the run cycle plays.
      slowFiles.add("protagonist_run_mini_mask.png");
      cs.running = true; p.moving = true; charDraws.length = 0;
      for (let i = 0; i < 6; i++) { p.x += .2; View.render(cs, 5 + i / 60, 1 / 60); }
      const waiting = {run: Boolean(drawn("run")), walk: Boolean(drawn("walk"))};
      slowFiles.clear(); charDraws.length = 0;
      for (let i = 0; i < 6; i++) { p.x += .2; View.render(cs, 6 + i / 60, 1 / 60); }
      check("animações do jogador: com a máscara de corrida a carregar anda com o ciclo de andar, depois corre",
        !waiting.run && waiting.walk && Boolean(drawn("run")), JSON.stringify(waiting));
      cs.running = false; p.moving = false;
      check("personagens: todos os atlas do tamanho em uso (e as máscaras do jogador) começam a carregar logo",
        charIndex.characters.every(c => ["walk", "reach"].every(a => !c[a]?.mini || charRequests.some(r => r.endsWith("/" + c[a].mini.file)))) &&
        ["strike", "run", "sneak", "hurt"].every(n => charRequests.some(r => r.endsWith("survivor_female_" + n + "_mini_mask.png"))));
      check("animações do jogador: pede as máscaras de recolor das animações",
        ["strike", "run", "sneak", "hurt"].every(n => charRequests.some(r => r.endsWith("protagonist_" + n + "_mini_mask.png"))));
    }
    cs.player.appearance = "female"; charDraws.length = 0;
    for (let i = 0; i < 3; i++) View.render(cs, .5 + i / 60, 1 / 60);
    check("personagens 8 direções: aparência feminina usa o sprite da sobrevivente", cellOf("survivor_female_mini") >= 0);
    cs.player.appearance = "male";
    {                                                                       // zombies sem clones (pixelforge looks): roupa, pele, cabelo e sangue de cada infetado
      const lookOf = file => { for (const c of charIndex.characters) { const lk = c.looks?.mini;
        if (lk && [c.tiers.mini, c.walk?.mini, c.reach?.mini].some(e => e && file.endsWith("/" + e.file))) return lk; } return null; };
      const sourcePixels = (file, w, h) => {                                // a stand-in atlas: the sprite's palette colours in turn, some pixels clear
        const data = new Uint8ClampedArray(w * h * 4), lk = lookOf(file);
        if (!lk) return data;
        const cols = Object.keys(lk.colors).map(hex => parseInt(hex, 16));
        for (let p = 0; p < w * h; p++) if (p % 7) { const c = cols[p % cols.length]; data.set([c >> 16, c >> 8 & 255, c & 255, 255], p * 4); }
        return data;
      };
      fakePixels = (img, w, h) => sourcePixels(typeof img?._s === "string" ? img._s : "", w, h);
      const parts = key => key.match(/#[0-9a-f]{6}\+?|-/g);              // skin, hair, top, bottom, blood ("+": the stains turn to blood)
      const ls = Sim.createControl("survival", "carer", "shelter"), walker = context.Data.infected.walker;
      const zombie = (i, extra) => ({id: "look" + i, kind: "walker", stats: walker, hp: walker.hp, outfit: "plain", phase: i + .05 + (i % 8) * .04,
        x: ls.player.x - 1.2 + (i % 4) * .7, y: ls.player.y - 1.2 + Math.floor(i / 4) * .7, homeX: 0, homeY: 0, alert: 0, chaseX: 0, chaseY: 0,
        cooldown: 0, replan: 0, wander: 0, path: [], flash: 0, stagger: 0, face: 1, dormant: false, moving: false, windup: 0, swing: 0, ...extra});
      ls.world.enemies = Array.from({length: 16}, (_, i) => zombie(i, i === 15 ? {outfit: "patrol"} : {}));   // 15 of the same sprite and a police officer
      ls.look = "dark"; View.prepare(ls.world);
      const made = new Set();
      let most = 0, plainAtFirst = -1;
      for (let i = 0; i < 8; i++) {
        lookDraws.length = 0; charDraws.length = 0; View.render(ls, 6 + i / 60, 1 / 60);
        const fresh = new Set(lookDraws.map(a => a[0]).filter(cv => !made.has(cv)));
        for (const cv of fresh) made.add(cv);
        most = Math.max(most, fresh.size);
        if (i === 0) plainAtFirst = charDraws.filter(a => /\/(walker|police)_mini\.png$/.test(a[0]._s)).length;
      }
      const drawn = lookDraws.map(a => a[0].look.split("|")), walkers = drawn.filter(([file]) => file.startsWith("walker_")).map(([, k]) => k);
      const police = drawn.filter(([file]) => file.startsWith("police_")).map(([, k]) => parts(k));
      check("zombies sem clones: 16 infetados, cada um com a sua folha recolorida, e quase nenhum igual",
        lookDraws.length === 16 && walkers.length === 15 && new Set(walkers).size >= 13, lookDraws.length + " folhas, " + new Set(walkers).size + " looks diferentes em " + walkers.length);
      check("zombies sem clones: no máximo 4 folhas novas por frame; entretanto desenha o sprite normal", most <= 4 && plainAtFirst >= 12, "máx " + most + "/frame, " + plainAtFirst + " normais no 1.º frame");
      check("zombies sem clones: a polícia mantém a farda (topo e calças como desenhados); os civis mudam de roupa",
        police.length === 1 && police[0][2] === "-" && police[0][3] === "-" && walkers.filter(k => parts(k)[2] !== "-").length >= 8 && walkers.filter(k => parts(k)[3] !== "-").length >= 8,
        police.map(p => p.join(" ")).join() + " | " + walkers.filter(k => parts(k)[2] !== "-").length + " topos mudados");
      const info = charIndex.characters.find(c => c.id === "walker"), table = info.looks.mini, cell = info.tiers.mini.cell, anchor = info.tiers.mini.anchor;
      const rgbOf = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), lum = ([r, g, b]) => .299 * r + .587 * g + .114 * b;
      const names = [null, "skin", "hair", "top", "bottom", "blood"];
      let wrong = 0, painted = 0, kept = 0, splashed = 0, bloody = 0;
      for (const cv of made) {                                              // every pixel: target colour x its shading, or exactly as drawn
        const [file, key] = cv.look.split("|");
        if (file !== info.tiers.mini.file) continue;
        const pick = parts(key), splash = pick[4].endsWith("+") ? rgbOf(pick[4]) : null, w = cv.width, h = cv.height;
        const src = sourcePixels("/" + file, w, h), out = cv.pixels;
        if (splash) bloody++;
        for (let p = 0; p < w * h; p++) {
          const i = p * 4, hex = ((src[i] << 16) | (src[i + 1] << 8) | src[i + 2]).toString(16).padStart(6, "0"), rgb = [src[i], src[i + 1], src[i + 2]];
          let r = src[i + 3] ? table.colors[hex] ?? 0 : 0;
          if (typeof r === "string") { const up = anchor[1] - Math.floor(p / w) % cell[1]; r = +r[up >= table.lines[0] ? 0 : up >= table.lines[1] ? 1 : up >= table.lines[2] ? 2 : 3]; }
          const ref = r ? table.refs[names[r]] : null, stain = (r === 3 || r === 4) && table.stains.includes(hex);
          const target = !ref ? null : stain && splash ? splash : pick[r - 1] !== "-" ? rgbOf(pick[r - 1]) : null;
          const k = ref ? Math.min(255, Math.round(64 * lum(rgb) / Math.max(1, lum(ref)))) / 64 : 1;
          const want = target ? target.map(c => Math.min(255, c * k)) : rgb;
          if (target) { painted++; if (stain && splash) splashed++; } else if (src[i + 3]) kept++;
          if (out[i + 3] !== src[i + 3] || want.some((c, j) => Math.abs(c - out[i + j]) > 1)) wrong++;
        }
      }
      check("zombies sem clones: cada região fica com a cor escolhida e o seu sombreado; contorno, sapatos e olhos ficam como desenhados",
        wrong === 0 && painted > 0 && kept > 0, wrong + " píxeis errados, " + painted + " pintados, " + kept + " iguais");
      check("zombies sem clones: nos looks ensanguentados as manchas da roupa ficam sangue", bloody > 0 && splashed > 0, bloody + " looks com sangue, " + splashed + " píxeis");
      const steady = per(n => { for (let i = 0; i < n; i++) View.render(ls, 7 + i / 60, 1 / 60); }, 5);
      check("zombies sem clones: com as folhas feitas, um frame não lê nem pinta píxeis", !steady.getImageData && !steady.putImageData && !steady.createImageData,
        "getImageData " + (steady.getImageData || 0) + ", putImageData " + (steady.putImageData || 0));
      ls.world.enemies = [zombie(20, {kind: "bloater"}), zombie(21, {kind: "armored", outfit: "patrol"}), zombie(22, {kind: "screamer"})];
      for (let i = 0; i < 3; i++) { lookDraws.length = 0; View.render(ls, 7.5 + i / 60, 1 / 60); }
      const special = Object.fromEntries(lookDraws.map(a => a[0].look.split("|")).map(([file, k]) => [file.split("_")[0], parts(k)]));
      const bloater = lookDraws.map(a => parts(a[0].look.split("|")[1])).find(k => ["#9aae4f", "#a9b45c", "#86a04a"].includes(k[0]));
      check("infetados especiais: o inchado fica verde doentio, o blindado de aço por cima da farda, o gritador pálido",
        lookDraws.length === 3 && Boolean(bloater) && special.police?.[2] === "#4b5563" && special.police?.[3] === "#2f343c" &&
        lookDraws.some(a => parts(a[0].look.split("|")[1])[0] === "#cfcab9"), lookDraws.map(a => a[0].look).join(" "));
      const jobs = {prisoner: "#bd5f2a", soldier: "#566139", doctor: "#d0d1c9", firefighter: "#a8873a", cook: "#dad7cc"};   // their top colour
      ls.world.enemies = Object.keys(jobs).map((job, i) => zombie(30 + i, {outfit: job}));
      for (let i = 0; i < 3; i++) { lookDraws.length = 0; View.render(ls, 7.6 + i / 60, 1 / 60); }
      const tops = lookDraws.map(a => parts(a[0].look.split("|")[1])[2]);
      check("tipos de infetado por cor: presidiário, soldado, médico, bombeiro e cozinheiro vestem a sua farda",
        lookDraws.length === 5 && Object.values(jobs).every(top => tops.includes(top)), tops.join(" "));
      ls.world.enemies = Array.from({length: 28}, (_, i) => zombie(100 + i, {x: ls.player.x - 1.5 + (i % 7) * .5, y: ls.player.y - 1.5 + Math.floor(i / 7) * .7}));   // a few stand behind walls
      for (let i = 0; i < 10; i++) { lookDraws.length = 0; View.render(ls, 7.7 + i / 60, 1 / 60); }
      const crowdTops = lookDraws.map(a => parts(a[0].look.split("|")[1])[2]), jobTops = crowdTops.filter(top => Object.values(jobs).includes(top));
      check("tipos de infetado por cor: cerca de um em quatro civis usa a farda de uma profissão",
        lookDraws.length >= 20 && jobTops.length >= 3 && jobTops.length <= 12 && new Set(jobTops).size >= 2, jobTops.length + " de " + lookDraws.length + ": " + jobTops.join(" "));
      const solo = zombie(5);                                               // a corpse keeps the look it had alive
      ls.world.enemies = [solo]; lookDraws.length = 0; View.render(ls, 8, 1 / 60);
      const alive = lookDraws.at(-1)?.[0].look;
      solo.hp = 0; lookDraws.length = 0;
      for (let i = 0; i < 3; i++) View.render(ls, 8.1 + i * .3, 1 / 60);
      check("zombies sem clones: morto, o infetado continua com a mesma roupa", Boolean(alive) && lookDraws.length > 0 && lookDraws.every(a => a[0].look.split("|").slice(1).join("|") === alive.split("|").slice(1).join("|")),
        alive + " -> " + lookDraws.at(-1)?.[0].look);
      fakePixels = null;
    }
  }
}

{ // visualizador de sprites (tools/sprite-viewer): conhece todas as animações do index.json e os atlas que vai embeber existem
  const viewer = path.join(__dirname, "..", "tools", "sprite-viewer", "index.html");
  const idxFile = path.join(dir, "assets/characters/index.json");
  if (fs.existsSync(viewer) && fs.existsSync(idxFile)) {
    const page = fs.readFileSync(viewer, "utf8"), idx = JSON.parse(fs.readFileSync(idxFile, "utf8"));
    const known = [...page.matchAll(/\["(\w+)","[^"]+"\]/g)].map(m => m[1]);
    const used = new Set(idx.characters.flatMap(c => Object.keys(c).filter(k => k !== "tiers" && c[k]?.game?.file)));
    const missing = [...used].filter(a => !known.includes(a));
    check("sprite viewer: mostra todas as animações do index.json", used.size > 3 && missing.length === 0, missing.join(" "));
    check("sprite viewer: tem o marcador EMBED para a cópia num só ficheiro", page.includes("const EMBED = null;"));
    const files = idx.characters.flatMap(c => [c.tiers.game.file, ...[...used].map(a => c[a]?.game?.file).filter(Boolean)]);
    const gone = files.filter(f => !fs.existsSync(path.join(dir, "assets/characters", f)));
    check("sprite viewer: todos os atlas game do index.json existem", gone.length === 0, gone.join(" "));
  }
}

// Pixels nítidos: num telemóvel de densidade 2,75 o visual escuro usa a densidade toda e cada pixel do mundo
// ocupa um número inteiro de pixels do ecrã (sem reescala do browser, sem pixels de tamanhos diferentes).
{ const d = Sim.createControl("survival", "carer", "shelter"); View.prepare(d.world); d.look = "dark";
  for (const dpr of [2.75, 3, 1.5]) {
    context.devicePixelRatio = dpr; lastBlit = null; worldCanvas.width = 0; View.render(d, 0, 1 / 60); View.render(d, .1, 1 / 60);
    const k = lastBlit && lastBlit[3] / lastBlit[0].width;
    check("pixels nítidos: densidade " + dpr + " desenha à resolução do ecrã com blow-up inteiro",
      worldCanvas.width === Math.round(1280 * dpr) && k && Math.abs(k - Math.round(k)) < 1e-9 && lastBlit[3] >= worldCanvas.width,
      worldCanvas.width + " px, x" + k); }
  context.devicePixelRatio = 1; }

// Cenas especiais: baleia (com infetados a comer), barracão do Ted e cemitério desenham-se de sprites em cache, de dia e de noite.
// The Malt house pub: the rifle on the wall (seen from inside, so the roof is off), the sign and the kegs by the door.
{ const shots = [["ridge", "piece-whale-0", "270x175"], ["coldvale", "piece-shed-0", "150x120"], ["fields", "piece-cemetery-2", "150x96"],
    ["fields", "piece-pub-rifle", "80x70", [0, 1]], ["fields", "piece-pub-pubsign", "90x110"], ["fields", "piece-pub-kegs", "70x54"],
    ["lowtide", "piece-octopus-0", "180x160"], ["slagline", "piece-vhs-0", "180x124"], ["highmoor", "piece-forecast-0", "76x112"]];
  for (const [region, id, size, [dx, dy] = [1, 2.5]] of shots) {
    const d = Sim.create(42, "survival", "carer", context.Expedition.generator, undefined, region), o = d.world.objects.find(x => x.id === id);
    View.prepare(d.world); d.look = "dark";
    Object.assign(d.player, {x: o.x + dx, y: o.y + dy});
    for (let y = 0; y < d.world.height; y++) for (let x = 0; x < d.world.width; x++) d.world.explored[y * d.world.width + x] = 1;
    let e = null; for (const k of Object.keys(pieceBlits)) delete pieceBlits[k];
    try { View.render(d, 0, 1 / 60); d.minutes = 23 * 60; View.render(d, .5, 1 / 60); } catch (x) { e = x.stack.split("\n").slice(0, 2).join(" | "); }
    check("cenas: " + id + " desenha-se de um sprite em cache, de dia e de noite", e === null && (pieceBlits[size] || 0) >= 2, e ?? JSON.stringify(pieceBlits[size])); } }

// Locais decorados: adereços só de vista (caixotes, vasos, pneus, fardos...) junto às paredes e nos cantos, por tipo de sítio.
{ for (const region of ["coldvale", "fields", "coast", "ridge"]) {
    const make = () => Sim.create(42, "survival", "carer", context.Expedition.generator, undefined, region);
    const d = make(), list = View.dressing(d.world), again = View.dressing(make().world), kinds = new Set(list.map(x => x.kind));
    const bad = list.filter(x => { const t = context.World.tileAt(d.world, x.x, x.y); return !t || t.solid ||
      d.world.objects.some(o => (o.action === "door" || o.action === "travel") && Math.hypot(o.x - x.x, o.y - x.y) < 1.1); });
    View.prepare(d.world); d.look = "dark";
    const o = list[0]; Object.assign(d.player, {x: o.x + 1, y: o.y + 1.5});
    for (let y = 0; y < d.world.height; y++) for (let x = 0; x < d.world.width; x++) d.world.explored[y * d.world.width + x] = 1;
    let e = null; try { View.render(d, 0, 1 / 60); } catch (x) { e = x.stack.split("\n").slice(0, 2).join(" | "); }
    check("decoração: " + region + " tem adereços variados, iguais para a mesma semente, longe de portas e paredes, e desenham-se",
      list.length >= 8 && kinds.size >= 3 && JSON.stringify(list) === JSON.stringify(again) && !bad.length && e === null,
      list.length + " adereços, " + kinds.size + " tipos" + (bad.length ? ", mal postos: " + bad.length : "") + (e ? " " + e : "")); } }

// Chão com texturas (atlas Pixel Lab): relva com a cor do próprio tile e zonas de relva alta (máscara de cantos, mesma para a mesma
// posição), asfalto / passeio / terra a cores; os blocos em cache desenham-nos a partir do atlas.
{ const d = Sim.create(42, "survival", "carer", context.Expedition.generator, undefined, "coldvale");
  View.prepare(d.world); d.look = "dark";
  const tiles = d.world.tiles.filter(t => t.surface === "grass" && !t.building), cells = tiles.map(t => View.groundCell(t));
  const tall = cells.filter(c => c && c[1] === 15).length, short = cells.filter(c => c && c[1] === 0).length;
  const same = JSON.stringify(cells.slice(0, 400)) === JSON.stringify(tiles.slice(0, 400).map(t => View.groundCell(t)));
  const road = View.groundCell(d.world.tiles.find(t => t.surface === "asphalt" && !t.building)), indoor = d.world.tiles.find(t => t.room);
  for (let y = 0; y < d.world.height; y++) for (let x = 0; x < d.world.width; x++) d.world.explored[y * d.world.width + x] = 1;
  opLog = []; let e = null; try { View.render(d, 0, 1 / 60); } catch (x) { e = x.stack.split("\n").slice(0, 2).join(" | "); } opLog = null;
  check("chão: relva homogénea com manchas de relva alta, asfalto do atlas, interiores sem textura",
    e === null && short > tiles.length * .5 && tall > 10 && same && road?.[0] === 1 && View.groundCell(indoor) === null,
    `${short} curta, ${tall} alta de ${tiles.length}, estrada ${road}` + (e ? " " + e : "")); }

// Arcade: Eva asleep in the farmhouse bed is drawn laid down (rotated), with or without infected at her, in both looks.
{ const a = Sim.createControl("waves", "carer", "shelter"); View.prepare(a.world); let e = null;
  a.player.x = a.world.npc.x + 1; a.player.y = a.world.npc.y;
  const before = rotations.length;
  for (const look of ["dark", "classic"]) for (const threat of [0, 2]) {
    a.look = look; a.waves = {wave:1, phase:"active", timer:0, budget:1, spawnTimer:9, points:0, kills:0, evaThreat:threat};
    try { for (let i = 0; i < 3; i++) View.render(a, i / 60, 1 / 60); } catch (x) { e = x.stack.split("\n").slice(0, 2).join(" | "); }
  }
  check("arcade: Eva asleep in the bed draws without errors, laid down", e === null && a.world.npc.mode === "asleep" && rotations.length > before, e ?? "");
}
// Edge of sight (no lamp): an infected near the sight radius is drawn faded, one close by at full strength (no pop-in).
{ const r = Sim.createControl("survival", "carer", "shelter"); View.prepare(r.world); r.minutes = 12 * 60; r.player.lightUid = null;
  const p = r.player, radius = Sim.sight(r).radius;
  let dir = null;                                         // an open spot outdoors with a clear line out to the radius
  for (let y = 4; y < r.world.height - 4 && dir === null; y += 3) for (let x = 4; x < r.world.width - 4 && dir === null; x += 3) {
    if (!World.clear(r.world, x + .5, y + .5) || World.tileAt(r.world, x + .5, y + .5)?.building) continue;
    p.x = x + .5; p.y = y + .5;
    for (let a = 0; a < Math.PI * 2 && dir === null; a += .4) {
      const ok = d => Sim.canSee(r, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d) && World.clear(r.world, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
      if (ok(2) && ok(radius - .3)) dir = a;
    }
  }
  const z = World.infected(r.world, "edge-test", p.x, p.y, "walkers", () => .5, "test");
  r.world.enemies = [z];
  const faded = d => { z.x = p.x + Math.cos(dir) * d; z.y = p.y + Math.sin(dir) * d; spriteAlphas = []; View.render(r, 0, 1 / 60);
    const n = spriteAlphas.filter(v => v > .1 && v < .6).length; spriteAlphas = null; return n; };
  const edge = dir === null ? -1 : faded(radius - .3), close = dir === null ? -1 : faded(2);
  check("borda da visão: infetado no limite desenhado esbatido, perto a cheio", dir !== null && edge > close, "esbatidos " + edge + " vs " + close); }
// Preview C (?farm=c): plain farm ground and the pale outlined fence draw without errors; off again, the default art is back.
{ let e = null; View.setFarmPreview(true);
  const c = Sim.createControl("waves", "carer", "shelter"); View.prepare(c.world); c.look = "dark";
  try { for (let i = 0; i < 3; i++) View.render(c, i / 60, 1 / 60); } catch (x) { e = x.stack.split("\n").slice(0, 2).join(" | "); }
  View.setFarmPreview(false); View.prepare(c.world);
  try { View.render(c, 0, 1 / 60); } catch (x) { e = e ?? x.stack.split("\n").slice(0, 2).join(" | "); }
  check("farm preview C: draws without errors, and switches back off", e === null, e ?? "");
}
console.log(failures ? "\n" + failures + " FALHA(S)" : "\nTudo OK");
process.exit(failures ? 1 : 0);
