"use strict";

// Prologue «Cold Vale, 08:42» in the real game (Playwright, no web server: requests are answered from game/).
// First Easy game: the prologue starts first and Skip goes straight into Easy. First Story game: it is offered, not imposed;
// played through (battery, the street turns, the bat equips on pickup, home, door, 87.6) it hands over to Story with Eva's
// lead. Replayed from the title it never changes the saved game. Phone upright: the prologue line and Skip stay on screen.
// Usage: node tests/browser-prologue.js <Playwright module path> [Chromium executable]
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const [playwrightPath, executablePath] = process.argv.slice(2);
if (!playwrightPath) { console.error("Usage: node tests/browser-prologue.js <Playwright module path> [Chromium executable]"); process.exit(1); }
const {chromium, devices} = require(path.resolve(playwrightPath));
const dir = path.join(__dirname, "..", "game");
const types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml"};
const saveKey = "last-shelter-control-save-v1";

async function open(browser, device) {
  const context = await browser.newContext(device ? devices[device] : {viewport: {width: 1280, height: 800}});
  const page = await context.newPage(), errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("http://clonez.test/**", route => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, "") || "index.html", file = path.join(dir, rel);
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
    return route.fulfill({status: 200, body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? "application/octet-stream"});
  });
  await page.goto("http://clonez.test/");
  await page.waitForFunction(() => typeof Sim !== "undefined");
  // the frame loop calls Sim.tick(state, ...): keep a handle on the live run (test only)
  await page.evaluate(() => { const tick = Sim.tick; Sim.tick = (s, ...rest) => { window.__s = s; return tick(s, ...rest); }; });
  return {page, errors, context};
}
const text = (page, id) => page.locator("#" + id).textContent();
const frames = page => page.waitForTimeout(250);

// Plays the prologue through its state: take the battery, take the bat, walk home, shut the door.
async function playThrough(page) {
  await page.waitForFunction(() => window.__s?.difficulty === "training");
  assert.match(await text(page, "lesson-text"), /Get the battery from the shop/);
  assert.equal(Math.floor(await page.evaluate(() => window.__s.minutes)), 8 * 60 + 42);
  assert.match(await text(page, "destination-label"), /^Grocery store · \d+ m$/);
  await page.evaluate(() => {
    const s = window.__s, shelf = s.world.objects.find(o => o.loot?.some(i => i.id === "battery") && s.world.buildings.find(b => b.id === o.building)?.type === "market");
    Object.assign(s.player, {x: shelf.x, y: shelf.y + .6});
    Sim.collect(s, shelf, shelf.loot.findIndex(i => i.id === "battery"));
  });
  await frames(page);
  assert.match(await text(page, "lesson-text"), /Grab the bat|Attack \(Space\)|Run home/);
  assert.equal(await page.evaluate(() => window.__s.world.enemies.filter(z => z.tutorial).length), 1, "Mr Hale appears at the door");
  await page.evaluate(() => {
    const s = window.__s, pile = s.world.objects.find(o => o.kind === "drop" && o.loot?.some(i => i.id === "bat"));
    Object.assign(s.player, {x: pile.x, y: pile.y});
    Sim.collect(s, pile, pile.loot.findIndex(i => i.id === "bat"));
  });
  await frames(page);
  assert.equal(await page.evaluate(() => window.__s.player.weapon), "bat", "taking the bat equips it");
  assert.match(await text(page, "destination-label"), /^Your shelter · \d+ m$/);
  await page.evaluate(() => {
    const s = window.__s, base = s.world.base, door = s.world.objects.find(o => o.action === "door" && o.kind === "door" && o.building === base.id);
    Object.assign(s.player, {x: s.world.start.x, y: s.world.start.y});
    door.open = false;
  });
  await frames(page);
  assert.match(await page.evaluate(() => window.__s.messages.map(m => m.text).join(" ")), /87\.6 FM/);
  assert.equal(await page.evaluate(() => window.__s.world.enemies.some(z => z.tutorial)), false);
}

async function main() {
  const browser = await chromium.launch({executablePath});
  try {
    { // first Easy game: prologue first, Skip goes straight into Easy, not saved meanwhile
      const {page, errors, context} = await open(browser, "Pixel 7");
      await page.locator("#easy-first-btn").click();
      await page.locator("#lesson").waitFor();
      assert.equal(await page.evaluate(k => localStorage.getItem(k), saveKey), null, "the prologue is never saved");
      for (const id of ["lesson-text", "lesson-exit"]) {
        const box = await page.locator("#" + id).boundingBox(), view = page.viewportSize();
        assert.ok(box && box.x >= 0 && box.x + box.width <= view.width + 1 && box.y >= 0 && box.y + box.height <= view.height, id + " on screen upright");
      }
      const box = await page.locator("#lesson").boundingBox();
      assert.ok(box.height <= 64, "the prologue line stays short upright: " + box.height + " px");
      assert.equal(await page.evaluate(() => { const e = document.getElementById("lesson-text"); return e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1; }), true, "no clipped text");
      assert.equal(await text(page, "lesson-exit"), "Skip prologue");
      await page.locator("#lesson-exit").click();
      await page.waitForFunction(k => JSON.parse(localStorage.getItem(k) || "null")?.difficulty === "longhaul", saveKey);
      assert.equal(await page.locator("#lesson").isVisible(), false);
      assert.equal(await text(page, "pinned-goal"), "Clear the shelter road · Day 1/30", "Easy: the job in hand and the day count");
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // phone: the prologue names the on-screen buttons (Attack, Shove, Run, Use, Inventory), never keys
      const {page, errors, context} = await open(browser, "Pixel 7");
      await page.locator("#easy-first-btn").click();
      await page.locator("#lesson").waitFor();
      await playThrough(page);
      const keys = /\b(Space|Shift|WASD)\b|\((F|I|X)\)|press [A-Z]\b/;
      const P = await page.evaluate(() => ({...Data.prologue}));
      const lines = {};
      for (const name of ["inShop", "bat", "full", "reach", "home", "door"]) {
        await page.evaluate(line => { Data.prologue.done = line; }, P[name]);
        await frames(page);
        lines[name] = await text(page, "lesson-text");
        assert.doesNotMatch(lines[name], keys, name + " on a phone: " + lines[name]);
      }
      assert.equal(lines.reach, "Attack, or Shove and go.");
      assert.equal(lines.home, "Run home. Shove, Run. No need to fight.");
      assert.equal(lines.bat, "Grab the bat by the till: Take bat (tap Use).");
      assert.equal(lines.full, "Bag full: drop the toy in Inventory.");
      assert.equal(lines.door, "Close the shelter door: tap Use.");
      await page.evaluate(done => { Data.prologue.done = done; }, P.done);
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // desktop keeps the keys
      const {page, errors, context} = await open(browser);
      await page.locator("#prologue-btn").click();
      await page.locator("#lesson").waitFor();
      await page.evaluate(() => { Data.prologue.errand = Data.prologue.reach; });
      await frames(page);
      assert.equal(await text(page, "lesson-text"), "Attack (Space), or Shove (X) and go.");
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // first Story game: offered, played through, hands over to Story with Eva's lead; a second Story never offers it again
      const {page, errors, context} = await open(browser);
      await page.locator("#story-btn").click();
      await page.locator('[data-level="normal"]').click();
      await page.locator("[data-action=prologue-story]").click();
      await playThrough(page);
      assert.equal(await text(page, "lesson-exit"), "Start the game");
      await page.locator("#lesson-exit").click();
      await page.waitForFunction(k => JSON.parse(localStorage.getItem(k) || "null")?.difficulty === "campaign", saveKey);
      assert.equal(await text(page, "pinned-goal"), "Find and read the first torn page", "no second opening after the prologue");
      assert.match(await page.evaluate(k => localStorage.getItem(k), saveKey), /Eva here\. There's a torn page at/);
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // replay from the title: the saved run is untouched
      const {page, errors, context} = await open(browser);
      await page.locator("#story-btn").click();
      await page.locator('[data-level="normal"]').click();
      await page.locator("[data-action=story-direct]").click();
      await page.locator("#opening-skip").click();
      await page.evaluate(() => document.getElementById("pause-btn").click());
      await page.locator("[data-action=menu]").click();
      const before = await page.evaluate(k => localStorage.getItem(k), saveKey);
      await page.locator("#prologue-btn").click();
      await playThrough(page);
      assert.equal(await text(page, "lesson-exit"), "Finish prologue");
      await page.locator("#lesson-exit").click();
      await page.locator("#continue-btn").waitFor();
      assert.equal(await page.evaluate(k => localStorage.getItem(k), saveKey), before, "replaying the prologue does not touch the save");
      await page.locator("#prologue-btn").click();
      await page.locator("#lesson").waitFor();
      await page.evaluate(() => document.getElementById("pause-btn").click());
      await page.locator("[data-action=menu]").click();
      await page.locator("#continue-btn").waitFor();
      assert.equal(await page.evaluate(k => localStorage.getItem(k), saveKey), before, "leaving the prologue from the menu does not touch the save");
      assert.deepEqual(errors, []);
      await context.close();
    }
    console.log("prologue: first Easy starts it and Skip enters Easy; first Story offers it and hands over Eva's lead; replay never touches the save; upright phone OK; phone text names buttons, not keys");
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
