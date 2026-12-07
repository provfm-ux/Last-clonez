// Campaign walkthrough in the real browser game (closest thing to a manual run): the survivor walks with the game's own
// pathing in real time (collisions, doors, infected), every action goes through the real buttons (Use, Attack, Shove,
// Cross, Take all, the chat form) and the real infected fight back. Only the waits between days are skipped
// and a daily ration tops the bag up to 3 food, 3 water and 4 bandages so the run does not stall on foraging. Every problem is logged.
// Usage: node scripts/walkthrough.js [firstStep] [lastStep]   (writes playtest-output/walkthrough.md + screenshots)
// WT_VIDEO=1 also records the run to playtest-output/video/ and writes video-marks.txt (seconds where each boss fight starts/ends).
"use strict";
const fs = require("fs"), path = require("path");
const {chromium} = require("playwright");
const root = path.join(__dirname, "..", "game"), out = path.join(__dirname, "..", "playtest-output"), origin = "http://last-clonez.playtest/";
const types = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".png":"image/png", ".svg":"image/svg+xml",
  ".mp3":"audio/mpeg", ".wav":"audio/wav", ".ogg":"audio/ogg", ".webp":"image/webp"};
const log = [], issues = [];
const note = (t) => { log.push(t); console.log(t); };
const issue = (t) => { issues.push(t); console.log("ISSUE: " + t); };
let page, sneaking = false;   // sneaking: never run (Westfields)
let videoStart = 0; const marks = [];
function mark(label) { if (!videoStart) return; const t = ((Date.now() - videoStart) / 1000).toFixed(1); marks.push(t + " " + label); note("  [video " + t + " s] " + label); }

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
let chores = 0; const serums = [], serumsOwn = [];
async function care() {
  const did = await page.evaluate(() => { const s = window.__state, p = s.player; const use = id => { const i = p.bag.findIndex(x => x.id === id); return i >= 0 && Sim.use(s, i); };
    let n = 0;
    if (p.wounds.some(w => !w.bandaged) && !p.bag.some(i => i.id === "bandage")) Sim.craft(s, "bandage");   // tear cloth when out of bandages
    if (p.wounds.some(w => !w.bandaged) && use("bandage")) n++;
    if (p.hunger < 45) { for (const id of ["food", "cannedbeans", "fresh", "berries", "apple", "radish"]) if (use(id)) { n++; break; } }
    if (p.hydration < 45 && use("water")) n++;
    const light = p.bag.find(i => i.id === "flashlight");   // underground: swap in a spare battery before the light dies
    if (s.world.underground && light && light.charge < 15 && Sim.replaceBattery(s, light)) { if (Sim.activeLight(s) !== light) Sim.use(s, p.bag.indexOf(light)); n++; }
    return n; });
  chores += did;
  // a bite carries the virus: inject serum, brew one if the bag allows, else (driver) hand one over and count it
  const virus = await page.evaluate(() => { const s = window.__state, p = s.player; if (!(p.exposure > 0) || s.mode !== "play") return null;
    const has = () => p.bag.findIndex(x => x.id === "serum");
    let how = "found";
    if (has() < 0 && Sim.craft(s, "serum")) how = "brewed";
    if (has() < 0) { p.bag.push({id: "serum", qty: 1, condition: 100, born: s.minutes}); how = "driver"; }
    const before = Math.round(p.exposure); Sim.use(s, has()); return {how, before}; });
  if (virus) { (virus.how === "driver" ? serums : serumsOwn).push(virus.before); note("  infected (virus " + virus.before + "%): serum " + virus.how + (virus.how === "driver" ? " (driver shortcut)" : "")); }
}

// Play like a cautious survivor: shove when grabbed, swing only when an infected is right on us, otherwise keep moving
// (running when infected are near). Counts fights and hits taken.
const stats = {swings: 0, shoves: 0, doors: 0, backoffs: 0};
async function fight(limitMs = 20000) {
  const t0 = Date.now(); let fought = false;
  while (Date.now() - t0 < limitMs) {
    const f = await page.evaluate(() => { const s = window.__state, p = s.player;
      const near = s.world.enemies.filter(z => z.hp > 0 && !z.dormant && !z.docile && Math.hypot(z.x - p.x, z.y - p.y) < 1.4);
      return {near: near.length, grabbed: p.grabbed > 0, cd: p.cooldown, mode: s.mode, target: Boolean(Sim.attackTarget(s))}; });
    if (process.env.WT_DEBUG) console.log("    fight", JSON.stringify(await page.evaluate(() => { const s = window.__state, p = s.player;
      return {t: Math.round(s.minutes), hp: Math.round(p.hp), st: Math.round(p.stamina), g: p.grabbed, w: Sim.weapon(s).id, rest: p.resting, sleep: p.sleeping,
        z: s.world.enemies.filter(z => z.hp > 0 && Math.hypot(z.x - p.x, z.y - p.y) < 5).map(z => z.kind + ":" + Math.round(z.hp) + "@" + Math.hypot(z.x - p.x, z.y - p.y).toFixed(1))}; })));
    if (f.mode !== "play" || !f.near) return fought;
    fought = true;
    await closeDialog();
    if (f.grabbed) { await page.click("#shove-btn").catch(() => {}); stats.shoves++; }
    else if (f.near >= 2 && await S(() => { const s = window.__state, p = s.player;   // two or more on us: step back and take them one at a time
      const near = s.world.enemies.filter(z => z.hp > 0 && !z.dormant && !z.docile && Math.hypot(z.x - p.x, z.y - p.y) < 2.5);
      const cx = near.reduce((a, z) => a + z.x, 0) / near.length, cy = near.reduce((a, z) => a + z.y, 0) / near.length;
      for (const k of [0, 1, -1, 2, -2]) { const a = Math.atan2(p.y - cy, p.x - cx) + k * .5, q = {x: p.x + Math.cos(a) * 3, y: p.y + Math.sin(a) * 3};
        if (World.clear(s.world, q.x, q.y, .25) && World.route(s.world, p.x, p.y, q.x, q.y, 0, true).length) { Sim.walkTo(s, q.x, q.y, p.stamina > 15); return true; } }
      return false; })) { stats.backoffs++; await page.waitForTimeout(450); }
    else if (f.target && f.cd <= 0) {
      await page.click("#attack-btn").catch(() => {}); stats.swings++;
      const heavy = await S(() => { const s = window.__state, p = s.player, z = s.world.enemies.filter(z => z.hp > 0 && !z.dormant && !z.docile)
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        return z && z.stats.damage >= 13 && Math.hypot(z.x - p.x, z.y - p.y) < 2 ? {x: z.x, y: z.y} : null; });
      if (heavy) { await page.waitForTimeout(120); await retreat(heavy, 3); stats.backoffs++; }   // hit and step back from heavy hitters
    }
    await page.waitForTimeout(120);
  }
  return fought;
}

// A closed door on the way: open it like a player (Use -> Open). Locked or latched: the window panel's Climb, Pry, Smash.
async function openDoorAhead() {
  const id = await page.evaluate(() => { const s = window.__state, p = s.player;
    const d = s.world.objects.filter(o => o.action === "door" && o.kind !== "fence" && !o.open && !o.boards && Math.hypot(o.x - p.x, o.y - p.y) < 2.2)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    return d && Sim.reachableObject(s, d) ? d.id : null; });
  if (!id) return false;
  await use(id);
  for (const act of ["door-", "climb-", "pry-", "smash-", "climb-"]) {
    const b = await page.$('dialog[open] [data-action^="' + act + '"]:not([disabled])');
    if (!b) continue;
    await b.click({timeout: 3000}).catch(() => {}); stats.doors++; await page.waitForTimeout(300);
    if (await S(id => { const o = window.__state.world.objects.find(o => o.id === id); return !o || o.open || o.broken; }, id) && act !== "smash-") break;
  }
  await closeDialog();
  return true;
}

// Walk with the game's pathing (running when infected are close); fight only when cornered; give up (and log) if stuck.
async function walk(x, y, label, limitMs = 150000, quiet = false) {
  const t0 = Date.now(); let last = null, still = 0;
  while (Date.now() - t0 < limitMs) {
    const r = await page.evaluate(([x, y, sneak]) => { const s = window.__state, p = s.player;
      if (Math.hypot(p.x - x, p.y - y) < .8) return {arrived: true};
      const danger = s.world.enemies.some(z => z.hp > 0 && !z.dormant && z.alert > 0 && Math.hypot(z.x - p.x, z.y - p.y) < 6);
      const run = danger && p.stamina > 15 && !sneak;
      if (!p.path.length || run !== Boolean(s.dash)) Sim.walkTo(s, x, y, run);
      if (!p.path.length && s.world.underground) {           // in the dark the game only routes over seen ground: go step by step
        const full = World.route(s.world, p.x, p.y, x, y, 0, true);
        for (let k = Math.min(full.length - 1, 6); k >= 0 && !p.path.length; k--) Sim.walkTo(s, full[k].x, full[k].y, run);
      }
      if (sneak) s.quiet = true;
      return {arrived: false, path: p.path.length, x: p.x, y: p.y, mode: s.mode}; }, [x, y, sneaking]);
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
  if (quiet) return false;                                 // a short repositioning step that ran out of time: not a problem
  if (process.env.WT_DEBUG) console.log("    stuck", await page.evaluate(([x, y]) => { const s = window.__state, p = s.player, here = World.tileAt(s.world, p.x, p.y), t = World.tileAt(s.world, x, y);
    const bd = id => { const b = s.world.buildings.find(b => b.id === id); const d = b && s.world.objects.find(o => o.id === b.door?.id); return b ? b.name + " door " + JSON.stringify(d && {open: d.open, locked: d.locked, latched: d.latched, boards: d.boards, x: d.x, y: d.y}) : "outside"; };
    return "here: " + bd(here?.building) + " | target: " + bd(t?.building) + " | doors near: " + JSON.stringify(s.world.objects.filter(o => o.action === "door" && Math.hypot(o.x - p.x, o.y - p.y) < 2.5).map(o => ({k: o.kind, open: o.open, locked: o.locked, latched: o.latched, reach: Sim.reachableObject(s, o)}))); }, [x, y]));
  issue("Could not reach " + label + " (stuck): " + why);
  await shot("stuck-" + label.replace(/\W+/g, "-"));
  return false;
}

// Back off from the closest boss to `range` tiles along the open ground (running), like a player kiting.
async function retreat(from, range) {
  const spot = await S(([fx, fy, range]) => { const s = window.__state, p = s.player; let best = null;
    for (let a = 0; a < 24; a++) { const q = {x: fx + Math.cos(a * Math.PI / 12) * range, y: fy + Math.sin(a * Math.PI / 12) * range};
      if (!World.clear(s.world, q.x, q.y, .25) || World.tileAt(s.world, q.x, q.y)?.building) continue;
      const route = World.route(s.world, p.x, p.y, q.x, q.y, 0, true); if (!route.length) continue;
      // away from every boss, short to reach
      const away = Math.min(...s.world.enemies.filter(e => e.hp > 0 && e.stats?.boss && !e.docile).map(e => Math.hypot(e.x - q.x, e.y - q.y)));
      const score = route.length - away * 2; if (!best || score < best.score) best = {x: q.x, y: q.y, score}; }
    if (best) Sim.walkTo(s, best.x, best.y, p.stamina > 10);
    return best; }, [from.x, from.y, range]);
  if (spot) await page.waitForTimeout(900);
}

// Hurt in a boss fight: keep away from the bosses while bandaging and eating; wait until hp is back over 60
async function kiteHeal() {
  for (let i = 0; i < 25; i++) {
    const b = await S(() => { const s = window.__state, p = s.player, z = s.world.enemies.filter(e => e.hp > 0 && e.stats?.boss && !e.docile)
      .sort((a, c) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(c.x - p.x, c.y - p.y))[0];
      return {hp: p.hp, mode: s.mode, z: z && {x: z.x, y: z.y, d: Math.hypot(z.x - p.x, z.y - p.y)}}; });
    if (b.mode !== "play" || b.hp >= 60) return;
    if (b.z && b.z.d < 9) await retreat(b.z, 14); else await page.waitForTimeout(800);
    await fight(1000); await care();
  }
}

// Walk to a free spot about r tiles from a point (an infected on the pier, a boss) that the game can route to
async function walkNear(x, y, r, label) {
  const spot = await S(([x, y, r]) => { const s = window.__state, p = s.player; let best = null;
    for (const k of [r, r * 1.4, r * 2]) { for (let a = 0; a < 16; a++) { const q = {x: x + Math.cos(a * Math.PI / 8) * k, y: y + Math.sin(a * Math.PI / 8) * k};
      if (!World.clear(s.world, q.x, q.y, .2)) continue;
      const d = Math.hypot(q.x - p.x, q.y - p.y) < .3 ? 0 : World.route(s.world, p.x, p.y, q.x, q.y, 0, true).length || Infinity;
      if (d < Infinity && (!best || d < best.d)) best = {x: q.x, y: q.y, d}; } if (best) break; }
    return best; }, [x, y, r]);
  return spot ? walk(spot.x, spot.y, label, 20000, true) : false;   // a boss moves: a timed-out approach is retried, not a problem
}

// Boss fight like a careful player: deal with the other infected first, then step in, swing (or shove a loose guard),
// step back out of reach and wait for the next opening. Leaves when hurt or bleeding with no bandage. Returns the boss state.
async function hitAndRun(kind, limitMs) {
  const t0 = Date.now(); let idle = 0, ignoreOthers = 0;
  while (Date.now() - t0 < limitMs) {
    const b = await S(kind => { const s = window.__state, p = s.player, z = s.world.enemies.find(e => e.kind === kind && e.hp > 0);
      const others = s.world.enemies.filter(e => e.hp > 0 && !e.dormant && !e.docile && !e.stats?.boss && e.alert > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 6);
      const close = others.filter(e => Math.hypot(e.x - p.x, e.y - p.y) < 3 || z && Math.hypot(e.x - z.x, e.y - z.y) < 3).length;
      const bleeding = p.wounds.some(w => !w.bandaged) && !p.bag.some(i => i.id === "bandage");
      return {mode: s.mode, hp: p.hp, bleeding, others: others.length, close, grabbed: p.grabbed > 0, cd: p.cooldown,
        z: z && {x: z.x, y: z.y, d: Math.hypot(z.x - p.x, z.y - p.y), guard: z.guard, broken: z.guardBroken, lured: z.lured > 0, hp: z.hp}}; }, kind);
    if (process.env.WT_DEBUG) console.log("    boss", JSON.stringify(b), JSON.stringify(await state().then(x => [x.x.toFixed(1), x.y.toFixed(1)])));
    if (b.mode !== "play" || !b.z || b.hp < 35 || b.bleeding) return b;
    if (b.grabbed) { await page.click("#shove-btn").catch(() => {}); stats.shoves++; await page.waitForTimeout(150); continue; }
    if (b.close || b.others && Date.now() > ignoreOthers) {             // infected that never reach us (behind a fence) stop counting for a while
      if (b.z.d < 5) await retreat(b.z, 9);
      if (await fight(2500)) idle = 0; else if (++idle > 8) { ignoreOthers = Date.now() + 15000; idle = 0; }
      await care(); continue;
    }
    if (kind === "pip") await S(w => { const s = window.__state, i = s.player.bag.findIndex(x => x.id === w); if (i >= 0 && Sim.weapon(s).id !== w) Sim.use(s, i); },
      !b.z.guard && b.z.hp < 100 && await S(() => Sim.quantity(window.__state.player.bag, "harpoon")) ? "harpoon" : "foundrymaul");
    if (kind === "david" && !b.z.guard && !b.z.lured) await S(() => { const s = window.__state, i = s.player.bag.findIndex(x => x.id === "violin"); if (i >= 0) Sim.use(s, i); });
    if (b.z.d > 6) { await walkNear(b.z.x, b.z.y, 3, kind); continue; }
    const reach = await S(() => Data.items[Sim.weapon(window.__state).id]?.range ?? 1.4) - .25;
    if (b.z.d > reach) {                                   // step in
      await S(([x, y]) => Sim.walkTo(window.__state, x, y, false), [b.z.x, b.z.y]); await page.waitForTimeout(120); continue;
    }
    if (b.cd > 0) { await page.waitForTimeout(100); continue; }
    await page.click(b.z.guard && b.z.broken ? "#shove-btn" : "#attack-btn").catch(() => {}); stats.swings++;
    await page.waitForTimeout(150);
    await retreat(b.z, 3.5); await page.waitForTimeout(500); await care();
  }
  return null;
}

async function walkToObject(id, label = id) {
  // free spots next to the object that the game can route to (windows and doors sit in walls); if the game does not count
  // the object as within reach from there (a wall corner in between), try the next spot, then the object itself
  for (let attempt = 0; attempt < 4; attempt++) {
    const spot = await page.evaluate(([id, attempt]) => { const s = window.__state, p = s.player, o = s.world.objects.find(o => o.id === id);
      if (!o) return null;
      const spots = [];
      for (const r of [.6, .75, 1, 1.3]) for (let a = 0; a < 16; a++) { const q = {x: o.x + Math.cos(a * Math.PI / 8) * r, y: o.y + Math.sin(a * Math.PI / 8) * r};
        if (!World.clear(s.world, q.x, q.y, .2)) continue;
        const route = World.route(s.world, p.x, p.y, q.x, q.y, 0, true);
        const d = Math.hypot(q.x - p.x, q.y - p.y) < .3 ? 0 : route.length ? route.length : Infinity;
        if (d < Infinity) spots.push({x: q.x, y: q.y, d: d + r * 3}); }
      spots.sort((a, b) => a.d - b.d);
      return spots[attempt * 3] ?? {x: o.x, y: o.y}; }, [id, attempt]);
    if (!spot) { issue("Object " + id + " not found in " + (await state()).region); return false; }
    if (!await walk(spot.x, spot.y, label)) return false;
    if (await S(id => { const s = window.__state, o = s.world.objects.find(o => o.id === id); return !o || Sim.reachableObject(s, o); }, id)) return true;
  }
  return true;
}

// Press Use; pick the object from the choice list when one appears; close other panels and retry.
async function use(id, keepOpen = false, container = false) {
  let wrong = false;
  for (let i = 0; i < 4; i++) {
    if (!keepOpen || i) await closeDialog();
    if (wrong) await page.keyboard.press("k");             // the wrong panel opened: the full list of nearby actions (K)
    else await page.click("#search-btn").catch(() => {});
    await page.waitForTimeout(300);
    const index = await page.evaluate(id => window.__state.world.objects.findIndex(o => o.id === id), id);
    let choice = await page.$('[data-action="choose-' + index + '"]');
    const other = !choice && await page.$('dialog[open] [data-action="interactions"]');   // a crate's inventory opened first: "Other nearby actions"
    if (other) { await other.click({timeout: 3000}).catch(() => {}); await page.waitForTimeout(250); choice = await page.$('[data-action="choose-' + index + '"]'); }
    if (choice) { await choice.click({timeout: 3000}).catch(() => {}); await page.waitForTimeout(300); }
    const t = await page.evaluate(() => document.querySelector("dialog[open]")?.innerText ?? "");
    const done = await page.evaluate(id => { const o = window.__state.world.objects.find(o => o.id === id); return !o || o.read || o.searched || !o.active; }, id);
    const ours = choice || await page.$('dialog[open] [data-action$="-' + index + '"]:not([data-action^="use-"]):not([data-action^="drop-"]):not([data-action^="pin-"]):not([data-action^="store-"])');
    if (done || t && (ours || container && await page.$('dialog[open] [data-action="loot-all"]'))) return t;
    wrong = Boolean(t);
  }
  return "";
}

// Take everything like a player: Take all, the supply cache, and read the note left in the container
async function takeAll() {
  for (const sel of ['[data-action="loot-all"]', '[data-action="collect-cache"]', '[data-action^="clue-"]']) {
    const b = await page.$('dialog[open] ' + sel + ':not([disabled])');
    if (b) { await b.click({timeout: 3000}).catch(() => {}); await page.waitForTimeout(250); }
    if (!await page.$("dialog[open]")) break;
  }
  await closeDialog();
}

async function cross(region) {
  if ((await state()).region === region) return true;
  if (!await walkToObject("exit-" + region, "the crossing to " + region)) return false;
  await use("exit-" + region);
  const b = await page.$('[data-action^="cross-"]:not([disabled])');
  if (!b) { const t = await page.evaluate(() => document.querySelector("dialog[open]")?.innerText ?? ""); issue("Cannot cross to " + region + ": " + t.replace(/\s+/g, " ").slice(0, 140) + " | " + await S(id => { const s = window.__state, p = s.player, o = s.world.objects.find(o => o.id === id);
    return o ? "exit at " + Math.hypot(o.x - p.x, o.y - p.y).toFixed(2) + " reach=" + Sim.reachableObject(s, o) + " nearby: " + Sim.nearby(s).map(o => o.id).join(" ") : "no exit"; }, "exit-" + region)); await closeDialog(); return false; }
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

// why the run ended: the game's cause of death and the last messages it showed
async function deathNote() {
  return page.evaluate(() => { const s = window.__state; return (s.deathCause ?? "?") + " | " + (s.messages ?? []).slice(-6).map(m => m.text ?? m).join(" / "); });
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

// (driver) A player empties the bag at home now and then; the bot drops what no step needs once the bag is 3/4 full.
const keep = /^(bat|foundrymaul|harpoon|violin|flashlight|battery|food|water|cannedbeans|bandage|cloth|disinfectant|painkiller|serum|bitterfold|fortressmap|hammer|crowbar|backpack)$|key/;
async function lighten() {
  const dropped = await S(keepSource => { const s = window.__state, p = s.player, keep = new RegExp(keepSource);
    const w = () => p.bag.reduce((n, i) => n + (Data.items[i.id]?.weight ?? 0) * i.qty, 0), cap = (p.backpack ? 26 : 16);
    let n = 0;
    for (const item of [...p.bag].sort((a, b) => Data.items[b.id].weight * b.qty - Data.items[a.id].weight * a.qty)) {
      if (w() < cap * .75) break;
      const worn = Object.values(p.gear).includes(item.id) || Sim.weapon(s) === item;
      if (keep.test(item.id) || worn) continue;
      n += Sim.drop(s, p.bag.indexOf(item), false, true);
    }
    return n; }, keep.source);
  if (dropped) note("  (driver) bag too full: left " + dropped + " unneeded items at home");
}

async function jump(day, hour = 9) {
  await shelterForNight();
  if ((await state()).region === "coldvale") await lighten();
  const ration = () => page.evaluate(() => { const s = window.__state; s.rationDay = Math.floor(s.minutes / 1440);
    for (const [id, n] of [["food", 3], ["water", 3], ["bandage", 4]]) {   // topped up to this much, so the bag does not fill up
      const have = Sim.quantity(s.player.bag, id); if (have < n) s.player.bag.push({id, qty: n - have, condition: 100, born: s.minutes}); } });
  await ration();
  for (let guard = 0; guard < 6000; guard++) {
    const left = await page.evaluate(([d, h]) => (d - 1) * 1440 + h * 60 - window.__state.minutes, [day, hour]);
    if (left <= 0) break;
    if (await S(() => Math.floor(window.__state.minutes / 1440) > window.__state.rationDay)) await ration();   // one ration per day
    await fight(15000);
    await page.evaluate(m => { const s = window.__state; s.player.resting = true; s.player.path = [];   // stop as soon as a threat shows up
      let n = 0; for (let i = 0; i < Math.min(5, m) && s.mode === "play" && !Sim.threats(s).length; i++, n++) Sim.fastForward(s, 1, {x: 0, y: 0});
      return n; }, left).then(n => n ? 0 : page.waitForTimeout(500));   // a threat that does not come in: let real time pass
    const st = await state();
    if (st.mode !== "play") { issue("Died while resting until day " + day + " (" + st.region + "): " + await deathNote()); return; }
    await fight(8000); await care();
  }
  await closeDialog();
}

const STEPS = {
  async bat() {                                            // the tutorial: pick up the bat by the shelter and equip it
    await S(() => { const s = window.__state, o = s.world.objects.find(o => o.kind === "drop" && o.loot?.some(i => i.id === "bat"));
      if (o) { Object.assign(s.player, {x: o.x - .6, y: o.y}); Sim.collect(s, o, o.loot.findIndex(i => i.id === "bat")); } });
    await page.click("#pack-btn").catch(() => {}); await page.waitForTimeout(400);
    await page.click("#bag-carried", {timeout: 2000}).catch(() => {}); await page.waitForTimeout(200);   // the bag opens on Nearby beside a container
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
    for (let extra = 6; extra <= 7 && (await state()).mode === "play" && !(await state()).done.includes("pineridge.two-nights"); extra++) {
      note("  a night did not count (" + await S(() => window.__state.messages.filter(m => /Pneumonia|arrived after dark|barricade/.test(m.text)).slice(-1)[0]?.text ?? "?") + "): one more night");
      await jump(extra, 8);
    }
    const st = await state(), ridge = await S(() => JSON.stringify(window.__state.campaign.ridge));
    note("Pine Ridge: two nights done=" + st.done.includes("pineridge.two-nights") + " clues=" + st.clues + " ridge=" + ridge);
    if (!st.done.includes("pineridge.two-nights")) issue("pineridge.two-nights not completed after two nights in Pine Ridge (" + ridge + "): " + await deathNote());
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
    if (await walkToObject("iron-toolboard", "the line toolboard")) { await use("iron-toolboard", false, true); await takeAll();
      const kg = await S(() => { const s = window.__state, o = s.world.objects.find(o => o.id === "iron-toolboard"); let n = 0;
        for (const id of ["hammer", "crowbar"]) { const i = o.loot.findIndex(x => x.id === id); if (i >= 0 && !Sim.quantity(s.player.bag, id)) { Sim.collect(s, o, i); n++; } } return n; });
      if (kg) note("  (driver) bag too full for Take all: took the hammer and crowbar with Sim.collect"); }
    if (await walkToObject("iron-cage", "the weapon cage")) for (let i = 0; i < 12; i++) {
      if (await S(() => window.__state.campaign.completed.includes("ironworks.barricade"))) break;
      const t = await use("iron-cage", true);
      if (process.env.WT_DEBUG) console.log("    cage", JSON.stringify(await S(() => { const s = window.__state, p = s.player, c = s.world.objects.find(o => o.id === "iron-cage");
        return {btns: [...document.querySelectorAll("dialog[open] [data-action]")].map(b => b.dataset.action).slice(0, 12).join(","), near: Sim.nearby(s).map(o => o.id + "/" + o.action + "/" + (o.loot?.length ?? "") + (o.searched ? "s" : "")).join(" "), stage: c.stage, reach: Sim.reachableObject(s, c), d: Math.hypot(c.x - p.x, c.y - p.y).toFixed(2), threats: Sim.threats(s).length, notice: s.notice?.text}; })), t.slice(0, 120));
      await closeDialog(); await page.waitForTimeout(200);
    }
    const st = await state(), maul = await S(() => Sim.quantity(window.__state.player.bag, "foundrymaul"));
    note("Ironworks: done=" + st.done.includes("ironworks.barricade") + " Foundry maul=" + maul);
    if (!maul) issue("No Foundry maul after the Ironworks cage (" + await S(() => { const s = window.__state, c = s.world.objects.find(o => o.id === "iron-cage");
      return "cage stage " + c?.stage + ", tools " + s.player.bag.filter(i => ["hammer", "crowbar"].includes(i.id)).map(i => i.id + ":" + i.condition).join(" "); }) + "): " + await deathNote());
    await S(() => { const s = window.__state, i = s.player.bag.findIndex(x => x.id === "foundrymaul"); if (i >= 0) Sim.use(s, i); });
    await cross("coldvale");
  },
  async fathill() {
    // Like a careful player: when badly hurt, leave the coast, rest at home and come back on the next low-tide day.
    for (let visit = 0; visit < 4; visit++) {
      let day = (await state()).day; if (day < 8) day = 8; if (visit) day++; if (day % 2) day++;
      if ((await state()).region !== "coast") {
        await jump(day, 7);
        if (!await cross("coast")) return;
      }
      if (!await S(() => Sim.quantity(window.__state.player.bag, "violin")) && await walkToObject("fathill-case", "the bandstand case")) { await use("fathill-case", false, true); await takeAll(); }
      // fear: keep 7-15 tiles from the woman, in her sight, and kill the infected her violin calls (they come to us)
      mark("pierwoman start (visit " + (visit + 1) + ")");
      const t0 = Date.now();
      while (Date.now() - t0 < 240000) {
        const w = await S(() => { const s = window.__state, p = s.player, z = s.world.enemies.find(e => e.kind === "pierwoman" && e.hp > 0);
          const boss = s.world.enemies.filter(e => e.hp > 0 && e.stats?.boss && !e.docile).map(e => Math.hypot(e.x - p.x, e.y - p.y));
          return z && z.guard && {x: z.x, y: z.y, d: Math.hypot(z.x - p.x, z.y - p.y), boss: Math.min(99, ...boss), mode: s.mode, hp: p.hp}; });
        if (!w || w.mode !== "play" || w.hp < 35) break;
        if (w.boss < 5 || w.d < 7) await retreat(w, 11);
        else if (w.d > 15) { const me = await state(); await walk(w.x + (me.x > w.x ? 11 : -11), w.y, "the woman's sight", 8000, true); }
        await fight(1500); await care();
      }
      if ((await state()).mode !== "play") return;
      const coat = await S(() => window.__state.campaign.fathill.coat);
      note("FatHill visit " + (visit + 1) + ": the woman's coat fell=" + coat + " fear=" + await S(() => window.__state.campaign.fathill.fear) + " hp=" + (await state()).hp);
      // David: wear the guard down, shove, violin, finish (only when fit for it)
      if (coat && (await state()).hp >= 60 && process.env.WT_DEBUG) fs.writeFileSync(path.join(out, "wt-save-david.json"), await S(() => JSON.stringify(Sim.snapshot(window.__state))));
      mark("pierwoman end");
      if (coat && (await state()).hp >= 60) { mark("david start"); const r = await hitAndRun("david", 360000); mark("david end"); if (r?.bleeding) note("  bleeding with no bandage left"); }
      if ((await state()).done.includes("fathill.bosses")) break;
      note("  hurt (" + (await state()).hp + " hp): leaving the coast to heal, back on the next low tide");
      await cross("coldvale");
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
    await S(() => { window.__state.quiet = true; }); sneaking = true;
    for (let tries = 0; tries < 8 && !(await state()).done.includes("westfields.stealth"); tries++) {
      if (await walkToObject("westfields-ledger", "the farmer's ledger")) await use("westfields-ledger");
      await closeDialog();
      // "Eyes on you": deal quietly with whatever noticed us, then try again
      for (let i = 0; i < 30; i++) {
        const seen = await S(() => { const s = window.__state, p = s.player; return s.world.enemies.some(z => z.hp > 0 && !z.dormant && z.alert > 0 && Math.hypot(z.x - p.x, z.y - p.y) < 14); });
        if (!seen) break;
        // hide: walk away from whatever noticed us (quietly) and only fight what reaches us
        const z = await S(() => { const s = window.__state, p = s.player; return s.world.enemies.filter(z => z.hp > 0 && !z.dormant && z.alert > 0)
          .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y)).map(z => ({x: z.x, y: z.y}))[0]; });
        if (z) await retreat(z, 12);
        await fight(2500); await care();
      }
      if ((await state()).mode !== "play") return;
    }
    sneaking = false;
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
    const reached = await walkToObject("grotto-plate", "the surveyor's plate");
    const t = reached ? await use("grotto-plate") : "";
    note("  plate: " + await S(() => { const s = window.__state, p = s.player, o = s.world.objects.find(o => o.id === "grotto-plate"), l = s.player.bag.find(i => i.id === "flashlight");
      return "d=" + Math.hypot(o.x - p.x, o.y - p.y).toFixed(2) + " reach=" + Sim.reachableObject(s, o) + " light=" + l?.charge + " nearby: " + Sim.nearby(s).map(o => o.id + "/" + o.action).join(" ") + " notice: " + s.notice?.text; }));
    note("  plate reached=" + reached + " read=" + await S(() => window.__state.world.objects.find(o => o.id === "grotto-plate")?.read) + " " + t.replace(/\s+/g, " ").slice(0, 100));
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
    mark("vic start");
    for (let round = 0; round < 80; round++) {
      const v = await S(() => { const z = window.__state.world.enemies.find(e => e.kind === "vic" && e.hp > 0); return z && {x: z.x, y: z.y, guard: z.guard, hp: z.hp}; });
      if (!v || v.guard) break;
      await walk(v.x - .9, v.y, "Vic"); await page.click("#attack-btn").catch(() => {}); await page.waitForTimeout(300); await care();
      if ((await state()).mode !== "play") return;
    }
    mark("vic end");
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
    if (key && await walkToObject(key, "the pump house locker")) { await use(key, false, true); await takeAll(); }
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
      const reached = await walkToObject(id, id), t = reached ? await use(id, false, true) : "";
      if (process.env.WT_DEBUG) console.log("    optional", reached, t.replace(/\s+/g, " ").slice(0, 160), await S(id => { const s = window.__state, o = s.world.objects.find(o => o.id === id), p = s.player;
        return JSON.stringify({active: o?.active, searched: o?.searched, loot: o?.loot?.length, d: o && Math.hypot(o.x - p.x, o.y - p.y).toFixed(2), reach: o && Sim.reachableObject(s, o)}); }, id));
      await takeAll();
      note("Optional " + id + ": claimed=" + await S(id => window.__state.campaign.opt.includes(id.replace("opt-", "opt.")), id));
    }
  },
  async fortress() {
    // like FatHill: when badly hurt, go home, rest and come back another day
    for (let visit = 0; visit < 4; visit++) {
      if ((await state()).region !== "fortress") {
        await jump(Math.max(25, (await state()).day + (visit ? 1 : 0)), 8);
        if (!await cross("ridge") || !await cross("fortress")) return;
      }
      const arm = await S(() => window.__state.world.objects.find(o => o.name === "Armoury" && !o.searched)?.id);
      if (arm && await walkToObject(arm, "the armoury")) { await use(arm, false, true); await takeAll(); }
      mark("pip start (visit " + (visit + 1) + ")"); const r = await hitAndRun("pip", 420000); mark("pip end");
      if ((await state()).mode !== "play") return;
      if ((await state()).done.includes("fortress.last-boss")) break;
      note("  Pip visit " + (visit + 1) + ": " + JSON.stringify(r?.z ?? null) + ", hp " + (await state()).hp + (r?.bleeding ? ", bleeding with no bandage" : "") + ": back home to heal");
      await cross("ridge"); await cross("coldvale");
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
  const viewport = {width: 1100, height: 760};
  const context = await browser.newContext(process.env.WT_VIDEO ? {viewport, recordVideo: {dir: path.join(out, "video"), size: viewport}} : {viewport});
  page = await context.newPage(); videoStart = process.env.WT_VIDEO ? Date.now() : 0;
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route(origin + "**", route => {
    const file = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
    route.fulfill({status: 200, contentType: types[path.extname(file)] ?? "application/octet-stream", body: fs.readFileSync(file)});
  });
  await page.addInitScript(() => localStorage.setItem("clonez-prologue-seen", "1"));   // the prologue has its own test
  await page.goto(origin + "index.html");
  await page.waitForFunction(() => typeof Sim !== "undefined" && document.getElementById("story-btn"));
  await page.evaluate(() => { const tick = Sim.tick; Sim.tick = (s, ...r) => { window.__state = s; return tick(s, ...r); }; window.confirm = () => true; });
  // WT_FROM=playtest-output/wt-save-<step>.json continues a saved run (each step saves one) instead of a new campaign
  if (process.env.WT_FROM) {
    await page.evaluate(text => { localStorage.setItem("last-shelter-control-save-v1", text); location.reload(); }, fs.readFileSync(process.env.WT_FROM, "utf8")).catch(() => {});
    await page.waitForFunction(() => typeof Sim !== "undefined" && document.getElementById("continue-btn") && !document.getElementById("continue-btn").hidden);
    await page.evaluate(() => { const tick = Sim.tick; Sim.tick = (s, ...r) => { window.__state = s; return tick(s, ...r); }; window.confirm = () => true; });
    await page.click("#continue-btn");
  } else {
    await page.click("#story-btn");
    const level = await page.waitForSelector('[data-level="' + (process.env.WT_LEVEL || "normal") + '"]', {timeout: 1500}).catch(() => null);   // "Choose difficulty": WT_LEVEL=calm|normal|hard|brutal
    if (level) await level.click();
  }
  await page.waitForFunction(() => window.__state?.mode === "play");
  await page.waitForTimeout(600); await closeDialog();
  const names = Object.keys(STEPS), [a, b] = [process.argv[2] ?? names[0], process.argv[3] ?? names.at(-1)];
  for (const name of names.slice(names.indexOf(a), names.indexOf(b) + 1)) {
    const t0 = Date.now(); note("== " + name);
    try { await recover(); await STEPS[name](); } catch (e) { issue(name + " crashed: " + e.message.split("\n")[0]); }
    const st = await state(); note("   (" + Math.round((Date.now() - t0) / 1000) + " s) day " + st.day + " " + st.hour + ":00, " + st.region + ", hp " + st.hp + ", clues " + st.clues + ", mode " + st.mode);
    if (st.mode === "play") fs.writeFileSync(path.join(out, "wt-save-" + (process.env.WT_LEVEL ? process.env.WT_LEVEL + "-" : "") + name + ".json"), await page.evaluate(() => JSON.stringify(Sim.snapshot(window.__state))));
    if (st.mode !== "play") { issue("Run ended at " + name + " (" + st.mode + ")"); break; }
  }
  if (errors.length) issue("Page errors: " + [...new Set(errors)].join(" | "));
  fs.writeFileSync(path.join(out, "walkthrough" + (process.env.WT_LEVEL ? "-" + process.env.WT_LEVEL : "") + ".md"), "# Walkthrough run" + (process.env.WT_LEVEL ? " (" + process.env.WT_LEVEL + ")" : "") + "\n\n" + log.map(l => "- " + l).join("\n") + "\n\n## Issues\n\n" + (issues.map(i => "- " + i).join("\n") || "- none") + "\n\nChores (eat, drink, bandage): " + chores + ". Virus infections treated with a driver serum: " + serums.length + ", with the player's own serum: " + serumsOwn.length + ". Swings " + stats.swings + ", shoves " + stats.shoves + ", back-offs from groups " + stats.backoffs + ", doors opened " + stats.doors + ".\n");
  if (marks.length) fs.writeFileSync(path.join(out, "video-marks.txt"), marks.join("\n") + "\n");
  await context.close(); await browser.close();
  if (process.env.WT_VIDEO) note("Video: " + await page.video().path());
})();
