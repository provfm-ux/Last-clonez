"use strict";

// Phone controls and Options (Playwright, no web server: requests are answered from game/).
// Checks touch targets of 44+ px, the left-handed layout (mirrored, nothing overlaps) and Text size.
// Usage: node tests/browser-ui-options.js <Playwright module path> [Chromium executable]
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const [playwrightPath, executablePath] = process.argv.slice(2);
if (!playwrightPath) { console.error("Usage: node tests/browser-ui-options.js <Playwright module path> [Chromium executable]"); process.exit(1); }
const {chromium, devices} = require(path.resolve(playwrightPath));
const dir = path.join(__dirname, "..", "game"), url = "http://clonez.test/";
const types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml"};

async function phone(browser, settings, device = "Pixel 7 landscape") {
  const page = await browser.newPage(devices[device]);
  await page.route("http://clonez.test/**", route => {
    const rel = decodeURIComponent(new URL(route.request().url()).pathname).replace(/^\/+/, "") || "index.html", file = path.join(dir, rel);
    if (!file.startsWith(dir) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
    return route.fulfill({status: 200, body: fs.readFileSync(file), contentType: types[path.extname(file)] ?? "application/octet-stream"});
  });
  await page.addInitScript(values => { for (const [k, v] of Object.entries(values)) localStorage.setItem(k, v); }, settings);
  await page.goto(url);
  await page.locator("#recommended-btn").click();
  await page.locator('[data-level="normal"]').click();
  await page.locator("#hero").waitFor({state: "hidden"});
  await page.locator("#touch-use").waitFor();
  const boxes = await page.evaluate(() => Object.fromEntries(["move-stick", "touch-controls", "touch-use", "vitals", "gear-btn", "quick-belt", "pause-btn", "hud-strip"]
    .map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [id, {x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height}]; })));
  const font = await page.evaluate(() => parseFloat(getComputedStyle(document.getElementById("event-text") ?? document.body).fontSize) *
    (parseFloat(getComputedStyle(document.querySelector(".hud-stack")).zoom) || 1));
  return {page, boxes, font};
}
const hit = (a, b) => a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;

async function main() {
  const browser = await chromium.launch({executablePath});
  try {
    const right = await phone(browser, {});
    for (const id of ["touch-use", "gear-btn", "pause-btn"]) assert.ok(right.boxes[id].h >= 44, id + " is at least 44 px tall: " + right.boxes[id].h);
    assert.ok(right.boxes["move-stick"].x < right.boxes["touch-controls"].x, "default: stick on the left");
    await right.page.close();
    const left = await phone(browser, {"clonez-hand": "left", "clonez-text-size": "large"});
    const b = left.boxes;
    assert.ok(b["move-stick"].x > b["touch-controls"].r, "left-handed: stick on the right, actions on the left");
    for (const hud of ["vitals", "gear-btn", "quick-belt"]) for (const control of ["move-stick", "touch-controls"])
      assert.ok(!hit(b[hud], b[control]), "left-handed: " + hud + " must not cover " + control);
    assert.ok(left.font > right.font * 1.08, "Text size Large makes the HUD text bigger: " + right.font + " -> " + left.font);
    await left.page.close();
    // Options panel: Frame rate 30 is offered and kept (headless Chromium draws this game at ~30 fps anyway, so the
    // frame gap itself is not measurable here).
    const opt = await phone(browser, {});
    await opt.page.locator("#pause-btn").tap();
    await opt.page.locator('[data-action="settings"]').tap();
    await opt.page.locator('[data-action="atmosphere-options"]').tap();
    await opt.page.locator('select[name="display-fps"]').selectOption("30");
    await opt.page.locator('#atmosphere-form button[type="submit"]').tap();
    assert.equal(await opt.page.evaluate(() => localStorage.getItem("clonez-frame-rate")), "30");
    await opt.page.close();
    // Phone held upright: a long area name (Southbank Borough · District Footpaths) must not widen the page,
    // or the right side (Attack, Use, stats) is cut off after crossing to that area.
    const upright = await phone(browser, {}, "Pixel 7");
    const widths = await upright.page.evaluate(() => {
      document.getElementById("location").textContent = "SOUTHBANK BOROUGH · DISTRICT FOOTPATHS";
      return {page: document.documentElement.scrollWidth, screen: screen.width};
    });
    assert.ok(widths.page <= widths.screen, "a long area name keeps the page inside the phone screen: " + JSON.stringify(widths));
    await upright.page.close();
    console.log("phone options: 44 px targets, left-handed mirror without overlaps, larger text, 30 fps option, long area name upright OK");
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
