// Automated playtest of the real game in a browser (skill: .claude/skills/playtest). Not part of npm test.
// Plays scripted scenarios through the real UI buttons (Use, Cross, Take...), records errors, frame rate and screenshots,
// and writes playtest-output/report.md. The game files are served from disk inside the browser: no web server needed.
// Usage: node scripts/playtest.js [scenario ...]      (no names = all scenarios)
// Needs Playwright with Chromium (pre-installed in Claude Code cloud sessions; not a project dependency).
"use strict";
const fs = require("fs"), path = require("path");
let chromium;
try { ({chromium} = require("playwright")); } catch {
  console.log("Playwright is not available. Run this in a Claude Code cloud session or install Playwright globally.");
  process.exit(2);
}
const root = path.join(__dirname, "..", "game"), out = path.join(__dirname, "..", "playtest-output"), origin = "http://last-clonez.playtest/";
const types = {".html":"text/html", ".js":"text/javascript", ".json":"application/json", ".css":"text/css", ".png":"image/png",
  ".svg":"image/svg+xml", ".mp3":"audio/mpeg", ".wav":"audio/wav", ".ogg":"audio/ogg", ".webp":"image/webp", ".ico":"image/x-icon"};

async function open(browser) {
  const page = await browser.newPage({viewport: {width: 1100, height: 760}});
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => m.type() === "error" && errors.push(m.text()));
  await page.route(origin + "**", route => {
    const file = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
    route.fulfill({status: 200, contentType: types[path.extname(file)] ?? "application/octet-stream", body: fs.readFileSync(file)});
  });
  // The first-game prologue has its own test (tests/browser-prologue.js): scenarios start as a returning player.
  await page.addInitScript(() => localStorage.setItem("clonez-prologue-seen", "1"));
  await page.goto(origin + "index.html");
  await page.waitForFunction(() => typeof Sim !== "undefined" && document.getElementById("start-btn"));
  // Keep a handle on the live game state: the game loop calls Sim.tick(state, ...) every frame.
  await page.evaluate(() => { const tick = Sim.tick; Sim.tick = (s, ...rest) => { window.__state = s; return tick(s, ...rest); }; });
  return {page, errors};
}

const helpers = () => {
  window.pt = {
    s: () => window.__state,
    // Stand on a free spot within reach of an object (optionally where another kind of object is also near).
    beside(o, wantNear) {
      const s = pt.s();
      for (const r of [.7, .9, 1.2, 1.5]) for (let a = 0; a < 24; a++) {
        const p = {x: o.x + Math.cos(a * Math.PI / 12) * r, y: o.y + Math.sin(a * Math.PI / 12) * r};
        if (!World.clear(s.world, p.x, p.y, .18)) continue;
        Object.assign(s.player, p, {path: []});
        if (!Sim.reachableObject(s, o)) continue;
        if (wantNear && !Sim.nearby(s).some(n => n !== o && wantNear(n))) continue;
        return true;
      }
      return false;
    },
    nextTo(z) { // a free spot about one tile from an infected, in line of sight
      const s = pt.s();
      for (const r of [.9, 1.1, .7]) for (let a = 0; a < 24; a++) {
        const p = {x: z.x + Math.cos(a * Math.PI / 12) * r, y: z.y + Math.sin(a * Math.PI / 12) * r};
        if (World.clear(s.world, p.x, p.y, .18) && Sim.lineOfSight(s, p, z)) { Object.assign(s.player, p, {path: []}); return true; }
      }
      return false;
    },
    calm() { const s = pt.s(); s.world.enemies = s.world.enemies.filter(z => z.origin === "cinema-horde"); Object.assign(s.player, {hp: 100}); },
    index: o => pt.s().world.objects.indexOf(o),
    text: () => document.body.innerText,
    dialog: () => document.querySelector("dialog[open]")?.innerText ?? ""
  };
};

async function use(page, id) { // press the real Use button; pick the object from the list if one is shown
  await page.click("#search-btn");
  await page.waitForTimeout(250);
  const index = await page.evaluate(id => pt.index(pt.s().world.objects.find(o => o.id === id)), id);
  const choice = await page.$('[data-action="choose-' + index + '"]');
  if (choice) { await choice.click(); await page.waitForTimeout(250); }
}

async function startCampaign(page) {
  await page.evaluate(helpers);
  await page.evaluate(() => {
    const d = document.getElementById("difficulty"); d.value = "campaign"; d.dispatchEvent(new Event("change"));
    window.confirm = () => true; document.getElementById("start-btn").click();
  });
  await page.waitForFunction(() => window.__state?.mode === "play" && window.__state.difficulty === "campaign");
  await page.waitForTimeout(400);
}

async function cross(page, region) {
  await page.evaluate(id => { pt.calm(); pt.beside(pt.s().world.objects.find(o => o.id === id)); }, "exit-" + region);
  await use(page, "exit-" + region);
  const button = await page.$('[data-action^="cross-"]:not([disabled])');
  if (button) { await button.click(); await page.waitForFunction(r => window.__state?.world.region === r, region, {timeout: 5000}).catch(() => {}); }
  await page.waitForTimeout(400);
  return page.evaluate(() => ({region: pt.s().world.region, dialog: pt.dialog()}));
}

async function framesPerSecond(page, seconds = 3) {
  return page.evaluate(seconds => new Promise(done => {
    let frames = 0; const start = performance.now();
    const count = () => { frames++; if (performance.now() - start < seconds * 1000) requestAnimationFrame(count); else done(frames / seconds); };
    requestAnimationFrame(count);
  }), seconds);
}

const scenarios = {
  async "afterlife-link"(page) { // the ?afterlife= test link opens a death game without touching the save
    const before = await page.evaluate(() => localStorage.getItem("last-shelter-control-save-v1") ?? "");
    await page.goto(origin + "index.html?afterlife=brains");
    await page.waitForFunction(() => typeof Sim !== "undefined");
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => ({on: document.body.classList.contains("in-afterlife"), text: document.getElementById("afterlife-objective").textContent}));
    await page.screenshot({path: path.join(out, "afterlife-link.png")});
    // Standing still, the corpse must still move (head, arms, legs): two frames of the player area differ.
    // Record the atlas slices drawn: each figure is drawn in bands (head, arms, legs) whose source/offsets change over time.
    const grab = () => page.evaluate(() => new Promise(done => {
      const draw = CanvasRenderingContext2D.prototype.drawImage, calls = [];
      CanvasRenderingContext2D.prototype.drawImage = function (img, ...rest) {
        if (rest.length === 8 && /assets\/characters\/.*_game\.png/.test(img.src ?? img.dataset?.atlas ?? "")) calls.push([(img.src ?? img.dataset.atlas).split("/").pop(), this.globalAlpha < 1 ? "rim" : "", ...rest.map(Math.round)].join());
        return draw.call(this, img, ...rest);
      };
      requestAnimationFrame(() => requestAnimationFrame(() => { CanvasRenderingContext2D.prototype.drawImage = draw; done(calls); }));
    }));
    const first = await grab(); await page.waitForTimeout(700); const second = await grab();
    const moving = first.length >= 3 && second.length >= 3 && first.join("|") !== second.join("|");
    const outlined = first.some(call => call.split(",")[1] === "rim");   // your own body is drawn with a pale rim
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => ({title: !document.getElementById("hero").hidden, out: !document.body.classList.contains("in-afterlife"),
      save: localStorage.getItem("last-shelter-control-save-v1") ?? ""}));
    return {pass: r.on && /Bite/.test(r.text) && moving && outlined && after.title && after.out && after.save === before,
      notes: "death game open: " + r.on + " (" + r.text + "), idle body animates: " + moving + ", player outlined: " + outlined + ", Escape back to title: " + after.title + ", save untouched: " + (after.save === before)};
  },
  async "car-pedals"(page) { // touch driving: Gas and Brake pedals instead of Attack and Use, Exit on Shove
    const phone = await page.context().browser().newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, deviceScaleFactor: 2});
    page = await phone.newPage();
    await page.route(origin + "**", route => {
      const file = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname));
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
      route.fulfill({status: 200, contentType: types[path.extname(file)] ?? "application/octet-stream", body: fs.readFileSync(file)});
    });
    await page.goto(origin + "index.html");
    await page.waitForFunction(() => typeof Sim !== "undefined" && document.getElementById("start-btn"));
    await page.evaluate(() => { const tick = Sim.tick; Sim.tick = (s, ...rest) => { window.__state = s; return tick(s, ...rest); }; });
    await startCampaign(page);
    await page.evaluate(() => { pt.calm(); const s = pt.s(), car = s.world.objects.find(o => o.kind === "car" && o.hp > 0);
      Object.assign(s.player, {x: car.x, y: car.y, path: []}); car.fuel = 80; Sim.enterVehicle(s, car); });
    await page.waitForTimeout(400);
    const labels = await page.evaluate(() => ["touch-attack-label", "touch-use-label", "touch-shove-label"].map(id => document.getElementById(id).textContent).join("/"));
    const hold = async (id, ms) => {
      const box = await page.locator("#" + id).boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
      await page.evaluate(([id, x, y]) => document.getElementById(id).dispatchEvent(new PointerEvent("pointerdown", {pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, bubbles: true})), [id, x, y]);
      await page.waitForTimeout(ms);
      await page.evaluate(([id, x, y]) => document.getElementById(id).dispatchEvent(new PointerEvent("pointerup", {pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, bubbles: true})), [id, x, y]);
    };
    const at = () => page.evaluate(() => ({x: pt.s().player.x, y: pt.s().player.y, speed: pt.s().player.driveSpeed, car: Boolean(pt.s().player.vehicle)}));
    const a = await at();
    await page.waitForTimeout(600);
    const idle = await at();
    await hold("touch-attack", 900);
    const b = await at();
    await hold("touch-use", 500);
    const c = await at();
    await phone.close();
    const moved = Math.hypot(b.x - a.x, b.y - a.y), parked = Math.hypot(idle.x - a.x, idle.y - a.y);
    return {pass: labels === "Gas/Brake/Exit" && parked < .01 && moved > .4 && c.speed < .5 && c.car,
      notes: "touch buttons in the car: " + labels + ", idle drift " + parked.toFixed(2) + ", Gas moved " + moved.toFixed(2) + " tiles, speed after Brake " + c.speed.toFixed(2)};
  },
  async "touch-pc-keyboard"(page) { // touchscreen PC: touch buttons show, but WASD still drives and the Run button works with WASD
    const pc = await page.context().browser().newContext({viewport: {width: 1280, height: 800}, hasTouch: true});
    page = await pc.newPage();
    await page.route(origin + "**", route => {
      const file = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname));
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
      route.fulfill({status: 200, contentType: types[path.extname(file)] ?? "application/octet-stream", body: fs.readFileSync(file)});
    });
    await page.goto(origin + "index.html");
    await page.waitForFunction(() => typeof Sim !== "undefined" && document.getElementById("start-btn"));
    await page.evaluate(() => { const tick = Sim.tick; Sim.tick = (s, ...rest) => { window.__state = s; return tick(s, ...rest); }; });
    await startCampaign(page);
    await page.evaluate(() => pt.calm());
    const hold = async (key, ms) => {
      const a = await page.evaluate(() => ({x: pt.s().player.x, y: pt.s().player.y}));
      await page.keyboard.down(key); await page.waitForTimeout(ms);
      const running = await page.evaluate(() => pt.s().running);
      await page.keyboard.up(key);
      const b = await page.evaluate(() => ({x: pt.s().player.x, y: pt.s().player.y}));
      return {moved: Math.hypot(b.x - a.x, b.y - a.y), running};
    };
    const touch = await page.locator("#touch-run").isVisible();
    await page.click("#touch-run");
    const run = await hold("d", 700);
    await page.click("#touch-run");
    await page.evaluate(() => { pt.calm(); const s = pt.s(), car = s.world.objects.find(o => o.kind === "car" && o.hp > 0);
      Object.assign(s.player, {x: car.x, y: car.y, path: []}); car.fuel = 80; Sim.enterVehicle(s, car); });
    await page.waitForTimeout(300);
    const drive = await hold("w", 1200);
    await pc.close();
    return {pass: touch && Boolean(run.running) && drive.moved > 1,
      notes: "touch buttons shown: " + touch + ", Run button + D running: " + Boolean(run.running) + ", W in the car moved " + drive.moved.toFixed(2) + " tiles"};
  },
  async "afterlife-small-screens"(page) { // panel and touch controls never cover your body: small, landscape and rotated phones
    const rows = [];
    const probe = async label => {
      const r = await page.evaluate(() => new Promise(done => {
        const draw = CanvasRenderingContext2D.prototype.drawImage, ys = [];
        CanvasRenderingContext2D.prototype.drawImage = function (img, ...rest) {
          if (rest.length === 8 && this.globalAlpha < 1) ys.push(rest[5]);   // the player's rim rows: destination y, canvas CSS pixels
          return draw.call(this, img, ...rest);
        };
        requestAnimationFrame(() => requestAnimationFrame(() => {
          CanvasRenderingContext2D.prototype.drawImage = draw;
          const box = document.querySelector("canvas").getBoundingClientRect(), mid = box.left + box.width / 2;
          let controls = Infinity;
          for (const id of ["move-stick", "touch-attack", "touch-use", "touch-shove"]) {
            const el = document.getElementById(id);
            if (!el || el.hidden || !el.offsetParent) continue;
            const c = el.getBoundingClientRect();
            if (c.left < mid + 30 && c.right > mid - 30) controls = Math.min(controls, c.top - box.top);
          }
          done({head: ys.length ? Math.min(...ys) : null, feet: ys.length ? Math.max(...ys) : null, controls,
            panel: document.getElementById("afterlife-tools").getBoundingClientRect().bottom - box.top});
        }));
      }));
      rows.push({label, ...r, ok: r.head !== null && r.head >= r.panel && r.feet < r.controls});
    };
    // A touch phone shows the stick and the Bite/Grab/Groan buttons: open the link in a touch context.
    const phone = await page.context().browser().newContext({viewport: {width: 375, height: 667}, hasTouch: true, isMobile: true, deviceScaleFactor: 2});
    page = await phone.newPage();
    await page.route(origin + "**", route => {
      const file = path.join(root, decodeURIComponent(new URL(route.request().url()).pathname));
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return route.fulfill({status: 404, body: ""});
      route.fulfill({status: 200, contentType: types[path.extname(file)] ?? "application/octet-stream", body: fs.readFileSync(file)});
    });
    for (const [w, h] of [[320, 568], [844, 390], [390, 844]]) {
      await page.setViewportSize({width: w, height: h});
      await page.goto(origin + "index.html?afterlife=trapped");
      await page.waitForFunction(() => typeof Sim !== "undefined");
      await page.waitForTimeout(1800);
      await probe(w + "x" + h);
      await page.setViewportSize({width: h, height: w});   // turn the phone
      await page.waitForTimeout(700);
      await probe(w + "x" + h + " turned");
    }
    await phone.close();
    return {pass: rows.every(r => r.ok), notes: rows.map(r => r.label + ": head " + Math.round(r.head) + " / panel " + Math.round(r.panel) +
      (r.controls < Infinity ? " / controls " + Math.round(r.controls) : "") + (r.ok ? " ok" : " COVERED")).join(", ")};
  },
  async boot(page) {
    const title = await page.evaluate(() => document.title);
    return {pass: /Last CloneZ/i.test(title), notes: "Title: " + title};
  },
  async "campaign-start"(page) {
    await startCampaign(page);
    const r = await page.evaluate(() => ({clock: pt.s().rules.clock, day: Math.floor(pt.s().minutes / 1440) + 1, rumour: /preppers hid clues/.test(pt.text()),
      goals: /Find the three torn pages/.test(pt.text()) && /Take the golden idol/.test(pt.text()) && !/Find Eva/.test(pt.text())}));
    return {pass: r.clock === 1.6 && r.day === 1 && r.rumour && r.goals,
      notes: "clock " + r.clock + ", day " + r.day + ", radio rumour on screen: " + r.rumour + ", campaign goals on screen: " + r.goals, shot: true};
  },
  async "use-notes"(page) {
    await startCampaign(page);
    const id = await page.evaluate(() => { pt.calm(); const pages = pt.s().world.objects.filter(o => o.action === "campaign-page");
      const page = pages.find(o => pt.beside(o, n => n.action === "door" || n.action === "loot")) ?? pages.find(o => pt.beside(o)); return page?.id; });
    await use(page, id);
    const r = await page.evaluate(id => ({read: pt.s().world.objects.find(o => o.id === id).read, last: pt.s().messages.at(-1)?.text}), id);
    return {pass: r.read, notes: "Use next to a door or container read the page: " + r.read + " (" + r.last + ")"};
  },
  async "calendar-cinema-day-1"(page) {
    await startCampaign(page);
    const r = await cross(page, "cinema");
    return {pass: r.region === "coldvale" && /opens on day 2/.test(r.dialog), notes: "Cross dialog on day 1: " + r.dialog.replace(/\s+/g, " ").slice(0, 120)};
  },
  async "cinema-trap"(page) {
    await startCampaign(page);
    await page.evaluate(() => Sim.testJump(pt.s(), 2, {}, {anyMode: true}));
    const reached = await cross(page, "cinema");
    if (reached.region !== "cinema") return {pass: false, notes: "Could not cross to the cinema: " + reached.dialog.slice(0, 120)};
    const winner = await page.evaluate(() => pt.s().world.enemies.some(z => z.id === "cinema-winner" && z.hp > 0));
    await page.evaluate(() => { pt.calm(); pt.beside(pt.s().world.objects.find(o => o.id === "cinema-note")); });
    await use(page, "cinema-note");
    const note = await page.evaluate(() => pt.s().world.objects.find(o => o.id === "cinema-note").read);
    await page.evaluate(() => { pt.calm(); pt.beside(pt.s().world.objects.find(o => o.id === "cinema-statue")); });
    await use(page, "cinema-statue");
    const r = await page.evaluate(() => ({taken: !pt.s().world.objects.find(o => o.id === "cinema-statue").active,
      horde: pt.s().world.enemies.filter(z => z.origin === "cinema-horde").length, sealed: pt.s().world.objects.filter(o => o.sealed && o.id !== "cinema-wc").length}));
    // The horde leaves the toilets in the back corner one by one: wait (player kept alive) until all 50 are out.
    const started = Date.now();
    const out = await page.evaluate(() => new Promise(done => {
      const t0 = performance.now(), wc = pt.s().world.objects.find(o => o.id === "cinema-wc");
      const step = () => { pt.s().player.hp = 100;
        if (wc.released >= Data.cinemaTrap.horde || performance.now() - t0 > 40000) return done({released: wc.released, nearDoor: pt.s().world.enemies.filter(z => z.origin === "cinema-horde").length});
        requestAnimationFrame(step); };
      step();
    }));
    const seconds = (Date.now() - started) / 1000;
    const fps = await framesPerSecond(page);
    return {pass: winner && note && r.taken && r.horde >= 1 && r.horde < 50 && out.released === 50 && r.sealed === 2,
      notes: "winner walking: " + winner + ", notice read with Use: " + note + ", idol taken: " + r.taken + ", out of the toilets at once: " + r.horde +
        ", all " + out.released + " out after " + seconds.toFixed(0) + " s, doors sealed: " + r.sealed + ", frame rate with the horde: " + fps.toFixed(0) + " fps", shot: true, fps};
  },
  async "setup-traits"(page) {
    await page.evaluate(helpers);
    await page.evaluate(() => { for (const d of document.querySelectorAll("#advanced-start, #advanced-start details")) d.open = true;
      document.getElementById("role").value = "doctor"; document.getElementById("role").dispatchEvent(new Event("change")); });
    const count = await page.$$eval("#trait-choices input", inputs => inputs.length);
    await page.check('#trait-choices input[value="light-eater"]');
    const unpaid = await page.evaluate(() => document.getElementById("start-btn").disabled);
    await page.check('#trait-choices input[value="needs-more-sleep"]');
    const kit = await page.evaluate(() => document.getElementById("background-kit").textContent);
    await page.locator("#trait-choices").scrollIntoViewIfNeeded();
    await page.screenshot({path: require("path").join(out, "setup-traits.png")});
    await page.evaluate(() => { window.confirm = () => true; document.getElementById("start-btn").click(); });
    await page.waitForFunction(() => window.__state?.mode === "play").catch(() => {});
    const traits = await page.evaluate(() => pt.s()?.player.traits.join(",") ?? "");
    return {pass: count === 30 && unpaid && traits === "light-eater,needs-more-sleep" && /Lv\. 3/.test(kit),
      notes: count + " traits, start blocked while unpaid: " + unpaid + ", doctor kit: " + kit + ", started with: " + traits};
  },
  async "recommended-traits"(page) {
    await page.evaluate(helpers);
    await page.evaluate(() => { window.confirm = () => true; for (const d of document.querySelectorAll("#advanced-start, #advanced-start details")) d.open = true;
      const pick = id => { const i = document.querySelector('#trait-choices input[value="' + id + '"]'); i.checked = true; i.dispatchEvent(new Event("change", {bubbles: true})); };
      pick("light-eater"); document.getElementById("recommended-btn").click(); document.querySelector('[data-level="normal"]')?.click(); });
    await page.waitForTimeout(600);
    const blocked = await page.evaluate(() => !window.__state || window.__state.mode !== "play");
    await page.evaluate(() => { const i = document.querySelector('#trait-choices input[value="needs-more-sleep"]'); i.checked = true;
      i.dispatchEvent(new Event("change", {bubbles: true})); document.getElementById("recommended-btn").click(); document.querySelector('[data-level="normal"]')?.click(); });
    await page.waitForFunction(() => window.__state?.mode === "play").catch(() => {});
    const effects = await page.evaluate(() => JSON.stringify(window.__state?.traitEffects ?? {}));
    return {pass: blocked && /"hunger":0\.8/.test(effects) && /"fatigue":1\.25/.test(effects),
      notes: "unpaid traits block Recommended start: " + blocked + ", trait effects after start: " + effects};
  },
  async "sound-volumes"(page) {
    await startCampaign(page);
    await page.click("#pause-btn"); // Pause > Settings holds the Atmosphere options
    await page.click('[data-action="settings"]');
    await page.click('[data-action="atmosphere-options"]');
    await page.waitForSelector('input[name="vol-music"]', {timeout: 5000});
    const labels = await page.$$eval('#atmosphere-form input[type="range"]', inputs => inputs.map(i => i.name).join(","));
    await page.fill('input[name="vol-music"]', "0"); await page.fill('input[name="vol-effects"]', "60");
    await page.click('#atmosphere-form button[type="submit"]');
    await page.reload(); await page.waitForFunction(() => typeof Sim !== "undefined");
    const kept = await page.evaluate(() => localStorage.getItem("clonez-sound-volumes"));
    return {pass: labels === "vol-music,vol-effects,vol-infected" && /"music":0/.test(kept) && /"effects":0\.6/.test(kept),
      notes: "sliders: " + labels + ", saved after reload: " + kept};
  },
  async menu(page) { // game-ui-ux: few choices up front, primary action focused, one click to the story
    await page.evaluate(helpers);
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      const visible = e => e.checkVisibility ? e.checkVisibility({visibilityProperty: true}) : e.getBoundingClientRect().width > 0;
      const hero = document.getElementById("story-btn").parentElement; // the start panel only
      return {controls: [...hero.querySelectorAll("button, select, input, summary")].filter(visible).length,
        focused: document.activeElement?.id, first: [...hero.querySelectorAll(".start-button")].filter(visible).map(b => b.textContent.trim()).join(" | "),
        oneLead: getComputedStyle(document.getElementById("story-btn")).backgroundColor !== getComputedStyle(document.getElementById("recommended-btn")).backgroundColor};
    });
    await page.screenshot({path: require("path").join(out, "menu.png")});
    await page.evaluate(() => { window.confirm = () => true; });
    await page.click("#story-btn");
    await page.click('[data-level="normal"]').catch(() => {});
    await page.waitForFunction(() => window.__state?.mode === "play").catch(() => {});
    const mode = await page.evaluate(() => window.__state?.difficulty);
    return {pass: r.controls <= 9 && r.focused === "story-btn" && /^Story campaign/.test(r.first) && r.oneLead && mode === "campaign",
      notes: r.controls + " controls visible on the title screen, focus on: " + r.focused + ", start buttons: " + r.first + ", Survival steps back: " + r.oneLead + ", Story campaign starts: " + mode};
  },
  async "new-run-with-save"(page) { // with a saved game, New game works without browser confirm() (embedded pages refuse it)
    await page.evaluate(helpers);
    await page.click("#story-btn");
    await page.click('[data-level="normal"]');
    await page.waitForFunction(() => window.__state?.mode === "play");
    await page.waitForFunction(() => /SAVED/.test(document.body.innerText)).catch(() => {});
    await page.reload(); await page.waitForFunction(() => typeof Sim !== "undefined" && !document.getElementById("continue-btn").hidden);
    await page.evaluate(() => { const tick = Sim.tick; Sim.tick = (s, ...rest) => { window.__state = s; return tick(s, ...rest); }; window.__state = null;
      window.confirm = () => false; });   // what an embedded page does
    const seed = () => page.evaluate(() => window.__state?.seed ?? null);
    await page.click("#new-run-btn");                        // with a save the choices open from Start a new run
    await page.click("#recommended-btn"); await page.waitForTimeout(400);
    const once = await page.evaluate(() => ({started: window.__state?.mode === "play", warn: document.getElementById("new-game-label").textContent}));
    await page.click("#recommended-btn");
    await page.click('[data-level="normal"]');
    const twice = await page.waitForFunction(() => window.__state?.mode === "play", null, {timeout: 5000}).then(() => true, () => false);
    return {pass: !once.started && /Tap again/.test(once.warn) && twice,
      notes: "one tap started a game: " + once.started + " (" + once.warn + "), second tap started: " + twice};
  },
  async "menu-continue"(page) { // with a saved game: Continue is primary and the new-game buttons sit apart (game-ui-ux)
    await page.evaluate(helpers);
    await page.evaluate(() => { window.confirm = () => true; });
    await page.click("#story-btn");
    await page.click('[data-level="normal"]');
    await page.waitForFunction(() => window.__state?.mode === "play");
    await page.waitForFunction(() => /SAVED/.test(document.body.innerText)).catch(() => {});
    await page.reload(); await page.waitForFunction(() => typeof Sim !== "undefined" && !document.getElementById("continue-btn").hidden);
    await page.waitForTimeout(300);
    const closed = await page.evaluate(() => ({newRun: document.getElementById("new-run-btn").checkVisibility(), story: document.getElementById("story-btn").checkVisibility(), focus: document.activeElement?.id}));
    await page.click("#new-run-btn"); await page.waitForTimeout(200);
    const r = await page.evaluate(() => {
      const box = id => document.getElementById(id).getBoundingClientRect(), style = id => getComputedStyle(document.getElementById(id)).backgroundColor;
      const buttons = ["continue-btn", "story-btn", "recommended-btn"].map(box);
      const gaps = buttons.slice(1).map((b, i) => Math.round(b.top - buttons[i].bottom));
      return {gaps, heights: buttons.map(b => Math.round(b.height)), focus: document.activeElement?.id,
        label: document.getElementById("new-game-label").checkVisibility(), differ: style("continue-btn") !== style("story-btn"),
        folded: !document.getElementById("advanced-start").open};
    });
    await page.screenshot({path: require("path").join(out, "menu-continue.png")});
    await page.setViewportSize({width: 390, height: 844}); await page.waitForTimeout(300); // phone portrait
    const phone = await page.evaluate(() => { const b = id => document.getElementById(id).getBoundingClientRect();
      return {gap: Math.round(b("story-btn").top - b("continue-btn").bottom), height: Math.round(b("story-btn").height), fits: b("recommended-btn").right <= innerWidth}; });
    await page.screenshot({path: require("path").join(out, "menu-continue-phone.png")});
    r.gaps.push(phone.gap); r.heights.push(phone.height); r.differ = r.differ && phone.fits;
    return {pass: closed.newRun && !closed.story && r.gaps.every(g => g >= 12) && r.heights.every(h => h >= 44) && closed.focus === "continue-btn" && r.focus === "story-btn" && r.label && r.differ && r.folded,
      notes: "title shows Continue + Start a new run only: " + (closed.newRun && !closed.story) + ", gaps between buttons " + r.gaps.join("/") + " px, heights " + r.heights.join("/") + " px, focus: " + r.focus +
        ", 'Start a new game' label: " + r.label + ", Continue stands out: " + r.differ + ", options folded: " + r.folded};
  },
  async "cindergrotto-plate"(page) {
    await startCampaign(page);
    await page.evaluate(() => Sim.testJump(pt.s(), 12, {flashlight:1, battery:3}, {anyMode: true}));
    await page.evaluate(() => { const s = pt.s(), l = s.player.bag.find(i => i.id === "flashlight"); s.player.lightUid = l.uid; l.charge = 100; });
    const hops = [await cross(page, "ridge"), await cross(page, "cavern")];
    if (hops[1].region !== "cavern") return {pass: false, notes: "Route to the grotto failed: " + hops.map(h => h.region).join(" > ") + " " + hops[1].dialog.slice(0, 100)};
    await page.evaluate(() => { pt.calm(); pt.beside(pt.s().world.objects.find(o => o.id === "grotto-plate")); });
    await use(page, "grotto-plate");
    const read = await page.evaluate(() => pt.s().campaign.grotto);
    const shot = await page.evaluate(() => pt.s().messages.at(-1)?.text ?? "");
    const back = await cross(page, "ridge");
    const done = await page.evaluate(() => pt.s().campaign.completed.includes("cindergrotto.battery"));
    return {pass: read === "reached" && back.region === "ridge" && done, notes: "plate: " + read + " (" + shot.slice(0, 70) + "), back on Pine Ridge: " + back.region + ", challenge done: " + done};
  },
  async "westfields-ledger"(page) {
    await startCampaign(page);
    await page.evaluate(() => Sim.testJump(pt.s(), 10, {}, {anyMode: true}));
    const r = await cross(page, "fields");
    if (r.region !== "fields") return {pass: false, notes: "Could not cross to Westfields: " + r.dialog.slice(0, 120)};
    await page.evaluate(() => { pt.calm(); pt.s().world.enemies = []; pt.beside(pt.s().world.objects.find(o => o.id === "westfields-ledger")); });
    await use(page, "westfields-ledger");
    const done = await page.evaluate(() => pt.s().campaign.completed.includes("westfields.stealth"));
    return {pass: done, notes: "ledger read with Use, challenge done: " + done, shot: true};
  },
  async "fathill-violin-tide"(page) {
    await startCampaign(page);
    await page.evaluate(() => { Sim.testJump(pt.s(), 8, {}, {anyMode: true}); pt.s().minutes = 7 * 1440 + 10 * 60;
      pt.s().campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death", "ironworks.barricade"); });
    const r = await cross(page, "coast");
    if (r.region !== "coast") return {pass: false, notes: "Could not cross to the coast: " + r.dialog.slice(0, 120)};
    const call = await page.evaluate(() => {
      const s = pt.s(), woman = s.world.enemies.find(z => z.kind === "pierwoman");
      s.world.enemies = s.world.enemies.filter(z => z.stats.boss);
      for (let rr = 4; rr < 10; rr++) for (let a = 0; a < 6.28; a += .3) { const p = {x: woman.x + Math.cos(a) * rr, y: woman.y + Math.sin(a) * rr};
        if (World.clear(s.world, p.x, p.y, .3) && Sim.lineOfSight(s, woman, p)) { Object.assign(s.player, p, {path: []}); a = 9; rr = 99; } }
      s.violinCall = 0; return {david: s.world.enemies.some(z => z.kind === "david")};
    });
    await page.waitForTimeout(500);
    const called = await page.evaluate(() => pt.s().world.enemies.filter(z => z.origin === "violin").length);
    const tip = await page.evaluate(() => Sim.campaignTip(pt.s()));
    await page.evaluate(() => { pt.s().world.enemies = pt.s().world.enemies.filter(z => z.stats.boss); pt.s().player.hp = 100; pt.s().minutes = 7 * 1440 + 17 * 60; });
    await page.waitForTimeout(300);
    const warn = await page.evaluate(() => /18:00/.test(Sim.campaignTip(pt.s())));
    await page.evaluate(() => { pt.s().minutes = 7 * 1440 + 18 * 60 + 2; });
    await page.waitForTimeout(400);
    const swept = await page.evaluate(() => ({day: pt.s().campaign.tide.day, msg: pt.s().messages.slice(-3).map(m => m.text).join(" ")}));
    return {pass: call.david && called > 0 && /violin/.test(tip) && warn && swept.day === 8 && /tide/i.test(swept.msg),
      notes: "David present: " + call.david + ", violin called " + called + " infected, tip: " + tip.slice(0, 70) + ", 16:00+ tide tip: " + warn + ", swept at 18:00: " + (swept.day === 8), shot: true};
  },
  async "amigo1-chat"(page) {
    await startCampaign(page);
    await page.evaluate(() => { Sim.testJump(pt.s(), 15, {foundrymaul:1}, {anyMode: true});
      pt.s().campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death", "ironworks.barricade", "fathill.bosses", "westfields.stealth", "cindergrotto.battery"); });
    const hops = [await cross(page, "fields"), await cross(page, "reservoir")];
    if (hops[1].region !== "reservoir") return {pass: false, notes: "Route to the reservoir failed: " + hops.map(h => h.region).join(" > ") + " " + hops[1].dialog.slice(0, 120)};
    const fight = await page.evaluate(() => {
      const s = pt.s(), vic = s.world.enemies.find(z => z.kind === "vic"), maul = s.player.bag.findIndex(i => i.id === "foundrymaul");
      s.world.enemies = s.world.enemies.filter(z => z.kind === "vic"); Sim.use(s, maul);
      for (let i = 0; i < 30 && !vic.guard; i++) { s.player.cooldown = 0; s.player.stamina = 100; s.player.hp = 100; pt.nextTo(vic); Sim.attack(s, vic); }
      return {guard: vic.guard, hp: vic.hp};
    });
    await page.evaluate(() => { pt.calm(); pt.s().world.enemies = pt.s().world.enemies.filter(z => z.kind === "vic"); pt.beside(pt.s().world.objects.find(o => o.id === "ai-terminal")); });
    await use(page, "ai-terminal");
    const opened = await page.$("#ai-input");
    if (!opened) return {pass: false, notes: "helmet locked: " + fight.guard + " at " + fight.hp + " hp, but the chat did not open. Dialog: " + (await page.evaluate(() => pt.dialog())).slice(0, 100)};
    for (const prompt of ["Help me find the fortress coordinates.", "Who is in good health?", "Who are you replacing?", "Pip is on your list. Check the screen."]) {
      await page.fill("#ai-input", prompt); await page.press("#ai-input", "Enter"); await page.waitForTimeout(150);
    }
    await page.screenshot({path: path.join(out, "amigo1-chat-before.png")});
    await page.fill("#ai-input", "Stand down. You are out of tokens anyway."); await page.press("#ai-input", "Enter"); await page.waitForTimeout(300);
    const r = await page.evaluate(() => ({done: pt.s().campaign.completed.includes("amigo1.lockdown-chat"), map: Sim.quantity(pt.s().player.bag, "fortressmap"),
      log: pt.s().campaign.chat.log.length, dialog: pt.dialog()}));
    return {pass: fight.guard && fight.hp === 75 && r.done && r.map === 1, notes: "helmet locked at " + fight.hp + " hp: " + fight.guard + ", chat lines " + r.log +
      ", won with the token joke: " + r.done + ", fortress map: " + r.map, shot: true};
  },
  async "viragem-diary"(page) {
    await startCampaign(page);
    await page.evaluate(() => Sim.testJump(pt.s(), 15, {foundrymaul:1}, {anyMode: true}));
    const hops = [await cross(page, "fields"), await cross(page, "reservoir")];
    if (hops[1].region !== "reservoir") return {pass: false, notes: "Route failed: " + hops[1].dialog.slice(0, 100)};
    const locked = await page.evaluate(() => { const s = pt.s(), b = s.world.buildings.find(x => x.name === "Keeper's cottage"); return s.world.objects.find(o => o.id === b.door.id)?.locked; });
    const key = await page.evaluate(() => pt.s().world.objects.some(o => o.name === "Maintenance locker" && o.loot.some(i => i.id === "housekey")));
    await page.evaluate(() => { pt.calm(); pt.s().world.enemies = []; pt.beside(pt.s().world.objects.find(o => o.id === "vic-diary")); });
    await use(page, "vic-diary");
    const done = await page.evaluate(() => pt.s().campaign.completed.includes("viragem.zero"));
    return {pass: locked && key && done, notes: "cottage locked: " + locked + ", key in the pump house locker: " + key + ", diary read with Use: " + done};
  },
  async "fortress-pip-epilogue"(page) {
    await startCampaign(page);
    await page.evaluate(() => { const s = pt.s(); Sim.testJump(s, 25, {harpoon:1, torch:1}, {anyMode: true}); s.campaign.clues = 4;
      s.campaign.completed.push("coldvale.houses", "cinema.statue", "pineridge.two-nights", "eva.death", "ironworks.barricade", "fathill.bosses", "westfields.stealth", "cindergrotto.battery", "amigo1.lockdown-chat", "viragem.zero"); });
    await cross(page, "ridge");
    const refused = await cross(page, "fortress");
    await page.evaluate(() => { pt.s().campaign.clues = 5; document.querySelector("dialog[open]")?.close(); });
    const inside = await cross(page, "fortress");
    if (inside.region !== "fortress") return {pass: false, notes: "Could not enter the fortress with 5 clues: " + inside.dialog.slice(0, 120)};
    await page.screenshot({path: path.join(out, "fortress-arrival.png")});
    const mapName = await page.evaluate(() => document.getElementById("map-card-name")?.textContent);
    if (mapName !== "THE FORTRESS") return {pass: false, notes: "Minimap title in the fortress: " + mapName};
    const fight = await page.evaluate(() => {
      const s = pt.s(), pip = s.world.enemies.find(z => z.kind === "pip"), use = id => Sim.use(s, s.player.bag.findIndex(i => i.id === id));
      s.world.enemies = s.world.enemies.filter(z => z.kind === "pip");
      use("torch");
      for (let i = 0; i < 40 && pip.guard; i++) { s.player.cooldown = 0; s.player.stamina = 100; s.player.hp = 100; pt.nextTo(pip); Sim.attack(s, pip); }
      const coat = !pip.guard;
      for (let i = 0; i < 60 && pip.hp >= 100; i++) { s.player.cooldown = 0; s.player.stamina = 100; s.player.hp = 100; pt.nextTo(pip); Sim.attack(s, pip); }
      use("harpoon"); s.player.cooldown = 0; s.player.stamina = 100; pt.nextTo(pip); Sim.attack(s, pip);
      return {coat, hp: pip.hp};
    });
    await page.waitForTimeout(600);
    const r = await page.evaluate(() => ({done: pt.s().campaign.completed.includes("fortress.last-boss"), dialog: pt.dialog(), seen: pt.s().campaign.epilogue}));
    await page.screenshot({path: path.join(out, "fortress-epilogue.png")});
    return {pass: refused.region === "ridge" && /coordinates/i.test(refused.dialog) && fight.coat && fight.hp <= 0 && r.done && /preppers/.test(r.dialog) && r.seen === "seen",
      notes: "4 clues refused: " + (refused.region === "ridge") + ", coat off: " + fight.coat + ", Pip hp after harpoon: " + Math.round(fight.hp) +
        ", challenge done: " + r.done + ", epilogue shown: " + /preppers/.test(r.dialog)};
  },
  async "molotov-fire"(page) {
    await startCampaign(page);
    const r = await page.evaluate(() => {
      const s = pt.s(); pt.calm(); s.world.enemies = [];
      for (const [id, n] of [["emptybottle",1],["cloth",2],["fuel",1],["wood",1]]) s.player.bag.push({id, qty:n, condition:100, born:0});
      const made = Sim.craft(s, "molotov") && Sim.craft(s, "torch");
      s.player.headingX = 1; s.player.headingY = 0;
      const thrown = Sim.use(s, s.player.bag.findIndex(i => i.id === "molotov"));
      return {made, thrown, fires: s.fires.length};
    });
    await page.evaluate(() => document.querySelector("dialog[open]")?.close());
    await page.waitForTimeout(500);
    await page.screenshot({path: path.join(out, "molotov-fire.png")});
    return {pass: r.made && r.thrown && r.fires === 1, notes: "crafted torch and Molotov: " + r.made + ", thrown: " + r.thrown + ", flames on the ground: " + r.fires};
  },
  async "optional-cache"(page) {
    await startCampaign(page);
    const before = await page.evaluate(() => pt.s().world.objects.find(o => o.id === "opt-clinic")?.active);
    await page.evaluate(() => Sim.testJump(pt.s(), 9, {}, {anyMode: true}));
    await page.waitForTimeout(300);
    await page.evaluate(() => { pt.calm(); pt.s().world.enemies = []; pt.beside(pt.s().world.objects.find(o => o.id === "opt-clinic")); });
    const tip = await page.evaluate(() => Sim.campaignTip(pt.s()));
    await use(page, "opt-clinic");
    const take = await page.$('[data-action="loot-all"]:not([disabled])');
    if (take) { await take.click(); await page.waitForTimeout(250); }
    const r = await page.evaluate(() => ({active: pt.s().world.objects.find(o => o.id === "opt-clinic").active, claimed: pt.s().campaign.opt.includes("opt.clinic"),
      dialog: pt.dialog().replace(/\s+/g, " ").slice(0, 120)}));
    return {pass: before === false && r.active && r.claimed, notes: "hidden on day 1: " + (before === false) + ", open on day 9: " + r.active + ", emptied with the real buttons: " + r.claimed +
      " (dialog: " + r.dialog + "), tip: " + tip.slice(0, 80), shot: true};
  },
  async "seat-rest"(page) {
    await startCampaign(page);
    const id = await page.evaluate(() => { pt.calm(); pt.s().world.enemies = []; pt.s().player.fatigue = 50;
      const seats = pt.s().world.objects.filter(o => ["sofa", "armchair", "chair"].includes(o.kind) && o.active);
      return (seats.find(o => pt.beside(o) && Sim.nearby(pt.s()).every(n => n === o || n.action === "dismantle" || n.action === "door")) ?? seats.find(o => pt.beside(o)))?.id; });
    if (!id) return {pass: false, notes: "No reachable seat"};
    await use(page, id);
    const sit = await page.$('[data-action^="seatrest-"]');
    if (sit) { await sit.click(); await page.waitForTimeout(1500); }
    const r = await page.evaluate(() => ({resting: pt.s().player.resting, fatigue: pt.s().player.fatigue, last: pt.s().messages.at(-1)?.text ?? "", tip: Sim.campaignTip(pt.s())}));
    return {pass: Boolean(sit) && r.resting && r.fatigue < 50, notes: "Sit and rest button: " + Boolean(sit) + ", resting: " + r.resting + ", fatigue 50 > " + r.fatigue.toFixed(1) + " (" + r.last.slice(0, 60) + ")", shot: true};
  },
  async "camp-tent"(page) {
    await startCampaign(page);
    const r = await page.evaluate(() => {
      const s = pt.s(); pt.calm(); s.world.enemies = [];
      for (const [id, n] of [["wood",2],["cloth",8],["tape",3]]) s.player.bag.push({id, qty:n, condition:100, born:0});
      let out = null;
      for (let r = 2; r < 20 && !out; r++) for (let a = 0; a < 24 && !out; a++) { const x = Math.floor(s.player.x + Math.cos(a * Math.PI / 12) * r) + .5, y = Math.floor(s.player.y + Math.sin(a * Math.PI / 12) * r) + .5;
        const ok = d => { const t = World.tileAt(s.world, x + d, y); return t && !t.building && !t.solid; };
        if (ok(0) && ok(2) && World.clear(s.world, x, y, .3) && World.clear(s.world, x + 2, y, .3)) out = {x, y}; }
      Object.assign(s.player, out, {path: []});
      const sewn = Sim.craft(s, "sleepingbag");
      Sim.craft(s, "tent");
      let built = false;
      for (let dy = -3; dy <= 3 && !built; dy++) for (let dx = -3; dx <= 3 && !built; dx++) if (Math.hypot(dx, dy) >= 1.2) built = Sim.place(s, s.player.x + dx, s.player.y + dy);
      return {sewn, built, tent: s.world.objects.some(o => o.kind === "tent" && o.action === "bed")};
    });
    await page.evaluate(() => document.querySelector("dialog[open]")?.close());
    await page.waitForTimeout(400);
    await page.screenshot({path: path.join(out, "camp-tent.png")});
    return {pass: r.sewn && r.built && r.tent, notes: "sleeping bag sewn: " + r.sewn + ", camp tent built outdoors: " + r.built};
  },
  async "pace-buttons"(page) { // PC: Sneak and Run are both buttons in the action row; Run toggles running with WASD
    await startCampaign(page);
    await page.evaluate(() => { pt.calm(); pt.s().world.enemies = []; });
    const visible = await page.evaluate(() => ["sneak-btn", "run-btn"].every(id => { const b = document.getElementById(id); return b.offsetParent && !b.disabled; }));
    await page.click("#run-btn");
    await page.keyboard.down("d"); await page.waitForTimeout(500);
    const running = await page.evaluate(() => pt.s().running);
    await page.keyboard.up("d");
    await page.click("#sneak-btn");
    const sneak = await page.evaluate(() => pt.s().quiet && document.getElementById("run-btn").getAttribute("aria-pressed") === "false");
    return {pass: visible && running && sneak, notes: "both buttons shown: " + visible + ", Run + D runs: " + running + ", Sneak turns Run off: " + sneak};
  },
  async "new-run-from-pause"(page) { // Pause > Start a new run saves the run and opens the title at "Start a new game"
    await startCampaign(page);
    await page.evaluate(() => document.querySelector("dialog[open]")?.close());
    await page.click("#pause-btn"); await page.waitForTimeout(300);
    const shown = Boolean(await page.$('[data-action="new-run"]'));
    if (shown) { await page.click('[data-action="new-run"]'); await page.waitForTimeout(500); }
    const r = await page.evaluate(() => ({menu: pt.s().mode === "menu", cont: !document.getElementById("continue-btn").hidden, focus: document.activeElement?.id}));
    return {pass: shown && r.menu && r.cont && r.focus === "story-btn", notes: "button shown: " + shown + ", title: " + r.menu + ", Continue kept: " + r.cont + ", focus: " + r.focus};
  },
  async "watch-clock"(page) { // the HUD shows only the part of the day without a wristwatch, the exact time with one
    await startCampaign(page);
    const read = () => page.evaluate(() => ({timer: document.getElementById("timer").textContent, saved: document.getElementById("save-status").textContent}));
    await page.evaluate(() => { const s = pt.s(); s.player.bag = s.player.bag.filter(i => i.id !== "watch"); s.minutes = Math.floor(s.minutes / 1440) * 1440 + 14 * 60; });
    await page.waitForTimeout(400); const without = await read();
    await page.evaluate(() => pt.s().player.bag.push({id: "watch", qty: 1})); await page.waitForTimeout(400); const withWatch = await read();
    return {pass: without.timer === "Afternoon" && /^14:\d\d · \d+h to dark$/.test(withWatch.timer) && !/\d/.test(without.saved),
      notes: "no watch: " + without.timer + ", watch: " + withWatch.timer + ", save label: " + without.saved};
  },
  async "live-sleep"(page) { // sleeping plays out on screen (time runs fast, survivor in bed) until a key wakes you
    await startCampaign(page);
    const t0 = await page.evaluate(() => { const s = pt.s(); pt.calm(); s.world.enemies = []; s.zoom = 2.5; s.player.fatigue = 85;
      Object.assign(Data.sleepRisk, {open: 0, closed: 0});
      const o = s.world.objects.find(o => o.action === "bed" && o.active && pt.beside(o)); if (!o) return null; s.sleepPending = true; return s.minutes; });
    await page.waitForTimeout(1500);
    const mid = await page.evaluate(() => { const s = pt.s(); return {asleep: Boolean(s.sleepRun) && s.player.sleeping, minutes: s.minutes}; });
    await page.screenshot({path: path.join(out, "live-sleep.png")});
    await page.keyboard.press("w"); await page.waitForTimeout(300);
    const after = await page.evaluate(() => { const s = pt.s(); return {asleep: Boolean(s.sleepRun), text: s.notice?.text ?? ""}; });
    return {pass: t0 !== null && mid.asleep && mid.minutes - t0 >= 90 && !after.asleep && /You get up/.test(after.text),
      notes: "asleep after 1.5 s: " + mid.asleep + ", " + Math.round(mid.minutes - t0) + " game min passed; key woke: " + !after.asleep + " (" + after.text + ")"};
  },
  async "rest-poses"(page) { // sitting, lying on a bed, head out of a sleeping bag: each must be drawn (Pixel Lab poses)
    await startCampaign(page);
    const shots = [];
    const snap = async (name) => { await page.waitForTimeout(500); const file = "pose-" + name + ".png"; await page.screenshot({path: path.join(out, file), clip: {x: 270, y: 260, width: 340, height: 230}}); shots.push(file); };
    const seat = await page.evaluate(() => { const s = pt.s(); pt.calm(); s.world.enemies = []; s.zoom = 3; s.player.fatigue = 50;
      const o = s.world.objects.find(o => ["sofa", "armchair", "chair"].includes(o.kind) && o.active && pt.beside(o)); return o && Sim.restOnSeat(s, o); });
    await snap("sit");
    const drawnSit = await page.evaluate(() => pt.s().player.resting);
    const bed = await page.evaluate(() => { const s = pt.s(); s.player.resting = false; s.player.fatigue = 30;
      const o = s.world.objects.find(o => o.action === "bed" && o.active && pt.beside(o)); if (!o) return false; s.player.resting = true; return true; });
    await snap("bed");
    const bag = await page.evaluate(() => { const s = pt.s(); s.player.resting = false; s.player.x += 2.5;
      s.wakePose = {gear: "bag", x: s.player.x, y: s.player.y, until: s.elapsed + 30}; return true; });
    await snap("bag");
    return {pass: seat && drawnSit && bed && bag, notes: "seat rest: " + seat + ", bed rest: " + bed + ", sleeping bag wake-up shown. Screenshots: " + shots.join(", ")};
  },
  async "import-paused"(page) { // QA: an imported save opens paused with a summary; nothing moves until Resume
    await startCampaign(page);
    const json = await page.evaluate(() => { const s = pt.s(); s.player.hp = 40; s.player.wounds.push({part:"arm", type:"cut", bleed:.18, bandaged:false, clean:false, infection:0, age:0});
      const z = s.world.enemies.find(e => e.hp > 0); if (z) Object.assign(z, {x: s.player.x + 1.2, y: s.player.y, dormant: false, alert: 20});
      return JSON.stringify(Sim.snapshot(s)); });
    await page.setInputFiles("#import-input", {name: "qa-wounded.json", mimeType: "application/json", buffer: Buffer.from(json)});
    await page.waitForFunction(() => /Save imported/.test(document.querySelector("dialog[open]")?.innerText ?? ""), null, {timeout: 5000}).catch(() => {});
    const before = await page.evaluate(() => ({hp: pt.s().player.hp, minutes: pt.s().minutes, text: pt.dialog()}));
    await page.waitForTimeout(1500);
    const after = await page.evaluate(() => ({hp: pt.s().player.hp, minutes: pt.s().minutes}));
    await page.screenshot({path: path.join(out, "import-paused.png")});
    await page.click('dialog[open] [data-action="resume"]'); await page.waitForTimeout(1200);
    const resumed = await page.evaluate(() => pt.s().minutes);
    return {pass: /Save imported/.test(before.text) && /Health 40/.test(before.text) && /open wound/.test(before.text) && after.hp === before.hp && after.minutes === before.minutes && resumed > before.minutes,
      notes: "summary: " + before.text.replace(/\s+/g, " ").slice(0, 140) + " | paused 1.5 s: hp " + before.hp + " to " + after.hp + ", clock " + before.minutes.toFixed(1) + " to " + after.minutes.toFixed(1) + ", runs after Resume: " + (resumed > before.minutes)};
  },
  async "continue-after-death"(page) { // QA: Continue says View summary when the saved survivor is dead
    await startCampaign(page);
    await page.evaluate(() => { const s = pt.s(); s.player.hp = 0; });
    await page.waitForFunction(() => window.__state?.mode === "dead", null, {timeout: 5000}).catch(() => {});
    await page.waitForTimeout(800);
    await page.reload(); await page.waitForFunction(() => typeof Sim !== "undefined" && !document.getElementById("continue-btn").hidden).catch(() => {});
    const label = await page.evaluate(() => document.getElementById("continue-btn").innerText.trim());
    const newGame = await page.evaluate(() => !document.getElementById("story-btn").hidden);
    return {pass: /View summary/.test(label) && newGame, notes: "Continue label after death: " + label + ", new game button visible: " + newGame};
  },
  async "share-run"(page) { // the death summary offers Share your run: a 1200×630 card with days, kills and cause
    await startCampaign(page);
    await page.evaluate(() => { const s = pt.s(); s.kills = 7; s.deathCause = "a walker's bite"; s.player.hp = 0; });
    await page.waitForFunction(() => window.__state?.mode === "dead", null, {timeout: 5000}).catch(() => {});
    for (let i = 0; i < 20 && !(await page.$('[data-action="share-run"]')); i++) {
      const skip = await page.$('[data-action="afterlife-skip"]');
      if (skip) await skip.click(); else await page.waitForTimeout(300);
    }
    const button = await page.$('[data-action="share-run"]');
    if (!button) return {pass: false, notes: "No Share your run button on the death summary"};
    await page.evaluate(() => { delete Navigator.prototype.share; delete Navigator.prototype.canShare; }); // headless: take the download path
    const [download] = await Promise.all([page.waitForEvent("download", {timeout: 5000}).catch(() => null), button.click()]);
    if (!download) return {pass: false, notes: "Share your run gave no image"};
    const file = path.join(out, "share-run.png"); await download.saveAs(file);
    const png = fs.readFileSync(file), w = png.readUInt32BE(16), h = png.readUInt32BE(20);
    return {pass: w === 1200 && h === 630 && png.length > 20000, notes: "card " + w + "×" + h + ", " + Math.round(png.length / 1024) + " KB, " + download.suggestedFilename() + " (see share-run.png)"};
  },
  async "phone-inventory"(page) { // phone held sideways: the inventory shows items without scrolling, and the close X is whole
    await startCampaign(page);
    await page.setViewportSize({width: 844, height: 390}); await page.waitForTimeout(300);
    await page.evaluate(() => document.getElementById("pack-btn").click()); await page.waitForTimeout(500);
    const r = await page.evaluate(() => {
      const row = document.querySelector("#nearby-items > *, #inventory-items > *"), b = document.getElementById("close-dialog").getBoundingClientRect();
      const lower = document.elementFromPoint(b.x + b.width / 2, b.y + b.height * .75);
      return {rowTop: row ? Math.round(row.getBoundingClientRect().top) : null, closeOnTop: Boolean(lower?.closest("#close-dialog"))};
    });
    await page.screenshot({path: path.join(out, "phone-inventory.png")});
    await page.setViewportSize({width: 390, height: 844}); await page.waitForTimeout(300);   // and held upright
    const weight = await page.evaluate(() => { const w = document.getElementById("bag-weight").getBoundingClientRect(), box = document.querySelector(".dialog-inner").getBoundingClientRect();
      return Math.round(box.right - w.right); });
    return {pass: r.rowTop !== null && r.rowTop < 390 - 40 && r.closeOnTop && weight >= 0,
      notes: "first item row at " + r.rowTop + " px of 390, close button uncovered: " + r.closeOnTop + ", upright: weight " + (weight >= 0 ? "inside" : "cut by " + -weight + " px") + " (see phone-inventory.png)"};
  },
  async "survivor-journal"(page) { // a death leaves a journal; the next story run starts with half the skill XP, shown as Inherited
    await startCampaign(page);
    await page.evaluate(() => { const s = pt.s(); s.player.skills.combat = Data.skillXp(4); s.player.hp = 0; });
    await page.waitForFunction(() => window.__state?.mode === "dead", null, {timeout: 5000}).catch(() => {});
    for (let i = 0; i < 20 && !(await page.$(".journal-note")); i++) {
      const skip = await page.$('[data-action="afterlife-skip"]');
      if (skip) await skip.click(); else await page.waitForTimeout(300);
    }
    const note = await page.evaluate(() => document.querySelector(".journal-note")?.innerText ?? "");
    await page.click('[data-action="new"]'); await page.waitForTimeout(400);
    for (let i = 0; i < 3 && !(await page.evaluate(() => window.__state?.mode === "play" && window.__state.player.hp === 100)); i++) {
      await page.click("#story-btn"); await page.waitForTimeout(400);
    }
    const r = await page.evaluate(() => { const s = pt.s(); return {combat: Sim.level(s, "combat"), inherited: s.player.inherited?.combat > 0,
      msg: s.messages.find(m => /journal/.test(m.text))?.text ?? "", left: localStorage.getItem("clonez-journal")}; });
    return {pass: Boolean(note) && r.combat >= 2 && r.inherited && /Combat Lv/.test(r.msg) && !r.left,
      notes: "death note: " + Boolean(note) + ", new run combat Lv " + r.combat + ", inherited: " + r.inherited + ", message: " + r.msg.slice(0, 90) + ", journal used up: " + !r.left};
  },
  async "window-climb"(page) { // QA: an open window offers Climb through
    await startCampaign(page);
    const id = await page.evaluate(() => { const s = pt.s(); pt.calm(); s.world.enemies = [];
      const w = s.world.objects.find(o => o.kind === "window" && o.action === "door" && !o.boards && !o.locked && !o.latched && pt.beside(o) && !World.tileAt(s.world, s.player.x, s.player.y)?.building);
      if (!w) return null; w.open = true; return w.id; });
    if (!id) return {pass: false, notes: "No outside window to test"};
    await use(page, id);
    const climb = await page.$('[data-action^="climb-"]');
    if (climb) { await climb.click(); await page.waitForTimeout(300); }
    const inside = await page.evaluate(() => Boolean(World.tileAt(pt.s().world, pt.s().player.x, pt.s().player.y)?.building));
    return {pass: Boolean(climb) && inside, notes: "Climb through button: " + Boolean(climb) + ", inside after climbing: " + inside};
  },
  async "radio-checklist"(page) { // QA: the shelter radio lists what it needs, why, carried and stored; the list can be pinned to the HUD
    await page.evaluate(helpers);
    await page.evaluate(() => { window.confirm = () => true; document.getElementById("start-btn").click(); });
    await page.waitForFunction(() => window.__state?.mode === "play");
    const id = await page.evaluate(() => { pt.calm(); pt.s().world.enemies = []; const r = pt.s().world.objects.find(o => o.action === "radio"); return r && pt.beside(r) ? r.id : null; });
    if (!id) return {pass: false, notes: "No reachable shelter radio"};
    for (let i = 0; i < 3; i++) {                     // an unread clue next to the radio opens first; a second Use lists the choices
      await use(page, id); await page.waitForTimeout(300);
      if (await page.$("dialog[open] .radio-needs")) break;
      await page.evaluate(() => document.querySelector("dialog[open]")?.close()); await page.waitForTimeout(200);
    }
    const table = await page.evaluate(() => [...document.querySelectorAll("dialog[open] .radio-needs tbody tr")].map(r => r.innerText.replace(/\s+/g, " ")).join(" | "));
    await page.screenshot({path: path.join(out, "radio-checklist.png")});
    const pin = await page.$('[data-action^="radiopin-"]');
    if (pin) await pin.click();
    await page.evaluate(() => document.querySelector("dialog[open]")?.close());
    await page.waitForTimeout(900);
    const hud = await page.evaluate(() => document.getElementById("guide-hint").textContent);
    return {pass: /2 Radio components/.test(table) && /Fuel/.test(table) && Boolean(pin) && /Radio: still need/.test(hud), notes: "rows: " + table.slice(0, 160) + " | HUD: " + hud.slice(0, 120)};
  },
  async "xray-outline"(page) { // QA: a wall in front of the player does not hide them
    await startCampaign(page);
    const ok = await page.evaluate(() => { const s = pt.s(); pt.calm(); s.world.enemies = []; s.zoom = 2.5;
      for (const t of s.world.tiles) { if (t.solid || t.building === null) continue;
        const front = World.tileAt(s.world, t.x + 1, t.y + 1);
        if (front && front.kind === "wall" && World.clear(s.world, t.x + .5, t.y + .5, .2)) { Object.assign(s.player, {x: t.x + .5, y: t.y + .5, path: []}); return true; } }
      return false; });
    await page.waitForTimeout(500);
    await page.screenshot({path: path.join(out, "xray-outline.png"), clip: {x: 270, y: 240, width: 340, height: 240}});
    return {pass: ok, notes: "player placed behind a wall: " + ok + " (see xray-outline.png)"};
  },
  async "grab-escape"(page) { // a walker grabs; the real Shove button frees the survivor and opens a counter
    await startCampaign(page);
    const grabbed = await page.evaluate(() => { const s = pt.s(); pt.calm(); s.world.enemies = []; s.player.grabCool = 0;
      const z = World.infected(s.world, "qa-grabber", s.player.x + .7, s.player.y, "walkers", Level.seeded(4)); Object.assign(z, {alert: 30, dormant: false});
      s.world.enemies.push(z); const keep = s.world.rng; s.world.rng = () => 0;
      Object.assign(z, {windup: .01, windupTarget: "player"}); Sim.tick(s, .033, {x: 0, y: 0}); s.world.rng = keep;
      return s.player.grabbed > 0; });
    await page.waitForTimeout(400);
    await page.screenshot({path: path.join(out, "grab.png"), clip: {x: 270, y: 200, width: 360, height: 300}});
    await page.click("#shove-btn");
    await page.waitForTimeout(150);
    const r = await page.evaluate(() => { const s = pt.s(), z = s.world.enemies.find(e => e.id === "qa-grabber"); return {free: !(s.player.grabbed > 0), exposed: (z?.exposed ?? 0) > s.elapsed, hp: s.player.hp}; });
    return {pass: grabbed && r.free && r.exposed && r.hp === 100, notes: "grabbed: " + grabbed + ", Shove freed: " + r.free + ", counter window open: " + r.exposed + ", health " + r.hp + " (see grab.png)"};
  },
  async "random-find"(page) { // a seeded random find opens with Use and tells its little story
    await startCampaign(page);
    const id = await page.evaluate(() => { pt.calm(); pt.s().world.enemies = []; const f = pt.s().world.objects.filter(o => o.id.startsWith("find-")).find(o => pt.beside(o)); return f?.id; });
    if (!id) return {pass: false, notes: "No reachable random find"};
    await use(page, id);
    const take = await page.$('[data-action="loot-all"]:not([disabled])');
    if (take) { await take.click(); await page.waitForTimeout(300); }
    const r = await page.evaluate(id => { const o = pt.s().world.objects.find(x => x.id === id); return {name: o.name, story: o.storyRead, msg: pt.s().messages.slice(-3).map(m => m.text).join(" | ")}; }, id);
    return {pass: Boolean(take) && r.story, notes: r.name + ": " + r.msg.slice(0, 180)};
  },
  async "reach-poses"(page) { // infected winding up show outstretched arms, in every direction around the player
    await startCampaign(page);
    const n = await page.evaluate(() => { const s = pt.s(); pt.calm(); s.world.enemies = []; s.zoom = 2.2; s.player.grabCool = 99;
      let k = 0;
      for (const [dx, dy] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) {
        const x = s.player.x + dx, y = s.player.y + dy;
        if (!World.clear(s.world, x, y, .2)) continue;
        const z = World.infected(s.world, "qa-reach-" + k++, x, y, "walkers", Level.seeded(k)); Object.assign(z, {alert: 30, dormant: false, cooldown: 99, windup: 99, windupTarget: "player"});
        s.world.enemies.push(z);
      }
      s.player.hp = 100; return s.world.enemies.length; });
    await page.waitForTimeout(500);
    await page.evaluate(() => { for (const z of pt.s().world.enemies) z.windup = 99; });
    await page.screenshot({path: path.join(out, "reach-poses.png"), clip: {x: 240, y: 190, width: 400, height: 330}});
    return {pass: n >= 3, notes: n + " infected winding up around the player (see reach-poses.png)"};
  },
  async "visual-checks"(page) { // seated behind a sofa, a mushroom patch, an overhead axe chop: screenshots to look at
    await startCampaign(page);
    const shots = [];
    const snap = async (name, clip = {x: 290, y: 240, width: 300, height: 220}) => { await page.waitForTimeout(350); const f = "visual-" + name + ".png"; await page.screenshot({path: path.join(out, f), clip}); shots.push(f); };
    const sat = await page.evaluate(() => { const s = pt.s(); pt.calm(); s.world.enemies = []; s.zoom = 3; s.player.fatigue = 50;
      const seats = s.world.objects.filter(o => ["sofa", "armchair", "chair"].includes(o.kind) && o.active);
      for (const o of seats) for (const [dx, dy] of [[-.8, -.2], [-.2, -.8], [.8, .2], [.2, .8]]) {          // stand on the far side first
        Object.assign(s.player, {x: o.x + dx, y: o.y + dy, path: []});
        if (World.clear(s.world, s.player.x, s.player.y, .18) && Sim.reachableObject(s, o) && Sim.restOnSeat(s, o)) return o.kind;
      }
      return null; });
    await snap("seated");
    const shroom = await page.evaluate(() => { const s = pt.s(); s.player.resting = false;
      let m = s.world.objects.find(o => o.action === "mushroom" && !o.harvested);
      if (!m) { m = {id:"qa-mushroom", kind:"mushroom", action:"mushroom", species:"pantrycap", colony:"normal", harvested:false, x:s.player.x + 1.5, y:s.player.y + .5, active:true, solid:false, name:"Pantrycaps"}; s.world.objects.push(m); }
      else Object.assign(s.player, {x: m.x - 1, y: m.y - .5});
      return m.id; });
    await snap("mushrooms");
    const chop = await page.evaluate(() => { const s = pt.s(), p = s.player; s.world.objects = s.world.objects.filter(o => o.id !== "qa-mushroom");
      for (let r = 2; r < 30; r++) { let done = false; for (let a = 0; a < 24 && !done; a++) { const x = p.x + Math.cos(a * Math.PI / 12) * r, y = p.y + Math.sin(a * Math.PI / 12) * r;
        if (World.clear(s.world, x, y, .3) && !s.world.objects.some(o => o.active && Math.hypot(o.x - x, o.y - y) < 3.2)) { Object.assign(p, {x, y, path: []}); done = true; } } if (done) break; }
      p.bag.push({id:"axe", qty:1, condition:100, born:0, uid:"qa-axe"});
      Sim.use(s, p.bag.findIndex(i => i.id === "axe")); return Sim.weapon(s).id; });
    for (const t of [.24, .13, .04]) { await page.evaluate(t => { const s = pt.s(); s.player.swing = t; s.swingVisual = {weapon:"axe", dx:1, dy:0}; window.__freeze = t; }, t);
      await page.evaluate(() => { const tick = Sim.tick; Sim.tick = (s, ...r) => { window.__state = s; if (window.__freeze) s.player.swing = window.__freeze; return tick(s, ...r); }; });
      await snap("chop-" + t, {x: 380, y: 230, width: 130, height: 130}); }
    await page.evaluate(() => { window.__freeze = 0; });
    return {pass: Boolean(sat) && Boolean(shroom) && chop === "axe", notes: "seated on " + sat + " from behind, mushroom patch, axe chop. Screenshots: " + shots.join(", ")};
  },
  async "review-clue"(page) { // a Logbook test offers Review clue: it opens the record that unlocked it, and Back keeps the progress
    await startCampaign(page);
    const id = await page.evaluate(() => { const s = pt.s(), o = s.world.objects.find(o => o.record === "tilltest");
      if (!o) return null; s.ledger.found.receipt = s.minutes; pt.calm(); pt.beside(o); return o.id; });
    if (!id) return {pass: false, notes: "No till terminal in this Cold Vale"};
    await use(page, id);
    const index = await page.evaluate(id => pt.index(pt.s().world.objects.find(o => o.id === id)), id);
    await page.click('[data-action="ledgerplay-' + index + '-0"]');
    await page.click('[data-action="ledgerclue-' + index + '-receipt"]');
    const clue = await page.evaluate(() => pt.dialog());
    await page.click('[data-action="ledgerback-' + index + '"]');
    const back = await page.evaluate(() => pt.dialog());
    for (const choice of [1, 2]) await page.click('[data-action="ledgerplay-' + index + '-' + choice + '"]');
    const solved = await page.evaluate(() => Chronicle.has(pt.s().ledger, "tilltest"));
    return {pass: /06:12/.test(clue) && /R7/.test(clue) && /1 \/ 3 inputs accepted/.test(back) && solved,
      notes: "clue shows the till roll: " + /R7/.test(clue) + ", back keeps 1/3: " + /1 \/ 3/.test(back) + ", solved after: " + solved};
  },
  async "ironworks-terminal"(page) {
    await startCampaign(page);
    await page.evaluate(() => Sim.testJump(pt.s(), 6, {}, {anyMode: true}));
    const reached = await cross(page, "ironworks");
    if (reached.region !== "ironworks") return {pass: false, notes: "Could not cross to the Ironworks: " + reached.dialog.slice(0, 120)};
    await page.evaluate(() => { pt.calm(); pt.beside(pt.s().world.objects.find(o => o.id === "iron-terminal-0")); });
    await use(page, "iron-terminal-0");
    const last = await page.evaluate(() => pt.s().messages.at(-1)?.text ?? "");
    return {pass: /frame bolts/.test(last), notes: "Terminal read with Use: " + last.slice(0, 90), shot: true};
  }
};

(async () => {
  const wanted = process.argv.slice(2), names = wanted.length ? wanted : Object.keys(scenarios);
  fs.mkdirSync(out, {recursive: true});
  const browser = await chromium.launch(), rows = [];
  for (const name of names) {
    if (!scenarios[name]) { rows.push({name, pass: false, notes: "Unknown scenario", errors: []}); continue; }
    const {page, errors} = await open(browser);
    let result;
    try { result = await scenarios[name](page); } catch (e) { result = {pass: false, notes: "Crashed: " + e.message.split("\n")[0]}; }
    if (result.shot) await page.screenshot({path: path.join(out, name + ".png")});
    rows.push({name, ...result, errors: [...errors]});
    console.log((result.pass && !errors.length ? "PASS " : "FAIL ") + name + "  [" + result.notes + "]" + (errors.length ? " errors: " + errors.join(" | ") : ""));
    await page.close();
  }
  await browser.close();
  const commit = (() => { try { return require("child_process").execSync("git rev-parse --short HEAD", {cwd: root}).toString().trim(); } catch { return "?"; } })();
  const report = ["# Automated playtest", "", "- Build: " + commit + " · " + new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC",
    "- Browser: Chromium (headless, no sound output: audio is not judged here)", "",
    "| Scenario | Result | Notes | Errors |", "|---|---|---|---|",
    ...rows.map(r => "| " + r.name + " | " + (r.pass && !r.errors.length ? "PASS" : "FAIL") + " | " + String(r.notes).replace(/\|/g, "/") +
      (r.shot ? " ([screenshot](" + r.name + ".png))" : "") + " | " + (r.errors.join("; ").replace(/\|/g, "/") || "none") + " |"),
    "", "Human playtest: fill in .claude/skills/playtest/report-template.md and ask Claude to analyse it."];
  fs.writeFileSync(path.join(out, "report.md"), report.join("\n") + "\n");
  console.log("\nReport: playtest-output/report.md");
  process.exit(rows.every(r => r.pass && !r.errors.length) ? 0 : 1);
})();
