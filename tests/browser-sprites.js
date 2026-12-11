"use strict";

// The survivor's sprite comes back after failed downloads (Playwright, no web server: requests are answered from game/).
// Usage: node tests/browser-sprites.js <Playwright module path> [Chromium executable]
// Checks: the first six sheet downloads and three index downloads are refused on purpose; the page keeps asking and the sprite is drawn
// (the ?debugSprites=1 line reads "sprite true") within 150 s.
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const vm = require("node:vm");
const [playwrightPath, executablePath] = process.argv.slice(2);
if (!playwrightPath) {
  console.error("Usage: node tests/browser-sprites.js <Playwright module path> [Chromium executable]");
  process.exit(1);
}
const {chromium} = require(path.resolve(playwrightPath));
const dir = path.join(__dirname, "..", "game"), url = "http://clonez.test/";
const saveKey = "last-shelter-control-save-v1";
const types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json",
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav", ".webp": "image/webp", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json"};

function makeSave() {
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
  return JSON.stringify(context.Sim.snapshot(s));
}

(async () => {
  const browser = await chromium.launch(executablePath ? {executablePath, args: ["--no-sandbox"]} : {args: ["--no-sandbox"]});
  const context = await browser.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, isMobile: true, hasTouch: true});
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  let refusedSheets = 0, refusedIndex = 0;
  await page.route("http://clonez.test/**", route => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, "") || "index.html";
    const file = path.join(dir, rel);
    if (rel === "assets/characters/index.json" && refusedIndex < 3) { refusedIndex++; return route.abort(); }
    if (rel === "assets/characters/protagonist_mini.png" && refusedSheets < 6) { refusedSheets++; return route.abort(); }
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
    return route.fulfill({status: 200, body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? "application/octet-stream"});
  });
  try {
    await page.goto(url + "?debugSprites=1");
    await page.evaluate(([key, text]) => { localStorage.clear(); localStorage.setItem(key, text); }, [saveKey, makeSave()]);
    await page.goto(url + "?debugSprites=1");
    await page.locator("#continue-btn").click();
    // The debug path publishes the survivor's last draw: wait until it is a real sprite again.
    await page.waitForFunction(() => window.__playerDebug?.chars === true, null, {timeout: 150000});
    assert.equal(refusedIndex, 3, "the index download was refused three times");
    assert.equal(refusedSheets, 6, "the survivor sheet was refused six times");
    const state = await page.evaluate(() => window.__playerDebug);
    assert.equal(state.chars, true, "the survivor is drawn from its sprite sheet");
    assert.deepEqual(errors, [], "no page errors");
    console.log("Tudo OK");
  } finally {
    await browser.close();
  }
})().catch(error => { console.error("FAIL", error.message); process.exit(1); });
