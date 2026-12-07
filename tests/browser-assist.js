"use strict";

// Objective help per mode in the real game (prologue already seen: see browser-prologue.js for the first game) (Playwright, no web server: requests are answered from game/).
// Story: the opening has Skip; Skip gives Eva's lead and one objective; no arrow until Show hint asks three times;
// Hide takes the hint line away until the next hint; Continue keeps the step; the objective stays on screen and Pause > Settings can hide it. Survival: no objective, hint, Skip or marker, but a pin marked on the map gets the arrow.
// Parent mode: 10 s by default, slider in Options. Space after a mouse click on Gear attacks;
// a button reached with Tab still takes Space. Phone upright and landscape: Skip and Show hint stay on screen.
// Usage: node tests/browser-assist.js <Playwright module path> [Chromium executable]
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const [playwrightPath, executablePath] = process.argv.slice(2);
if (!playwrightPath) { console.error("Usage: node tests/browser-assist.js <Playwright module path> [Chromium executable]"); process.exit(1); }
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
  await page.addInitScript(() => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("clonez-prologue-seen", "1"); sessionStorage.setItem("seeded", "1"); } });
  await page.goto("http://clonez.test/");
  return {page, errors, context};
}
const saved = page => page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("last-shelter-control-save-v1")).messages.map(m => m.text)));
const text = (page, id) => page.locator("#" + id).textContent();
const visible = (page, id) => page.locator("#" + id).isVisible();
const onScreen = async (page, id) => {
  const box = await page.locator("#" + id).boundingBox(), view = page.viewportSize();
  return box && box.x >= 0 && box.y >= 0 && box.x + box.width <= view.width + 1 && box.y + box.height <= view.height + 1;
};

async function story(browser, device) {
  const {page, errors, context} = await open(browser, device);
  await page.locator("#story-btn").click();
  await page.locator('[data-level="normal"]').click();
  await page.locator("#hero").waitFor({state: "hidden"});
  await page.locator("#opening-skip").waitFor();
  assert.equal(await text(page, "pinned-goal"), "First steps");
  assert.equal(await visible(page, "hint-btn"), false, "no Show hint during the opening");
  assert.ok(await onScreen(page, "opening-skip"), "Skip is on screen (" + (device ?? "desktop") + ")");
  await page.locator("#opening-skip").click();
  assert.equal(await text(page, "pinned-goal"), "Find and read the first torn page");
  assert.match(await text(page, "guide-hint"), /Next torn page: .+, .+Pages read: 0 of 3/);
  assert.match(await saved(page), /87\.6 FM · Eva here\. There's a torn page at /);
  assert.equal(await visible(page, "opening-skip"), false);
  assert.ok(await onScreen(page, "hint-btn"), "Show hint is on screen (" + (device ?? "desktop") + ")");
  assert.ok(await onScreen(page, "hint-hide"), "Hide is on screen (" + (device ?? "desktop") + ")");
  await page.locator("#hint-hide").click();
  assert.equal(await visible(page, "guide-hint"), false, "Hide takes the hint off the screen");
  assert.equal(await visible(page, "hint-hide"), false);
  assert.equal(await text(page, "pinned-goal"), "Find and read the first torn page", "the objective stays");
  assert.equal(await text(page, "destination-label"), "Choose destination", "Story: no arrow by default");
  await page.locator("#hint-btn").click();
  assert.match(await text(page, "event-text"), /Read the page where it lies/);
  await page.locator("#hint-btn").click();
  assert.match(await text(page, "event-text"), / m to the /);
  assert.equal(await text(page, "destination-label"), "Choose destination", "the location step still has no arrow");
  await page.locator("#hint-btn").click();
  assert.match(await text(page, "destination-label"), /^Torn page · \d+ m$/, "third press: a temporary arrow to the page");
  // Continue keeps the step and does not repeat Eva's call
  await page.evaluate(() => document.getElementById("pause-btn").click());
  await page.locator("[data-action=menu]").click();
  await page.locator("#continue-btn").click();
  await page.locator("#hero").waitFor({state: "hidden"});
  assert.equal(await text(page, "pinned-goal"), "Find and read the first torn page");
  assert.equal((await saved(page)).match(/Eva here/g)?.length, 1);
  // The objective stays on screen; Options can turn it off (and back on)
  assert.ok(await onScreen(page, "pinned-goal"), "objective on screen (" + (device ?? "desktop") + ")");
  const objective = async on => {
    await page.evaluate(() => document.getElementById("pause-btn").click());
    await page.locator("[data-action=settings]").click();
    const toggle = page.locator("[data-action=objective-toggle]");
    assert.equal(await toggle.textContent(), "Objective on screen: " + (on ? "off" : "on"));
    await toggle.click();
    assert.equal(await toggle.textContent(), "Objective on screen: " + (on ? "on" : "off"));
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.getElementById("dialog").open);
    await page.waitForTimeout(200);
  };
  await objective(false);
  assert.equal(await page.evaluate(() => localStorage.getItem("clonez-show-objective")), "0");
  assert.equal(await visible(page, "onboarding"), false, "objective off: nothing at the top");
  await objective(true);
  assert.equal(await text(page, "pinned-goal"), "Find and read the first torn page", "objective back on");
  assert.deepEqual(errors, []);
  await context.close();
}

async function survival(browser, device) {
  const {page, errors, context} = await open(browser, device);
  await page.locator("#recommended-btn").click();
  await page.locator('[data-level="normal"]').click();
  await page.locator("#hero").waitFor({state: "hidden"});
  await page.waitForTimeout(1500);
  for (const id of ["onboarding", "hint-btn", "opening-skip"]) assert.equal(await visible(page, id), false, "Survival: no " + id);
  assert.equal(await text(page, "destination-label"), "Choose destination", "Survival: no marker");
  assert.equal(await text(page, "pinned-goal"), "");
  assert.doesNotMatch(await saved(page), /Open your inventory|Pick it up and equip|Eva here/);
  await page.evaluate(() => document.getElementById("pause-btn").click());
  const pause = await page.locator("#dialog").textContent();
  assert.doesNotMatch(pause, /Guidance|Objective help/, "Survival pause menu offers no guidance toggle");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.getElementById("dialog").open);
  // Survival: a point marked on the map gets the arrow straight away (no other help switches on)
  await page.evaluate(() => document.getElementById("map-btn").click());
  await page.locator("[data-action=pinhere]").click();
  await page.locator("#pin-name").fill("Stash");
  await page.locator("#pin-form button[type=submit]").click();
  assert.equal(await text(page, "pin-status"), "Pin saved and marked: follow the arrow.");
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.getElementById("dialog").open);
  assert.match(await text(page, "destination-label"), /^Stash · \d+ m$/, "Survival: the marked point has the arrow");
  assert.equal(await visible(page, "hint-btn"), false);
  assert.equal(await text(page, "pinned-goal"), "");
  // Parent mode: 10 s by default, a slider in Options sets it (far left = off)
  await page.evaluate(() => document.getElementById("pause-btn").click());
  await page.locator("[data-action=settings]").click();
  assert.match(await page.locator("#dialog").textContent(), /Parent mode: pause after 10 s idle/);
  await page.locator("[data-action=atmosphere-options]").click();
  const slider = page.locator("#auto-pause-range");
  assert.equal(await slider.inputValue(), "10");
  await slider.fill("25");
  assert.equal(await text(page, "auto-pause-value"), "after 25 s");
  await page.locator("#atmosphere-form button[type=submit]").click();
  assert.equal(await page.evaluate(() => localStorage.getItem("clonez-auto-pause")), "25");
  await page.waitForFunction(() => !document.getElementById("dialog").open);
  await page.evaluate(() => document.getElementById("pause-btn").click());
  await page.locator("[data-action=settings]").click();
  assert.match(await page.locator("#dialog").textContent(), /Parent mode: pause after 25 s idle/);
  await page.locator("[data-action=atmosphere-options]").click();
  await page.locator("#auto-pause-range").fill("0");
  assert.equal(await text(page, "auto-pause-value"), "off");
  await page.locator("#atmosphere-form button[type=submit]").click();
  assert.equal(await page.evaluate(() => localStorage.getItem("clonez-auto-pause")), "0");
  await page.waitForFunction(() => !document.getElementById("dialog").open);
  if (!device) {
    // Space after a mouse click on Gear attacks instead of pressing Gear again; a Tab-focused button keeps Space
    await page.locator("#gear-btn").click();
    await page.locator("#dialog[open]").waitFor();
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.getElementById("dialog").open);
    await page.evaluate(() => document.getElementById("gear-btn").focus());
    await page.keyboard.press(" ");
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.getElementById("dialog").open), false, "Space after a mouse click does not reopen Gear");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "gear-btn");
    await page.keyboard.press(" ");
    await page.locator("#dialog[open]").waitFor();
  }
  assert.deepEqual(errors, []);
  await context.close();
}

async function main() {
  const browser = await chromium.launch({executablePath});
  try {
    for (const device of [null, "Pixel 7", "Pixel 7 landscape"]) {
      await story(browser, device);
      await survival(browser, device);
    }
    console.log("assist: Story opening Skip gives Eva's lead, Show hint action/location/marker, Continue keeps it; Survival has no help but a marked map point gets the arrow; parent mode 10 s with a slider; Space after mouse attacks, Tab keeps buttons; desktop, phone upright and landscape OK");
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
