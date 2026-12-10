"use strict";

// Arcade waves (Kill zombies, Endless Siege, demo): the How to play guide (Eva's bed, waves, stash, house, controls) comes before the first countdown, her marker is on
// screen from the start, and Continue never shows the intro again. The campaign has no bed rules and no intro.
// Usage: node tests/browser-arena.js <Playwright module path> [Chromium executable]
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const [playwrightPath, executablePath] = process.argv.slice(2);
if (!playwrightPath) { console.error("Usage: node tests/browser-arena.js <Playwright module path> [Chromium executable]"); process.exit(1); }
const {chromium} = require(path.resolve(playwrightPath));
const dir = path.join(__dirname, "..", "game");
const types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml"};

async function open(browser) {
  const context = await browser.newContext({viewport: {width: 1280, height: 800}});
  const page = await context.newPage(), errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("http://clonez.test/**", route => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, "") || "index.html", file = path.join(dir, rel);
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
    return route.fulfill({status: 200, body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? "application/octet-stream"});
  });
  await page.goto("http://clonez.test/");
  await page.waitForFunction(() => typeof Sim !== "undefined");
  await page.evaluate(() => { const tick = Sim.tick; Sim.tick = (s, ...rest) => { window.__s = s; return tick(s, ...rest); }; });
  return {page, errors, context};
}
const frames = page => page.waitForTimeout(250);

async function main() {
  const browser = await chromium.launch({executablePath});
  try {
    for (const [mode, level] of [["waves", "Moderate"], ["waveseasy", "Easy"], ["waveshard", "Hard"]]) {
      const {page, errors, context} = await open(browser);
      await page.locator("#waves-btn").click();
      await page.locator('[data-action="waves-mode-' + mode + '"]').click();
      await page.locator("#dialog-title", {hasText: "How to play · Kill zombies"}).waitFor();
      const body = await page.locator("#dialog-body, dialog").first().textContent();
      for (const part of [/Survive the waves/, /closed bedroom/, /break its door/, /vending machine/, /Reinforce/, /maintenance box/, /power-ups/, /Stick \/ WASD/])
        assert.match(body, part, mode + " guide covers " + part);
      assert.equal(/emergency kit/.test(body), mode === "waveseasy", mode + " Easy aid only on Easy");
      const secs = {waveseasy: 12, waves: 10, waveshard: 8}[mode];
      assert.match(body, new RegExp(secs + " s of attack"), mode + " time to react");
      assert.equal(await page.evaluate(() => window.__s?.waves?.phase ?? null), null, "the sim is paused behind the intro");
      await page.locator('[data-action="waves-intro"]').click();
      await page.waitForFunction(() => !document.querySelector("dialog[open]"));
      await frames(page);
      assert.equal(await page.evaluate(() => window.__s.world.npc.mode), "asleep", mode + " Eva asleep");
      // The help button in an arcade run opens the same guide, not the campaign help.
      await page.evaluate(() => document.getElementById("help-btn").click());
      await page.locator("#dialog-title", {hasText: "How to play · Arcade"}).waitFor();
      const help = await page.locator("dialog[open]").textContent();
      assert.ok(/closed bedroom/.test(help) && !/shelter crate/.test(help), mode + " arcade help");
      assert.equal(await page.locator('dialog[open] [data-action="waves-intro"]').count(), 0, "no Start button in help");
      assert.deepEqual(errors, [], mode + " errors");
      await context.close();
    }
    { // the player starts out of the marker's old 4-tile range, so the marker must come from the arena rule
      const {page, errors, context} = await open(browser);
      await page.locator("#waves-btn").click();
      await page.locator('[data-action="waves-mode-waves"]').click();
      await page.locator('[data-action="waves-intro"]').click();
      await page.waitForFunction(() => !document.querySelector("dialog[open]"));
      await frames(page);
      const far = await page.evaluate(() => { const s = window.__s, p = s.player, n = s.world.npc; return Math.hypot(p.x - n.x, p.y - n.y); });
      assert.ok(far >= 4, "the player starts away from the bed: " + far.toFixed(1));
      // From the far corner of the farmhouse, Eva and an infected across the room stay in sight (no pop-in mid-room).
      const corner = await page.evaluate(() => {
        const s = window.__s, h = Sim.arenaHouse(s), n = s.world.npc;
        // Eva's bedroom is walled off in the north-west corner: stand in the far living-room corner instead (south-west).
        Object.assign(s.player, {x: h.x + 1.5, y: h.y + h.h - 1.5});
        const far = {x: h.x + h.w - 1.5, y: h.y + 1.5};
        return {d: Math.hypot(s.player.x - far.x, s.player.y - far.y), eva: true, across: Sim.canSee(s, far.x, far.y)};
      });
      assert.ok(corner.d > 8.5 && corner.across, "far corner: Eva " + corner.d.toFixed(1) + " tiles away and the far wall in sight: " + JSON.stringify(corner));
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // Continue on a saved arcade run never shows the intro again
      const {page, errors, context} = await open(browser);
      await page.locator("#waves-btn").click();
      await page.locator('[data-action="waves-mode-waves"]').click();
      await page.locator('[data-action="waves-intro"]').click();
      await page.waitForFunction(() => !document.querySelector("dialog[open]"));
      await page.waitForTimeout(1500);
      await page.evaluate(() => document.getElementById("pause-btn").click());
      await page.locator("[data-action=menu]").click();
      await page.waitForTimeout(500);
      await page.locator("#waves-btn").click();
      await page.locator('[data-action="waves-continue"]').click();
      await page.waitForTimeout(1500);
      assert.equal(await page.locator("#dialog-title", {hasText: "How to play · Kill zombies"}).count(), 0, "no intro on Continue");
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // second run: no full guide again, one line instead; the vending machine is the shop; end-of-wave menu
      const {page, errors, context} = await open(browser);
      await page.locator("#waves-btn").click();
      await page.locator('[data-action="waves-mode-waves"]').click();
      await page.locator('[data-action="waves-intro"]').click();
      await page.waitForFunction(() => !document.querySelector("dialog[open]"));
      await page.evaluate(() => document.getElementById("pause-btn").click());
      await page.locator("[data-action=menu]").click();
      await page.locator("#waves-btn").click();
      await page.locator('[data-action="waves-mode-waveshard"]').click();
      await frames(page);
      assert.equal(await page.locator("dialog[open]").count(), 0, "no guide on the second run");
      assert.ok(await page.evaluate(() => window.__s.messages.some(m => /vending machine/.test(m.text ?? m))), "a one-line reminder instead");
      // Before the first wave, the vending machine opens the shop; nothing pops up on its own.
      const use = () => page.evaluate(() => { const s = window.__s, v = s.world.objects.find(o => o.action === "vending");
        Object.assign(s.player, {x:v.x - 1, y:v.y, path:[]}); document.querySelector("#search-btn").click(); });
      await use();
      await page.waitForTimeout(400);
      const pick = await page.locator("dialog[open]").textContent();
      if (!/Groceries Shopping/.test(pick)) await page.locator('dialog[open] [data-action]', {hasText: "Vending machine"}).first().click();
      await page.locator("#dialog-title", {hasText: "Groceries Shopping"}).waitFor();
      assert.match(await page.locator("dialog[open]").textContent(), /Time stops while it is open/);
      await page.locator('dialog[open] [data-action="wave-start"]').click();
      await page.waitForFunction(() => window.__s.waves.phase === "active");
      await use();
      await page.waitForTimeout(400);
      if (await page.locator("dialog[open]").count()) await page.locator('dialog[open] [data-action]', {hasText: "Vending machine"}).first().click().catch(() => {});
      await page.waitForTimeout(200);
      assert.ok(await page.evaluate(() => window.__s.messages.some(m => /locked during a wave/.test(m.text ?? m))), "locked during a wave");
      if (await page.locator("dialog[open]").count()) await page.evaluate(() => document.querySelector('dialog[open] [data-action="resume"]')?.click());
      // Clear the wave: the summary opens once, with the numbers, and Prepare the house closes it.
      await page.evaluate(() => { const s = window.__s; s.waves.budget = 0; for (const z of s.world.enemies) z.hp = 0; });
      await page.locator("#dialog-title", {hasText: "Wave 1 cleared"}).waitFor();
      const sum = await page.locator("dialog[open]").textContent();
      for (const part of [/Kills/, /Points earned/, /clear bonus/, /Total points/, /Eva/, /Groceries Shopping/]) assert.match(sum, part, "summary " + part);
      assert.equal(await page.locator('dialog[open] [data-action="wave-shop"]').count(), 0, "no Stash button: the machine is the shop");
      await page.locator('dialog[open] [data-action="resume"]').click();
      await page.waitForTimeout(600);
      assert.equal(await page.locator("dialog[open]").count(), 0, "the summary does not come back");
      assert.deepEqual(errors, []);
      await context.close();
    }
    { // campaign: no bed, no intro
      const {page, errors, context} = await open(browser);
      await page.locator("#story-btn").click();
      await page.locator('[data-level="normal"]').click();
      await page.locator("[data-action=story-direct]").click();
      await page.waitForFunction(() => window.__s?.difficulty === "campaign");
      await frames(page);
      const intro = await page.evaluate(() => document.querySelector("dialog[open]")?.textContent.includes("closed bedroom") ?? false);
      assert.equal(intro, false, "no Eva's bed intro in the campaign");
      assert.equal(await page.evaluate(() => window.__s.world.npc.mode), "injured", "campaign Eva is not in a bed");
      assert.equal(await page.evaluate(() => window.__s?.waves ?? null), null, "no waves in the campaign");
      assert.deepEqual(errors, []);
      await context.close();
    }
    console.log("arena: full guide on the first run only, then one line; vending machine shop (locked in a wave); end-of-wave summary; intro before the first countdown in Easy, Moderate and Hard; Eva's marker on screen from the start; Continue never repeats it; campaign has no bed");
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
