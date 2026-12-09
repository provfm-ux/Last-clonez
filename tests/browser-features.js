"use strict";

// Pre-Android features in the real game (Playwright, no web server: the page's requests are answered from game/).
// Usage: node tests/browser-features.js <Playwright module path> [Chromium executable]
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const vm = require("node:vm");
const [playwrightPath, executablePath] = process.argv.slice(2);
if (!playwrightPath) {
  console.error("Usage: node tests/browser-features.js <Playwright module path> [Chromium executable]");
  process.exit(1);
}
const {chromium} = require(path.resolve(playwrightPath));
const dir = path.join(__dirname, "..", "game"), url = "http://clonez.test/";
const saveKey = "last-shelter-control-save-v1";
const types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json",
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".webp": "image/webp", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json"};

async function open(browser, options, context = null) {
  const page = await (context ?? browser).newPage(options);
  await page.route("http://clonez.test/**", route => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(dir, rel);
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
    return route.fulfill({status: 200, body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? "application/octet-stream"});
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  return {page, errors};
}

// A real save made by the simulation (same scripts as the game, without the UI).
function makeSave(tweak) {
  const html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
  const files = [...html.matchAll(/<script src="([a-z-]+)\.js/g)].map(m => m[1]).filter(f => f !== "game" && f !== "view");
  const context = {console, Math, JSON, Date, structuredClone}; context.globalThis = context.window = context; vm.createContext(context);
  let source = "";
  for (const f of files) {
    const name = f.split("-").map(w => w[0].toUpperCase() + w.slice(1)).join("");
    source += fs.readFileSync(path.join(dir, f + ".js"), "utf8").replace(/^"use strict";/, "") + `\n;globalThis.${name}=${name};\n`;
  }
  vm.runInContext(source, context);
  const s = context.Sim.createControl("survival", "carer", "shelter");
  s.world.enemies = [];
  tweak?.(s);
  return JSON.stringify(context.Sim.snapshot(s));
}

async function restartDay(browser) {
  const context = await browser.newContext({viewport: {width: 1280, height: 800}});
  let {page, errors} = await open(browser, undefined, context);
  try {
    await page.goto(url);
    await page.evaluate(([key, text]) => { localStorage.clear(); localStorage.setItem(key, text); }, [saveKey, makeSave()]);
    await page.reload();
    await page.locator("#continue-btn").click();
    await page.locator("#hero").waitFor({state: "hidden"});
    await page.waitForFunction(key => localStorage.getItem(key + "-day"), saveKey);
    const day = await page.evaluate(key => JSON.parse(localStorage.getItem(key + "-day")).day, saveKey);
    assert.equal(day, 1, "a checkpoint for day 1 is taken at the first calm moment");
    // The same survivor, now starving and parched: the run ends, and the summary offers to restart the day. The game saves on
    // leaving the page, so the dying save goes in before the next page's scripts run.
    await page.close();
    await context.addInitScript(([key, text]) => {
      if (!sessionStorage.getItem("injected")) { localStorage.setItem(key, text); sessionStorage.setItem("injected", "1"); }
    }, [saveKey, makeSave(s => {
      Object.assign(s.player, {hp: 1, hunger: 0, hydration: 0});      // starving and parched: dies within seconds
    })]);
    ({page, errors} = await open(browser, undefined, context));
    await page.goto(url);
    await page.locator("#continue-btn").click();
    await page.locator('[data-action="restart-day"]').waitFor({timeout: 20000});
    assert.equal(await page.locator('[data-action="playtest"]').count(), 0, "no Playtest report button for players");
    await page.locator('[data-action="restart-day"]').click();
    await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).mode !== "dead", saveKey);
    assert.ok(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).player.hp > 50, saveKey), "the day restarts with the morning's health");
    assert.equal(await page.locator("dialog[open]").count(), 0, "back in the game, no dialog");
    assert.deepEqual(errors, []);
    console.log("day checkpoint: taken on day 1, death offers Restart day 1, restarts alive, no tester button OK");
  } finally { await context.close(); }
}

// Belt: slots with an item show the inventory's pixel-art atlas (not the line icon), desktop and phone upright.
async function beltArt(browser) {
  for (const options of [{viewport: {width: 1280, height: 800}}, {viewport: {width: 412, height: 860}, isMobile: true, hasTouch: true, deviceScaleFactor: 1}]) {
    const context = await browser.newContext(options);
    const {page, errors} = await open(browser, undefined, context);
    try {
      await page.goto(url);
      await page.evaluate(([key, text]) => { localStorage.clear(); localStorage.setItem(key, text); }, [saveKey, makeSave(s => {
        s.player.bag.push({id: "bandage", qty: 2}, {id: "water", qty: 2});
      })]);
      await page.reload();
      await page.locator("#continue-btn").click();
      await page.locator("#hero").waitFor({state: "hidden"});
      await page.waitForFunction(() => [...document.querySelectorAll(".belt-art")].some(a => !a.hidden));
      const slots = await page.evaluate(() => [...document.querySelectorAll(".belt-slot")].map(b => {
        const art = b.querySelector(".belt-art"), box = art.getBoundingClientRect(), css = getComputedStyle(art);
        return {label: b.title, art: !art.hidden, width: Math.round(box.width), image: css.backgroundImage, svg: getComputedStyle(b.querySelector(".belt-glyph svg")).display};
      }));
      const shown = slots.filter(s => s.art);
      assert.ok(shown.some(s => /Bandage/.test(s.label)) && shown.some(s => /water/i.test(s.label)), JSON.stringify(slots));
      assert.ok(shown.every(s => /items\.png/.test(s.image) && s.width >= 13 && s.svg === "none"), JSON.stringify(shown));
      assert.ok(slots.filter(s => !s.art).every(s => s.svg !== "none"), "slots without atlas art keep the line icon");
      assert.deepEqual(errors, []);
    } finally { await context.close(); }
  }
  console.log("belt: items show the inventory pixel-art atlas, line icon otherwise, desktop and phone upright OK");
}

async function main() {
  const browser = await chromium.launch({executablePath});
  try {
    await beltArt(browser);
    await restartDay(browser);
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
