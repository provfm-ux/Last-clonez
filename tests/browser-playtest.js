"use strict";

// Run against a locally served game directory with a separately installed Playwright.
const assert = require("node:assert/strict");
const path = require("node:path");
const [url, playwrightPath, executablePath] = process.argv.slice(2);
if (!url || !playwrightPath) {
  console.error("Usage: node tests/browser-playtest.js <game URL> <Playwright module path> [Chromium executable]");
  process.exit(1);
}
const {chromium, devices} = require(path.resolve(playwrightPath));
const saveKey = "last-shelter-control-save-v1";

async function playtest(browser, device) {
  const mobile = device === "mobile";
  const page = await browser.newPage(mobile ? devices["Pixel 7"] : {viewport:{width:1440,height:900}});
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("response", response => {
    if (response.status() >= 400 && !response.url().endsWith("/favicon.ico")) {
      errors.push(response.status() + " " + response.url());
    }
  });
  const byId = id => page.locator("#" + id);
  const saved = (key = saveKey) => page.evaluate(key => localStorage.getItem(key), key);
  try {
    await page.goto(url);
    // Story without the prologue: the opening's first steps (take the bat, equip it). Survival, the recommended start,
    // gives no hints, so it cannot drive this walkthrough.
    await byId("story-btn").click();
    await page.locator('[data-level="normal"]').click();
    await page.locator("[data-action=story-direct]").click();
    await byId("hero").waitFor({state:"hidden"});
    await byId(mobile ? "touch-use-label" : "context-label").getByText("Take bat", {exact:true}).waitFor();
    if (mobile) await byId("touch-use").tap();
    else await page.keyboard.press("f");
    await byId("guide-hint").getByText(/^Equip it: Inventory → Backpack → Equip/).waitFor();
    await byId("pack-btn").click();                                   // item icons: pixel art from assets/icons on a group slot
    const slot = page.locator(".item-icon").first();
    await slot.waitFor();
    assert.match(await slot.evaluate(element => getComputedStyle(element).backgroundImage), /assets\/icons\/items\.png/);
    await byId("close-dialog").click();

    if (mobile) await byId("pause-btn").tap();
    else await page.keyboard.press("Escape");
    await byId("dialog-title").getByText("Paused", {exact:true}).waitFor();
    await page.getByRole("button", {name:"Resume",exact:true}).click();
    await byId("map-btn").click();
    await byId("dialog-title").getByText("Cold Vale · Map", {exact:true}).waitFor();
    await byId("close-dialog").click();
    await byId("sound-btn").click();
    assert.equal(await byId("sound-btn").getAttribute("aria-pressed"), "false");
    await byId("sound-btn").click();

    await byId("pause-btn").click();
    await page.getByRole("button", {name:"Save and return to main menu",exact:true}).click();
    await byId("hero").waitFor();
    assert.ok(await byId("new-run-btn").isVisible(), "With a save, the title offers Start a new run");
    await byId("new-run-btn").click();                     // opens the new-game choices
    const original = await saved();
    assert.ok(original, "A save is available before testing replacements");
    await byId("advanced-start").evaluate(element => { element.open = true; });
    // Replacing a save takes a second tap within 6 s (no browser confirm(): embedded pages answer it with "no").
    for (const id of ["recommended-btn", "longhaul-btn", "start-btn"]) {
      await byId(id).click();
      assert.ok(await byId("new-game-label").evaluate(label => label.classList.contains("warn")), id + " must warn before replacing a save");
      assert.equal(await saved(), original);
      assert.ok(await byId("hero").isVisible());
      await page.waitForTimeout(6100);                    // let the warning lapse so the next button is a first tap again
    }
    if (!mobile) {
      await byId("setup-world").evaluate(element => { element.open = true; });
      await byId("world-seed").fill("271828");
      await byId("start-btn").click();
      await byId("start-btn").click();
      await byId("hero").waitFor({state:"hidden"});
      assert.equal(JSON.parse(await saved()).seed, 271828);
      assert.equal(await saved(saveKey + "-previous"), original);
    }
    await page.reload();
    await byId("continue-btn").click();
    await byId("hero").waitFor({state:"hidden"});
    assert.deepEqual(errors, []);
    console.log(device + ": onboarding, pause, map, mute, save protection and Continue OK");
  } finally {
    await page.close();
  }
}

// Phone held sideways: the world fills the screen and the floating HUD pieces never cover each other or the touch controls.
async function phoneLandscape(browser) {
  const page = await browser.newPage(devices["Pixel 7 landscape"]);
  try {
    await page.goto(url);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.locator("#recommended-btn").click();
    await page.locator('[data-level="normal"]').click();
    await page.locator("#hero").waitFor({state:"hidden"});
    await page.locator("#touch-use").waitFor();
    const boxes = await page.evaluate(() => Object.fromEntries(["world", "move-stick", "touch-controls", "vitals", "gear-btn", "quick-belt", "pause-btn", "hud-strip"]
      .map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [id, {x:r.left, y:r.top, r:r.right, b:r.bottom, w:r.width, h:r.height}]; })));
    const screen = page.viewportSize(), hit = (a, b) => a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
    assert.ok(boxes.world.h >= screen.height * .95 && boxes.world.w >= screen.width * .95, "the world fills the phone screen: " + JSON.stringify(boxes.world));
    for (const hud of ["vitals", "gear-btn", "quick-belt"]) for (const control of ["move-stick", "touch-controls"])
      assert.ok(!hit(boxes[hud], boxes[control]), hud + " must not cover " + control);
    assert.ok(!hit(boxes["hud-strip"], boxes["pause-btn"]), "status strip must not cover Pause");
    console.log("phone landscape: world fills the screen, floating HUD clear of the controls OK");
  } finally {
    await page.close();
  }
}

async function main() {
  const browser = await chromium.launch({executablePath});
  try {
    await playtest(browser, "desktop");
    await playtest(browser, "mobile");
    await phoneLandscape(browser);
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
