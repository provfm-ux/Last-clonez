"use strict";

// Menus in the real game (Playwright, no web server: requests are answered from game/).
// Title, first visit: Easy is the one highlighted choice and has focus; Story steps back. The prologue, opening story
// and controls tutorial sit together under "Learn and replay", also with a saved game.
// Pause: six buttons, Resume has focus; rarely used switches on a Settings screen (Play, Screen and sound) and saving on a
// Save file screen; a toggle redraws Settings with its new value and keeps focus on it. Phone upright: every pause button is at least 44 px tall and the groups use two columns.
// Usage: node tests/browser-menus.js <Playwright module path> [Chromium executable]
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const [playwrightPath, executablePath] = process.argv.slice(2);
if (!playwrightPath) { console.error("Usage: node tests/browser-menus.js <Playwright module path> [Chromium executable]"); process.exit(1); }
const {chromium, devices} = require(path.resolve(playwrightPath));
const dir = path.join(__dirname, "..", "game");
const types = {".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".json": "application/json", ".svg": "image/svg+xml"};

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
  await page.waitForTimeout(300);
  return {page, errors, context};
}
const focused = page => page.evaluate(() => document.activeElement?.id || document.activeElement?.dataset?.action || "");
const background = (page, id) => page.evaluate(id => getComputedStyle(document.getElementById(id)).backgroundColor, id);

async function main() {
  const browser = await chromium.launch(executablePath ? {executablePath} : {});
  try {
    const {page, errors, context} = await open(browser);
    // first visit
    assert.equal(await focused(page), "easy-first-btn", "first visit: focus on Easy");
    assert.notEqual(await background(page, "story-btn"), await background(page, "easy-first-btn"), "first visit: Story is not a second highlighted choice");
    assert.match(await page.locator(".learn-buttons").textContent(), /Prologue · Cold Vale, 08:42[\s\S]*Opening story[\s\S]*Controls tutorial/);
    assert.ok(await page.locator("#prologue-btn").isVisible(), "the prologue stays on the title");
    assert.doesNotMatch(await page.locator(".hero-setup").textContent(), /Marked map/, "Survival has no hints since the help-per-mode change");
    // pause
    // new run: Survival and Story first ask for one of four levels (colour + 0-3 pixel skulls), last pick focused
    await page.click("#recommended-btn");
    assert.equal(await page.locator("#dialog-title").textContent(), "Choose difficulty");
    assert.equal(await page.locator("#dialog-body .level-button").count(), 4, "four difficulty levels");
    assert.equal(await page.evaluate(() => document.activeElement?.dataset.level), "normal", "picker: Normal focused the first time");
    assert.equal(await page.locator("#dialog-body .level-icon rect").count() > 100, true, "pixel badges drawn");
    await page.click('[data-level="hard"]');
    assert.equal(await page.evaluate(() => localStorage.getItem("clonez-new-run-level")), "hard");
    await page.waitForTimeout(800);
    if (await page.locator("#dialog[open]").count()) await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.waitForSelector("#dialog[open]");
    assert.equal(await page.locator("#dialog-title").textContent(), "Paused");
    assert.equal(await focused(page), "resume", "pause: focus on Resume");
    const pauseButtons = await page.locator("#dialog-body [data-action]").allTextContents();
    assert.deepEqual(pauseButtons, ["Resume", "Save and return to main menu", "Settings", "Save file", "Start a new run", "Stuck? Free me"], "short pause menu");
    // Settings: rarely used switches, in two groups; a toggle redraws the screen with its new value and keeps focus
    await page.click('[data-action="settings"]');
    assert.equal(await page.locator("#dialog-title").textContent(), "Settings");
    assert.deepEqual(await page.locator(".pause-label").allTextContents(), ["PLAY", "SCREEN AND SOUND"]);
    const before = await page.locator('[data-action="noise-toggle"]').textContent();
    await page.click('[data-action="noise-toggle"]');
    assert.equal(await page.locator("#dialog-title").textContent(), "Settings", "a toggle keeps the Settings screen open");
    assert.notEqual(await page.locator('[data-action="noise-toggle"]').textContent(), before, "the toggle shows its new value");
    assert.equal(await focused(page), "noise-toggle", "focus stays on the toggled button");
    await page.click('[data-action="gfx-toggle"]');
    assert.equal(await focused(page), "gfx-toggle");
    await page.click('[data-action="gfx-toggle"]'); await page.click('[data-action="gfx-toggle"]');   // back to the first look
    await page.click('[data-action="pause-back"]');
    assert.equal(await page.locator("#dialog-title").textContent(), "Paused");
    assert.equal(await focused(page), "settings", "Back returns to the pause menu on Settings");
    // Save file: save now, export, import
    await page.click('[data-action="save-file"]');
    assert.deepEqual(await page.locator("#dialog-body [data-action]").allTextContents(), ["Back", "Save now", "Export", "Import"]);
    await page.click('[data-action="pause-back"]');
    // Save and return to main menu: Continue has focus, the learn buttons are still there
    await page.click('[data-action="menu"]');
    await page.waitForTimeout(300);
    assert.equal(await focused(page), "continue-btn");
    assert.ok(await page.locator("#prologue-btn").isVisible() && await page.locator("#learn-label").isVisible(), "with a save the prologue stays on the title");
    // reload with a save: Continue has focus on load too
    await page.reload(); await page.waitForFunction(() => typeof Sim !== "undefined"); await page.waitForTimeout(300);
    assert.equal(await focused(page), "continue-btn", "load with a save: focus on Continue");
    assert.deepEqual(errors, []);
    await context.close();

    const phone = await open(browser, "iPhone 13");
    await phone.page.locator("#recommended-btn").tap();
    const levels = await phone.page.evaluate(() => [...document.querySelectorAll(".level-button")].map(b => b.getBoundingClientRect())
      .map(r => [Math.round(r.height), r.right <= innerWidth]));
    assert.ok(levels.length === 4 && levels.every(([h, inside]) => h >= 44 && inside), "phone: level buttons 44 px and on screen: " + JSON.stringify(levels));
    await phone.page.screenshot({path: path.join(require("node:os").tmpdir(), "dificuldade-telemovel.png")});
    await phone.page.locator('[data-level="calm"]').tap();
    await phone.page.waitForTimeout(800);
    if (await phone.page.locator("#dialog[open]").count()) await phone.page.keyboard.press("Escape");
    await phone.page.locator("#pause-btn").tap();
    await phone.page.waitForSelector("#dialog[open]");
    const sizes = await phone.page.evaluate(() => [...document.querySelectorAll("#dialog-body button")].map(b => b.getBoundingClientRect().height));
    assert.ok(sizes.every(h => h >= 44), "phone: pause buttons at least 44 px: " + sizes.join(","));
    const fits = await phone.page.evaluate(() => { const d = document.getElementById("dialog"); return d.scrollHeight <= d.clientHeight + 1; });
    assert.ok(fits, "phone upright: the pause menu fits without scrolling");
    await phone.page.locator('[data-action="settings"]').tap();
    const columns = await phone.page.evaluate(() => getComputedStyle(document.querySelector(".pause-group")).gridTemplateColumns.split(" ").length);
    assert.equal(columns, 2, "phone upright: two columns");
    assert.deepEqual(phone.errors, []);
    await phone.context.close();
    console.log("menus: Easy first, learn-and-replay group with the prologue, short pause with Settings and Save file screens, toggles stay open, phone sizes OK");
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
