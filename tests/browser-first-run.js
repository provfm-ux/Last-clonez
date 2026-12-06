"use strict";

// First visit (Playwright, no web server: requests are answered from game/): Easy is offered first, starts the Easy
// mode, and is no longer offered once a run is saved.
// Usage: node tests/browser-first-run.js <Playwright module path> [Chromium executable]
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const [playwrightPath, executablePath] = process.argv.slice(2);
if (!playwrightPath) { console.error("Usage: node tests/browser-first-run.js <Playwright module path> [Chromium executable]"); process.exit(1); }
const {chromium, devices} = require(path.resolve(playwrightPath));
const dir = path.join(__dirname, "..", "game");
const types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml"};

async function main() {
  const browser = await chromium.launch({executablePath});
  try {
    const page = await browser.newPage(devices["Pixel 7 landscape"]), errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("http://clonez.test/**", route => {
      const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, "") || "index.html", file = path.join(dir, rel);
      if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
      return route.fulfill({status: 200, body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? "application/octet-stream"});
    });
    await page.goto("http://clonez.test/");
    await page.locator("#easy-first-btn").waitFor();
    await page.locator("#easy-first-btn").click();
    await page.locator("#hero").waitFor({state: "hidden"});
    await page.locator("#lesson-exit").click();                 // the first Easy game opens with the prologue: Skip it
    await page.waitForFunction(() => localStorage.getItem("last-shelter-control-save-v1"));
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem("last-shelter-control-save-v1")).difficulty), "longhaul");
    await page.reload();
    await page.locator("#continue-btn").waitFor();
    assert.equal(await page.locator("#easy-first-btn").isVisible(), false, "Easy is only pushed on the first visit");
    assert.deepEqual(errors, []);
    console.log("first visit: Easy offered first, starts Easy · 30 Days, hidden once a run exists OK");
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
