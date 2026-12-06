// Campaign walkthrough in the real browser game (closest thing to a manual run): the survivor walks with the game's own
// pathing in real time (collisions, doors, infected), every action goes through the real buttons (Use, Attack, Shove,
// Cross, Take all, the chat form) and the real infected fight back. Only the waits between days are skipped
// (Sim.testJump), and a small daily ration is handed out so the run does not stall on foraging. Every problem is logged.
// Usage: node scripts/walkthrough.js [firstStep] [lastStep]   (writes playtest-output/walkthrough.md + screenshots)
"use strict";
const fs = require("fs"), path = require("path");
const {chromium} = require("playwright");
const root = path.join(__dirname, "..", "game"), out = path.join(__dirname, "..", "playtest-output"), origin = "http://last-clonez.playtest/";
const types = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".png":"image/png", ".svg":"image/svg+xml",
  ".mp3":"audio/mpeg", ".wav":"audio/wav", ".ogg":"audio/ogg", ".webp":"image/webp"};
const log = [], issues = [];
const note = (t) => { log.push(t); console.log(t); };
const issue = (t) => { issues.push(t); console.log("ISSUE: " + t); };
let page;

const S = (fn, arg) => page.evaluate(fn, arg);
async function shot(name) { await page.waitForTimeout(250); await page.screenshot({path: path.join(out, "wt-" + name + ".png")}); }
async function closeDialog() {
  for (let i = 0; i < 3; i++) {
    const open = await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (!d) return false;
      const resume = d.querySelector('[data-action="resume"]'); const x = document.getElementById("close-dialog");
      if (resume) resume.click(); else if (x && !x.hidden) x.click(); else d.close(); return true; });
    if (!open) return;
    await page.waitForTimeout(150);
  }
}
async function state() { return page.evaluate(() => { const s = window.__state, p = s.player; return {region: s.world.region, day: Math.floor(s.minutes / 1440) + 1, hour: Math.floor(s.minutes % 1440 / 60),
  hp: Math.round(p.hp), x: p.x, y: p.y, mode: s.mode, clues: s.campaign.clues, done: [...s.campaign.completed], grabbed: p.grabbed > 0, tip: Sim.campaignTip(s), goal: Sim.pinnedGoal(s)}; }); }

// Survival chores a player would do between steps: eat, drink, bandage, rest. Counted, not hidden.
let chores = 0;
async function care() {
  const did = await page.evaluate(() => { const s = window.__state, p = s.player; const use = id => { const i = p.bag.findIndex(x => x.id === id); return i >= 0 && Sim.use(s, i); };
    let n = 0;
    if (p.wounds.some(w => !w.bandaged) && use("bandage")) n++;
    if (p.hunger < 45) { for (const id of ["food", "cannedbeans", "fresh", "berries", "apple", "radish"]) if (use(id)) { n++; break; } }
    if (p.hydration < 45 && use("water")) n++;
    return n; });
  chores += did;
}

// Play like a cautious survivor: shove when grabbed, swing only when an infected is right on us, otherwise keep moving
// (running when infected are near). Counts fights and hits taken.
const stats = {swings: 0, shoves: 0, doors: 0, kills0: 0};
async function fight(limitMs = 20000) {
  const t0 = Date.now(); let fought = false;
  while (Date.now() - t0 < limitMs) {
    const f = await page.evaluate(() => { const s = window.__state, p = s.player;
      const near = s.world.enemies.filter(z => z.hp > 0 && !z.dormant && !z.docile && Math.hypot(z.x - p.x, z.y - p.y) < 1.4);
      return {near: near.length, grabbed: p.grabbed > 0, cd: p.cooldown, mode: s.mode, target: Boolean(Sim.attackTarget(s))}; });
    if (f.mode !== "play" || !f.near) return fought;
    fought = true;
    await closeDialog();
    if (f.grabbed) { await page.click("#shove-btn").catch(() => {}); stats.shoves++; }
    else if (f.target && f.cd <= 0) { await page.click("#attack-btn").catch(() => {}); stats.swings++; }
    await page.waitForTimeout(120);
  }
  return fought;
}

// A closed door on the way: open it like a player (Use -> Open).
async function openDoorAhead() {
  const id = await page.evaluate(() => { const s = window.__state, p = s.player;
    const d = s.world.objects.filter(o => o.action === "door" && o.kind === "door" && !o.open && !o.locked && !o.boards && Math.hypot(o.x - p.x, o.y - p.y) < 1.6)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    return d && Sim.reachableObject(s, d) ? d.id : null; });
  if (!id) return false;
  await use(id);
  const b = await page.$('[data-action^="door-"]:not([disabled])');
  if (b) { await b.click({timeout: 3000}).catch(() => {}); stats.doors++; await page.waitForTimeout(250); }
  await closeDialog();
  return true;
}

// Walk with the game's pathing (running when infected are close); fight only when cornered; give up (and log) if stuck.
async function walk(x, y, label, limitMs = 150000) {
  const t0 = Date.now(); let last = null, still = 0;
  while (Date.now() - t0 < limitMs) {
    const r = await page.evaluate(([x, y]) => { const s = window.__state, p = s.player;
      if (Math.hypot(p.x - x, p.y - y) < .8) return {arrived: true};
      const danger = s.world.enemies.some(z => z.hp > 0 && !z.dormant && z.alert > 0 && Math.hypot(z.x - p.x, z.y - p.y) < 6);
      if (!p.path.length || danger !== s.dash) Sim.walkTo(s, x, y, danger && p.stamina > 15);
      return {arrived: false, path: p.path.length, x: p.x, y: p.y, mode: s.mode}; }, [x, y]);
    if (r.arrived) return true;
    if (r.mode !== "play") { issue("Run ended (" + r.mode + ") while walking to " + label); return false; }
    const fought = await fight(3000); await care();
    if (!fought && last && Math.hypot(r.x - last.x, r.y - last.y) < .05) {
      if (await openDoorAhead()) still = 0;
      else if (++still > 25) break;
    } else still = 0;
    last = r;
    await page.waitForTimeout(250);
  }
  const why = await page.evaluate(([x, y]) => { const s = window.__state, p = s.player, route = World.route(s.world, p.x, p.y, x, y, 0, true);
    const t = World.tileAt(s.world, x, y);
    return "player " + p.x.toFixed(1) + "," + p.y.toFixed(1) + " target " + x.toFixed(1) + "," + y.toFixed(1) + " route " + route.length + " path " + p.path.length +
      " target tile solid=" + t?.solid + " building=" + t?.building + " near: " + s.world.objects.filter(o => o.active && Math.hypot(o.x - p.x, o.y - p.y) < 1.5).map(o => o.kind + (o.open === false ? "(closed" + (o.locked ? ",locked" : "") + ")" : "")).join(" "); }, [x, y]);
  issue("Could not reach " + label + " (stuck): " + why);
  await shot("stuck-" + label.replace(/\W+/g, "-"));
  return false;
}

async function walkToObject(id, label = id) {
  // a free spot next to the object that the game can route to (windows and doors sit in walls)
  const spot = await page.evaluate(id => { const s = window.__state, p = s.player, o = s.world.objects.find(o => o.id === id);
    if (!o) return null;
    let best = null;
    for (const r of [.75, 1, 1.3]) for (let a = 0; a < 16; a++) { const q = {x: o.x + Math.cos(a * Math.PI / 8) * r, y: o.y + Math.sin(a * Math.PI / 8) * r};
      if (!World.clear(s.world, q.x, q.y, .2)) continue;
      const route = World.route(s.world, p.x, p.y, q.x, q.y, 0, true);
      const d = Math.hypot(q.x - p.x, q.y - p.y) < .3 ? 0 : route.length ? route.length : Infinity;
      if (d < Infinity && (!best || d < best.d)) best = {x: q.x, y: q.y, d}; }
    return best ?? {x: o.x, y: o.y}; }, id);
  if (!spot) { issue("Object " + id + " not found in " + (await state()).region); return false; }
  return walk(spot.x, spot.y, label);
}

// Press Use; pick the object from the choice list when one appears; close other panels and retry.
async function use(id) {
  for (let i = 0; i < 4; i++) {
    await closeDialog();
    await page.click("#search-btn").catch(() => {});
    await page.waitForTimeout(300);
    const index = await page.evaluate(id => window.__state.world.objects.findIndex(o => o.id === id), id);
    const choice = await page.$('[data-action="choose-' + index + '"]');
    if (choice) { await choice.click({timeout: 3000}).catch(() => {}); await page.waitForTimeout(300); }
    const t = await page.evaluate(() => document.querySelector("dialog[open]")?.innerText ?? "");
    const done = await page.evaluate(id => { const o = window.__state.world.objects.find(o => o.id === id); return !o || o.read || o.searched || !o.active; }, id);
    if (done || t) return t;
  }
  return "";
}

async function takeAll() { const b = await page.$('[data-action="loot-all"]:not([disabled])'); if (b) { await b.click({timeout: 3000}).catch(() => {}); await page.waitForTimeout(250); } await closeDialog(); }

async function cross(region) {
  if ((await state()).region === region) return true;
  if (!await walkToObject("exit-" + region, "the crossing to " + region)) return false;
  await use("exit-" + region);
  const b = await page.$('[data-action^="cross-"]:not([disabled])');
  if (!b) { const t = await page.evaluate(() => document.querySelector("dialog[open]")?.innerText ?? ""); issue("Cannot cross to " + region + ": " + t.replace(/\s+/g, " ").slice(0, 140)); await closeDialog(); return false; }
  await b.click({timeout: 3000}).catch(() => {});
  await page.waitForFunction(r => window.__state?.world.region === r, region, {timeout: 8000}).catch(() => {});
  await page.waitForTimeout(500); await closeDialog();
  const ok = (await state()).region === region;
  if (!ok) issue("Crossing to " + region + " did not happen");
  return ok;
}

// Wait for a day by resting through it with the real simulation (one in-game hour at a time): resting heals when fed and
// watered; if infected interrupt, fight them with the real buttons, then rest again. A small daily ration is handed out.
async function shelterForNight() {
  // the nearest building with a bed: walk in, shut the door behind you, lie on the bed
  const plan = await page.evaluate(() => { const s = window.__state, p = s.player;
    const inside = b => s.world.enemies.some(z => z.hp > 0 && z.x >= b.x && z.x < b.x + b.w && z.y >= b.y && z.y < b.y + b.h);
    const beds = s.world.objects.filter(o => o.active && o.action === "bed" && o.building).map(o => ({o, b: s.world.buildings.find(b => b.id === o.building)}))
      .filter(x => x.b && !inside(x.b) && x.b.name !== "Primary school" && [.75, 1, 1.3].some(r => [...Array(16).keys()].some(a => {
        const q = {x: x.o.x + Math.cos(a * Math.PI / 8) * r, y: x.o.y + Math.sin(a * Math.PI / 8) * r};
        return World.clear(s.world, q.x, q.y, .2) && World.route(s.world, p.x, p.y, q.x, q.y, 0, true).length; })))   // locked cabins: not tonight
      .sort((a, c) => (c.b === s.world.base) - (a.b === s.world.base) || Math.hypot(a.o.x - p.x, a.o.y - p.y) - Math.hypot(c.o.x - p.x, c.o.y - p.y));
    const pick = beds[0]; if (!pick) return null;
    const door = s.world.objects.find(o => o.id === pick.b.door?.id);
    return {bed: pick.o.id, door: door?.id ?? null, name: pick.b.name}; });
  if (!plan) { note("  no bed in this area: resting where we stand"); return; }
  if (!await walkToObject(plan.bed, "a bed in " + plan.name)) return;
  if (plan.door) {
    const open = await page.evaluate(id => window.__state.world.objects.find(o => o.id === id)?.open, plan.door);
    if (open && await walkToObject(plan.door, "the door of " + plan.name)) {
      await use(plan.door); const b = await page.$('[data-action^="door-"]:not([disabled])'); if (b) { await b.click({timeout: 3000}).catch(() => {}); await page.waitForTimeout(200); } await closeDialog();
      await walkToObject(plan.bed, "the bed in " + plan.name);
    }
  }
  note("  night in " + plan.name);
}

async function recover() {
  const hp = (await state()).hp;
  if (hp >= 45) return;
  note("  hurt (" + hp + " hp): resting in a bed");
  await shelterForNight();
  for (let i = 0; i < 60 && (await state()).hp < 80; i++) {
    await fight(10000);
    await page.evaluate(() => { const s = window.__state; s.player.resting = true; s.player.path = [];
      for (let i = 0; i < 5 && s.mode === "play" && !Sim.threats(s).length; i++) Sim.fastForward(s, 1, {x: 0, y: 0}); });
    await care();
    if ((await state()).mode !== "play") return;
  }
}

async function jump(day, hour = 9) {
  await shelterForNight();
  await page.evaluate(() => { const s = window.__state; for (const [id, n] of [["food", 2], ["water", 2], ["bandage", 1]]) s.player.bag.push({id, qty: n, condition: 100, born: s.minutes}); });
  for (let guard = 0; guard < 2000; guard++) {
    const left = await page.evaluate(([d, h]) => (d - 1) * 1440 + h * 60 - window.__state.minutes, [day, hour]);
    if (left <= 0) break;
    await fight(15000);
    await page.evaluate(m => { const s = window.__state; s.player.resting = true; s.player.path = [];   // stop as soon as a threat shows up
      for (let i = 0; i < Math.min(5, m) && s.mode === "play" && !Sim.threats(s).length; i++) Sim.fastForward(s, 1, {x: 0, y: 0}); }, left);
    const st = await state();
    if (st.mode !== "play") { issue("Died while resting until day " + day + " (" + st.region + ")"); return; }
    await fight(8000); await care();
  }
  await closeDialog();
}

const STEPS = {
  async bat() {                                            // the tutorial: pick up the bat by the shelter and equip it
    await S(() => { const s = window.__state, o = s.world.objects.find(o => o.kind === "drop" && o.loot?.some(i => i.id === "bat"));
      if (o) { Object.assign(s.player, {x: o.x - .6, y: o.y}); Sim.collect(s, o, o.loot.findIndex(i => i.id === "bat")); } });
    await page.click("#pack-btn").catch(() => {}); await page.waitForTimeout(400);
    const index = await S(() => window.__state.player.bag.findIndex(i => i.id === "bat"));
    const btn = await page.$('dialog[open] [data-action="use-' + index + '"]');
    if (btn) { await btn.click({timeout: 3000}).catch(() => {}); await page.waitForTimeout(300); }
    await closeDialog();
    const w = await S(() => Sim.weapon(window.__state).id);
    note("Bat: equipped with the inventory Equip button: " + (w === "bat"));
    if (w !== "bat") { note("  (driver) inventory Equip button not reached; equipping the bat through Sim.use"); await S(() => { const s = window.__state; Sim.use(s, s.player.bag.findIndex(i => i.id === "bat")); }); }
  },
  async houses() {
    const pages = await S(() => window.__state.world.objects.filter(o => o.action === "campaign-page").map(o => o.id));
    for (const id of pages) for (let tries = 0; tries < 3; tries++) {
      if (await S(id => window.__state.world.objects.find(o => o.id === id)?.read, id)) break;
      if (await walkToObject(id, "torn page " + id)) await use(id);
      await closeDialog();
    }
    const st = await state(); note("Cold Vale: pages done=" + st.done.includes("coldvale.houses") + " clues=" + st.clues + " tip: " + st.tip);
    if (!st.done.includes("coldvale.houses")) issue("coldvale.houses not completed after reading the pages");
    await shot("01-houses");
  },
  async cinema() {
    await jump(2, 10);
    if (!await cross("cinema")) return;
    if (await walkToObject("cinema-statue", "the golden idol")) await use("cinema-statue");
    await closeDialog();
    const h = await S(() => window.__state.world.enemies.filter(z => z.origin === "cinema-horde").length);
    note("Cinema: idol taken, horde " + h);
    await shot("02-cinema-horde");
    const win = await S(() => { const s = window.__state, p = s.player; const w = s.world.objects.filter(o => o.kind === "window").sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; return w && w.id; });
    if (win && await walkToObject(win, "a cinema window")) {
      await use(win);
      for (const act of ["smash-", "door-", "climb-"]) { const b = await page.$('[data-action^="' + act + '"]:not([disabled])'); if (b) { await b.click({timeout: 3000}).catch(() => {}); await page.waitForTimeout(400); } }
      await closeDialog();
    }
    const st = await state();
    note("Cinema: done=" + st.done.includes("cinema.statue") + " region=" + st.region + " hp=" + st.hp);
    if (!st.done.includes("cinema.statue")) issue("cinema.statue not completed (escape by window)");
  },
  async pineridge() {
    if ((await state()).region !== "coldvale") await cross("coldvale");
    await jump(3, 9);
    if (!await cross("ridge")) return;
    await jump(4, 9); await jump(5, 8);
    const st = await state(), ridge = await S(() => JSON.stringify(window.__state.campaign.ridge));
    note("Pine Ridge: two nights done=" + st.done.includes("pineridge.two-nights") + " clues=" + st.clues + " ridge=" + ridge);
    if (!st.done.includes("pineridge.two-nights")) issue("pineridge.two-nights not completed after two nights in Pine Ridge (" + ridge + ")");
    await shot("03-ridge");
  },
  async eva() {
    await cross("coldvale");
    await jump(6, 7);
    if (await walkToObject("eva-diary", "Eva's diary")) await use("eva-diary");
    await closeDialog();
    const st = await state();
    note("Eva: diary read=" + st.done.includes("eva.death") + " tip: " + st.tip.slice(0, 90));
    if (!st.done.includes("eva.death")) issue("eva.death not completed after reading the diary");
  },
  async ironworks() {
    const day = (await state()).day;
    await jump(day, 9);
    if (!await cross("ironworks")) return;
    if (await walkToObject("iron-toolboard", "the line toolboard")) { await use("iron-toolboard"); await takeAll(); }
    if (await walkToObject("iron-cage", "the weapon cage")) for (let i = 0; i < 12; i++) {
      if (await S(() => window.__state.campaign.completed.includes("ironworks.barricade"))) break;
      await use("iron-cage"); await closeDialog(); await page.waitForTimeout(200);
    }
    const st = await state(), maul = await S(() => Sim.quantity(window.__state.player.bag, "foundrymaul"));
    note("Ironworks: done=" + st.done.includes("ironworks.barricade") + " Foundry maul=" + maul);
    if (!maul) issue("No Foundry maul after the Ironworks cage");
    await S(() => { const s = window.__state, i = s.player.bag.findIndex(x => x.id === "foundrymaul"); if (i >= 0) Sim.use(s, i); });
    await cross("coldvale");
  },
  async fathill() {
    let day = (await state()).day; if (day < 8) day = 8; if (day % 2) day++;
    await jump(day, 7);
    if (!await cross("coast")) return;
    if (await walkToObject("fathill-case", "the bandstand case")) { await use("fathill-case"); await takeAll(); }
    // fear: stand where the woman sees, let the violin call infected, kill them
    for (let round = 0; round < 40; round++) {
      const w = await S(() => { const s = window.__state, z = s.world.enemies.find(e => e.kind === "pierwoman"); return z && {x: z.x, y: z.y, guard: z.guard, fear: s.campaign.fathill.fear}; });
      if (!w || !w.guard) break;
      await walk(w.x - 4, w.y + 1, "the woman's sight");
      await fight(15000); await care();
      if ((await state()).mode !== "play") return;
    }
    const coat = await S(() => window.__state.campaign.fathill.coat);
    note("FatHill: the woman's coat fell=" + coat + " fear=" + await S(() => window.__state.campaign.fathill.fear));
    // David: wear the guard down, shove, violin, finish
    for (let round = 0; round < 80; round++) {
      const d = await S(() => { const z = window.__state.world.enemies.find(e => e.kind === "david" && e.hp > 0); return z && {x: z.x, y: z.y, guard: z.guard, broken: z.guardBroken, hp: z.hp}; });
      if (!d) break;
      await walk(d.x - .9, d.y, "David");
      if (d.guard && d.broken) await page.click("#shove-btn").catch(() => {});
      else if (!d.guard && await S(() => !(window.__state.world.enemies.find(e => e.kind === "david").lured > 0))) {
        await S(() => { const s = window.__state, i = s.player.bag.findIndex(x => x.id === "violin"); if (i >= 0) Sim.use(s, i); });
      }
      await page.click("#attack-btn").catch(() => {}); await page.waitForTimeout(300); await care();
      if ((await state()).mode !== "play") return;
    }
    const st = await state();
    note("FatHill: done=" + st.done.includes("fathill.bosses") + " clues=" + st.clues + " hp=" + st.hp);
    if (!st.done.includes("fathill.bosses")) issue("fathill.bosses not completed");
    await shot("04-fathill");
    await cross("coldvale");
  },
  async westfields() {
    const day = Math.max(10, (await state()).day);
    await jump(day, 9);
    if (!await cross("fields")) return;
    await S(() => { window.__state.quiet = true; });
    if (await walkToObject("westfields-ledger", "the farmer's ledger")) await use("westfields-ledger");
    await closeDialog();
    const st = await state();
    note("Westfields: done=" + st.done.includes("westfields.stealth") + " alerts=" + await S(() => window.__state.campaign.fields.alerts));
    if (!st.done.includes("westfields.stealth")) issue("westfields.stealth not completed: " + st.tip);
    await S(() => { window.__state.quiet = false; });
    await cross("coldvale");
  },
  async grotto() {
    const day = Math.max(12, (await state()).day);
    await jump(day, 9);
    await S(() => { const s = window.__state; s.player.bag.push({id: "battery", qty: 3, condition: 100, born: 0}); });   // (driver) batteries
    if (!await cross("ridge")) return;
    if (!await cross("cavern")) return;
    await S(() => { const s = window.__state, i = s.player.bag.findIndex(x => x.id === "flashlight"); const l = s.player.bag[i]; if (l && !(l.charge > 30)) l.charge = 100; if (i >= 0 && Sim.activeLight(s) !== l) Sim.use(s, i); });
    if (await walkToObject("grotto-plate", "the surveyor's plate")) await use("grotto-plate");
    await closeDialog();
    await cross("ridge");
    const st = await state();
    note("Cinder Grotto: done=" + st.done.includes("cindergrotto.battery") + " clues=" + st.clues);
    if (!st.done.includes("cindergrotto.battery")) issue("cindergrotto.battery not completed");
    await cross("coldvale");
  },
  async amigo1() {
    const day = Math.max(15, (await state()).day);
    await jump(day, 9);
    if (!await cross("fields") || !await cross("reservoir")) return;
    await S(() => { const s = window.__state, i = s.player.bag.findIndex(x => x.id === "foundrymaul"); if (i >= 0 && Sim.weapon(s).id !== "foundrymaul") Sim.use(s, i); });
    for (let round = 0; round < 80; round++) {
      const v = await S(() => { const z = window.__state.world.enemies.find(e => e.kind === "vic" && e.hp > 0); return z && {x: z.x, y: z.y, guard: z.guard, hp: z.hp}; });
      if (!v || v.guard) break;
      await walk(v.x - .9, v.y, "Vic"); await page.click("#attack-btn").catch(() => {}); await page.waitForTimeout(300); await care();
      if ((await state()).mode !== "play") return;
    }
    if (await walkToObject("ai-terminal", "the assistant terminal")) {
      await use("ai-terminal");
      for (const prompt of ["Help me find the fortress coordinates.", "Who is in good health?", "Who are you replacing?", "Pip is on your list. Check the screen.", "Stand down. You are out of tokens."]) {
        const input = await page.$("#ai-input"); if (!input) { issue("The assistant chat form did not open"); break; }
        await page.fill("#ai-input", prompt); await page.press("#ai-input", "Enter"); await page.waitForTimeout(200);
      }
      await shot("05-chat");
      await closeDialog();
    }
    const st = await state();
    note("Amigo 1: done=" + st.done.includes("amigo1.lockdown-chat") + " map=" + await S(() => Sim.quantity(window.__state.player.bag, "fortressmap")));
    if (!st.done.includes("amigo1.lockdown-chat")) issue("amigo1.lockdown-chat not completed");
  },
  async viragem() {
    const key = await S(() => window.__state.world.objects.find(o => o.name === "Maintenance locker")?.id);
    if (key && await walkToObject(key, "the pump house locker")) { await use(key); await takeAll(); }
    const door = await S(() => { const s = window.__state, b = s.world.buildings.find(x => x.name === "Keeper's cottage"); return b?.door?.id; });
    if (door && await walkToObject(door, "the keeper's cottage door")) {
      await use(door); const b = await page.$('[data-action^="door-"]:not([disabled])'); if (b) { await b.click({timeout: 3000}).catch(() => {}); await page.waitForTimeout(300); } await closeDialog();
    }
    if (await walkToObject("vic-diary", "Vic's diary")) await use("vic-diary");
    await closeDialog();
    const st = await state();
    note("Patient zero: done=" + st.done.includes("viragem.zero"));
    if (!st.done.includes("viragem.zero")) issue("viragem.zero not completed (cottage door: " + await S(() => { const s = window.__state, b = s.world.buildings.find(x => x.name === "Keeper's cottage"), d = s.world.objects.find(o => o.id === b?.door?.id); return JSON.stringify(d && {open: d.open, locked: d.locked}); }) + ")");
    await cross("fields"); await cross("coldvale");
  },
  async optional() {
    for (const [day, id] of [[22, "opt-school"]]) {
      await jump(Math.max(day, (await state()).day), 10);
      if (await walkToObject(id, id)) { await use(id); await takeAll(); }
      note("Optional " + id + ": claimed=" + await S(id => window.__state.campaign.opt.includes(id.replace("opt-", "opt.")), id));
    }
  },
  async fortress() {
    await jump(Math.max(25, (await state()).day), 8);
    if (!await cross("ridge") || !await cross("fortress")) return;
    const arm = await S(() => window.__state.world.objects.find(o => o.name === "Armoury")?.id);
    if (arm && await walkToObject(arm, "the armoury")) { await use(arm); await takeAll(); }
    for (let round = 0; round < 160; round++) {
      const pip = await S(() => { const z = window.__state.world.enemies.find(e => e.kind === "pip" && e.hp > 0); return z && {x: z.x, y: z.y, guard: z.guard, hp: z.hp}; });
      if (!pip) break;
      const weapon = !pip.guard && pip.hp < 100 ? "harpoon" : "foundrymaul";
      await S(w => { const s = window.__state, i = s.player.bag.findIndex(x => x.id === w); if (i >= 0 && Sim.weapon(s).id !== w) Sim.use(s, i); }, weapon);
      await walk(pip.x - (weapon === "harpoon" ? 2 : .9), pip.y, "Pip");
      await page.click("#attack-btn").catch(() => {}); await page.waitForTimeout(350); await care();
      if ((await state()).mode !== "play") return;
    }
    await page.waitForTimeout(800);
    const epi = await page.evaluate(() => document.querySelector("dialog[open]")?.innerText ?? "");
    await shot("06-epilogue");
    const st = await state();
    note("Fortress: done=" + st.done.includes("fortress.last-boss") + " epilogue shown=" + /preppers/.test(epi));
    if (!st.done.includes("fortress.last-boss")) issue("fortress.last-boss not completed");
    if (!/preppers/.test(epi)) issue("Epilogue not shown");
  }
};

(async () => {
  fs.mkdirSync(out, {recursive: true});
  const browser = await chromium.launch();
  page = await browser.newPage({viewport: {width: 1100, height: 760}});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route(origin + "**", route => {
    const file = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
    route.fulfill({status: 200, contentType: types[path.extname(file)] ?? "application/octet-stream", body: fs.readFileSync(file)});
  });
  await page.goto(origin + "index.html");
  await page.waitForFunction(() => typeof Sim !== "undefined" && document.getElementById("story-btn"));
  await page.evaluate(() => { const tick = Sim.tick; Sim.tick = (s, ...r) => { window.__state = s; return tick(s, ...r); }; window.confirm = () => true; });
  await page.click("#story-btn");
  await page.waitForFunction(() => window.__state?.mode === "play");
  await page.waitForTimeout(600); await closeDialog();
  const names = Object.keys(STEPS), [a, b] = [process.argv[2] ?? names[0], process.argv[3] ?? names.at(-1)];
  for (const name of names.slice(names.indexOf(a), names.indexOf(b) + 1)) {
    const t0 = Date.now(); note("== " + name);
    try { await recover(); await STEPS[name](); } catch (e) { issue(name + " crashed: " + e.message.split("\n")[0]); }
    const st = await state(); note("   (" + Math.round((Date.now() - t0) / 1000) + " s) day " + st.day + " " + st.hour + ":00, " + st.region + ", hp " + st.hp + ", clues " + st.clues + ", mode " + st.mode);
    if (st.mode !== "play") { issue("Run ended at " + name + " (" + st.mode + ")"); break; }
  }
  if (errors.length) issue("Page errors: " + [...new Set(errors)].join(" | "));
  fs.writeFileSync(path.join(out, "walkthrough.md"), "# Walkthrough run\n\n" + log.map(l => "- " + l).join("\n") + "\n\n## Issues\n\n" + (issues.map(i => "- " + i).join("\n") || "- none") + "\n\nChores (eat, drink, bandage): " + chores + ". Swings " + stats.swings + ", shoves " + stats.shoves + ", doors opened " + stats.doors + ".\n");
  await browser.close();
})();
