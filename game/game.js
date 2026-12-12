"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const canvas = $("world"), minimap = $("minimap"), dialog = $("dialog"), body = $("dialog-body");
  const stickElement = $("move-stick"), presses = new Map();
  const keys = new Set(), storageKey = "last-shelter-control-save-v1", backupKey = storageKey + "-previous";
  const soundKey = "last-shelter-control-muted";
  const setupKey = "last-shelter-control-world-setup-v1";
  const stick = {pointer: null, originX: 0, originY: 0, x: 0, y: 0};
  const motionKeys = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"]);
  const keyboardMoving = () => [...keys].some(key => motionKeys.has(key) && key !== "shift");
  // Movement follows the physical WASD position (event.code) so AZERTY, Dvorak and similar layouts work.
  const codeKeys = {KeyW: "w", KeyA: "a", KeyS: "s", KeyD: "d", ArrowUp: "arrowup", ArrowDown: "arrowdown", ArrowLeft: "arrowleft", ArrowRight: "arrowright"};
  let state = Sim.createControl("survival", "carer", "shelter"), lastFrame = performance.now(), nextHud = 0, nextMap = 0, nextSave = 10, lastRender = 0, noiseRings = false, look = (() => { try { const v = localStorage.getItem("clonez-gfx"); return v === "classic" || v === "fast" ? v : "dark"; } catch { return "dark"; } })();
  const navigationKey = "clonez-navigation";
  const startChoiceKey = "clonez-start-choice";
  const guideKey = "clonez-beginner-hints";
  const playtestKey = "clonez-playtest-milestones";
  // Day checkpoint: a copy of the run taken at the first calm moment of each day, so a death can restart that day
  // instead of losing hours of campaign. "Permadeath" (pause menu) turns the offer off.
  const dayKey = storageKey + "-day", permadeathKey = "clonez-permadeath";
  let dayCheckpointDue = false, lastWavePhase = null;
  // Tester tools (Playtest report) only show with ?playtest in the address: a paid game should not look unfinished.
  const testerTools = (() => { try { return /[?&]playtest\b/.test(location.search); } catch { return false; } })();
  const assistsKey = "clonez-new-run-assists";
  const levelKey = "clonez-new-run-level";            // last level picked for Story or Survival (Data.difficultyLevels)
  const atmosphereKey = "clonez-visual-atmosphere";
  const flickerKey = "clonez-reduce-flicker";
  const volumeKey = "clonez-sound-volumes";
  const volumeLabels = {music:"Music and tension", effects:"Effects", infected:"Infected"};
  const atmosphereLabels = {full:"Full", reduced:"Reduced", off:"Off"};
  let atmosphereChoice = read(atmosphereKey);
  const storedFlicker = read(flickerKey);
  let reduceFlicker = storedFlicker === null ? Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) : storedFlicker === "1";
  // Display and controls (Options): text size, which hand holds the stick, screen shake. Kept per device.
  const displayKeys = {text:"clonez-text-size", hand:"clonez-hand", shake:"clonez-shake", fps:"clonez-frame-rate"};
  const displayChoices = {text:{normal:"Normal", large:"Large", larger:"Larger"}, hand:{right:"Stick left, actions right", left:"Left-handed: stick right, actions left"},
    shake:{full:"Full", half:"Half", off:"Off"}, fps:{"60":"60 fps (smooth)", "30":"30 fps (saves battery)"}};
  const displayLabels = {text:"Text size", hand:"Controls", shake:"Screen shake", fps:"Frame rate"};
  const display = Object.fromEntries(Object.entries(displayChoices).map(([id, choices]) => {
    const v = read(displayKeys[id]); return [id, Object.hasOwn(choices, v) ? v : Object.keys(choices)[0]]; }));
  function applyDisplay() {
    const root = document.documentElement;
    root.classList.toggle("text-large", display.text === "large");
    root.classList.toggle("text-larger", display.text === "larger");
    root.classList.toggle("left-handed", display.hand === "left");
  }
  applyDisplay();
  const vibrationKey = "clonez-vibration";
  let vibration = read(vibrationKey) !== "0";
  // Objective on screen (Options): the current goal and its next step at the top of the HUD. On unless turned off.
  const objectiveKey = "clonez-show-objective";
  let showObjective = read(objectiveKey) !== "0";
  // Parent mode: pause after a few seconds with no input (seconds stored, "0" = off). Automated browsers (playtests) never auto-pause.
  const autoPauseKey = "clonez-auto-pause";
  // A delay is 0 (off) or whole seconds from min to max; older saves stored one of the old choices, which still fit.
  const autoPauseDelay = (n, fallback = Data.autoPause.seconds) => n === 0 ? 0 : Number.isInteger(n) && n >= Data.autoPause.min && n <= Data.autoPause.max ? n : fallback;
  let autoPause = autoPauseDelay(Number(read(autoPauseKey) ?? Data.autoPause.seconds)), idleSince = 0;
  const parentLabel = () => "Parent mode: " + (autoPause ? "pause after " + autoPause + " s idle" : "off");
  const autoPauseSupported = !navigator.webdriver;
  // Game feel: a landed blow freezes the simulation for a few hundredths of a second (hit-stop) and buzzes the phone.
  const feltHits = new WeakSet();
  let hitStopUntil = 0;
  function feelHits(now) {
    for (const effect of state.effects) {
      if (!(effect.stop || effect.buzz) || feltHits.has(effect)) continue;
      feltHits.add(effect);
      if (effect.stop) hitStopUntil = Math.max(hitStopUntil, now + Math.min(.12, effect.stop) * 1000);
      if (effect.buzz && vibration) try { navigator.vibrate?.(effect.buzz); } catch {}
    }
  }
  let soundVolumes = (() => { try { return Soundscape.setVolumes(JSON.parse(read(volumeKey))); } catch { return Soundscape.setVolumes({}); } })();
  const skipKey = "clonez-tutorial-skip-time";
  const openingKey = "clonez-story-opening-done";
  const journalKey = "clonez-journal";                  // survivor's journal: half the skill XP of the last dead survivor
  function keepJournal() {
    if (state.difficulty === "training" || lesson || afterlifeDemo) return false;
    const skills = Sim.journalOf(state);
    return Object.keys(skills).length > 0 && write(journalKey, JSON.stringify({name: state.player.name, day: day(), skills}));
  }
  function applyJournal(run) {
    let journal = null; try { journal = JSON.parse(read(journalKey) || "null"); } catch {}
    write(journalKey, "");
    return journal?.skills ? Sim.inheritSkills(run, journal.skills) : 0;
  }
  const guideHints = [
    "Pick up the wooden bat nearby.",
    "Open Inventory and equip the bat.",
    "Search a nearby house. Listen at the door before entering.",
    "Check house cupboards and drawers for a bandage.",
    "If you get a cut or scratch, use a bandage from Inventory or Health. Otherwise, head home at dusk.",
    "Return to the shelter for the night. Close the door and sleep when it’s safe."
  ];
  let navigation = read(navigationKey) === "discover" ? "discover" : "locations";
  const mapAction = /^(mark-|station-|pindestination-|pinedit-|pinremove-|pinhere$|pincancel$)/;
  const introKey = "clonez-introduction-complete";
  const prologueKey = "clonez-prologue-seen";
  let lesson = null, afterlife = null, afterlifeResult = "", afterlifeDemo = false;
  const pedal = {gas: false, brake: false};          // touch driving: Gas and Brake held down
  let dialogView = null, lastTap = null, deathShown = false, savedText = read(storageKey);
  let bagFilter = "", bagTab = "all", bagPane = "nearby", bagSource = "", storeSource = "";
  let expandedView = false, changingView = false, pinDraft = null, craftIngredient = null;
  let customRules = null, customBase = "survival", ruleBase = "survival";
  let validatedSave = null, touchRun = false;
  let crossing = null, deathOfferUntil = null;
  const afterlifeOfferMs = 12000;
  let audio, muted = read(soundKey) === "1";
  try { View.setFarmPreview(new URLSearchParams(location.search).get("farm") === "c"); } catch {}   // preview C, see view.js
  state.mode = "menu";
  View.prepare(state.world);

  const esc = value => String(value).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]));
  const icon = name => '<svg class="icon"><use href="#' + name + '"/></svg>';
  const itemIconsVersion = "icons-7";                     // also in style.css .item-icon: bump both after pixelforge icons
  const button = (label, action, disabled = false, extra = "") => navigation === "discover" && mapAction.test(action) ? "" : '<button type="button" class="small-button ' + extra + '" data-action="' + action + '"' + (disabled ? " disabled" : "") + ">" + label + "</button>";
  const time = minutes => {
    const n = Math.floor(minutes % 1440);
    return String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
  };
  const day = () => Math.floor(state.minutes / 1440) + 1;
  const partOfDay = minutes => { const m = minutes % 1440; return m < 390 || m >= 1200 ? "Night" : m < 720 ? "Morning" : m < 1050 ? "Afternoon" : "Evening"; };
  const itemCount = id => Sim.quantity(state.player.bag, id);
  const objectIndex = object => state.world.objects.indexOf(object);
  const formatWeight = n => n.toFixed(1);
  const active = () => state.mode === "play";

  function read(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }

  function write(key, value) {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  }

  function backUp(previous) {
    try {
      if (previous !== validatedSave) Sim.restore(JSON.parse(previous));
      write(backupKey, previous);
    } catch {
      // Keep the last usable copy when the previous primary save is damaged.
    }
  }

  function save(showNotice = false) {
    if (state.mode === "menu" || lesson) return false;
    if (arcade()) return saveArcade();   // its own slot, never over the main save
    try {
      const text = JSON.stringify(Sim.snapshot(state));
      const previous = read(storageKey);
      if (!write(storageKey, text)) throw new Error("Local storage unavailable");
      if (previous && previous !== text) backUp(previous);
      savedText = text;
      validatedSave = text;
      $("save-status").textContent = "SAVED";
      if (showNotice) Sim.notify(state, "Game saved in this browser.");
      nextSave = state.elapsed + 12;
      return true;
    } catch {
      $("save-status").textContent = "EXPORT SAVE";
      if (showNotice) Sim.notify(state, "Local save failed. Export your game from the journal.", true);
      nextSave = state.elapsed + 60;
      return false;
    }
  }

  function clearStick() {
    const held = stick.pointer;
    stick.pointer = null; stick.x = 0; stick.y = 0;
    $("stick-knob").style.transform = "translate(0px,0px)";
    if (held !== null && stickElement.hasPointerCapture?.(held)) stickElement.releasePointerCapture(held);
  }

  function resetInput() {
    keys.clear();
    for (const [id, {element}] of presses) {
      if (element.hasPointerCapture?.(id)) element.releasePointerCapture(id);
    }
    presses.clear();
    lastTap = null;
    touchRun = false;
    clearStick();
  }

  const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;

  function updateDisplayMode() {
    const native = Boolean(fullscreenElement()), enabled = native || expandedView;
    $("game-app").classList.toggle("fullscreen-layout", enabled);
    $("game-app").classList.toggle("expanded-layout", expandedView);
    const control = $("fullscreen-btn");
    const label = expandedView ? "Exit expanded view" : native ? "Exit full screen" : "Full screen";
    control.setAttribute("aria-pressed", String(enabled));
    control.setAttribute("aria-label", label);
    control.title = label + " · Shift+Enter";
    $("fullscreen-icon").setAttribute("href", enabled ? "#collapse" : "#expand");
  }

  async function toggleFullscreen() {
    if (changingView) return;
    changingView = true;
    const root = document.documentElement;
    try {
      if (fullscreenElement()) {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) await exit.call(document);
      } else if (expandedView) expandedView = false;
      else {
        const request = document.fullscreenEnabled !== false && root?.requestFullscreen || root?.webkitRequestFullscreen;
        if (request) {
          try { await request.call(root); }
          catch { expandedView = true; }
        } else expandedView = true;
      }
    } catch {
      // The browser can exit before the page's exit request is handled.
    } finally {
      changingView = false;
      resetInput();
      updateDisplayMode();
    }
  }

  function activate(s) {
    resetInput();
    state = s;
    pinDraft = null;
    craftIngredient = null;
    state.mode = state.player.hp > 0 ? "play" : "dead";
    if (state.mode === "play") Sim.resumeEncounterWarning(state);
    View.prepare(state.world);
    if (dialog.open) dialog.close();
    $("close-dialog").hidden = false;
    dialogView = null;
    deathShown = false;
    deathOfferUntil = null;
    const c = dayCheckpoint();
    dayCheckpointDue = state.mode === "play" && !(c && c.day === state.daily.day);
    $("hero").hidden = true;
    canvas.setAttribute("aria-label", "Isometric view of " + Regions.definitions[state.world.region].name);
    $("start-btn").blur();
    nextHud = nextMap = 0;
    nextSave = state.elapsed + 10;
    updateHud();
  }

  function setNavigation(value) {
    navigation = value === "discover" ? "discover" : "locations";
    $("navigation-mode").value = navigation;
    write(navigationKey,navigation);
    updateHud();
  }

  function opening() {
    show("A perfectly normal clone job",
      "<p>Pip and Vic tried to clone a zombie game over a weekend. Pip lent their AI, Patchwork, a map of Cold Vale so it could copy the streets. Vic promised to keep the test offline.</p>" +
      "<p>After the test stalled, Vic put it back online just long enough to finish. Patchwork created a real virus. When the dead started getting up, Pip asked for an undo. Patchwork marked them both as playtesters.</p>" +
      "<p>‘You wanted Survival Mode,’ it said. ‘Try surviving.’</p>" +
      "<p><strong>Can you survive longer and find all the Easter eggs?</strong></p>" +
      '<div class="opening-navigation"><div>' +
      button("Discover without a map","opening-discover",false,"primary") +
      "<p>Read signs and follow clues on foot.</p></div><div>" +
      button("Play with marked locations","opening-locations") +
      "<p>Use the map, landmarks, and destination markers.</p></div></div>",
      "opening");
  }

  const menuSetup = () => ["difficulty","role","start-point","survivor-name","appearance","world-seed",
    ...Object.keys(Data.survivorStyle).map(key => "setup-" + key)].map(id => [id,$(id).value]);

  // Prologue «Cold Vale, 08:42» (Data.prologue): a throwaway training run in the same town at 08:42, never saved. `then`
  // starts the real run afterwards (first Easy or Story game); null when replayed from the title (back to the title).
  function startPrologue(then = null) {
    const previous = state, setup = menuSetup(), P = Data.prologue;
    activate(Sim.createControl("training","carer","shelter",{weather:"dry"}));
    state.minutes = P.minutes;
    state.messages = [];
    state.world.enemies = [];
    state.world.objects = state.world.objects.filter(o => !(o.kind === "drop" && o.loot?.some(i => i.id === "bat")));
    const market = state.world.buildings.filter(b => b.type === "market").sort((a,b) => Sim.distance(a.door,state.player) - Sim.distance(b.door,state.player))[0];
    const shelf = state.world.objects.find(o => o.building === market.id && o.action === "loot");
    shelf.loot.push({id:"battery",qty:1,condition:100},{id:"bandage",qty:1,condition:100},{id:"byteplush",qty:1,condition:100});
    Sim.markDestination(state,"market");
    state.messages = [];
    Sim.notify(state, P.radio);
    lesson = {kind:"prologue", then, previous, setup, stage:0, market, shelf, started:state.elapsed, life:0,
      batteries:Sim.quantity(shelf.loot,"battery")};
    wakeSound();
    updateHud();
  }

  // One step at a time: errand to the shop, the street turns (Mr Hale at the door, the bat by the till), home, door, 87.6.
  function updatePrologue() {
    const P = Data.prologue, p = state.player, base = state.world.base;
    p.hp = Math.max(p.hp, 30);                              // nobody dies in the prologue
    if (lesson.stage === 0) {
      const due = [6, 16, 30][lesson.life];
      if (due !== undefined && state.elapsed - lesson.started >= due) Sim.notify(state, P.life[lesson.life++]);
      if (Sim.quantity(lesson.shelf.loot,"battery") < lesson.batteries) {      // the shop's battery, not one from home
        lesson.stage = 1;
        for (const line of P.turn) Sim.notify(state, line, line === P.turn.at(-1));
        const door = lesson.market.door, spots = [];
        for (let r = 2; r <= 5; r++) for (const [dx,dy] of [[0,1],[1,1],[-1,1],[0,-1],[1,0],[-1,0],[1,-1],[-1,-1]]) spots.push({x:door.x + dx * r, y:door.y + dy * r});
        const spot = spots.find(q => World.clear(state.world,q.x,q.y) && World.tileAt(state.world,q.x,q.y)?.building !== lesson.market.id);
        if (spot) {
          const z = World.infected(state.world,"prologue-hale",spot.x,spot.y,"walkers",Level.seeded(9));
          Object.assign(z,{kind:"walker",stats:Data.infected.walker,hp:P.walkerHp,dormant:false,tutorial:true,alert:12,chaseX:p.x,chaseY:p.y,replan:0,cooldown:2});
          delete z.origin;
          state.world.enemies.push(z);
        }
        p.bag.push({id:"bat",qty:1,condition:100,born:state.minutes,uid:"prologue-bat"});
        Sim.drop(state, p.bag.findIndex(i => i.uid === "prologue-bat"));
        lesson.bat = state.world.objects.at(-1);
        Object.assign(lesson.bat, {x:lesson.shelf.x, y:lesson.shelf.y + .6});
        Sim.markDestination(state,"base");
      }
    }
    if (lesson.stage === 1) {
      const bat = p.bag.findIndex(i => i.id === "bat");
      if (bat >= 0 && p.weapon !== "bat") Sim.use(state, bat);   // taking the bat equips it: one action
      const home = base && World.tileAt(state.world,p.x,p.y)?.building === base.id;
      const door = state.world.objects.find(o => o.action === "door" && o.kind === "door" && o.building === base?.id);
      if (home && door && !door.open) {
        lesson.stage = 2;
        state.world.enemies = state.world.enemies.filter(z => !z.tutorial);
        Sim.notify(state, P.broadcast);
      }
    }
  }

  // On a phone the hints name the on-screen buttons, not keys: "Attack (Space)" -> "Attack", "Take bat (F)" -> "Take bat (tap Use)",
  // "(or press F)" goes. Desktop text is untouched.
  const touchButtons = {Space:"Attack", X:"Shove", Shift:"Run", F:"Use", I:"Inventory"};
  function forTouch(text) {
    if (!text || !$("touch-controls").offsetParent) return text;
    return text.replace(/ \(or press (?:Space|X|Shift|F|I)\)/g, "").replace(/: (Use|Attack|Shove|Run|Inventory) \((?:Space|X|Shift|F|I)\)/g, ": tap $1")
      .replace(/([A-Za-z]+) \((Space|X|Shift|F|I)\)/g, (all, word, key) => word === touchButtons[key] ? word : word + " (tap " + touchButtons[key] + ")")
      .replace(/press Use or tap Use/g, "tap Use")
      .replace("Move with WASD or the arrows, or drag", "Drag").replace(", press F nearby,", ",").replace("Open Pack or press I", "Open Inventory")
      .replace("Attack or Space", "Attack").replace(/ or press [A-Z]\b/g, "");
  }

  function prologueText() {
    const P = Data.prologue, p = state.player, inside = b => b && World.tileAt(state.world,p.x,p.y)?.building === b.id;
    if (lesson.stage === 0) {
      if (inside(lesson.market)) return P.inShop;
      const d = lesson.market.door, a = (Math.atan2(d.x - p.x, -(d.y - p.y)) * 180 / Math.PI + 360) % 360;
      return P.errand.replace("{dir}", ["north","north-east","east","south-east","south","south-west","west","north-west"][Math.round(a / 45) % 8])
        .replace("{m}", Math.round(Sim.distance(p,d)));
    }
    if (lesson.stage === 1) {
      if (!p.bag.some(i => i.id === "bat") && lesson.bat?.loot?.length) return Sim.roomFor(state,"bat") === 0 ? P.full : P.bat;
      if (Sim.attackTarget(state)) return P.reach;
      return inside(state.world.base) ? P.door : P.home;
    }
    return P.done;
  }

  function startLesson() {
    const previous = state;
    const setup = menuSetup();
    activate(Sim.createControl("training","carer","shelter"));
    const {x,y} = state.player;
    const crate = state.world.objects.find(o => o.storage && o.building === state.world.base.id);
    crate.loot.push({id:"bandage",qty:1,condition:100});
    lesson = {previous,setup,origin:{x,y}, stage:0, crate, bandages:Sim.quantity(state.player.bag,"bandage")};
    wakeSound();
    updateHud();
  }

  // `proceed` (Skip or Continue) starts the real run a first-game prologue was opened for; the menu just goes back.
  function endLesson(proceed = false) {
    if (!lesson) return;
    if (lesson.kind === "prologue") { write(prologueKey,"1"); write(openingKey,"1"); }
    else if (lesson.stage < 6 && $("playtest-enabled").checked) write(skipKey, String(state.elapsed));
    write(introKey,"1");
    const {previous,setup} = lesson, then = proceed === true ? lesson.then : null;
    state = previous;
    lesson = null;
    titleScreen();
    for (const [id,value] of setup) $(id).value = value;
    updateSurvivorPreview("setup");
    showStartDetail();
    View.prepare(state.world);
    then?.();
  }

  function updateLesson() {
    if (!lesson) return;
    if (lesson.kind === "prologue") return updatePrologue();
    const p = state.player;
    if (lesson.stage === 0 && Sim.distance(p,lesson.origin) >= .8) {
      lesson.stage = 1;
      Sim.markDestination(state,"base");
    }
    if (lesson.stage >= 1 && lesson.stage <= 2 && Sim.quantity(p.bag,"bandage") > lesson.bandages) lesson.stage = 3;
    if (lesson.stage === 4 && !dialog.open) {
      const door = state.world.base.door;
      const offset = [[0,2],[-1,2],[1,2]].find(([dx,dy]) => World.clear(state.world,door.x+dx,door.y+dy));
      if (offset) {
        const [dx,dy] = offset;
        const dummy = World.infected(state.world,"lesson-walker",door.x+dx,door.y+dy,"walkers",Level.seeded(7));
        dummy.hp = 1;
        dummy.cooldown = 120;
        state.world.enemies.push(dummy);
      }
      lesson.stage = 5;
      Sim.markDestination(state,"base");
    }
    if (lesson.stage === 5 && state.kills) lesson.stage = 6;
  }

  function startAfterlife() {
    if (!state.afterlifePending || state.mode !== "dead") return;
    state.afterlifePending = false;
    save();
    close(false);
    deathOfferUntil = null;
    afterlifeResult = "";
    // Recently played death games are skipped, so a run of deaths does not replay the same one (Chardonnay stays rare).
    const recentKey = "clonez-afterlife-recent";
    let recent = []; try { recent = JSON.parse(read(recentKey) ?? "[]"); } catch {}
    if (!Array.isArray(recent)) recent = [];
    afterlife = Afterlife.start(state, Math.random(), Math.random(), null, recent.filter(id => Object.hasOwn(Afterlife.games, id)));
    write(recentKey, JSON.stringify([afterlife.id, ...recent.filter(id => id !== afterlife.id)].slice(0, 3)));
    updateHud();
  }

  function dayCheckpoint() {
    try { const c = JSON.parse(read(dayKey) || "null"); return c && c.seed === state.seed && typeof c.text === "string" ? c : null; } catch { return null; }
  }
  // Taken once per day when the survivor is not in a fight: alive, not badly hurt, no alerted infected close by.
  function takeDayCheckpoint() {
    if (!dayCheckpointDue || lesson || !active() || arcade() || state.player.hp < 35) return;
    if (state.world.enemies.some(z => z.hp > 0 && z.alert > 0 && Sim.distance(z, state.player) < 12)) return;
    dayCheckpointDue = false;
    try { write(dayKey, JSON.stringify({seed: state.seed, day: state.daily.day, text: JSON.stringify(Sim.snapshot(state))})); } catch {}
  }
  function restartDay() {
    const c = dayCheckpoint();
    if (!c) return deathSummary();
    try {
      activate(Sim.restore(JSON.parse(c.text)));
      dayCheckpointDue = false;
      save();
      Sim.notify(state, "Day " + c.day + ", again. You remember how it went last time.");
      wakeSound();
    } catch { deathSummary(); }
  }

  function bestWave() {
    const key = "clonez-waves-best-" + state.difficulty, best = Math.max(Number(read(key)) || 0, state.waves?.wave ?? 0);
    write(key, String(best));
    return best;
  }
  // "I just want to kill zombies": its own title button. The setup form keeps the player's own preset afterwards.
  // Arcade picker: the same cards as the Story and Survival levels (heart for Easy, skulls for Moderate and Hard), last pick
  // focused. Arcade runs never touch the main save, so there is no saved-run warning to answer first.
  const arcadeLevels = {waveseasy:{name:"Easy", detail:"Fewer, weaker infected. They hit softly.", colour:"#6fd36a", skulls:0},
    waves:{name:"Moderate", detail:"Clear each wave, spend points at the stash.", colour:"#f0c94a", skulls:1},
    waveshard:{name:"Hard", detail:"More infected, tougher, and they hit hard.", colour:"#f08a3a", skulls:2}};
  const arcadeKey = "clonez-waves-last";
  function wavesMenu() {
    if (!traitsReady()) return;
    const last = Object.hasOwn(arcadeLevels, read(arcadeKey)) ? read(arcadeKey) : "waves", saved = arcadeSaved();
    show("I just want to kill zombies", "<p>Arcade waves at the farm. Kill, collect points, buy at the stash, survive.</p><p>Enjoy the bloody country life.</p>" +
      (saved ? '<div class="item-actions pause-resume">' + button("Continue · " + arcadeLabel(saved), "waves-continue", false, "primary") + "</div>" +
        '<p class="level-note">Or start a new run below. It replaces the saved one.</p>' : "") +
      '<div class="level-grid arcade-levels">' + Object.entries(arcadeLevels).map(([id, level]) =>
        '<button type="button" class="level-button' + (id === last ? " chosen" : "") + '" data-action="waves-mode-' + id +
        '" style="--level:' + level.colour + '"' + (id === last ? ' aria-current="true"' : "") + ">" + levelIcon(level) +
        '<span class="level-name">' + level.name + '</span><span class="level-detail">' + level.detail + "</span></button>").join("") +
      '</div><p class="level-note">Arcade runs have their own save. Your main game stays as it is.</p>', "waves-level");
    body.querySelector(saved ? '[data-action="waves-continue"]' : '[data-action="waves-mode-' + last + '"]')?.focus({preventScroll: true});
  }
  const arcade = () => Boolean(Data.modes[state?.difficulty]?.parallel);
  // Arcade save: one slot of its own. Written on the usual autosave, at each break between waves, on Return to main menu and
  // when the tab is hidden; deleted when the survivor dies (no reload past a death) and when a new arcade run starts.
  const arcadeSaveKey = "clonez-arcade-save-v1";
  // The 20-wave demo (window.CLONEZ_DEMO in the demo file, or ?demo=1): its own slot and best, never the arcade's or the main save.
  const demoMode = (() => { try { return window.CLONEZ_DEMO === true || new URLSearchParams(location.search).get("demo") === "1"; } catch { return false; } })();
  const demoSaveKey = "clonez-demo-save-v1";
  const slotKey = (mode = state.difficulty) => Data.modes[mode]?.demo ? demoSaveKey : arcadeSaveKey;
  function forget(key) { try { localStorage.removeItem(key); } catch {} }
  function arcadeSaved(key = arcadeSaveKey) {
    try {
      const d = JSON.parse(read(key) || "null");
      return d && Data.modes[d.difficulty]?.parallel && d.waves && Boolean(Data.modes[d.difficulty].demo) === (key === demoSaveKey) ? d : null;
    } catch { return null; }
  }
  const arcadeLabel = d => "Wave " + Math.max(1, d.waves.wave) + " · " + (arcadeLevels[d.difficulty]?.name ?? "") + " · " + d.waves.points + " pts";
  function saveArcade() {
    nextSave = state.elapsed + 12;
    if (state.mode === "dead" || state.player.hp <= 0 || state.waves?.phase === "complete") { forget(slotKey()); arcadeTitle(); return true; }
    const ok = write(slotKey(), JSON.stringify(Sim.snapshot(state)));
    $("save-status").textContent = ok ? "ARCADE · SAVED" : "ARCADE · NOT SAVED";
    return true;
  }
  // The line under the title button says when there is an arcade run to continue.
  function arcadeTitle() {
    const d = arcadeSaved(), detail = $("waves-detail");
    if (detail) detail.textContent = d ? "Saved run: " + arcadeLabel(d) + " · continue or start again" :
      "Arcade waves at the farm · Easy, Moderate or Hard · No story, no journal";
  }
  function resumeArcade(key = arcadeSaveKey) {
    const d = arcadeSaved(key);
    try {
      if (!d) throw new Error("No arcade run.");
      activate(Sim.restore(d));
      Sim.notify(state, arcadeLabel(d) + ". Back at the farm.");
      wakeSound();
    } catch (error) {
      // Never delete the slot on a failed load: the run stays saved until the survivor dies or a new arcade run starts.
      arcadeTitle();
      show("Arcade run not loaded", "<p>The saved arcade run could not be loaded" + (d ? " (" + esc(arcadeLabel(d)) + ")" : "") + ". It is still saved.</p>" +
        "<p class=\"level-note\">Reason: " + esc(error?.message || "unknown") + "</p>" +
        '<div class="item-actions">' + (d ? button("Try again", key === demoSaveKey ? "demo-continue" : "waves-continue", false, "primary") : "") +
        button(key === demoSaveKey ? "Back" : "Choose difficulty", key === demoSaveKey ? "demo-title" : "waves-menu") + "</div>", "save");
    }
  }
  // Demo title: one tap to play. Continue only with a demo run saved in this browser.
  function demoTitle() {
    $("hero").hidden = true;
    const d = arcadeSaved(demoSaveKey);
    show("Last CloneZ • 20-Wave Demo", "<p>Keep Eva safe for 20 waves.</p>" +
      '<div class="item-actions death-actions">' + button("Play demo", "waves-mode-wavesdemo", false, "primary") +
      (d ? button("Continue demo · " + arcadeLabel(d).replace(/ · [^·]* · /, " · "), "demo-continue") : "") +
      button(muted ? "Sound: off" : "Sound: on", "demo-sound") + "</div>" +
      '<p class="level-note">Saves stay in this browser. Pause any time from the top bar.</p>', "demo-title");
    body.querySelector('[data-action="waves-mode-wavesdemo"]')?.focus();
  }
  function demoComplete() {
    const w = state.waves, secs = Math.round(state.elapsed), best = bestWave();
    forget(demoSaveKey);
    show("Demo complete", "<p>Eva slept through all " + Data.waves.demo.last + " waves.</p>" +
      "<p>Waves cleared: " + w.wave + " · Points: " + w.points + " · Kills: " + w.kills + " · Time: " + Math.floor(secs / 60) + ":" + String(secs % 60).padStart(2, "0") +
      " · Best: wave " + best + "</p>" +
      '<div class="item-actions death-actions">' + button("Play again", "waves-mode-wavesdemo", false, "primary") + button("Back", "demo-title") + "</div>", "dead");
  }
  function arcadeOver() {
    const w = state.waves, best = bestWave(), level = arcadeLevels[state.difficulty];
    const evaLost = state.world.npc?.id === "eva" && state.world.npc.mode === "dead";
    show("The farm has fallen", "<p>" + esc(evaLost ? "The infected killed Eva in her bed" : state.deathCause ? "Killed by " + state.deathCause : "Overrun") + ".</p>" +
      "<p>Reached wave " + w.wave + " with " + w.kills + " kills and " + w.points + " points. Best on " + (level?.name ?? "this level") + ": wave " + best + ".</p>" +
      '<div class="item-actions death-actions">' + button("Play again · " + (level?.name ?? ""), "waves-mode-" + state.difficulty, false, "primary") +
      button(demoMode ? "Back" : "Back to main menu", demoMode ? "demo-title" : "new") + button("Share your run", "share-run") + "</div>", "dead");
    body.querySelector('[data-action="waves-mode-' + state.difficulty + '"]')?.focus();
  }
  // Arcade guide: the goal, Eva's bedroom, waves, the vending machine and the controls, short enough for one phone screen.
  // The full guide comes before the first wave of the player's first arcade run only (Start button); later runs get one line,
  // and the help button shows it again at any time. Never on Continue.
  const arcadeGuideKey = "clonez-arcade-guide-seen";
  function arcadeGuide(mode = state?.difficulty, first = false) {
    const W = Data.waves, demo = Data.modes[mode]?.demo, secs = W.eva.seconds[mode] ?? W.eva.seconds.waves, easy = mode === W.aid.mode;
    show(first ? "How to play · Kill zombies" : "How to play · Arcade", '<div class="arcade-guide"><p><strong>' +
      (demo ? "Keep Eva safe for 20 waves." : "Survive the waves. You lose if you die or Eva dies.") + "</strong></p><ul>" +
      "<li><b>Eva</b> sleeps in the closed bedroom. The infected must break its door. At her bed they kill her in " + secs + " s of attack: kill or shove them first.</li>" +
      "<li><b>Waves</b>: they come from the fields and break doors and windows. Kills earn points. Walk over power-ups to take them.</li>" +
      "<li><b>Between waves</b>: buy weapons, ammo, planks and medicine at the <b>vending machine</b>. Tap a door or window and Reinforce it (planks and nails in the maintenance box)." +
      (easy ? " On Easy, an emergency kit appears once if you end a wave on " + W.aid.hp + " HP or less." : "") + "</li></ul>" +
      '<dl class="help-grid"><dt>Move</dt><dd>Stick / WASD</dd><dt>Attack · Shove</dt><dd>Attack · Shove / Space · X</dd>' +
      "<dt>Use, buy, reinforce</dt><dd>Tap it / F</dd><dt>Weapons</dt><dd>Belt slot / 1–4</dd><dt>Bandage</dt><dd>Health / R</dd></dl></div>" +
      (first ? button("Start", "waves-intro", false, "primary") : ""), first ? "eva-intro" : "help");
    if (first) body.querySelector('[data-action="waves-intro"]')?.focus();
  }
  function showEvaIntro(mode) {
    if (read(arcadeGuideKey) === "1") {
      Sim.notify(state, (Data.modes[mode]?.demo ? "Keep Eva safe for 20 waves. " : "Keep Eva safe in her bedroom. ") + "Buy at the vending machine between waves. Help (?) has the rules.", true);
      return;
    }
    write(arcadeGuideKey, "1");
    arcadeGuide(mode, true);
  }
  function startWaves(mode) {
    forget(slotKey(mode));
    write(arcadeKey, mode);
    const previous = $("difficulty").value;
    runLevel = null;
    $("difficulty").value = mode; $("start-point").value = "shelter";
    start(false, true);
    if (state.world.npc?.mode === "asleep") showEvaIntro(mode);
    $("difficulty").value = previous;
    rememberSetup();
  }
  function deathSummary() {
    deathOfferUntil = null;
    if (arcade() && state.waves) { forget(slotKey()); arcadeTitle(); return arcadeOver(); }
    const checkpoint = read(permadeathKey) !== "1" && dayCheckpoint();
    show("Your story ends here", "<p>" + esc(state.player.name) + " survived until day " + day() + " at " + time(state.minutes) +
      " and killed " + state.kills + " infected.</p>" +
      (state.waves ? "<p>Reached wave " + state.waves.wave + " with " + state.waves.kills + " wave kills. Best: wave " + bestWave() + ".</p>" : "") +
      "<p>Cause of death: " + esc(state.deathCause || "unknown causes") + ".</p>" +
      (afterlifeResult ? "<p>After death: " + esc(afterlifeResult) + "</p>" : "") +
      (assistsOn() ? "<p>Assists on</p>" : "") +
      (keepJournal() ? '<p class="journal-note">' + esc(state.player.name) + "'s journal survives: the next survivor starts with half of what they learned.</p>" : "") +
      '<div class="item-actions death-actions">' + (checkpoint ? button("Restart day " + checkpoint.day, "restart-day", false, "primary") : "") +
      button("Back to main menu", "new", false, checkpoint ? "" : "primary") + button("Share your run", "share-run") +
      (testerTools ? button("Playtest report", "playtest") : "") + button("Export save", "export") + "</div>", "dead");
    body.querySelector(checkpoint ? '[data-action="restart-day"]' : '[data-action="new"]').focus();
  }

  function skipAfterlife() {
    afterlifeResult = "";
    state.afterlifePending = false;
    save();
    deathSummary();
  }

  function endAfterlife() {
    if (afterlifeDemo) {                               // test link: back to the title, nothing was saved
      afterlifeDemo = false;
      afterlife = null;
      resetInput();
      return titleScreen();
    }
    afterlifeResult = Afterlife.summary(afterlife) || (afterlife ? "you stopped moving." : "");
    afterlife = null;
    resetInput();
    updateHud();
    deathSummary();
  }

  function afterlifeAction(kind) {
    if (afterlife) Afterlife.action(afterlife,kind);
  }

  // Replacing a saved run takes a second tap within a few seconds. No browser confirm(): embedded pages (and some
  // app views) answer it with "no" without showing it, which made New game do nothing.
  let newRunArmedUntil = 0, newRunLabelTimer = null;
  let runLevel = null, levelMode = "story", levelConfirmed = false;
  function confirmNewRun() {
    if ($("continue-btn").hidden || levelConfirmed) return true;
    const label = $("new-game-label");
    if (performance.now() < newRunArmedUntil) {
      newRunArmedUntil = 0; clearTimeout(newRunLabelTimer);
      label.textContent = "Start a new game"; label.classList.remove("warn");
      return true;
    }
    newRunArmedUntil = performance.now() + 6000;
    label.textContent = "Tap again to replace your saved run. Export it first if you want to keep it.";
    label.classList.add("warn");
    clearTimeout(newRunLabelTimer);
    newRunLabelTimer = setTimeout(() => { label.textContent = "Start a new game"; label.classList.remove("warn"); }, 6000);
    return false;
  }

  function start(longHaul = false, confirmed = false) {
    if (!traitsReady()) return;
    if (longHaul && !confirmed && !read(prologueKey) && $("continue-btn").hidden) {   // first Easy game: the prologue first, with Skip
      if (!confirmNewRun()) return;
      return startPrologue(() => start(true, true));
    }
    const preset = longHaul ? "longhaul" : $("difficulty").value;
    const role = $("role").value, startPoint = longHaul ? "shelter" : $("start-point").value;
    const profile = survivorProfile("setup");
    const seedInput = $("world-seed"), enteredSeed = seedInput.value.trim();
    if (enteredSeed && !/^\d{1,9}$/.test(enteredSeed)) { seedInput.reportValidity(); return; }
    if (!confirmed && !confirmNewRun()) return;
    wakeSound();
    if (longHaul) {
      $("difficulty").value = preset;
      $("start-point").value = startPoint;
      $("guide-enabled").checked = true;
      write(guideKey, "1");
      setNavigation("locations");
    }
    const seed = enteredSeed ? Number(enteredSeed) : Math.floor(Math.random()*1000000000);
    const run = Sim.createControl(preset, role, startPoint, preset === "custom" ? customRules : undefined, {...profile,seed});
    if (!Data.modes[preset]?.parallel) applyJournal(run);   // arcade runs never read or spend the survival journal
    run.difficultyOptions = Sim.difficultyOptions(run, longHaul ? savedAssists() : levelSettings());
    runLevel = null;
    run.pinStory = preset !== "longhaul";
    // Objective help belongs to the run, never to the last mode played: Easy guided, Story standard, others from the toggle.
    run.assist = preset === "longhaul" ? "guided" : preset === "campaign" || $("guide-enabled").checked ? "standard" : "off";
    run.waypoint = "";
    activate(run);
    if (longHaul && confirmed && read(prologueKey)) Sim.notify(run, Data.prologue.easyLead);   // after the prologue: Easy's real first job
    rememberSetup();
    write(startChoiceKey, "advanced");
    save();
  }

  // Every start path refuses an unpaid or contradictory trait selection instead of silently dropping it.
  function traitsReady() {
    if (!$("start-btn").disabled) return true;
    $("advanced-start").open = true;
    $("setup-survivor").open = true;
    for (const group of $("setup-survivor").querySelectorAll("details.survivor-customization")) group.open = true;
    $("trait-points").scrollIntoView?.({block:"center"});
    return false;
  }

  // Main menu primary action: the story campaign with the recommended setup (shelter start, marked map, beginner hints).
  function startStory(confirmed = false) {
    if (!traitsReady()) return;
    if (confirmed !== true && !read(prologueKey) && !read(openingKey) && $("continue-btn").hidden) {   // first game: offer the prologue, never impose it
      if (!confirmNewRun()) return;
      const P = Data.prologue;
      show(P.title, "<p>" + P.offer + "</p>" + '<div class="item-actions">' + button("Play the prologue", "prologue-story", false, "primary") +
        button("Start the story", "story-direct") + "</div>", "prologue-offer");
      return;
    }
    $("difficulty").value = "campaign";
    $("start-point").value = "shelter";
    showStartDetail();
    start(false, confirmed === true);
    // First story run with guidance on: a short guided first fight before the torn pages (Data.opening).
    if (active() && !read(openingKey) && $("guide-enabled").checked && Sim.startOpening(state)) { updateHud(); save(); }
    else if (active() && Sim.giveFirstLead(state)) { updateHud(); save(); }   // no opening: Eva's lead straight away
    if (active()) { write(startChoiceKey, "story"); $("advanced-start").open = false; } // next visit: options stay folded
  }

  function startRecommended() {
    if (!traitsReady() || !confirmNewRun()) return;
    const skip = read(skipKey);
    wakeSound();
    setNavigation("locations");
    const run = Sim.createRecommended(Math.floor(Math.random() * 1000000000), $("playtest-enabled").checked,
      skip ? Number(skip) : null, levelSettings());
    runLevel = null;
    Object.assign(run.player,survivorProfile("setup"));
    run.traitEffects = Data.traitLoadout(run.player.traits).effects;
    applyJournal(run);
    activate(run);
    write(skipKey, "");
    write(startChoiceKey, "recommended");
    $("advanced-start").open = false;
    save();
  }

  function showStartDetail() {
    $("start-detail").textContent = Data.control.starts[$("start-point").value]?.detail || "";
    const role = Data.roles[$("role").value];
    $("background-detail").textContent = role?.desc || "";
    $("background-kit").textContent = [
      ...Object.entries(role?.levels ?? {}).map(([id,n]) => Data.skills[id].name + " Lv. " + n),
      ...Object.entries(role?.kit ?? {}).map(([id,n]) => Data.items[id].name + " ×" + n)
    ].join(" · ");
    const preset = $("difficulty").value;
    const rules = Data.worldRules(preset, preset === "custom" ? customRules : null);
    const pip = n => Math.max(1, Math.min(5, Math.round(n)));
    const combat = pip(rules.count * rules.damage / 2100);
    const scarcity = pip((180 - rules.loot) / 27);
    const needs = pip(rules.needs / 33 + (rules.weather === "rain" ? .6 : 0) + (rules.powerDays === 0 ? .4 : 0));
    $("preset-summary").textContent = (Data.modes[preset]?.desc ?? "Your saved world rules.") + " " +
      (Data.modeAdvice[preset] ?? "") + " Combat " + combat + "/5 · Scarcity " + scarcity + "/5 · Needs " + needs + "/5.";
  }

  // Story and Survival ask for one of four levels first (game-ui-ux: one focused choice, last pick focused). The picked
  // level fills the same run options as Pause > Settings > Difficulty and assists; the advanced start keeps its own assists.
  const levelSettings = () => Data.difficultyLevels[runLevel] ? {...Data.difficultyLevels[runLevel].settings} : savedAssists();
  const lastLevel = () => Object.hasOwn(Data.difficultyLevels, read(levelKey)) ? read(levelKey) : "normal";

  // Pixel-art level badge drawn in code: 0-3 skulls (a heart for Calm), 1px dark outline round every shape.
  const levelSprites = {
    skull:[".XXXXX.","XXXXXXX","XooXooX","XooXooX","XXXoXXX",".XXXXX.",".X.X.X."],
    heart:[".XX.XX.","XXXXXXX","XXXXXXX",".XXXXX.","..XXX..","...X..."]
  };
  function levelIcon(level) {
    const shapes = level.skulls ? Array(level.skulls).fill(levelSprites.skull) : [levelSprites.heart];
    const cells = new Map();
    shapes.forEach((rows, i) => rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c !== ".") cells.set((1 + i * 8 + x) + "," + (1 + y), c === "o" ? "#2a1512" : level.colour);
    })));
    const width = shapes.length * 8 + 1, height = 9;
    let rects = "";
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const key = x + "," + y;
      const near = [-1,0,1].some(dy => [-1,0,1].some(dx => cells.has((x + dx) + "," + (y + dy))));
      const fill = cells.get(key) ?? (near ? "#0b0909" : "");
      if (fill) rects += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="' + fill + '"/>';
    }
    return '<svg class="level-icon" viewBox="0 0 ' + width + " " + height + '" width="' + width * 3 + '" height="' + height * 3 +
      '" shape-rendering="crispEdges" aria-hidden="true">' + rects + "</svg>";
  }

  function chooseLevel(mode) {
    if (!traitsReady() || !confirmNewRun()) return;
    levelMode = mode;
    const last = lastLevel();
    show("Choose difficulty", '<p class="level-mode">' + (mode === "story" ? "Story campaign" : "Survival") + "</p>" +
      '<div class="level-grid">' + Object.entries(Data.difficultyLevels).map(([id, level]) =>
        '<button type="button" class="level-button' + (id === last ? " chosen" : "") + '" data-action="level-pick" data-level="' + id +
        '" style="--level:' + level.colour + '"' + (id === last ? ' aria-current="true"' : "") + ">" + levelIcon(level) +
        '<span class="level-name">' + level.name + '</span><span class="level-detail">' + level.detail + "</span></button>").join("") +
      '</div><p class="level-note">You can change it later in Pause, Settings, Difficulty and assists.</p>', "level-pick");
    body.querySelector('[data-level="' + last + '"]')?.focus({preventScroll: true});
  }

  function pickLevel(id) {
    if (!Object.hasOwn(Data.difficultyLevels, id)) return;
    write(levelKey, id);
    runLevel = id;
    close(false);
    levelConfirmed = true;            // the saved-run warning was already answered before the picker opened
    try { levelMode === "story" ? startStory() : startRecommended(); } finally { levelConfirmed = false; }
  }

  function savedAssists() {
    try {
      const value = JSON.parse(read(assistsKey));
      return value && typeof value === "object" ? value : {};
    } catch { return {}; }
  }

  function assistsOn() {
    const options = state.difficultyOptions;
    return Boolean(options && (options.aim !== "off" || Object.values(options.assists).some(Boolean)));
  }

  function difficultyPanel(inRun = false) {
    const chosen = inRun ? state : {difficulty:$("difficulty").value};
    const options = inRun ? state.difficultyOptions ?? Sim.difficultyOptions(state,{director:false}) :
      Sim.difficultyOptions(chosen,savedAssists());
    const checks = Object.entries(Data.assistFields).map(([id,label]) =>
      '<label class="onboarding-option"><input type="checkbox" name="' + id + '"' +
      (options.assists[id] ? " checked" : "") + '> ' + label + '</label>').join("");
    const select = (name, label, values, selected) => '<label>' + label + '<select name="' + name + '">' +
      Object.entries(values).map(([id,text]) => '<option value="' + id + '"' +
      (selected === id ? " selected" : "") + '>' + text + '</option>').join("") + '</select></label>';
    show(inRun ? "Difficulty and assists" : "New run assists",
      "<p>Assists work with any preset and leave story progress available.</p>" +
      '<form id="difficulty-form" data-run="' + inRun + '">' + checks + '<div class="rules-grid">' +
      select("aim","Touch aim assist",{off:"Off",light:"Light",strong:"Strong"},options.aim) +
      select("director","Adaptive hordes",inRun ? {on:"On",off:"Off"} : {default:"Preset default",on:"On",off:"Off"},
        !inRun && typeof savedAssists().director !== "boolean" ? "default" : options.director ? "on" : "off") +
      (inRun ? select("pressure","Damage, needs and horde pressure",{low:"Lower",standard:"Standard",high:"Higher",extreme:"Much higher"},options.pressure) : "") +
      '</div><div class="item-actions"><button type="submit" class="small-button primary">Apply</button></div></form>',
      "difficulty-options");
  }

  function applyDifficulty(event) {
    event.preventDefault();
    const form = new FormData(event.target);
    const settings = Object.fromEntries(Object.keys(Data.assistFields).map(id => [id, form.has(id)]));
    settings.aim = form.get("aim");
    if (form.get("director") !== "default") settings.director = form.get("director") === "on";
    if (event.target.dataset.run === "true") {
      settings.pressure = form.get("pressure");
      if (!Sim.setDifficulty(state, settings)) {
        // A second tap confirms (no browser confirm(): embedded pages answer it with "no").
        // event.target is the <form>; only its submit button may change label, never the whole form.
        const button = event.submitter ?? event.target.querySelector('button[type="submit"]');
        if (!button) return;
        if (button.dataset.armed !== "yes") {
          button.dataset.armed = "yes"; button.dataset.label ??= button.textContent;
          button.textContent = "Tap again: more damage, faster needs and more hordes for this run";
          setTimeout(() => { button.dataset.armed = ""; button.textContent = button.dataset.label; }, 6000);
          return;
        }
        button.dataset.armed = "";
        if (!Sim.setDifficulty(state, settings, true)) return;
      }
      close();
      updateHud();
    } else {
      write(assistsKey, JSON.stringify(settings));
      close(false);
      $("setup-assists").focus();
    }
  }

  function rememberSetup() {
    const profile = survivorProfile("setup");
    write(setupKey, JSON.stringify({preset:$("difficulty").value, role:$("role").value, start:$("start-point").value,
      seed:$("world-seed").value, profile, customBase, customRules}));
  }

  function worldRulesEditor(reset = false) {
    const current = $("difficulty").value;
    ruleBase = current === "custom" ? customBase : current;
    const rules = Data.worldRules(ruleBase, !reset && current === "custom" ? customRules : null);
    const inputs = Object.entries(Data.ruleFields).map(([id, field]) => {
      const inputId = "rule-" + id;
      const input = field.choices ? '<select id="' + inputId + '">' + Object.entries(field.choices).sort(([a], [b]) => field.numeric ? a - b : 0).map(([value, label]) =>
        '<option value="' + value + '"' + (String(rules[id]) === value ? " selected" : "") + ">" + label + "</option>").join("") + "</select>" :
        '<input type="number" id="' + inputId + '" min="' + field.min + '" max="' + field.max + '" value="' + rules[id] + '" required inputmode="numeric">';
      return '<label for="' + inputId + '">' + field.label + input + "</label>";
    }).join("");
    show("World rules", "<p>Based on " + Data.modes[ruleBase].name + ". The next new run will use your saved settings.</p>" +
      '<form id="rules-form"><div class="rules-grid">' + inputs + '</div>' +
      '<p class="rules-note">Utility cuts · 0 starts without service. −1 keeps it on.</p><div class="item-actions">' +
      '<button class="small-button primary" type="submit">Apply custom rules</button>' + button("Reset to " + Data.modes[ruleBase].name, "reset-rules") +
      "</div></form>", "rules");
  }

  function applyWorldRules(event) {
    if (event.target.id !== "rules-form") return;
    event.preventDefault();
    const values = Object.fromEntries(Object.entries(Data.ruleFields).map(([id, field]) => {
      const value = $("rule-" + id).value;
      return [id, !field.choices || field.numeric ? Number(value) : value];
    }));
    customBase = ruleBase;
    customRules = Data.worldRules(ruleBase, values);
    $("difficulty").value = "custom";
    rememberSetup();
    showStartDetail();
    close(false);
    $("rules-btn").focus();
  }

  // An imported save opens paused (the dialog stops the simulation) with where, when and how the survivor is.
  function importSummary() {
    const p = state.player, region = Regions.definitions[state.world.region].name, wounds = p.wounds.filter(w => !w.bandaged).length;
    const near = Sim.threats(state).length, goal = Sim.pinnedGoal(state);
    show("Save imported", "<p>" + esc(region) + " · Day " + day() + " · " + String(Math.floor(state.minutes % 1440 / 60)).padStart(2, "0") + ":" + String(Math.floor(state.minutes % 60)).padStart(2, "0") + "</p>" +
      "<p>Health " + Math.ceil(p.hp) + " · " + (wounds ? wounds + (wounds === 1 ? " open wound" : " open wounds") : "no open wounds") +
      (p.fracture > 0 ? " · broken leg" : "") + (near ? " · " + near + (near === 1 ? " infected" : " infected") + " close by" : "") + "</p>" +
      (typeof goal === "string" ? "<p>" + esc(goal) + "</p>" : "") +
      "<p>The game is paused. Nothing moves until you resume.</p>" + button("Resume", "resume", false, "primary"), "import-summary");
  }

  // Continue says what it will do: a survivor who died shows the summary, a living one resumes.
  function continueLabel() {
    let dead = false;
    try { dead = JSON.parse(read(storageKey) || savedText || "null")?.mode === "dead"; } catch {}
    const btn = $("continue-btn");
    btn.innerHTML = '<svg class="icon"><use href="#play"/></svg> ' + (dead ? "View summary" : "Continue") + ' <svg class="icon end-icon"><use href="#arrow"/></svg>';
    btn.title = dead ? "Your last survivor died. See the summary, or start a new game below." : "Resume your saved game.";
  }

  function resumeSaved() {
    try {
      const primary = read(storageKey) || savedText;
      const s = Sim.restore(JSON.parse(primary));
      validatedSave = primary;
      activate(s);
      const destination = Sim.destination(state);
      Sim.notify(state, state.world.generator === 1 ? "Recovered an early save." :
        "Day " + day() + " · Health " + Math.ceil(state.player.hp) + (destination ? " · Destination " + destination.name : ""));
      wakeSound();
    } catch {
      try {
        activate(Sim.restore(JSON.parse(read(backupKey))));
        Sim.notify(state, "Recovered the previous save.");
      } catch { show("Save unavailable", "<p>This save is incompatible or damaged. Import an earlier save or start a new game.</p>" + button("Import", "import"), "save"); }
    }
  }

  // The assistant terminal (amigo1.lockdown-chat): a short chat with five prompts; the sim keeps the log and the pause.
  function aiChat() {
    const chat = state.campaign.chat, A = Data.aiChat, waiting = chat.until > Date.now();
    const lines = chat.log.map(l => '<p class="item-meta"><strong>' + (l.who === "you" ? "You" : "Patchwork") + ':</strong> ' + esc(l.text) + '</p>').join("");
    const left = Math.max(0, A.prompts - chat.used);
    const suggestions = Sim.aiSuggestions(state, Date.now()).map((text, i) => '<button type="button" class="small-button" data-action="ai-suggest" data-index="' + i + '"' + (waiting ? " disabled" : "") + '>' + esc(text) + '</button>').join("");
    show("Assistant terminal", lines + (chat.done ? '<p>The terminal is quiet.</p>' + button("Back", "resume") :
      '<p>' + (waiting ? "Out of tokens. Try again in " + Math.ceil((chat.until - Date.now()) / 60000) + " min, then send a prompt to resume." : "Prompts left: " + left) + '</p>' +
      '<div class="ai-suggest">' + suggestions + '</div>' +
      '<form id="ai-form" class="ai-form"><input id="ai-input" maxlength="200" autocomplete="off" aria-label="Prompt" placeholder="Type a prompt"><button class="small-button primary" type="submit"' + (waiting ? " disabled" : "") + '>Send</button></form>' + button("Back away", "resume")), "ai-chat");
    $("ai-input")?.focus();
  }

  function show(title, html, view) {
    resetInput();
    state.target = null; state.interaction = null; state.player.path = [];
    state.dash = false;
    if (state.player.vehicle) Sim.brake(state);
    $("dialog-title").textContent = title;
    body.innerHTML = html;
    if (dialogView !== view) dialog.scrollTop = 0;
    dialogView = view;
    $("close-dialog").hidden = view === "crossing";
    dialog.classList.toggle("wide", ["bag", "gear", "craft", "research", "rules", "map"].includes(view));
    if (!dialog.open) { dialog.showModal(); uiSound("uiOpen"); }
  }

  function close(checkpoint = true) {
    if (crossing) return;
    if (checkpoint && state.mode === "dead" && !afterlife) {
      if (dialogView === "afterlife-offer") return skipAfterlife();
      if (dialogView === "dead") return titleScreen();
      if (dialogView === "playtest") return deathSummary();
    }
    dialog.close();
    dialogView = null;
    uiSound("uiClose");
    resetInput();
    if (checkpoint && active()) save();
  }

  function menu() {
    if (lesson) return endLesson();
    if (!save()) {
      show("Keep a copy of your game", "<p>The browser rejected the local save. Export your game to keep this session.</p>" +
        button("Export save", "export", false, "primary") + " " + button("Resume", "resume"), "save");
      return;
    }
    titleScreen();
  }

  // Title with a saved run: Continue and "Start a new run"; the new-game choices open from that button (always open
  // when there is no save). `open` true shows them and moves focus to Story campaign.
  function showNewRunChoices(open) {
    let dead = false;                                   // after a death the new run is the main action: keep the choices open
    try { dead = JSON.parse(read(storageKey) || savedText || "null")?.mode === "dead"; } catch {}
    const saved = !$("continue-btn").hidden && !dead;
    // First time here (no saved run, introduction not played): offer Easy first. Buyers who die in the first minutes ask for refunds.
    $("easy-first-btn").hidden = $("easy-first-detail").hidden = !$("continue-btn").hidden || Boolean(read(introKey));
    $("new-run-btn").hidden = !saved || open;
    document.querySelector(".hero-setup").classList.toggle("new-closed", saved && !open);
    if (open) requestAnimationFrame(() => { $("new-game-label").scrollIntoView({block: "nearest"}); $("story-btn").focus({preventScroll: true}); });
  }

  // Pause > Start a new run: save this run (Continue keeps it) and open the title screen at "Start a new game".
  function newRunMenu() {
    menu();
    if (state.mode !== "menu") return;
    showNewRunChoices(true);
  }

  // game-ui-ux: focus the primary action (Continue, else Easy on a first visit, else Story campaign), on load and on return.
  function focusTitle() {
    if ($("hero").hidden || dialog.open) return;
    ($("continue-btn").hidden ? $("easy-first-btn").hidden ? $("story-btn") : $("easy-first-btn") : $("continue-btn")).focus({preventScroll:true});
  }

  function titleScreen() {
    if (lesson) return endLesson();
    close(false);
    state.mode = "menu";
    $("hero").hidden = false;
    $("advanced-start").open = read(startChoiceKey) === "advanced";
    requestAnimationFrame(focusTitle);
    $("intro-btn").textContent = read(introKey) ? "Replay controls tutorial" : "Controls tutorial";
    $("continue-btn").hidden = !savedText && !read(backupKey);
    showNewRunChoices(false);
    continueLabel();
    if (state.controlStart) $("start-point").value = state.controlStart;
    if (!arcade()) $("difficulty").value = state.difficulty;   // an arcade run never becomes the New game preset
    if (state.difficulty === "custom") customRules = state.rules;
    arcadeTitle();
    $("role").value = state.role;
    setSetupSurvivor(state.player);
    showStartDetail();
    updateHud();
    if (demoMode) demoTitle();
  }

  function wakeSound() {
    if (muted) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      if (!audio) {
        audio = new Context();
        Soundscape.preload(audio);
      }
      if (audio.state === "suspended") audio.resume().catch(() => {});
    } catch { /* Audio is optional. */ }
  }


  // Ambience, room reverb and the moments the interface marks with a sound. Runs every frame; sound is optional.
  const smallRooms = new Set(["Bathroom", "Toilets", "Storage", "Ticket booth", "Projection booth", "Closet", "Pantry"]);
  let nextThunder = 0, nextHowl = 0, goalsDone = null, lastInput = -1e9, lastNotice = null;
  // Every menu, panel and HUD button just clicks (playtest: GUI and menus are only a click, never a tone or chime);
  // the in-game action buttons (attack, use, shove, run, sneak, search) make their own action sounds instead.
  const actionButtons = new Set(["touch-attack", "touch-use", "touch-shove", "touch-run", "attack-btn", "shove-btn", "sneak-btn", "run-btn", "search-btn"]);
  document.addEventListener("click", event => {
    lastInput = performance.now();
    const button = event.target.closest?.("button");
    if (button && !button.disabled && !actionButtons.has(button.id)) uiSound(button.classList.contains("primary") ? "uiConfirm" : "uiClick");
  }, true);
  document.addEventListener("keydown", () => { lastInput = performance.now(); }, true);
  // One tap is one click: a panel opening or closing in the same moment as the button's own click does not click again.
  let lastUiSound = -1e9;
  function uiSound(kind) {
    const now = performance.now();
    if (muted || !audio || now - lastUiSound < 120) return;
    lastUiSound = now;
    Soundscape.play(audio, {kind, x: 0, y: 0}, {x: 0, y: 0});
  }
  function updateSoundscape() {
    if (!audio || muted) return;
    if (afterlife || !active()) { Soundscape.ambience(audio, {}); Soundscape.setIndoor(audio, false); return; }
    const p = state.player, world = state.world, tile = World.tileAt(world, p.x, p.y);
    const building = tile?.building ? world.buildings.find(b => b.id === tile.building) : null;
    const below = world.underground, inside = Boolean(building) || below;
    Soundscape.setIndoor(audio, inside);
    Soundscape.setRoom(audio, below ? "cave" : !building ? "outdoors" : smallRooms.has(tile.room) ? "small-room" :
      building.type === "cinema" ? "cinema-hall" : "house");
    const raining = state.weather === "Rain", heavy = raining && state.rules.weather === "rain";
    const clock = state.minutes % 1440, night = clock < 390 || clock >= 1200, levels = {};
    if (!below) {
      const wind = inside ? .3 : 1;
      // One real wind recording at three strengths; storms add howling gusts now and then.
      levels.windBreeze = (heavy ? 1 : raining ? .9 : .8) * wind;
      if (heavy) levels.rainHeavy = inside ? 0 : 1;
      else if (raining) levels.rainLight = inside ? 0 : 1;
      if (raining && inside) { levels.rainIndoor = heavy ? .45 : .15; levels.drip = .05; }   // on the roof: well under the rain outside
      if (night && !raining) levels.night = inside ? .3 : 1;
    } else levels.drip = .5;
    const flames = [...(state.fires ?? []).filter(f => f.until > state.elapsed).map(f => [f, 1]),
      ...world.objects.filter(o => o.kind === "campfire" && o.active).map(o => [o, .5])];
    levels.fire = Math.max(0, ...flames.map(([f, strength]) => strength * Math.max(0, 1 - Math.hypot(f.x - p.x, f.y - p.y) / 8)));
    levels.generatorRun = Math.max(0, ...world.objects.filter(o => o.kind === "generator" && o.running).map(o => Math.max(0, 1 - Math.hypot(o.x - p.x, o.y - p.y) / 14)));
    if (p.vehicle) levels.engine = {level: .9, rate: .8 + Math.min(1.4, (p.driveSpeed ?? 0) / 6.2 * 1.4)};
    Soundscape.ambience(audio, levels);
    const now = state.elapsed;
    if (raining && !below && now >= nextHowl) {
      if (nextHowl) Soundscape.play(audio, {kind: "windHowl", x: p.x, y: p.y, muffled: inside}, p);
      nextHowl = now + (heavy ? 18 : 45) + Math.random() * 30;
    }
    if (heavy && !below && now >= nextThunder) {
      if (nextThunder) Soundscape.play(audio, {kind: Math.random() < .3 ? "thunderNear" : "thunderFar", x: p.x, y: p.y, muffled: inside}, p);
      nextThunder = now + 35 + Math.random() * 45;
    }
    if (state.notice !== lastNotice) {
      // Only for a refusal of your own action, never in a fight (hits and wounds post danger notices too).
      const fighting = world.enemies.some(z => z.hp > 0 && z.alert > 0 && Math.hypot(z.x - p.x, z.y - p.y) < 10);
      if (state.notice?.danger && performance.now() - lastInput < 400 && !fighting) uiSound("uiClick");   // a click, not a bleep
      lastNotice = state.notice;
    }
    const done = state.campaign?.completed.length ?? 0;
    if (goalsDone !== null && done > goalsDone) uiSound("uiNotify");
    goalsDone = done;
  }

  function syncSound() {
    if (muted && audio) Soundscape.stop(audio);
    $("sound-icon").setAttribute("href", muted ? "#mute" : "#volume");
    const control = $("sound-btn");
    control.setAttribute("aria-label", "Sound effects");
    control.setAttribute("aria-pressed",String(!muted));
    control.title = muted ? "Enable sound effects" : "Mute sound effects";
  }

  function objectives() {
    if (state.longHaul) return Sim.longHaulGoals(state);
    if (Sim.isCampaign(state)) { // the next four campaign goals, starting with the first one not done
      const goals = Sim.campaignGoals(state), first = Math.max(0, Math.min(goals.findIndex(g => !g.done), goals.length - 4));
      return goals.slice(first < 0 ? goals.length - 4 : first, (first < 0 ? goals.length - 4 : first) + 4);
    }
    const reserves = state.flags.supplies;
    return [
      {done: state.flags.barricade, text: "Protect the shelter", detail: "Barricade a door or window."},
      {done: reserves, text: "Stockpile supplies", detail: "Gather 4 food items and 3 bottles of water."},
      {done: state.flags.rescued, text: "Find another survivor", detail: "Help Eva at the clinic to the north."},
      {done: state.flags.radio, text: "Make contact", detail: "Repair the shelter radio."}
    ];
  }

  function objectiveHtml() {
    return objectives().map(o => '<div class="objective ' + (o.done ? "done" : "") + '"><i></i><div>' + o.text + "<small>" + o.detail + "</small></div></div>").join("");
  }

  function skillsHtml() {
    const rows = Object.fromEntries(Object.entries(Data.skills).map(([id, skill]) => {
      const xp = state.player.skills[id] ?? 0, lv = Sim.level(state, id), max = Data.skillMax;
      const floor = Data.skillXp(lv), next = Data.skillXp(lv + 1);
      const detail = lv >= max ? " Maxed." : " " + Math.round((xp - floor) / (next - floor) * 100) + "% to level " + (lv + 1) + ".";
      const inherited = state.player.inherited?.[id] > 0 ? ' <span class="inherited-tag">Inherited</span>' : "";
      return [id, '<div class="effect-row"><b>' + esc(skill.name) + " · LV " + lv + inherited + "</b><p>" + esc(skill.desc) + detail + "</p></div>"];
    }));
    return '<div style="margin-top:14px"><div class="section-label">SKILLS</div>' +
      Object.entries(Data.skillGroups).map(([group,ids]) =>
        '<details><summary>' + esc(group) + '</summary>' + ids.map(id => rows[id]).join("") + '</details>').join("") + "</div>";
  }

  function conditions() {
    const p = state.player, list = Sim.moodles(state);
    if (p.exposure) list.unshift({label:"Viral infection",level:4});
    if (p.resting) list.push({label:"Resting",level:1});
    if (Sim.cinemaBuff(state)) list.push({label:"Idol's luck",level:1});
    if (state.blueprint) list.push({label:"Build mode",level:1});
    const {pending,time} = state.atmosphere;
    if (pending) list.unshift({label:"Horde · " + Math.max(1,Math.ceil(pending.due-time)) + "s",level:4});
    return list;
  }

  // Campaign story objects come first under Use, ahead of world notes and loot, until they are done.
  const storyActions = new Set(["campaign-page", "eva-diary", "cinema-statue", "cinema-note", "grotto-plate", "westfields-ledger", "vic-diary", "ai-terminal"]);
  const storyTarget = o => Boolean(o && storyActions.has(o.action) && o.active !== false &&
    (o.action === "ai-terminal" ? !state.campaign?.chat.done : o.action === "cinema-statue" ? o.active : !o.read));
  const taskTarget = o => o && (storyTarget(o) || o.action === "travel" || Sim.isSupplyCache(state, o) || Sim.unreadClueAt(state, o) || o.action === "radio" && state.supplyRun === "return" ||
    Chronicle.isUnseen(state.ledger,o) && !Sim.sceneProblem(state,o) || Sim.unreadNote(o) ||
    o.action === "garden" || o.action === "campfire" && Sim.fireBatch(state, o));
  const nearbyExit = () => Sim.nearby(state).find(o => o.action === "travel");

  function nearbyObjects(includeDecor = false) {
    const rank = o => {
      if (o.action === "travel") return -2;
      if ((o.action === "campfire" && Sim.fireBatch(state, o)?.remaining === 0) || Sim.gardenYield(state, o)) return -1;
      if (storyTarget(o)) return -.8;
      if (taskTarget(o)) return -.5;
      return o.action === "loot" && (o.loot.length || Sim.unreadClueAt(state, o)) ? 0 :
        o.action === "door" ? .2 : o.action === "harvest" ? 2 : .5;
    };
    const choices = Sim.nearby(state).filter(o => (o.action || Sim.isFurniture(o)) && (o.action !== "loot" || !o.searched || o.loot.length ||
      Sim.isStash(o) || Sim.unreadClueAt(state, o) || Sim.isSupplyCache(state, o)))
      .sort((a, b) => rank(a) - rank(b) || Sim.distance(state.player, a) - Sim.distance(state.player, b));
    return includeDecor || !choices.some(o => !o.decor) ? choices : choices.filter(o => !o.decor);
  }

  function guidedBat(choices) {
    if ((state.guideStep !== 0 || !$("guide-enabled").checked || Sim.assistLevel(state) === "off") && state.opening?.step !== 0 &&
      !(lesson?.kind === "prologue" && lesson.stage === 1)) return null;
    return choices.find(o => o.kind === "drop" && !o.corpse &&
      o.loot.length === 1 && o.loot[0].id === "bat");
  }

  function interactionLabel(o) {
    if (Sim.isSeat(o)) return "Sit";
    if (Sim.isFurniture(o)) return "Furniture";
    if (o.kind === "car") return "Vehicle";
    if (o.action === "loot") return "Loot";
    if (o.action === "door") return o.kind === "fence" ? "Fence" : o.boards ? "Barricade" :
      o.broken ? "Manage" : o.locked ? "Locked" : o.latched ? "Window" : o.open ? "Close" : "Open";
    if (o.action === "bed") return Sim.sleepReady(state) ? "Sleep" : "Rest";
    return ({bed:"Rest", barrel:"Collector", campfire:"Campfire", radio:"Radio", garden:"Garden", tap:"Tap", generator:"Generator",
      harvest:"Chop", dismantle:"Salvage", workbench:"Build", travel:"Cross", spring:"Fill", forage:"Forage", fish:"Fish",
      "ledger-record":"Read", "ledger-event":"Investigate", "ledger-desk":"Dispatch",fungus:"Inspect",mushroom:"Inspect","field-note":"Read","campaign-page":"Read","grotto-plate":"Read","westfields-ledger":"Read","ai-terminal":"Talk","vic-diary":"Read","cinema-statue":"Take","eva-diary":"Read","cinema-note":"Read","ironworks-terminal":"Read","ironworks-cage":"Dismantle",crib:"Look",landmark:"Look",vending:"Buy"}[o.action] || "Use");
  }

  function canTalk() {
    const n = state.world.npc;
    return n.hp > 0 && Sim.distance(state.player, n) <= 1.85 && Sim.lineOfSight(state, state.player, n);
  }

  const htmlCache = new Map();
  function setHtml(id, html) {
    if (htmlCache.get(id) === html) return;
    htmlCache.set(id, html);
    $(id).innerHTML = html;
  }

  // The objective line: Easy names the job in hand and the day count, Story and others their pinned goal, Survival nothing.
  // Waves: the stash opens between waves (sim.js updateWaves). Buying spends points; "Next wave now" skips the countdown.
  let waveShopOpen = false;
  // The vending machine in the farmhouse is the shop: walk up to it between waves (and before the first). Locked during a wave.
  // Runs saved on the first arcade layout have no machine: their break keeps the Stash button (summary and Pause).
  const noVending = () => arcade() && state.waves?.phase === "intermission" && !state.world.objects.some(o => o.action === "vending");
  function vendingMachine() {
    if (state.waves?.phase === "intermission") return waveShop();
    Sim.notify(state, "The vending machine is locked during a wave. Clear it first.", true);
    updateHud();
  }
  function waveShop() {
    const w = state.waves;
    const short = price => w.points < price ? " · need " + (price - w.points) + " more" : "";   // why a purchase is unavailable
    const rows = Data.waves.stash.map(item => button(Data.items[item.id].name + (item.qty > 1 ? " ×" + item.qty : "") + " · " + item.price + " pts" + short(item.price), "wave-buy-" + item.id, w.points < item.price)).join("");
    const box = button("Mystery box · " + Data.waves.box.price + " pts" + short(Data.waves.box.price), "wave-box", w.points < Data.waves.box.price);
    const held = state.player.bag.find(item => Data.items[item.id].damage && (state.player.weaponUid === undefined ? item.id === state.player.weapon : item.uid === state.player.weaponUid));
    const pap = button(held && !held.pap ? "Pack-a-Punch " + Data.items[held.id].name + " · " + Data.waves.pap.price + " pts" : "Pack-a-Punch (unavailable)", "wave-pap", !held || held.pap || w.points < Data.waves.pap.price);
    waveShopOpen = true;
    show("Groceries Shopping", "<p>" + w.points + " points · " + (w.wave ? "wave " + (w.wave + 1) : "first wave") + " in " + Math.ceil(Math.max(0, w.timer)) + "s.</p>" +
      '<p class="level-note">Time stops while it is open. Every purchase is saved at once.</p>' +
      rows + box + pap + '<div class="item-actions">' + button("Close", "resume") + button("Next wave now", "wave-start") + "</div>", "waves");
  }
  // End of a wave: what it took, then the choice to prepare the house or go straight on. Shown once per cleared wave.
  function waveSummary(sum) {
    const w = state.waves, time = Math.floor(sum.seconds / 60) + ":" + String(sum.seconds % 60).padStart(2, "0");
    show("Wave " + sum.wave + " cleared", '<dl class="help-grid">' +
      "<dt>Kills</dt><dd>" + sum.kills + "</dd><dt>Points earned</dt><dd>+" + sum.points + " (clear bonus " + sum.bonus + ")</dd>" +
      "<dt>Total points</dt><dd>" + w.points + "</dd><dt>Time</dt><dd>" + time + "</dd>" +
      "<dt>Your health</dt><dd>" + sum.hp + "%</dd><dt>Eva</dt><dd>" + (sum.eva < 100 ? sum.eva + "% · healed now" : "unhurt") + "</dd></dl>" +
      "<p>Next wave in " + Math.ceil(Math.max(0, w.timer)) + "s. Buy at Groceries Shopping and repair the doors and windows.</p>" +
      '<div class="item-actions">' + button("Prepare the house", "resume", false, "primary") + (noVending() ? button("Stash", "wave-shop") : "") + button("Next wave now", "wave-start") + "</div>", "waves");
  }
  function hudGoal() {
    const rest = state.sleepRun ?? state.waitRun;          // LCZ-037: while asleep or waiting, how long so far and how to stop
    if (rest) {
      const mins = Math.max(0, Math.round(state.minutes - rest.start)), h = Math.floor(mins / 60);
      const span = h ? h + " h " + (mins % 60) + " min" : mins + " min";
      return (state.sleepRun ? "Sleeping · " : "Waiting · ") + span + " · tap or move to " + (state.sleepRun ? "wake up" : "stop waiting");
    }
    if (state.waves) {
      const w = state.waves, left = w.budget + state.world.enemies.filter(z => z.hp > 0 && z.origin === "wave").length;
      if (!w.wave) return "First wave in " + Math.ceil(Math.max(0, w.timer)) + "s · keep Eva safe";
      const evaHp = Math.ceil(state.world.npc?.mode === "asleep" ? state.world.npc.hp : 100);
      const eva = (w.evaThreat ?? 0) > 0 ? "EVA ATTACKED " + evaHp + "% · " : w.evaNear ? "INFECTED NEAR EVA · " : evaHp < 100 ? "Eva " + evaHp + "% · " : "";
      return eva + "Wave " + w.wave + " · " + (w.phase === "intermission" ? "break" : left + " left") + " · " + w.points + " pts" +
        ((w.doublepoints ?? 0) > 0 ? " · DOUBLE POINTS" : "") + ((w.instakill ?? 0) > 0 ? " · INSTA-KILL" : "");
    }
    const run = state.longHaul;
    if (!run) return Sim.pinnedGoal(state) ?? "";
    const next = run.complete ? null : Sim.longHaulGoals(state).find(g => !g.done && g.text !== "Survive 30 days");
    return (next ? next.text + " · " : "") + "Day " + Math.max(1, run.days) + "/30" + (run.complete ? " · complete" : "");   // LCZ-032: never "Day 0/30"
  }

  let hiddenHint = "";
  function updateHud() {
    document.body.classList.toggle("arcade", Boolean(Data.modes[state.difficulty]?.parallel));   // arcade: no journal, no hints
    const phase = state.waves?.phase;
    if (phase !== "intermission" && waveShopOpen) { waveShopOpen = false; if (phase === "active" && dialog.open && dialogView === "waves") close(); }
    const sum = state.waves?.summary;
    if (sum && phase === "intermission" && !sum.shown && !dialog.open) { sum.shown = true; waveSummary(sum); }
    if ((state.waves?.wave ?? 0) >= Data.waves.surviveWave && !Data.modes[state.difficulty]?.demo) { try { localStorage.setItem("clonez-waves-survived", "1"); } catch {} }
    const mapName = $("map-card-name"), regionName = Regions.definitions[state.world.region].name.toUpperCase();
    if (mapName && mapName.textContent !== regionName) mapName.textContent = regionName;
    state.hideNavigation = navigation === "discover";
    $("map-btn").hidden = state.hideNavigation;
    $("map-card").hidden = state.hideNavigation;
    document.body.classList.toggle("in-afterlife",Boolean(afterlife));
    $("afterlife-tools").hidden = !afterlife;
    $("lesson").hidden = !lesson;
    const inRun = active() && !lesson;
    const onScreen = showObjective || Boolean(state.opening);   // the opening always shows its steps and Skip
    const goal = inRun && (onScreen || state.waves || state.sleepRun || state.waitRun) ? hudGoal() : "";   // Arcade: wave and Eva status stay even with objectives off (LCZ-030)
    if (state.flags?.openingDone && !read(openingKey)) write(openingKey, "1");
    const tip = inRun ? Sim.openingHint(state) || (!state.longHaul ? Sim.campaignTip(state) : "") : "";   // campaign: always a next step, whatever the guide toggle says
    const radio = inRun ? Sim.radioChecklist(state) : "";
    const guide = inRun && $("guide-enabled").checked && Sim.assistLevel(state) !== "off";   // Survival: never
    const fullHint = [onScreen ? tip || (guide ? state.longHaul ? Sim.longHaulHint(state) : guideHints[state.guideStep] ?? "" : "") : "", radio].filter(Boolean).join(" · ");
    const hint = fullHint === hiddenHint ? "" : forTouch(fullHint);   // Hide: the hint stays away until the next one comes
    $("hint-hide").hidden = !hint;
    $("onboarding").hidden = !goal && !hint;
    $("opening-skip").hidden = !(inRun && state.opening);
    $("hint-btn").hidden = !(inRun && !state.opening && goal && Sim.assistLevel(state) === "standard");
    if ($("pinned-goal").textContent !== goal) $("pinned-goal").textContent = goal;
    if ($("guide-hint").textContent !== hint) $("guide-hint").textContent = hint;
    if (afterlife) {
      $("move-stick").hidden = false;
      $("touch-controls").hidden = false;
      $("touch-attack").hidden = false;
      $("touch-run").hidden = true;
      $("touch-attack-label").textContent = "Bite";
      $("touch-use-label").textContent = "Grab";
      $("touch-shove-label").textContent = "Groan";
      const objective = afterlife.result ? "" : Afterlife.objective(afterlife);
      const sound = afterlife.result ? "" : afterlife.soundLabel ?? "";
      const ready = Afterlife.ready(afterlife);
      $("touch-attack").classList.toggle("ready",ready === "bite");
      $("touch-use").classList.toggle("ready",ready === "grab");
      if ($("afterlife-objective").textContent !== objective) $("afterlife-objective").textContent = objective;
      if ($("afterlife-sound").textContent !== sound) $("afterlife-sound").textContent = sound;
      const hint = afterlife.clock <= afterlife.messageUntil ? afterlife.message : "";
      if ($("afterlife-text").textContent !== hint) $("afterlife-text").textContent = hint;
      return;
    }
    $("touch-attack-label").textContent = "Attack";
    if (lesson) {
      const prompts = [
        "Move with WASD or the arrows, or drag the movement stick.",
        "Open the shelter crate. Tap it, press F nearby, or use the Use button.",
        "Take a bandage from Nearby. Close inventory when you have it.",
        "Open Pack or press I, then select Backpack to see what you carry.",
        "Close inventory. Something is moving outside the shelter.",
        "Use Attack or Space when you’re in reach. You can punch or pick up and equip the nearby bat.",
        "You’re ready. Start your own run from the title screen."
      ];
      const P = Data.prologue, prologue = lesson.kind === "prologue", line = forTouch(prologue ? prologueText() : prompts[lesson.stage]);
      if ($("lesson-text").textContent !== line) $("lesson-text").textContent = line;
      $("lesson-exit").textContent = prologue ? (lesson.stage < 2 ? P.skip : lesson.then ? P.start : P.finish) :
        lesson.stage === 6 ? "Finish introduction" : "Skip introduction";
    }
    const p = state.player, stats = [["hp", p.hp], ["st", p.stamina], ["food", p.hunger], ["water", p.hydration], ["rest", 100 - p.fatigue]];
    for (const [id, value] of stats) {
      $(id + "-num").textContent = Math.ceil(value);
      $(id + "-bar").style.width = Math.max(0, value) + "%";
    }
    $("day").textContent = "DAY " + String(day()).padStart(2, "0") + " · " + Sim.season(state).short;
    const watch = itemCount("watch") > 0, reading = watch ? Sim.watchReading(state) : null;
    // Without a wristwatch you only know the light (Morning, Afternoon, Evening, Night); the watch shows the exact time.
    $("timer").textContent = watch ? reading.clock + " · " + (reading.left >= 60 ? Math.floor(reading.left / 60) + "h" : reading.left + "m") + (reading.night ? " to dawn" : " to dark") :
      partOfDay(state.minutes);
    $("timer").title = watch ? "Wristwatch: " + reading.text : "Find a wristwatch to know the exact time.";
    $("weather").textContent = state.weather;
    const area = Regions.definitions[state.world.region], zone = World.zoneAt(state.world, p.x, p.y);
    $("location").textContent = state.mode === "menu" ? "COLD VALE" : state.world.region === Regions.home || zone.short === area.name.toUpperCase() ?
      zone.short : area.name.toUpperCase() + " · " + zone.short;
    const car = Sim.vehicle(state);
    $("noise").textContent = car ? "ENGINE · " + Math.round(car.fuel) + "% FUEL" : state.running ? "RUNNING · LOUD" : state.quiet ? "SNEAKING" : "WALKING";
    $("live-tag").hidden = !active();
    $("live-tag").classList.toggle("loud", Boolean(state.running));
    const statuses = conditions(), worst = statuses[0], bar = $("condition-bar");
    $("hud-strip").hidden = !active();
    bar.dataset.level = worst?.level ?? 0;
    const label = worst?.label ?? "Stable";
    const count = statuses.length > 1 ? "+" + (statuses.length-1) : "";
    if ($("condition-summary").textContent !== label) $("condition-summary").textContent = label;
    if ($("condition-count").textContent !== count) $("condition-count").textContent = count;
    const description = "View conditions and injuries. " + (statuses.map(status => status.label).join(", ") || "Stable");
    if (bar.getAttribute("aria-label") !== description) bar.setAttribute("aria-label",description);
    const item = Sim.weapon(state), w = Data.items[item.id];
    const showEquipment = active() && Boolean(car || w);
    $("weapon").hidden = $("condition").hidden = !showEquipment;
    $("weapon").textContent = car ? "Vehicle" : w?.name ?? "";
    $("condition").textContent = car ? Math.round(car.fuel) + "% fuel · " + Math.round(car.hp/1.4) + "% condition" :
      w ? weaponCondition(item) + (w.firearm ? " · " + itemCount(Sim.ammoFor(item.id)) + " rounds" : "") : "";
    $("shove-label").textContent = car ? "Brake" : "Shove";
    $("destination-btn").hidden = !active() || state.hideNavigation;
    $("world-tools").hidden = !active();
    $("roof-toggle").setAttribute("aria-pressed", String(state.roofsHidden));
    $("roof-toggle").setAttribute("aria-label", state.roofsHidden ? "Show roofs" : "Hide roofs");
    $("move-stick").hidden = !active();
    $("touch-controls").hidden = !active();
    $("touch-attack").hidden = !active();
    $("touch-run").hidden = Boolean(car);
    $("touch-run").setAttribute("aria-pressed", String(touchRun));
    $("touch-attack-label").textContent = car ? "Gas" : "Attack";
    $("touch-attack-icon").setAttribute("href", car ? "#arrow" : "#aim");
    $("touch-shove-label").textContent = car ? "Exit" : "Shove";
    $("touch-shove-icon").setAttribute("href", car ? "#exit" : "#shove");
    if (!car) { pedal.gas = pedal.brake = false; }
    const destination = Sim.destination(state);
    $("destination-label").textContent = destination ? destination.name + " · " + Math.round(Sim.distance(state.player,destination)) + " m" : "Choose destination";
    $("zoom-label").textContent = (state.zoom || 1).toFixed(2).replace(/0$/,"") + "×";
    $("carry").textContent = formatWeight(Sim.weight(p.bag)) + " / " + Sim.capacity(state) + " kg";
    $("map-seed").textContent = "SEED " + state.seed;
    $("sneak-btn").setAttribute("aria-pressed", String(state.quiet));
    $("run-btn").setAttribute("aria-pressed", String(touchRun && !state.quiet));
    updateBelt();
    for (const id of ["search", "shove", "pack", "gear", "craft", "pause"]) $(id + "-btn").disabled = !active();
    $("attack-btn").disabled = !active() || Boolean(car);
    const targetInReach = active() && Boolean(Sim.attackTarget(state));
    const attackReady = targetInReach && p.cooldown <= 0 && !Sim.weaponProblem(state);
    $("attack-btn").classList.toggle("ready", attackReady);
    const touchReady = state.difficultyOptions?.aim && state.difficultyOptions.aim !== "off" ?
      active() && p.cooldown <= 0 && Boolean(Sim.touchAttackTarget(state)) && !Sim.weaponProblem(state) : attackReady;
    $("touch-attack").classList.toggle("ready", !car && touchReady);
    $("sneak-btn").disabled = !active() || Boolean(car);
    $("run-btn").disabled = !active() || Boolean(car);
    const choices = active() && !car ? nearbyObjects() : [];
    const o = choices[0], talk = !car && canTalk();
    const bat = guidedBat(choices);
    const track = active() && !o && !talk && Sim.nearbyTrack(state);
    const exit = active() && car && nearbyExit();
    const multiple = choices.length + Number(talk) > 1 && !taskTarget(o);
    const context = car ? (exit ? "Cross" : "Exit") : multiple ? "Nearby" : o ? interactionLabel(o) : talk ? "Talk" : track ? "Tracks" : "Use";
    $("context-label").textContent = bat ? "Take bat" : context;
    $("touch-use-label").textContent = car ? "Brake" : bat ? "Take bat" : track ? context : "Use";
    $("touch-use-icon").setAttribute("href", car ? "#brake" : !bat && o?.action === "travel" ? "#map" : "#search");
    $("touch-use").classList.toggle("ready", Boolean(!car && (talk || o || track)));
    // Driving: Shove is the way out of the car (or across the signpost the car is at).
    if (car) {
      $("touch-shove-label").textContent = exit ? "Cross" : "Exit";
      $("touch-shove-icon").setAttribute("href", exit ? "#map" : "#exit");
    }
    setHtml("objectives", objectiveHtml());
    $("quest-count").textContent = objectives().filter(o => o.done).length + " / 4";
    setHtml("radio-log", state.messages.filter(m => m?.lang === "en" && typeof m.text === "string").slice(-3).reverse().map(m => '<p' + (m.danger ? ' class="danger"' : "") + "><time>" + time(m.time) + "</time><span>" + esc(m.text) + "</span></p>").join(""));
    const notice = state.notice;
    const event = notice && notice.until >= state.elapsed && !(notice.range && targetInReach) ? notice :
      state.messages.findLast(m => m?.lang === "en" && typeof m.text === "string");
    $("event-status").hidden = !active();
    $("event-status").classList.toggle("warn", Boolean(event?.danger));
    const bandageReminder = active() && state.difficultyOptions?.assists.reminder &&
      p.wounds.some(wound => !wound.bandaged) && itemCount("bandage") > 0;
    const eventText = $("event-text"), text = bandageReminder && !(event?.danger && event === notice) ?
      "Apply a bandage in Health or press R." : event?.text ?? "";
    if (eventText.textContent !== text) eventText.textContent = text;
  }

  function help() {
    if (arcade() && state.waves) return arcadeGuide();
    show("How to play", "<p>Close the door and collect materials from the shelter crate. The clinic is to the north. Look for radio components at a workshop or police station.</p>" +
      '<dl class="help-grid"><dt>Move</dt><dd>Drag the stick / WASD</dd><dt>Run</dt><dd>Tap Run to toggle / Hold Shift</dd><dt>Attack</dt><dd>Attack / Space</dd><dt>Shove</dt><dd>Shove / X or Q</dd><dt>Interact</dt><dd>Tap an object or its label / F</dd><dt>List nearby actions</dt><dd>K</dd><dt>Equipment</dt><dd>Gear / G</dd><dt>Quick belt</dt><dd>Tap a slot / 1–4</dd><dt>Flashlight</dt><dd>L</dd><dt>Inventory</dt><dd>Inventory / I</dd><dt>Build</dt><dd>Build / B</dd><dt>Bandage</dt><dd>Health / R</dd><dt>Full screen</dt><dd>Shift+Enter</dd></dl>' +
      "<p>The ring marks an infected target within reach. Use Attack or tap the target to strike in place. Back away or shove when you see a warning triangle. Mouse clicks on a target can start a pursuit.</p>" +
      "<p>Tap the ground to walk or double-tap to run. In a vehicle, use Brake and Exit. Use +/− to zoom and Roofs or T to hide roofs. Menus pause the game.</p>" +
      "<p>Open Map to mark a crossing. Follow its arrow to the signpost, then tap the sign or press F to cross. The north trail is on foot. Road crossings take vehicles.</p>" +
      "<p>Use the speaker button for sound. Shuffling steps can warn of a horde. Use Listen at doors to check for movement. A closed bedroom can hide an infected. Set a wristwatch down as a timed distraction in Gear.</p>" +
      "<p>In Inventory, use Nearby to choose a source, or Backpack to pin supplies and store matching items. Look for notes while searching buildings. Read them again in the journal’s Outbreak log.</p>", "help");
  }

  function landmarks() {
    const knownHomes = state.world.homes?.filter(b => Sim.exploredTile(state,b.door.x,b.door.y)) ?? [];
    const storySites = state.world.objects.filter(o => Chronicle.isScene(o) && !Chronicle.entries[o.record].extra &&
      Sim.exploredTile(state,o.x,o.y)).map(o => [o.id,o.name]);
    if (state.world.region === Regions.home) return [["base","Shelter"],["market","Grocery store"],["clinic","Clinic"],
      ["workshop","Workshop"],["police","Police station"],["fuel","Petrol station"],...knownHomes.map(b=>[b.id,b.name]),...storySites];
    return [...state.world.buildings.filter(b=>!b.compact).map(b => [b.id,b.name]),...knownHomes.map(b=>[b.id,b.name]),
      ...state.world.objects.filter(o => o.action === "spring" || o.action === "fish").map(o => [o.id,o.name]),...storySites];
  }

  function map(pin = null) {
    if (navigation === "discover") return;
    pinDraft = pin && Number.isFinite(pin.x) && Number.isFinite(pin.y) ? pin : null;
    const editable = active();
    const selected = Sim.destination(state);
    const current = state.world.region, area = Regions.definitions[current];
    const routes = state.world.objects.filter(o => o.action === "travel").map(exit => {
      const id = exit.id.slice(5), returning = id === Regions.home, deepBack = Boolean(area.deep) && id === area.host, annex = returning ? area : Regions.definitions[id];
      const descending = id === Regions.cavern, ascending = state.world.underground;
      const direction = id === "cinema" ? "Oxford" : descending ? "Down" : ascending ? "Up" : deepBack ? "Back" :
        returning ? {North:"South",East:"West",South:"North",West:"East"}[annex.direction] : annex.direction;
      const detail = ascending ? "Rope back to the firewatch trail." : deepBack ? "Foot trail back to " + Regions.definitions[id].name + "." : returning ? "Route back to town." : annex.detail;
      const crossingType = descending || ascending ? "Rope descent" : annex.vehicles && !deepBack ? "Road crossing" : "Foot trail";
      const visited = returning || ascending || deepBack || Boolean(state.regionStates[id]);
      return '<article class="region-route"><div><b>' + direction + ' · ' + exit.name + '</b><p>' + detail +
        '</p><div class="item-meta">' + crossingType + " · " + Sim.dangerRating(state,id) + (visited ? " · Visited" : "") + '</div></div>' +
        button(selected?.id === exit.id ? "Marked" : "Mark", "mark-" + exit.id, !editable || selected?.id === exit.id,
          selected?.id === exit.id ? "" : "primary") + '</article>';
    }).join("");
    const list = state.mapPins.map(point => '<div class="map-pin-row"><div><b><i style="--pin-color:' + Data.pinKinds[point.kind].color +
      '"></i>' + esc(point.name) + '</b><div class="item-meta">' + Data.pinKinds[point.kind].name +
      (selected?.id === point.id ? " · Destination" : "") + '</div></div><div class="item-actions">' +
      button("Edit", "pinedit-" + point.id, !editable) + button("Mark", "pindestination-" + point.id, !editable, "primary") + "</div></div>").join("");
    const editor = pinDraft ? '<form id="pin-form" class="pin-form"><label>Pin name<input id="pin-name" maxlength="36" value="' +
      esc(pinDraft.name || "") + '" required></label><label>Type<select id="pin-kind">' + Object.entries(Data.pinKinds).map(([id, data]) =>
      '<option value="' + id + '"' + (id === (pinDraft.kind || "note") ? " selected" : "") + ">" + data.name + "</option>").join("") +
      '</select></label><div class="item-actions"><button type="submit" class="small-button primary">Save pin</button>' +
      button("Cancel", "pincancel") + (pinDraft.id ? button("Remove", "pinremove-" + pinDraft.id, false, "danger") : "") + "</div></form>" : "";
    show(area.name + " · Map", '<div class="map-layout"><div><canvas class="dialog-map" id="dialog-map" width="560" height="520" aria-label="Explored map of ' + area.name + '"></canvas>' +
      '<div class="region-routes" aria-label="Regional crossings">' + routes + '</div></div>' +
      '<div class="map-notes"><p>' + (editable ? "Tap explored ground to add a pin. Pale dots mark unread story sites and amber dots mark challenges." : "Start or continue a run to add pins.") +
      '</p><div class="item-actions">' + button("Pin my position", "pinhere", !editable) + '</div><p id="pin-status" role="status"></p>' +
      '<details class="map-landmarks"><summary>Landmarks</summary><div class="item-actions">' + landmarks().map(([id,label]) =>
        button(esc(label), "mark-" + id, !editable)).join("") + '</div></details>' +
      editor + '<div class="map-pins">' + (list || '<p class="empty">No pins saved.</p>') + "</div></div></div>", "map");
    const canvas = $("dialog-map");
    View.minimap(canvas, state, pinDraft?.id ? null : pinDraft);
    if (pinDraft) $("pin-name").focus();
    canvas.addEventListener("click", event => {
      if (!active()) return;
      const point = View.mapPoint(canvas, state.world, event.clientX, event.clientY);
      const exit = state.world.objects.find(o => o.action === "travel" && Sim.distance(o, point) < 1.5);
      if (exit && !pinDraft) { Sim.markDestination(state, exit.id); close(); updateHud(); return; }
      const existing = state.mapPins.find(p => Sim.distance(p, point) < 1);
      if (existing) map(existing);
      else if (Sim.exploredTile(state, point.x, point.y)) map(point);
      else $("pin-status").textContent = "Explore that area before placing a pin.";
    });
  }

  function savePinForm() {
    if (!active() || dialogView !== "map" || !pinDraft) return;
    const pin = Sim.saveMapPin(state, pinDraft, $("pin-name").value, $("pin-kind").value, pinDraft.id);
    if (!pin) {
      $("pin-status").textContent = state.mapPins.length >= Data.maxMapPins && !pinDraft.id ? "Remove a pin before adding another." : "Enter a name for this pin.";
      return;
    }
    save();
    map();
    updateHud();
    $("pin-status").textContent = Sim.destination(state)?.id === pin.id ? "Pin saved and marked: follow the arrow." : "Pin saved.";
  }

  // Item icons (tools/pixelforge icons): 16 x 16 pixel art per item, shown at 2x on a slot tinted by the item's group.
  // Until assets/icons/items.json loads, or for an item drawn after the atlas, the old line icon stands in.
  let itemIcons = null;
  try {
    fetch("assets/icons/items.json?v=" + itemIconsVersion).then(r => r.json()).then(index => { itemIcons = index; View.setItemIcons(index); }).catch(() => {});
  } catch {}
  function itemIcon(id) {
    const n = itemIcons?.icons?.[id], d = Data.items[id];
    if (Number.isInteger(n)) {
      const size = itemIcons.cell * 2, x = n % itemIcons.cols * size, y = Math.floor(n / itemIcons.cols) * size;
      return '<span class="item-icon group-' + String(d.group).toLowerCase() + '" style="background-position:-' + x + "px -" + y + 'px"></span>';
    }
    const sprite = View.weaponIcon(id);
    return sprite ? '<img class="weapon-item-icon" src="' + sprite + '" alt="">' : icon(d.icon);
  }

  function weaponCondition(item) {
    const condition = item.condition ?? 100;
    if (condition <= 0) return "Broken";
    return Math.max(.1, Math.floor(condition * 10) / 10) + "% condition";
  }

  function itemDescription(item) {
    const d = Data.items[item.id], parts = [];
    parts.push(formatWeight(d.weight * item.qty) + " kg");
    if (item.id === "housekey" && item.label) parts.push("Tag: " + item.label);
    if (d.damage) {
      const style = Data.combatStyles[d.combat];
      parts.push(style.name + " · " + d.damage + " base damage · reach " + d.range +
        " · " + d.delay + "s recovery · " + d.effort + " stamina · " + weaponCondition(item));
      parts.push(d.noise >= 10 ? "Very loud" : d.noise >= 4 ? "Loud" : "Quieter");
      parts.push(d.wear >= 1 ? "Wears quickly" : d.wear <= .4 ? "Durable" : "Moderate wear");
      for (const [kind, multiplier] of Object.entries(style.damage)) {
        parts.push((multiplier > 1 ? "Strong vs " : "Weaker vs ") + Data.infected[kind].name.toLowerCase() + "s");
      }
    }
    if (Sim.canMend(item)) parts.push(weaponCondition(item));
    const book = Data.skillBooks[item.id];
    if (book) parts.push((state.player.readBooks?.includes(item.id) ? "Studied" : "+24 XP") + " · " + esc(Data.skills[book.skill].name));
    if (item.id === "flashlight") parts.push(item.charge > 0 ? Math.ceil(item.charge) + " game min of light" : "Empty battery");
    if (Sim.isMushroom(item.id) && !Sim.knownMushrooms(state)) return parts.concat("Study the foraging guide to identify it.").join(" · ");
    if (d.toxic) parts.push("Toxic · Do not eat");
    if (d.nutrition) parts.push("+" + d.nutrition + " food" + (d.hydration ? " · +" + d.hydration + " thirst relief" : ""));
    if (d.perish) {
      const freshness = Sim.freshMinutes(state, item);
      parts.push(Sim.isSpoiled(state, item) ? "Spoiled" : "Fresh for " +
        (freshness >= 60 ? Math.ceil(freshness / 60) + "h" : Math.ceil(freshness) + " min"));
    }
    if (d.detail) parts.push(esc(d.detail));
    return parts.join(" · ");
  }

  function matches(item) {
    const d = Data.items[item.id];
    const category = bagTab === "all" || d.group === bagTab || bagTab === "pinned" && state.player.pinned.includes(item.id);
    return category && Sim.itemName(state,item.id).toLowerCase().includes(bagFilter.trim().toLowerCase());
  }

  const itemInRecipe = (recipe, id) => Object.hasOwn(recipe.inputs, id) || (recipe.out || recipe.product) === id;
  const hasRecipes = id => Data.recipes.some(recipe => itemInRecipe(recipe, id)) ||
    Object.values(Data.fireRecipes).some(recipe => (!recipe.identify || Sim.knownMushrooms(state)) && itemInRecipe(recipe, id));

  function inventoryItems(store) {
    const current = Sim.weapon(state);
    const bag = state.player.bag;
    const ordered = bag.map((item, index) => ({item, index})).filter(({item}) => matches(item)).sort((a, b) =>
      Number(state.player.pinned.includes(b.item.id)) - Number(state.player.pinned.includes(a.item.id)) ||
      Sim.itemName(state,a.item.id).localeCompare(Sim.itemName(state,b.item.id)));
    return ordered.map(({item, index}) => {
      const d = Data.items[item.id], equipped = current === item;
      const worn = d.slot && Sim.wornItem(state,d.slot) === item;
      const pinned = state.player.pinned.includes(item.id);
      const useLabel = item.id === "flashlight" ? item === Sim.activeLight(state) ? "Switch off" : "Switch on" :
        d.damage ? equipped ? "Unequip" : "Equip" : d.slot ? worn ? "Remove" : "Equip" :
        ({book:state.player.readBooks?.includes(item.id) ? "Studied" : "Read", food:"Eat", water:"Drink", bandage:"Bandage", disinfectant:"Disinfect", backpack:"Equip pack", painkiller:"Take", serum:"Inject", violin:"Play",molotov:"Throw",record:"Throw"}[d.use] || "");
      return '<div class="item-row bag-item ' + (equipped || worn ? "equipped-item" : "") + '"><div><div class="item-top">' +
        itemIcon(item.id) + "<b>" + esc(Sim.itemName(state,item.id)) + " ×" + item.qty + '</b></div><div class="item-meta">' + itemDescription(item) + '</div></div><div class="item-actions">' +
        (useLabel ? button(useLabel, (equipped ? "unequip-" : "use-") + index, (d.use === "food" && Sim.isSpoiled(state,item)) || (d.use === "book" && state.player.readBooks?.includes(item.id)), "primary") : "") +
        (store ? button(item.qty > 1 ? "Store stack" : "Store", "store-" + index) : "") + button("Drop", "drop-" + index) +
        (hasRecipes(item.id) ? button("Recipes", "recipes-" + item.id) : "") +
        '<button type="button" class="small-button pin-button" data-action="pin-' + index + '" aria-pressed="' + pinned + '">' +
        (pinned ? "Pinned" : "Pin") + "</button></div></div>";
    }).join("") || '<div class="empty">No items match your search.</div>';
  }

  function nearbyItems(sources) {
    const result = [];
    for (const o of sources) {
      o.loot.forEach((item, index) => {
        if (!matches(item)) return;
        const d = Data.items[item.id], room = Sim.roomFor(state, item.id), ref = objectIndex(o) + "-" + index;
        const equip = d.damage || d.slot && state.player.gear[d.slot] !== item.id || d.use === "backpack" && !state.player.backpack;
        result.push('<div class="item-row bag-item"><div><div class="item-top">' + itemIcon(item.id) + "<b>" + esc(Sim.itemName(state,item.id)) + " ×" + item.qty +
          '</b></div><div class="item-meta">' + esc(o.name) + " · " + itemDescription(item) +
          (room < item.qty ? " · " + (room ? room + " will fit" : "No room") : "") + '</div></div><div class="item-actions">' +
          button("Take", "take-" + ref, !room, "primary") + (item.qty > 1 ? button("Take stack", "all-" + ref, !room) : "") +
          (equip ? button("Take &amp; equip", "takegear-" + ref, !room) : "") +
          (hasRecipes(item.id) ? button("Recipes", "recipes-" + item.id) : "") + "</div></div>");
      });
    }
    return result.join("") || '<div class="empty">' + (sources.length ? "No items match this source and filter." :
      "Nothing within reach. Move closer to a container or tap an object in the world.") + "</div>";
  }

  const storageTarget = () => Sim.containers(state).find(o => o.id === storeSource && Sim.canStore(o));

  function updateInventoryLists() {
    const sources = Sim.containers(state), storage = sources.filter(Sim.canStore);
    if (!sources.some(o => o.id === bagSource)) bagSource = "";
    if (!storage.some(o => o.id === storeSource)) storeSource = (storage.find(o => o.storage) || storage[0])?.id ?? "";
    const selected = bagSource ? sources.filter(o => o.id === bagSource) : sources;
    const store = storage.find(o => o.id === storeSource);
    if (bagPane === "nearby") for (const o of selected) o.searched = true;
    const options = values => values.map(o => '<option value="' + esc(o.id) + '">' + esc(o.name) + " · " +
      formatWeight(Sim.distance(state.player, o)) + " m</option>").join("");
    const setOptions = (id, markup, value) => {
      const select = $(id);
      if (select.innerHTML !== markup) select.innerHTML = markup;
      select.value = value;
    };
    setOptions("loot-source", '<option value="">All sources</option>' + options(sources), bagSource);
    setOptions("store-source", options(storage), storeSource);
    $("storage-options").hidden = !storage.length;
    $("inventory-items").innerHTML = inventoryItems(store);
    $("nearby-items").innerHTML = nearbyItems(selected);
    $("carried-pane").hidden = bagPane !== "carried";
    $("nearby-pane").hidden = bagPane !== "nearby";
    for (const pane of ["nearby", "carried"]) $("bag-" + pane).setAttribute("aria-pressed", String(bagPane === pane));
    const candidates = selected.flatMap(o => o.loot).filter(matches);
    const take = $("take-matching");
    take.textContent = bagFilter.trim() || bagTab !== "all" ? "Take matching" : "Take all";
    take.disabled = !candidates.some(item => Sim.roomFor(state, item.id));
    $("nearby-count").textContent = candidates.reduce((n, item) => n + item.qty, 0) + " items";
    $("bag-weight").textContent = formatWeight(Sim.weight(state.player.bag)) + " / " + Sim.capacity(state) + " kg";
    const source = selected.length === 1 ? selected[0] : null;
    $("source-status").textContent = source?.kind === "fridge" && !Data.modes[state.difficulty]?.waves ? Sim.hasPower(state, source) ? "Powered · food stays fresh longer here" : "No power · food spoils at room temperature" : "";
    $("bag-notes").innerHTML = [...new Set(selected.map(o => Sim.unreadClueAt(state, o)).filter(Boolean))].map(id =>
      button("Read " + esc(Data.story[id].title), "clue-" + id)).join("");
    $("bag-notes").hidden = !$("bag-notes").innerHTML;
    const cache = $("bag-cache");
    if (cache) {
      const fits = Sim.canCarryCache(state);
      cache.hidden = !selected.some(o => Sim.isSupplyCache(state, o));
      cache.innerHTML = "<span>MARA’S CACHE · " + itemQuantities(Data.supplyCache) + "</span>" +
        button(fits ? "Collect cache" : "Make room to collect", "collect-cache", !fits, "primary");
    }
  }

  function bag(pane, source = null) {
    if (!active()) return;
    if (state.player.vehicle) Sim.brake(state);
    bagPane = pane === "carried" || pane !== "nearby" && !Sim.containers(state).length ? "carried" : "nearby";
    bagSource = source?.id ?? "";
    if (lesson?.stage === 1 && (source === lesson.crate || !source && Sim.reachableObject(state,lesson.crate))) lesson.stage = 2;
    bagFilter = "";
    bagTab = "all";
    const categories = [["all","All"], ["Food","Food & drink"], ["Medical","Medical"], ["Weapons","Weapons"],
      ["Materials","Materials"], ["Equipment","Gear"], ["Books","Books"], ["pinned","Pinned"]];
    if (source && Sim.canStore(source)) storeSource = source.id;
    show("Inventory", '<div class="bag-controls"><div class="bag-header"><div class="bag-panes" aria-label="Inventory view">' +
      '<button type="button" id="bag-nearby" data-action="bag-nearby">Nearby</button><button type="button" id="bag-carried" data-action="bag-carried">Backpack</button>' +
      '<button type="button" data-action="equipment">Equipment</button>' +
      '</div><b id="bag-weight"></b></div><details class="bag-search-toggle"><summary>Search items</summary><input class="input-search" type="search" id="bag-search" placeholder="Item name" aria-label="Search items"></details>' +
      '<div class="tabs bag-filters" aria-label="Item category">' + categories.map(([id, label]) => '<button type="button" data-filter="' + id +
        '" aria-pressed="' + (id === bagTab) + '">' + label + "</button>").join("") +
      '</div></div><div id="bag-feedback" class="bag-feedback" role="status" hidden></div>' +
      '<section id="nearby-pane" class="inventory-section"><div class="bag-toolbar"><label for="loot-source">Source<select id="loot-source"></select></label>' +
      '<span id="nearby-count"></span><button type="button" id="take-matching" class="small-button primary" data-action="loot-all">Take all</button></div>' +
      '<div id="source-status" class="item-meta source-status"></div><div class="nearby-clues" id="bag-notes" hidden></div>' +
      '<div class="nearby-clues" id="bag-cache" hidden></div><div class="nearby-items" id="nearby-items"></div></section>' +
      '<section id="carried-pane" class="inventory-section" hidden><div id="storage-options" class="bag-toolbar"><label for="store-source">Store in<select id="store-source"></select></label>' +
      '<button type="button" class="small-button primary" data-action="stash" title="Equipped and pinned items stay with you">Stash matching</button>' +
      '</div><div class="inventory-items" id="inventory-items"></div></section>' +
      (state.player.vehicle || !nearbyObjects().some(o => o.action !== "loot") && !canTalk() ? "" :
        '<div class="item-actions">' + button("Other nearby actions", "interactions") + "</div>"), "bag");
    updateInventoryLists();
    const search = $("bag-search");
    search.addEventListener("input", () => { bagFilter = search.value; updateInventoryLists(); });
    search.parentElement.addEventListener("toggle", () => {
      if (search.parentElement.open) search.focus();
      else if (search.value) { search.value = bagFilter = ""; updateInventoryLists(); }
    });
    $("loot-source").addEventListener("change", event => { bagSource = event.target.value; updateInventoryLists(); });
    $("store-source").addEventListener("change", event => { storeSource = event.target.value; updateInventoryLists(); });
  }

  function useBelt(slot) {
    if (!active() || dialog.open) return;
    if (!state.player.belt[slot]) { beltPanel(); return; }
    if (Sim.useBelt(state, slot)) save();
    updateHud();
  }

  function updateBelt() {
    $("quick-belt").hidden = !active();
    const lamp = Sim.activeLight(state), equipped = Sim.weapon(state);
    state.player.belt.forEach((id, index) => {
      const control = $("belt-" + index), d = Data.items[id];
      const item = id && equipped.id === id ? equipped : Sim.beltItem(state,id);
      const on = Boolean(item && (item === lamp || item === equipped));
      const label = !id ? "Set slot" : !item ? "Empty" : d.damage && !on ? "Equip weapon" : Sim.itemName(state,id);
      const info = !id ? "+" : !item ? "" : id === "flashlight" ? (on ? "ON · " : "") +
        Math.ceil(item.charge / Data.flashlight.capacity * 100) + "%" : d.damage ? on ? Math.round(item.condition ?? 100) + "%" : "" : "×" + itemCount(id);
      $("belt-label-" + index).textContent = label;
      $("belt-info-" + index).textContent = info;
      $("belt-icon-" + index).setAttribute("href", "#" + (item && (!d.damage || on) ? d.icon : "pack"));
      // The inventory's pixel-art atlas (assets/icons/items.png) when it has this item; the line icon stands in until it loads.
      const n = item && (!d.damage || on) ? itemIcons?.icons?.[id] : undefined, art = $("belt-art-" + index);
      art.hidden = !Number.isInteger(n);
      $("belt-icon-" + index).parentNode.style.display = art.hidden ? "" : "none";
      if (!art.hidden) { art.style.setProperty("--ix", n % itemIcons.cols); art.style.setProperty("--iy", Math.floor(n / itemIcons.cols)); }
      control.classList.toggle("belt-empty", Boolean(id && !item));
      control.classList.toggle("belt-on", on);
      control.disabled = Boolean(id && !item);
      const description = "Slot " + (index + 1) + " · " + label + (info ? " · " + info : "");
      control.setAttribute("aria-label", description);
      control.title = description;
    });
  }

  function beltPanel() {
    if (!active()) return;
    const p = state.player;
    const carried = [...new Set(p.bag.map(item => item.id).filter(Sim.canBelt))].sort((a,b) => Data.items[a].name.localeCompare(Data.items[b].name));
    const slots = p.belt.map((id, slot) => {
      const options = id && !carried.includes(id) ? [...carried, id] : carried;
      return '<label for="belt-choice-' + slot + '">Slot ' + (slot + 1) + '<select id="belt-choice-' + slot + '" data-belt-slot="' + slot + '">' +
        '<option value="">Empty</option>' + options.map(item => '<option value="' + item + '"' + (item === id ? " selected" : "") + '>' +
        esc(Sim.itemName(state,item)) + (carried.includes(item) ? "" : " (unavailable)") + "</option>").join("") + "</select></label>";
    }).join("");
    show("Quick belt", '<p>Assign equipment or supplies. Use the numbered buttons or keys 1–4 while playing.</p><div class="rules-grid belt-settings">' + slots +
      '</div><p id="belt-status" role="status"></p>' + button("Back to Gear", "gear-open"), "belt");
  }

  function gear() {
    if (!active()) return;
    const p = state.player, current = Sim.weapon(state), lamp = Sim.activeLight(state), weapons = [], equipment = [], lighting = [];
    const repair = Data.recipes.find(recipe => recipe.repair);
    const mend = Data.recipes.find(recipe => recipe.mend);
    p.bag.forEach((item, index) => {
      const d = Data.items[item.id], backpack = d.use === "backpack";
      if (item.id === "flashlight") {
        lighting.push('<div class="item-row bag-item"><div><div class="item-top">' + itemIcon("flashlight") + '<b>Flashlight</b></div><div class="item-meta">' +
          itemDescription(item) + " · Batteries ×" + itemCount("battery") + '</div></div><div class="item-actions">' +
          button(item === lamp ? "Switch off" : "Switch on", "light-" + index, Boolean(p.vehicle), "primary") +
          button("Replace battery", "battery-" + index, item.charge >= Data.flashlight.capacity || !itemCount("battery")) + "</div></div>");
        return;
      }
      if (!d.damage && !d.slot && !backpack) return;
      const equipped = item === current || (backpack && p.backpack);
      const worn = d.slot && Sim.wornItem(state,d.slot) === item;
      const details = itemDescription(item) + (d.firearm ? " · " + itemCount(Sim.ammoFor(item.id)) + " rounds" : "") +
        (backpack ? " · Adds 10 kg of capacity" : "");
      const recipe = d.damage ? repair : Sim.canMend(item) ? mend : null;
      const needsRepair = recipe && item.condition < 100;
      const repairProblem = needsRepair ? Sim.recipeProblem(state,recipe,item) : "";
      const row = '<div class="item-row' + (equipped || worn ? " equipped-item" : "") + '"><div><div class="item-top">' +
        itemIcon(item.id) + "<b>" + esc(d.name) + '</b></div><div class="item-meta">' + details + '</div></div>' +
        '<div class="item-actions">' +
        button(item === current ? "Unequip" : equipped ? "Equipped" : worn ? "Remove" : "Equip",
          (item === current ? "unequip-" : "equip-") + index, equipped && item !== current, worn || equipped ? "" : "primary") +
        (needsRepair ? button(recipe.mend ? "Mend" : "Repair", "repairitem-" + index, Boolean(repairProblem)) +
          '<div class="item-meta">' + (repairProblem ? "Need " + esc(repairProblem) : "+" + Sim.repairAmount(state,item) +
            " condition max · " + (recipe.mend ? "1 cloth" : "1 scrap") + " · 1 tape") + '</div>' : "") + "</div></div>";
      (d.damage ? weapons : equipment).push(row);
    });
    const slots = [["In hand",Data.items[current.id]?.name],
      ["Head",Data.items[p.gear.head]?.name],["Body",Data.items[p.gear.body]?.name],["Arms",Data.items[p.gear.arms]?.name],
      ["Hands",Data.items[p.gear.hands]?.name],["Wrist",Data.items[p.gear.wrist]?.name],["Legs",Data.items[p.gear.legs]?.name],
      ["Feet",Data.items[p.gear.feet]?.name],["Back",p.backpack ? "Backpack" : null]];
    show("Equipment", '<p class="survivor-summary"><b>' + esc(p.name) + "</b> · " + Data.roles[state.role].name +
      '</p><div class="equipment-overview"><canvas id="equipment-portrait" width="48" height="48" aria-hidden="true"></canvas>' +
      '<dl class="equipment-slots">' + slots.map(([label,name]) => '<div><dt>' + label + '</dt><dd>' +
        esc(name || "Empty") + '</dd></div>').join("") + '</dl></div>' +
      (p.traits?.length ? '<p class="item-meta">' + p.traits.map(id => esc(Data.traits[id].name + " (" + Data.traits[id].description + ")")).join(" · ") + '</p>' : "") +
      '<div class="stats-summary"><span>LOAD · ' + formatWeight(Sim.weight(p.bag)) + " / " + Sim.capacity(state) + " kg</span></div>" +
      '<div class="item-actions">' + button("Backpack", "equipment-backpack") + button("Customize survivor", "edit-survivor") + button("Customize quick belt", "belt-edit", false, "primary") +
      (itemCount("watch") ? '<p class="item-meta watch-reading">Wristwatch: ' + esc(Sim.watchReading(state).text) + ".</p>" : "") +
      (itemCount("watch") ? button("Wait with wristwatch", "watch-wait", Boolean(p.vehicle)) +
        button("Place watch alarm · 10 s", "arm-watch", Boolean(p.vehicle || state.atmosphere.alarm)) : "") + "</div>" +
      (lighting.length ? '<section class="inventory-section"><h3>LIGHTING</h3><div class="inventory-items">' + lighting.join("") + "</div></section>" : "") +
      '<section class="inventory-section"><h3>WEAPONS</h3><p class="item-meta">Blunt hits work well on walkers. Quick and long-reach weapons help against runners. Heavy hits can interrupt brutes.</p><div class="gear-list">' + (weapons.join("") || '<div class="empty">No weapons carried.</div>') +
      '</div></section><section class="inventory-section"><h3>WEARABLE GEAR</h3><div class="gear-list">' +
      (equipment.join("") || '<div class="empty">No wearable gear carried.</div>') + '</div></section>', "gear");
    View.equipmentPortrait($("equipment-portrait"),state);
  }

  const appearanceOptions = selected => Object.entries(Data.appearances).map(([id,label]) =>
    '<option value="' + id + '"' + (selected === id ? " selected" : "") + ">" + label + "</option>").join("");

  function survivorFields(prefix, profile) {
    return Object.entries(Data.survivorStyle).map(([key,field]) =>
      '<label>' + field.label + '<select id="' + prefix + '-' + key + '">' +
      Object.entries(field.options).map(([id,option]) =>
        '<option value="' + id + '"' + (profile[key] === id ? " selected" : "") + '>' + option.label + '</option>'
      ).join("") + '</select></label>'
    ).join("");
  }

  function survivorProfile(prefix) {
    const name = $(prefix === "setup" ? "survivor-name" : "profile-name").value;
    const appearance = $(prefix === "setup" ? "appearance" : "profile-appearance").value;
    const style = Object.fromEntries(Object.keys(Data.survivorStyle).map(key => [key,$(prefix + "-" + key).value]));
    // Traits are chosen once, at setup; editing the survivor later keeps them.
    const traits = prefix === "setup" ? [...$("trait-choices").querySelectorAll("input:checked")].map(input => input.value) : state?.player?.traits;
    return Data.character({name,appearance,...style,traits});
  }

  function showTraitPoints() {
    const choices = [...$("trait-choices").querySelectorAll("input")];
    const loadout = Data.traitLoadout(choices.filter(input => input.checked).map(input => input.value));
    for (const input of choices) input.disabled = !input.checked && Object.hasOwn(loadout.effects,Data.traits[input.value].effect);
    $("trait-points").textContent = loadout.balance + " points remaining. Drawbacks earn points. Start with zero or more.";
    $("start-btn").disabled = !loadout.valid;
  }

  function updateSurvivorPreview(prefix) {
    const preview = $(prefix + "-portrait");
    const player = {...state.player, ...survivorProfile(prefix)};
    // Show the chosen jacket in the editor even when protective gear covers it in play.
    player.gear = {...player.gear,body:null};
    View.equipmentPortrait(preview,{...state,player});
  }

  function setSetupSurvivor(profile) {
    const player = Data.character(profile);
    $("survivor-name").value = player.name;
    $("appearance").value = player.appearance;
    for (const key of Object.keys(Data.survivorStyle)) $("setup-" + key).value = player[key];
    for (const input of $("trait-choices").querySelectorAll("input")) input.checked = player.traits.includes(input.value);
    showTraitPoints();
    updateSurvivorPreview("setup");
  }

  function editSurvivor() {
    if (!active()) return;
    show("Customize survivor", '<form id="profile-form"><div class="equipment-overview">' +
      '<canvas id="profile-portrait" class="survivor-portrait" width="48" height="48" aria-label="Survivor appearance preview"></canvas>' +
      '<div class="rules-grid"><label>Name<input id="profile-name" maxlength="56" value="' +
      esc(state.player.name) + '" autocomplete="off"></label><label>Appearance<select id="profile-appearance">' +
      appearanceOptions(state.player.appearance) + '</select></label>' +
      survivorFields("profile",state.player) + '</div></div><div class="item-actions">' +
      '<button type="submit" class="small-button primary">Save survivor</button>' + button("Cancel", "gear-open") +
      "</div></form>", "edit-survivor");
    updateSurvivorPreview("profile");
    $("profile-form").addEventListener("change",() => updateSurvivorPreview("profile"));
  }

  function crafting(ingredient = null) {
    if (!active()) return;
    craftIngredient = typeof ingredient === "string" && Object.hasOwn(Data.items, ingredient) ? ingredient : null;
    const recipes = Data.recipes.filter(recipe => !craftIngredient || itemInRecipe(recipe, craftIngredient))
      .sort((a, b) => Number(Boolean(Sim.recipeProblem(state, a))) - Number(Boolean(Sim.recipeProblem(state, b))));
    const campfire = Sim.nearby(state).find(o => o.kind === "campfire");
    const fires = craftIngredient ? Object.values(Data.fireRecipes).filter(recipe => (!recipe.identify || Sim.knownMushrooms(state)) && itemInRecipe(recipe, craftIngredient)) : [];
    const requirements = inputs => Object.entries(inputs).map(([id, qty]) => '<div class="' + (Sim.available(state, id) < qty ? "missing" : "") + '">' +
      esc(Data.items[id].name) + " · " + Sim.available(state, id) + " / " + qty + "</div>").join("");
    show(craftIngredient ? "Recipes · " + Data.items[craftIngredient].name : "Craft and build", "<p>Craft with carried supplies and searched containers within reach.</p>" +
      (craftIngredient ? '<div class="item-actions recipe-nav">' + button("All recipes", "craft-open") + button("Back to inventory", "recipes-back") + "</div>" : "") +
      '<div class="recipe-list">' + recipes.map(r => {
        const problem = Sim.recipeProblem(state, r);
        return '<article class="recipe"><h3>' + r.name + "</h3><p>" + r.desc + '</p><div class="requirements">' + requirements(r.inputs) + "</div>" + button(r.build ? "Choose spot" : "Craft", "craft-" + r.id, Boolean(problem), "primary") +
          (problem ? '<div class="item-meta">Missing · ' + esc(problem) + "</div>" : "") + "</article>";
      }).join("") + fires.map(r => '<article class="recipe"><h3>' + r.name + '</h3><p>Campfire · ' + r.minutes +
        ' game min</p><div class="requirements">' + requirements(r.inputs) + '</div>' +
        (campfire ? button("Open campfire", "firepanel-" + objectIndex(campfire), false, "primary") : '<p>Move within reach of a campfire to prepare this recipe.</p>') +
        "</article>").join("") + "</div>", "craft");
  }

  function health() {
    const p = state.player;
    const effects = [
      ["Stamina", "Slow down or stop to recover stamina. Melee damage is now " + Math.round(Sim.damageFactor(state) * 100) + "% of normal."],
      ["Fatigue", Math.round(p.fatigue) + "% tired. Rest in a bed to recover."],
      ["Hunger and thirst", "Below 15%, hunger or thirst weakens combat. At zero, you begin losing health."],
      ["Pain", Math.round(p.pain) + "%. Pain above 40% reduces damage. Painkillers provide temporary relief."],
      ["Panic", Math.round(p.panic) + "%. Panic affects firearm accuracy."],
      ["Cold and wetness", state.rules.exposure === "off" ? "Exposure is off in this run." :
        p.temperature.toFixed(1) + " °C · " + Math.round(p.wetness) + "% wet. Dry off indoors, equip a waterproof jacket or warm up at a campfire."],
      ["Viral transmission", p.exposure ? "Viral exposure " + p.exposure.toFixed(1) + "%. Treating the wound helps with bleeding and pain." :
        ({bites:"Bites transmit the virus.", wounds:"Bites transmit the virus. Cuts and scratches can transmit it too.", off:"Viral transmission is off in this run."}[state.rules.infection])]
    ];
    const statuses = conditions();
    const wounds = p.wounds.map((w, index) => '<div class="effect-row injury-row"><b>' + (w.part === "arm" ? "Arm" : "Leg") + " · " + esc(w.type) +
      "</b><div><p>" + (w.bandaged ? "Bandaged" : "Bleeding") + " · " + (w.clean ? "Disinfected" : "Needs disinfecting") +
      " · Wound infection " + Math.round(w.infection) + "%" + (state.rules.care === "gradual" && w.bandaged ? " · Healing " +
        Math.round((w.healing ?? 0) / Sim.healTime(w) * 100) + "%" : "") + '</p><div class="item-actions">' +
      (!w.bandaged ? button("Bandage", "treat-" + index + "-bandage", !itemCount("bandage"), "primary") : "") +
      (!w.clean ? button("Disinfect", "treat-" + index + "-disinfectant", !itemCount("disinfectant")) : "") + "</div></div></div>").join("");
    show("Health", '<div class="stats-summary"><span>HEALTH ' + Math.ceil(p.hp) + "</span><span>COMBAT LV " + Sim.level(state, "combat") + "</span><span>BUILDING LV " + Sim.level(state, "crafting") + "</span><span>FIRST AID LV " + Sim.level(state, "medical") + "</span><span>GARDENING LV " + Sim.level(state, "gardening") + "</span></div>" +
      (statuses.length ? '<div class="health-conditions"><b>Active conditions</b><ul>' + statuses.map(status =>
        '<li>' + esc(status.label) + '</li>').join("") + '</ul></div>' : '') +
      (wounds || '<p>No injuries.</p>') + '<p>' + (state.rules.care === "gradual" ?
        "Bandage a bleeding wound, then disinfect it to help it heal. Rest somewhere safe to recover health." : "Bandages restore some health in this run.") +
      '</p><div class="item-actions">' + button("Bandage ×" + itemCount("bandage"), "quick-bandage", !itemCount("bandage")) +
      button("Disinfectant ×" + itemCount("disinfectant"), "quick-disinfectant", !itemCount("disinfectant")) + button("Painkiller ×" + itemCount("painkiller"), "quick-painkiller", !itemCount("painkiller")) +
      '</div>' + skillsHtml() + '<div style="margin-top:14px">' + effects.map(([title, text]) => '<div class="effect-row"><b>' + title + "</b><p>" + text + "</p></div>").join("") + "</div>", "health");
  }

  function dailySummary() {
    const rows = [...state.dailyHistory].reverse();
    const summary = entry => '<p>Infected defeated: '+(entry.walker+entry.runner+entry.brute)+
      ' · '+entry.walker+' walkers · '+entry.runner+' runners · '+entry.brute+' brutes</p>'+
      '<p>Attacks '+entry.attacks+' · Hits taken '+entry.hits+' · Loot '+entry.loot+' · Gathered '+entry.gathered+
      ' · Crafted '+entry.crafted+' · Meals cooked '+entry.cooked+' · Crossings '+entry.crossings+'</p>';
    show("Daily summary",'<section class="ledger-case"><h3>Day '+state.daily.day+' · In progress</h3>'+
      summary(state.daily)+rows.map((entry,i)=>'<details'+(i===0?' open':'')+'><summary>Day '+entry.day+
      '</summary>'+summary(entry)+'</details>').join("")+
      (rows.length?'':'<p>Completed days appear here at midnight.</p>')+'</section><div class="item-actions">'+
      button("Survival journal","journal")+'</div>',"daily-summary");
  }

  function diary() {
    if (Data.modes[state.difficulty]?.waves) { Sim.notify(state, "The survival journal is not kept in the Arcade."); return; }   // LCZ-003: Arcade/demo have no journal
    const eva = state.world.npc.mode;
    const evaRegion = Object.keys(state.regionStates).find(id => state.regionStates[id].npc.mode !== "away");
    const evaStatus = eva === "away" ? "stayed in " + (Regions.definitions[evaRegion]?.name ?? "Cold Vale") :
      {injured:"needs help at the clinic",follow:"is following you",wait:"is waiting",refuge:"is at the shelter",dead:"has died"}[eva];
    const notes = [state.world, ...Object.values(state.regionStates)].flatMap(zone => zone.objects)
      .filter(o => o?.action === "field-note" && o.read && Object.hasOwn(FieldStories.byLine,o.line));
    const fieldNotes = notes.length ? '<details><summary>Field notes · ' + notes.length + '</summary>' +
      notes.map(o => '<p><b>' + esc(o.name) + '</b><br>' + esc(FieldStories.byLine[o.line].text) +
        (FieldStories.noteDetails[o.id.slice("field-note-".length)] ?
          '<br>' + esc(FieldStories.noteDetails[o.id.slice("field-note-".length)]) : "") + '</p>').join("") + '</details>' : "";
    show("Survival journal", '<div class="item-actions story-nav">' +
      button("Logbook", "field-ledger", false, "primary") +
      button("Daily summary", "daily-summary") +
      (Sim.nearbyTrack(state) ? button("Inspect tracks","inspect-tracks") : "") +
      button("Outbreak log · " + knownStory().length + "/" + Object.keys(Data.story).length, "outbreak-log", false, "primary") +
      (state.flags.radio ? button("Supply run" + (state.supplyRun === "complete" ? " ✓" : ""), "supply-run") : "") +
      button("Garden & kitchen" + (state.flags.gardenMeal ? " ✓" : ""), "garden-project") +
      button("Shelter utilities", "utilities") +
      button("Regional map", "regional-map") +
      (testerTools ? button("Playtest report", "playtest", state.mode === "menu") : "") +
      '</div><div class="waypoint-actions">' +
      landmarks().map(([id,label]) => button("Mark " + esc(label), "mark-" + id, !active())).join("") +
      '</div>' + fieldNotes + '<div class="objectives">' + objectiveHtml() + '</div><p>These tasks are optional. Keep exploring after you repair the radio.</p>' +
      '<div class="stats-summary"><span>DAY ' + day() + "</span><span>" + state.kills + " INFECTED KILLED</span><span>SEED " + state.seed + "</span></div>" +
      '<p>Eva · ' + esc(evaStatus) + '</p><div class="item-actions">' +
      button("Water for the shelter" + (state.flags.water ? " ✓" : ""), "water-project", false, "primary") +
      button("Save now", "save", state.mode === "menu") + button("Export save", "export", state.mode === "menu") + button("Import save", "import") +
      "</div>", "diary");
  }

  function dispatchStatus() {
    const order = state.ledger.dispatch;
    if (!order) return "";
    const route = Chronicle.routes[order.route];
    const remaining = Math.max(0,Math.ceil(order.sent + Chronicle.dispatchDelay - state.minutes));
    const region = Regions.definitions[route.region].name, delivery = Regions.definitions[route.destination].name;
    const signal = remaining ? "Transmitting in " + remaining + " in-game minutes." : order.moved === null ? "Signal sent to " + region + "." :
      order.moved ? route.danger + " · " + order.moved + " infected responded to the signal." : "No infected answered the signal.";
    const parcel = remaining ? "A runner is due in " + delivery + "." : route.cache + " · " + delivery + ".";
    const stash = state.world.objects.find(o => o.delivery === order.route && o.active);
    return '<section class="ledger-order"><h3>' + esc(route.title) + '</h3><p>' + esc(signal) + '</p><p>' + esc(parcel) + '</p><div class="item-actions">' +
      (stash ? button("Mark parcel", "mark-" + stash.id, !active()) : "") +
      (order.reportRead ? button("Read signed check-in", "ledgerreport") : "") + '</div></section>';
  }

  function fieldLedger() {
    const {ledger, world} = state;
    const gathered = Chronicle.core.filter(id => Chronicle.has(ledger,id)).length;
    const visibleRegions = Object.keys(Chronicle.leads).filter(region =>
      (region !== Regions.cavern && !Regions.definitions[region].deep) || world.region === region || state.regionStates[region]);
    const recordList = visibleRegions.map(region => {
      const local = Object.entries(Chronicle.entries).filter(([,entry]) => entry.region === region && Chronicle.available(entry,world));
      const read = local.filter(([id]) => Chronicle.has(ledger,id));
      const unseen = local.find(([id,entry]) => (!entry.action || entry.afterDispatch) &&
        (!entry.extra || region === Regions.cavern || Regions.definitions[region].deep) && !Chronicle.has(ledger,id));
      const challenge = local.find(([id,entry]) => entry.game && !entry.afterDispatch && !Chronicle.has(ledger,id) &&
        entry.needs.every(need => Chronicle.has(ledger,need)));
      const hint = challenge ? '<p>' + esc(challenge[1].title + " · " + challenge[1].source) + '</p>' : "";
      return '<article class="ledger-region"><h3>' + Regions.definitions[region].name + '</h3><div class="item-meta">' + read.length + ' / ' + local.length +
        ' recorded</div>' + (unseen ? '<p>' + esc(Chronicle.leads[region]) + '</p>' : '') + hint + '<div class="item-actions">' +
        read.map(([id,entry]) => button(esc(entry.title),"ledgerread-" + id)).join("") + '</div></article>';
    }).join("");
    const town = world.region === Regions.home;
    const back = world.underground ? "ridge" : (Regions.definitions[world.region].host ?? Regions.home);
    const district = Object.values(Expedition.districts).find(area => area.host === world.region);
    const districtHint = world.generator >= Expedition.generator && district ? '<p>' + esc(district.lead) + '</p>' : "";
    const districtProgress = world.generator >= Expedition.generator && Chronicle.has(ledger,"shutdown") ?
      '<p>' + Expedition.packets.filter(id => Chronicle.has(ledger,id)).length + ' / ' + Expedition.packets.length +
      ' district witness packets. Bring them to the Southbank Switchroom.</p>' : "";
    const chapter = Chronicle.has(ledger,"lastreturn") ? "The automatic register is closed. The district witness copies are filed below." :
      Chronicle.has(ledger,"shutdown") ? "The recorded all-clear has stopped. The district clerks are still checking who made it home." :
      ledger.dispatch?.reportRead ? "The crew made it through. Follow the survey trail below Pine Ridge to find the source of the broadcast." :
      "The same all-clear has aired twice. Trace it across the five surface regions and give the survivors one live signal.";
    show("Logbook", '<section class="ledger-case"><h3>' + Chronicle.title + '</h3><p>' + esc(chapter) + '</p>' +
      '<p class="item-meta">' + gathered + ' / ' + Chronicle.core.length + ' core records and checks</p>' + districtHint + districtProgress +
      (world.region === "coast" && Chronicle.has(ledger,"tidebook") ? '<p>' + esc(Chronicle.tideForecast(state.minutes)) + '</p>' : '') + dispatchStatus() +
      '<div class="item-actions">' + button(town ? "Mark civil defence desk" : "Mark crossing to " + Regions.definitions[back].name,
        town ? "mark-" + Chronicle.deskId : "mark-exit-" + back, !active(), "primary") + button("Back to journal", "diary") + '</div></section>' +
      '<div class="ledger-regions">' + recordList + '</div>', "field-ledger");
  }

  const ledgerEntryText = entry => '<div class="ledger-source">' + esc(entry.source) + (entry.time ? ' · ' + esc(entry.time) : '') + '</div><p class="ledger-text">' +
    esc(entry.text) + '</p>' + (entry.lead ? '<p class="ledger-lead">' + esc(entry.lead) + '</p>' : '');

  function ledgerEntry(id) {
    if (!Object.hasOwn(Chronicle.entries,id) || !Chronicle.has(state.ledger,id)) return;
    const entry = Chronicle.entries[id];
    show(entry.title, ledgerEntryText(entry) + '<div class="item-actions">' + button("Logbook", "field-ledger", false, "primary") + '</div>', "ledger-entry");
  }

  function ledgerReport(parcel = null) {
    const order = state.ledger.dispatch;
    if (!order?.reportRead) return;
    const route = Chronicle.routes[order.route];
    show("Signed check-in", '<div class="ledger-source">' + esc(route.cache) + '</div><p>' + esc(route.report) + '</p><div class="item-actions">' +
      (parcel ? button("Open parcel", "relayparcel-" + objectIndex(parcel), false, "primary") : '') +
      button("Logbook", "field-ledger") + '</div>', "ledger-report");
  }

  function ledgerPanel(o) {
    const index = objectIndex(o), ledger = state.ledger;
    const back = button("Logbook", "field-ledger");
    if (o.action === "ledger-desk") {
      const choices = ledger.dispatch ? dispatchStatus() : '<div class="ledger-regions">' + Object.entries(Chronicle.routes).map(([id,route]) => {
        const problem = Sim.dispatchProblem(state,o,id);
        return '<article class="ledger-region"><h3>' + route.title + '</h3><p>' + esc(route.description) + '</p>' +
          (problem ? '<p class="item-meta">' + esc(problem) + '</p>' : '') +
          button("Transmit", "ledgertransmit-" + index + "-" + id, Boolean(problem), "primary") + '</article>';
      }).join("") + '</div>';
      show(o.name, '<p>The reserve circuit can send one verified diversion. The relay takes ' + Chronicle.dispatchDelay + ' in-game minutes to carry the call.</p>' +
        choices + '<div class="item-actions">' + back + '</div>', "object-" + index);
      return;
    }
    const entry = Chronicle.entries[o.record];
    if (o.action === "ledger-record" && Sim.resolveScene(state,o)) save();
    const found = Chronicle.has(ledger,o.record);
    const problem = found ? "" : Sim.sceneProblem(state,o);
    const cache = state.world.objects.find(item => item.id === Chronicle.cacheFor(o.record));
    const read = found ? ledgerEntryText(entry) : '<div class="ledger-source">' + esc(entry.source) + '</div>' +
      (problem ? '<p>' + esc(problem) + '</p>' : '<p>' + esc(entry.prompt || "Check this lead against what you recorded.") + '</p>') +
      (entry.noise && !problem ? '<p class="item-meta">The test makes noise nearby.</p>' : '');
    if (!found && !problem && entry.game) {
      const attempt = state.sceneAttempt?.record === o.record ? state.sceneAttempt : null;
      const status = attempt?.failed ? "That input reset the sequence. Try again." :
        (attempt?.step ?? 0) + " / " + entry.game.sequence.length + " inputs accepted";
      const controls = entry.game.buttons.map((label, choice) => button(esc(label), "ledgerplay-" + index + "-" + choice)).join("");
      // The answer is in the record that unlocked this test: let the player reread it without losing their place.
      const clues = (entry.needs ?? []).filter(id => Chronicle.has(ledger,id))
        .map(id => button("Review clue" + (entry.needs.length > 1 ? ": " + esc(Chronicle.entries[id].title) : ""), "ledgerclue-" + index + "-" + id)).join("");
      show(o.name, read + '<p class="item-meta" role="status">' + esc(status) + '</p><div class="item-actions">' +
        controls + '</div><div class="item-actions">' + clues + back + '</div>', "object-" + index);
      return;
    }
    const action = found ? (Sim.reachableObject(state,cache) ? button("Open parcel", "ledgerloot-" + index, false, "primary") : '') :
      entry.action ? button(esc(entry.action), "ledgertrigger-" + index, Boolean(problem), "primary") : '';
    show(o.name, read + '<div class="item-actions">' + action + back + '</div>', "object-" + index);
  }

  function playtestReport() {
    if (state.mode === "menu") return;
    const p = state.player;
    const startingPoint = Data.control.starts[state.controlStart]?.name ?? "Imported save";
    const report = [
      "# Last CloneZ playtest",
      "Version " + Data.control.version,
      Regions.definitions[state.world.region].name + " · seed " + state.seed + " · layout " + state.world.generator,
      "Start " + startingPoint,
      "Preset " + (Data.modes[state.difficulty]?.name ?? "Custom") + " · Background " + Data.roles[state.role].name,
      "Rules " + Object.entries(state.rules).map(([key, value]) => key + "=" + value).join(", "),
      ...(state.difficultyOptions ? [
        (assistsOn() ? "Assists on" : "Assists off") + " · " + Object.entries(state.difficultyOptions.assists)
          .filter(([, enabled]) => enabled).map(([id]) => Data.assistFields[id]).join(", ") +
          " · Touch aim " + state.difficultyOptions.aim + " · Adaptive hordes " + (state.difficultyOptions.director ? "on" : "off") +
          " · Pressure " + state.difficultyOptions.pressure,
        ...(state.difficultyChanges ?? []).map(entry => "Day " + (Math.floor(entry.minute / 1440) + 1) +
          " " + time(entry.minute) + " — " + entry.changes)
      ] : []),
      "Day " + day() + " at " + time(state.minutes) + " · " + World.zoneAt(state.world, p.x, p.y).name +
        " · Game tile " + Math.floor(p.x) + ", " + Math.floor(p.y),
      "Health " + Math.round(p.hp) + "/100 · Infected defeated " + state.kills,
      "Weather " + state.weather + " · " + p.temperature.toFixed(1) + " °C · " + Math.round(p.wetness) + "% wet",
      ...(state.playtest ? [
        "Playtest milestones (elapsed seconds)",
        ...Object.entries({tutorialSkip:"Introduction skipped (introduction time)", move:"First move", pickup:"First pickup",
          equip:"First equip", fight:"First fight", heal:"First heal", death:"First death"})
          .map(([id, label]) => label + " — " + (state.playtest[id] === undefined ? "—" : state.playtest[id].toFixed(1) + " s"))
      ] : []),
      "Device and controls — [add your phone or computer and touch, mouse or keyboard]",
      "Steps to reproduce — [add what you did]",
      "Expected behaviour — [add what you expected]",
      "Observed behaviour — [add what happened]",
      "",
      "Help me reproduce this in Last CloneZ and suggest a testable improvement."
    ].join("\n");
    show("Playtest report", '<p>Copy this snapshot and fill in the steps you took.</p>' +
      '<textarea id="playtest-text" class="playtest-text" rows="10" readonly aria-label="Playtest report"></textarea>' +
      '<div class="item-actions">' + button("Copy report", "copy-playtest", false, "primary") +
      (state.mode === "dead" ? button("Back to title", "new") : button("Back to journal", "diary")) +
      '</div><p id="playtest-status" class="item-meta" role="status"></p>', "playtest");
    $("playtest-text").value = report;
  }

  async function copyPlaytest() {
    const input = $("playtest-text"), status = $("playtest-status");
    if (!input || !status) return;
    input.focus();
    input.select();
    try {
      await navigator.clipboard.writeText(input.value);
      status.textContent = "Copied. Paste the report into your project chat.";
    } catch {
      status.textContent = "The report is selected. Use your device’s Copy command.";
    }
  }

  function knownStory() {
    return Object.keys(Data.story).filter(id => id === "opening" || (id === "reply" && state.flags.radio) ||
      (id === "checkin" && state.supplyRun === "complete") || state.clues.includes(id));
  }

  function storyText(entry) {
    return '<p class="story-source">' + esc(entry.source) + " · " + esc(entry.time) + "</p><p>" + esc(entry.text) + "</p>";
  }

  function outbreakLog() {
    show("Outbreak log", "<p>Find notes while searching the town. Repair the shelter radio to make contact.</p>" +
      '<div class="item-actions story-nav">' + button("Back to journal", "diary") + '</div><div class="story-entries">' +
      knownStory().map(id => {
        const entry = Data.story[id];
        return '<article class="story-entry"><h3>' + esc(entry.title) + "</h3>" + storyText(entry) + "</article>";
      }).join("") + "</div>", "outbreak-log");
  }

  function storyEntry(id) {
    const entry = Data.story[id];
    const radioEntry = id === "reply" || id === "checkin";
    show(entry.title, '<article class="story-entry">' + storyText(entry) + '</article><div class="item-actions">' +
      (radioEntry ? button("Resume", "resume", false, "primary") + button("Supply run", "supply-run") :
        button("Back to inventory", "bag-open")) +
      button("Outbreak log", "outbreak-log") + "</div>", "story-entry");
  }

  function supplyRun() {
    if (!state.flags.radio) return;
    const complete = state.supplyRun === "complete", returning = state.supplyRun === "return";
    const step = complete ? "Checked in" : returning ? "Return to the shelter" : "Search the petrol station";
    const detail = complete ? "Mara logged your return. The supplies are yours." :
      returning ? "Use the shelter radio to tell Mara you found her cache." :
      "Mara left bandages, water and a tin of food in the petrol station cupboard. Search the cupboard on foot and leave room in your bag.";
    const action = complete ? button("Read check-in", "supply-checkin", false, "primary") :
      returning ? button("Mark shelter", "mark-base", !active(), "primary") :
      button("Mark petrol station", "mark-fuel", !active(), "primary");
    show("Mara’s supply run", '<article class="story-entry"><h3>' + step + "</h3><p>" + detail +
      '</p></article><div class="item-actions">' + action + button("Back to journal", "diary") + "</div>", "supply-run");
  }

  const itemQuantities = inputs => Object.entries(inputs).map(([id, qty]) =>
    qty + " × " + Data.items[id].name.toLocaleLowerCase("en")).join(" · ");
  const rainForecast = () => {
    const minutes = Sim.minutesToRain(state);
    if (!Number.isFinite(minutes)) return "Rain is off in this run.";
    return minutes ? "Rain expected at " + time(state.minutes + minutes) + "." : "It is raining.";
  };
  const rainStock = barrel => {
    const qty = Sim.rainBottles(barrel);
    return Math.floor(barrel.water) + "% full · " + qty + (qty === 1 ? " bottle available." : " bottles available.");
  };
  const boilingStatus = minutes => minutes === null ? "No batch at the campfire." : minutes > 0 ?
    "Boiling · " + Math.ceil(minutes) + " in-game min left." : Data.waterBatch.qty + " bottles of drinking water ready.";

  function gardenStatus(bed) {
    const {crop, moisture, growth} = bed.garden;
    const plant = Data.crops[crop], wet = Math.floor(moisture) + "% soil moisture";
    if (!plant) return "Empty bed · " + wet;
    if (growth >= plant.minutes) return plant.name + " ready · " + wet;
    const status = moisture < Data.garden.minMoisture ? "Needs water" : Math.ceil(plant.minutes - growth) + " in-game min to grow";
    return plant.name + " · " + status + " · " + wet;
  }

  function gardenProject() {
    const beds = state.world.objects.filter(o => o.active && o.kind === "garden")
      .sort((a, b) => Sim.distance(state.player, a) - Sim.distance(state.player, b));
    const recipe = Data.recipes.find(r => r.build === "garden"), problem = Sim.recipeProblem(state, recipe);
    const help = state.flags.gardenHelp && state.world.npc.mode === "refuge" && Sim.evaAtShelter(state) ?
      "Eva is tending the shelter garden. She waters dry beds up to " + Data.garden.shelterRange +
      " m from the shelter entrance if there is a stocked rain collector within " + Data.garden.collectorRange + " m of the bed." :
      "When Eva is staying at the shelter, you can ask her to water nearby beds with collected rainwater.";
    show("Garden & kitchen", '<section class="water-panel"><p>Start with radish seeds in the shelter crate. Find seed potatoes at the grocery store. Plant in an outdoor bed and water it with rainwater or bottled water. Rain waters the bed too.</p>' +
      '<div class="stats-summary"><span>GARDENING LV ' + Sim.level(state, "gardening") + "</span>" +
      (state.flags.harvested ? "<span>FIRST HARVEST ✓</span>" : "") +
      (state.flags.gardenMeal ? "<span>FIRST FOOD BATCH ✓</span>" : "") + "</div>" +
      '<div class="story-entries">' + beds.map(bed => '<article class="story-entry"><h3>' + gardenStatus(bed) + '</h3><div class="item-actions">' +
        button("Mark garden bed", "station-" + objectIndex(bed), !active()) + "</div></article>").join("") +
      '</div><p>Build a bed with ' + itemQuantities(recipe.inputs) + ". Collect one seed with each harvest. Cook potatoes or dry radishes at a campfire.</p><p>" + help + "</p>" +
      (problem ? '<p class="item-meta">For a new bed · ' + esc(problem) + "</p>" : "") +
      '<div class="item-actions">' + button("Choose bed spot", "craft-gardenbed", !active() || Boolean(problem), "primary") +
      button("Mark grocery store", "mark-market", !active()) + button("Back to journal", "diary") + "</div></section>", "garden-project");
  }

  function waterProject() {
    const stations = state.world.objects.filter(o => o.active && (o.kind === "barrel" || o.kind === "campfire"))
      .sort((a, b) => Sim.distance(state.player, a) - Sim.distance(state.player, b));
    const collector = stations.find(o => o.kind === "barrel" && o.rawRain);
    const legacyCollector = stations.some(o => o.kind === "barrel" && !o.rawRain);
    const fire = stations.find(o => o.kind === "campfire" && o.boilUntil != null) || stations.find(o => o.kind === "campfire");
    const collectorCost = Data.recipes.find(r => r.id === "rainbarrel").inputs;
    const fireCost = Data.recipes.find(r => r.id === "campfire").inputs;
    const mark = (label, station) => station ? button(label, "station-" + objectIndex(station), !active()) : "";
    show("Water for the shelter", '<section class="water-panel"><p>Build a rain collector and a campfire outdoors. Collect rainwater and boil it in batches.</p>' +
      '<div class="effect-row"><b>Rain collector</b><p>' + (collector ? rainStock(collector) : itemQuantities(collectorCost) + ".") + " " + rainForecast() +
      (!collector && legacyCollector ? " Your old collector yields drinking water. Build a new collector for this project." : "") + "</p></div>" +
      '<div class="effect-row"><b>Campfire</b><p>' + (fire ? (fire.cook ? "Food is using this campfire." : boilingStatus(Sim.boilingMinutes(state, fire))) :
        itemQuantities(fireCost) + ".") + "</p></div>" +
      '<div class="effect-row"><b>' + (state.flags.water ? "First batch collected" : "Prepare a batch") + "</b><p>" + itemQuantities(Data.waterBatch.inputs) +
      " make " + Data.waterBatch.qty + " bottles of drinking water. The batch takes " + Data.waterBatch.minutes + " in-game minutes. You can come back later.</p></div>" +
      '<div class="item-actions">' + (!collector || !fire ? button("Open crafting", "craft-open", !active(), "primary") : "") +
      mark("Mark collector", collector) + mark("Mark campfire", fire) + button("Mark workshop", "mark-workshop", !active()) +
      button("Back to journal", "diary") + "</div></section>", "water-project");
  }

  function utilities() {
    if (state.world.region !== Regions.home) {
      const back = state.world.underground ? "ridge" : Regions.home;
      show("Shelter utilities", "<p>The kitchen tap and backup generator are at your shelter in Cold Vale.</p>" +
        button("Mark crossing to " + Regions.definitions[back].name, "mark-exit-" + back, !active(), "primary") + " " +
        button("Back to journal", "diary"), "utilities");
      return;
    }
    const generator = state.world.objects.find(o => o.kind === "generator"), tap = state.world.objects.find(o => o.kind === "tap");
    const outage = days => days < 0 ? "Stays on for this run." : "Scheduled to shut off at the start of day " + (days + 1) + ".";
    show("Shelter utilities", '<div class="effect-row"><b>Town power</b><p>' + (Sim.gridPower(state) ? outage(state.rules.powerDays) : "Power is out.") +
      " Powered fridges slow food spoilage. Put food in the shelter fridge before starting the backup generator.</p></div>" +
      '<div class="effect-row"><b>Mains water</b><p>' + (Sim.mainsWater(state) ? outage(state.rules.waterDays) : "Mains water is off.") +
      " The kitchen tap has a small reserve. Keep empty bottles for refills.</p></div>" +
      '<div class="item-actions">' + button("Mark generator", "station-" + objectIndex(generator), !active()) +
      button("Mark kitchen tap", "station-" + objectIndex(tap), !active()) + button("Rainwater project", "water-project") +
      button("Back to journal", "diary") + "</div>", "utilities");
  }

  function npcPanel() {
    const n = state.world.npc, near = Sim.distance(state.player, n) <= 1.85;
    if (Data.modes[state.difficulty]?.waves && n.mode === "asleep") return;   // Arcade/demo: Eva sleeps in her bed; no Follow/Wait/talk (LCZ-026)
    if (n.mode === "injured") {
      show("Eva", "<p>“It started at the bus depot. When they came in, I sent the walking wounded home. Then a few of the others started walking too.”</p>" +
        "<p>Give Eva a bandage and canned food so she can leave the clinic with you.</p>" +
        button("Help Eva", "recruit", !near || Sim.available(state, "bandage") < 1 || Sim.available(state, "food") < 1, "primary"), "npc");
    } else {
      const shelter = Sim.evaAtShelter(state);
      const detail = n.mode === "follow" ? "Eva follows you and sneaks when you do." : n.mode === "refuge" ? "Eva is staying at the shelter." : "Eva is waiting.";
      const duty = shelter ? (n.mode === "refuge" ?
        button(state.flags.gardenHelp ? "Stop tending beds" : "Tend garden beds", "garden-help") :
        button("Stay at shelter", "npc-refuge")) : "";
      show("Eva", "<p>Health " + Math.round(n.hp) + "%. " + detail + '</p><div class="item-actions">' +
        button("Follow", "npc-follow", n.hp <= 0) + button("Wait", "npc-wait", n.hp <= 0) + duty + "</div>", "npc");
    }
  }

  function gardenPanel(bed, id) {
    const g = bed.garden, crop = Data.crops[g.crop], yieldBundle = Sim.gardenYield(state, bed);
    const planting = crop ? '<progress class="water-progress" max="' + crop.minutes + '" value="' + g.growth +
      '" aria-label="Crop growth"></progress>' : '<div class="recipe-list">' +
      Object.entries(Data.crops).map(([key, plant]) => {
        const seeds = Sim.available(state, plant.seed);
        return '<article class="recipe"><h3>' + plant.name + "</h3><p>" + plant.minutes + " in-game min with moist soil · " +
          seeds + (seeds === 1 ? " seed" : " seeds") + " available</p>" +
          button("Plant " + plant.name.toLowerCase(), "sow-" + id + "-" + key, !seeds) + "</article>";
      }).join("") + "</div>";
    const fits = yieldBundle && Sim.canCarryBundle(state, yieldBundle);
    const harvest = yieldBundle ? "<p>Harvest · " + itemQuantities(yieldBundle) + "</p>" +
      button(fits ? "Harvest" : "Make room to harvest", "harvest-" + id, !fits, "primary") : "";
    const waterActions = yieldBundle ? "" : ["rainwater", "water"].map(item => {
      const qty = Sim.available(state, item);
      return button((item === "rainwater" ? "Use rainwater" : "Use bottled water") + " · " + qty,
        "irrigate-" + id + "-" + item, !qty || g.moisture >= 90);
    }).join("");
    show("Garden bed", '<section class="water-panel"><p>' + gardenStatus(bed) + '</p><progress class="water-progress" max="100" value="' +
      g.moisture + '" aria-label="Soil moisture"></progress><p>Rain waters this bed. Growth pauses below ' + Data.garden.minMoisture +
      "% soil moisture.</p>" + planting + harvest + '<div class="item-actions">' + waterActions +
      button("Resume", "resume") + "</div></section>", "object-" + id);
  }

  function stationPanel(o, id) {
    if (o.action === "barrel") {
      const bottles = Sim.rainBottles(o);
      const qty = Sim.rainDraw(state, o);
      const action = bottles ? button(qty ? "Collect water ×" + qty : "Collect water", "context-" + id, !qty, "primary") :
        button("Resume", "resume", false, "primary");
      show("Rain collector", '<section class="water-panel"><p>' + rainStock(o) + '</p>' +
        '<progress class="water-progress" max="' + Data.rainCollector.capacity + '" value="' + o.water + '" aria-label="Water in collector"></progress>' +
        '<p>Boil the collected rainwater at a campfire. ' + rainForecast() + "</p>" +
        (!bottles ? "<p>The collector fills while you play in rainy weather.</p>" :
          !qty ? "<p>Make room in your inventory to collect water.</p>" : "") +
        action + "</section>", "object-" + id);
      return;
    }
    const batch = Sim.fireBatch(state, o);
    const warm = button("Recover stamina", "context-" + id);
    if (!batch) {
      const recipes = Object.entries(Data.fireRecipes)
        .filter(([,recipe]) => !recipe.identify || Sim.knownMushrooms(state))
        .map(([key,recipe]) => ({key,recipe,missing:Sim.recipeProblem(state,recipe)}))
        .sort((a,b) => Number(Boolean(a.missing)) - Number(Boolean(b.missing)));
      show("Campfire", '<section class="water-panel"><p>Available batches appear first. Each campfire prepares one at a time.</p><div class="recipe-list">' +
        recipes.map(({key,recipe,missing}) => {
          const action = key === "water" ? "boil-" + id : "cook-" + id + "-" + key;
          return '<article class="recipe"><h3>' + Data.items[recipe.product].name + " ×" + recipe.qty + "</h3><p>" +
            itemQuantities(recipe.inputs) + " · " + recipe.minutes + " in-game min</p>" +
            (missing ? '<p class="item-meta">Missing · ' + esc(missing) + "</p>" : "") +
            button(recipe.name, action, Boolean(missing), "primary") + "</article>";
        }).join("") + '</div><div class="item-actions">' + warm + "</div></section>", "object-" + id);
      return;
    }
    const {recipe, remaining, readyAt} = batch, water = batch.id === "water", product = Data.items[recipe.product];
    const spoiled = Sim.isSpoiled(state, {id: recipe.product, born: readyAt});
    const status = water ? boilingStatus(remaining) : remaining > 0 ?
      product.name + " · " + Math.ceil(remaining) + " in-game min left." : spoiled ? "The food has spoiled." : product.name + " ×" + recipe.qty + " ready.";
    let detail = "", action;
    if (remaining > 0) {
      detail = '<progress class="water-progress" max="' + recipe.minutes + '" value="' + (recipe.minutes - remaining) +
        '" aria-label="Campfire batch progress"></progress><p>Close this panel to let time pass. You can return for the batch later.</p>';
      action = button("Resume", "resume", false, "primary");
    } else {
      const full = !spoiled && Sim.roomFor(state, recipe.product) < recipe.qty;
      if (full) detail = "<p>Make room in your inventory. The batch will stay at the campfire.</p>";
      const label = water ? "Collect drinking water" : spoiled ? "Discard spoiled food" : "Collect food";
      action = button(label, (water ? "bottles-" : "meal-") + id, full, "primary");
    }
    show("Campfire", '<section class="water-panel"><p>' + status + "</p>" + detail +
      '<div class="item-actions">' + action + warm + "</div></section>", "object-" + id);
  }

  // Sit or lie down and let time pass quickly (no tiredness needed): 1 h, 3 h, or until dusk/dawn.
  function waitButtons(id) {
    const night = Sim.isNight(state);
    return button("Wait 1 h", "restwait-" + id + "-60") + button("Wait 3 h", "restwait-" + id + "-180") +
      button(night ? "Wait until dawn" : "Wait until dusk", "restwait-" + id + "-" + (night ? "dawn" : "dusk"));
  }

  function objectPanel(o, feedback = "") {
    if (!o?.active) return;
    if (Chronicle.isScene(o) || o.action === "ledger-desk") { ledgerPanel(o); return; }
    if (o.delivery && Sim.readDispatchReport(state,o)) { save(); ledgerReport(o); return; }
    const id = objectIndex(o);
    if (Sim.isFurniture(o)) {
      show(o.name, (Sim.isSeat(o) ? "<p>Sit down to rest. Resting restores your strength and helps wounds heal; sleep needs a bed.</p>" : "") +
        '<div class="item-actions">' + (Sim.isSeat(o) ? button("Sit and rest", "seatrest-" + id, false, "primary") + waitButtons(id) : "") + button("Dismantle…", "furnituremenu-" + id) +
        button("Back", "interactions") + "</div>", "object-" + id);
      return;
    }
    if (o.kind === "car") {
      const repairProblem = Sim.vehicleRepairProblem(state,o);
      const condition = Math.round(Math.min(140 - o.hp,Sim.vehicleRepairAmount(state)) / 1.4);
      show("Vehicle", "<p>Fuel " + Math.round(o.fuel) + "% · Condition " + Math.round(o.hp/1.4) +
        "%.</p><p>Use the stick or tap an outdoor destination. Engine noise and crashes attract the infected.</p>" +
        (feedback ? '<p class="bag-feedback" role="status">' + esc(feedback) + "</p>" : "") +
        '<div class="item-actions">' + button(state.player.vehicle === o.id ? "Exit" : "Drive", state.player.vehicle === o.id ? "exit-car" : "drive-" + id, o.hp <= 0) +
        button("Refuel · 1 fuel", "refuel-" + id, Boolean(state.player.vehicle) || o.fuel >= 99 || o.hp <= 0) +
        (o.hp > 0 && o.hp < 140 && !state.player.vehicle ? button("Patch +" + condition + "% · 2 scrap, 1 tape", "patchcar-" + id, Boolean(repairProblem)) : "") +
        button("Open boot", "trunk-" + id) + "</div>", "car-" + id);
      return;
    }
    if (o.action === "loot") { bag("nearby", o); return; }
    if (o.action === "door") {
      const barrier = Sim.isBarrier(o);
      const broken = o.broken || o.hp === 0 && barrier;
      const condition = broken ? "Broken" : o.locked ? "Locked" : o.latched ? "Latched" : o.kind === "fence" ? "Standing" : o.open ? "Open" : "Closed";
      const blocked = Boolean(o.boards) || broken || o.locked && !Sim.canUnlock(state, o) || o.latched && !Sim.canUnlatch(state, o);
      const window = o.kind === "window";
      const pry = !o.open && !o.boards && !broken && (o.locked || o.latched);
      const force = window && !o.open && !o.boards && !broken;
      const explanation = o.locked ? "A spare key was left in the boot of a car southwest of the station. Forced entry can trigger an alarm while town power is on." :
        o.latched ? "The latch is on the inside. Use a crowbar or break the glass from outside." : "";
      show(o.name, "<p>" + condition + " · " + o.boards + " extra planks · Strength " + Math.round(o.hp) +
        "</p>" + (explanation ? "<p>" + explanation + "</p>" : "") +
        (window && (o.open || broken) && !o.boards ? "<p>The window is open: climb through it, or walk straight through the gap.</p>" : "") +
        (force ? "<p>Breaking glass is loud. An equipped melee weapon keeps your hands clear of the glass.</p>" : "") +
        (feedback ? '<p class="bag-feedback" role="status">' + esc(feedback) + "</p>" : "") +
        '<div class="item-actions">' + (o.kind === "fence" || broken ? "" : button(o.open ? "Close" : o.locked ? "Unlock with key" : o.latched ? "Unlatch" : "Open", "door-" + id, blocked, "primary")) +
        (window && (o.open || broken) && !o.boards ? button("Climb through", "climb-" + id, false, "primary") : "") +
        (pry ? button("Pry with crowbar", "pry-" + id, Boolean(Sim.breachProblem(state, o, "pry"))) : "") +
        (force ? button("Smash glass", "smash-" + id, Boolean(Sim.breachProblem(state, o, "smash")), "danger") : "") +
        (Sim.canListen(state,o) ? button("Listen", "listen-" + id) : "") +
        (o.material === "stone" ? "" : button("Reinforce", "board-" + id, o.boards >= 3) + button("Remove plank", "unboard-" + id, !o.boards)) +
        (barrier ? button("Dismantle", "removebarrier-" + id, false, "danger") : "") + "</div>", "object-" + id);
      return;
    }
    if (o.action === "workbench") { crafting(); return; }
    if (o.action === "vending") { vendingMachine(); return; }
    if (o.action === "garden") { gardenPanel(o, id); return; }
    if (o.action === "campfire" || o.action === "barrel" && o.rawRain) { stationPanel(o, id); return; }
    const result = feedback ? '<p class="bag-feedback" role="status">' + esc(feedback) + "</p>" : "";
    if (o.action === "field-note") {
      if (Sim.readFieldNote(state,o)) save();
      return;
    }
    if (o.action === "ironworks-cage") {
      if (Sim.dismantleCage(state,o)) save();
      return;
    }
    if (o.action === "ironworks-terminal") {
      if (Sim.readTerminal(state,o)) save();
      return;
    }
    if (o.action === "cinema-note") {
      if (Sim.readCinemaNote(state,o)) save();
      return;
    }
    if (o.action === "eva-diary") {
      if (Sim.readEvaDiary(state,o)) save();
      return;
    }
    if (o.action === "cinema-statue") {
      if (Sim.takeStatue(state,o)) save();
      return;
    }
    if (o.action === "campaign-page") {
      if (Sim.readCampaignPage(state,o)) save();
      return;
    }
    if (o.action === "grotto-plate") {
      if (Sim.readGrottoPlate(state,o)) save();
      return;
    }
    if (o.action === "ai-terminal") {
      if (Sim.useAiTerminal(state,o)) aiChat();
      return;
    }
    if (o.action === "vic-diary") {
      if (Sim.readVicDiary(state,o)) save();
      return;
    }
    if (o.action === "westfields-ledger") {
      if (Sim.readFieldsLedger(state,o)) save();
      return;
    }
    if (o.action === "mushroom") {
      const name = Sim.itemName(state,o.species);
      const conditions = {
        normal:"The ground around the caps is still.",
        dormant:"Dry filaments run under the caps. They are still.",
        active:"Low filaments pulse and snap. Picking these caps may draw nearby infected."
      };
      const problem = Sim.mushroomProblem(state,o);
      show(o.name, '<p>' + esc(name) + ' · ' + conditions[o.colony] + '</p>' + result +
        (problem ? '<p class="item-meta">' + esc(problem) + '</p>' : '') +
        button("Harvest", "mushroom-" + id, Boolean(problem), o.colony === "active" ? "danger" : "primary") +
        " " + button("Back away", "resume"), "object-" + id);
      return;
    }
    if (o.action === "fungus") {
      show(o.name, '<p>' + (state.atmosphere.awake ? "The filaments are torn. The room has already stirred." :
        "The damp threads run under the wall. Touching or stepping on them can wake infected in the next room. There is clear ground around them.") +
        '</p><div class="item-actions">' + button("Touch the filaments", "touchfungus-" + id, state.atmosphere.awake, "danger") +
        button("Back away", "resume", false, "primary") + '</div>', "object-" + id);
      return;
    }
    if (o.action === "landmark") {
      const first = !o.seen;
      if (Sim.contextual(state, o) && first) save();
      const verb = {valve:o.turned ? "" : "Turn the valve", return:o.turned ? "" : "Return a tape", crank:"Turn the crank"}[o.use] ?? "";
      show(o.name, "<p>" + esc(Sim.landmarkText(state, o)) + "</p>" + (feedback ? '<p class="bag-feedback" role="status">' + esc(feedback) + "</p>" : "") +
        '<div class="item-actions">' + (verb ? button(verb, "landmarkuse-" + id, false, "primary") : "") + button("Back", "resume", false, verb ? "" : "primary") + "</div>", "object-" + id);
      return;
    }
    if (o.action === "crib") {
      const first = !state.atmosphere.nursery;
      if (Sim.inspectCrib(state,o) && first) save();
      show(o.name, "<p>The blanket moves. A tiny infected peers out between the rails and lets out a thin cry.</p>" +
        button("Back away", "resume", false, "primary"), "object-" + id);
      return;
    }
    if (o.action === "travel") {
      if (state.player.vehicle) Sim.brake(state);
      const problem = Sim.travelProblem(state, o), from = state.world.region, to = o.id.slice(5);
      const details = to === Regions.cavern ? "Descend the rope on foot. Use L or the flashlight slot to see beyond the landing." :
        state.world.underground ? "Climb the rope to the firewatch trail." :
        Regions.connection(from, to).vehicles ? "Road crossing. Vehicles can use this route." : "Forest trail. Cross on foot.";
      show("Cross to " + o.name, "<p>" + details + " Regional danger: " + Sim.dangerRating(state,to) + ".</p>" + result +
        (problem && problem !== feedback ? '<p class="item-meta">' + esc(problem) + '</p>' : "") +
        '<div class="item-actions">' + button("Cross to " + o.name, "cross-" + id, Boolean(problem), "primary") +
        (state.player.vehicle ? button("Get out", "exit-car") : "") + '</div>', "object-" + id);
      return;
    }
    if (["spring", "forage", "fish"].includes(o.action)) {
      const problem = Sim.wildProblem(state, o);
      const fish = o.action === "fish", ready = o.fishUntil != null;
      const label = fish ? (ready ? "Check line" : "Cast line") : o.action === "spring" ? "Fill a bottle" : "Gather " + Data.items[o.resource].name.toLowerCase();
      const detail = fish ? (ready ? "Your line is in the water. Time advances when you close this panel." :
        "Use a rod and one bait. Check the line after " + Data.fishingMinutes + " in-game minutes.") :
        o.action === "spring" ? "Fill an empty bottle. Boil the water at a campfire." : "This spot replenishes over time.";
      show(o.name, "<p>" + detail + "</p>" + result + (problem && problem !== feedback ? '<p class="item-meta">' + esc(problem) + '</p>' : "") +
        '<div class="item-actions">' + button(label, "wild-" + id, Boolean(problem), "primary") + '</div>', "object-" + id);
      return;
    }
    if (o.action === "tap") {
      const mains = Sim.mainsWater(state), wet = mains || o.reserve > 0;
      show("Kitchen tap", "<p>" + (mains ? "Mains water is running." : "Mains off · " + o.reserve + " fills left in the pipes.") +
        "</p>" + result + '<div class="item-actions">' + button("Drink", "tapdrink-" + id, !wet || state.player.hydration >= 99, "primary") +
        button("Fill a bottle · " + itemCount("emptybottle") + " empty", "tapfill-" + id, !wet || !itemCount("emptybottle")) +
        (!wet ? button("Rainwater project", "water-project") : "") + "</div>", "object-" + id);
      return;
    }
    if (o.action === "generator") {
      show("Shelter generator", "<p>" + (o.running ? "Running" : "Off") + " · " + Math.ceil(o.fuel) +
        " in-game minutes of fuel left.</p><p>Powers the shelter lights and fridge. The engine can draw infected. One can adds " +
        Data.utilities.minutesPerFuel + " in-game minutes.</p>" + result + '<div class="item-actions">' +
        button(o.running ? "Switch off" : "Start generator", "power-" + id, !o.fuel, "primary") +
        button("Add fuel · " + Sim.available(state, "fuel") + " available", "genfuel-" + id,
          Sim.available(state, "fuel") < 1 || o.fuel > Data.utilities.generatorCapacity - Data.utilities.minutesPerFuel) +
        "</div>", "object-" + id);
      return;
    }
    if (o.action === "radio") {
      const rows = Sim.radioNeeds(state), ready = rows.every(r => Sim.available(state, r.id) >= r.qty);   // the repair also takes from crates in reach
      const list = '<table class="radio-needs"><thead><tr><th>Needed</th><th>Why</th><th>Carried</th><th>In shelter</th></tr></thead><tbody>' +
        rows.map(r => "<tr><td>" + (r.carried + r.stored >= r.qty ? "✓ " : "") + r.qty + " " + esc(r.id === "part" && r.qty > 1 ? "Radio components" : Data.items[r.id].name) + "</td><td>" + esc(r.why) +
          '</td><td class="num">' + r.carried + '</td><td class="num">' + r.stored + "</td></tr>").join("") + "</tbody></table>" +
        (rows.some(r => r.missing) ? "<p>Where to look: " + rows.filter(r => r.missing).map(r => esc(Data.items[r.id].name) + ", " + esc(r.where)).join("; ") + ".</p>" : "") +
        (!ready && rows.every(r => r.carried + r.stored >= r.qty) ? "<p>Everything is in the shelter. Carry it to the radio.</p>" : "");
      const detail = state.flags.radio ? "<p>The water tower relay is on 87.6 FM.</p>" :
        "<p>Mara's relay is on 87.6. Getting the shelter radio working takes three things.</p>" + list +
        "<p>Broadcasting makes noise. Secure the shelter before switching it on.</p>";
      const label = !state.flags.radio ? "Repair and broadcast" : state.supplyRun === "return" ? "Report cache recovered" :
        state.supplyRun === "complete" ? "Read check-in" : "Read reply";
      show("Shelter radio", detail + button(label, "context-" + id, !state.flags.radio && !ready, "primary") +
        (state.flags.radio ? "" : " " + button(state.flags.radioPin ? "Unpin checklist" : "Pin checklist", "radiopin-" + id)), "object-" + id);
      return;
    }
    if (o.action === "bed" && o.kind !== "tent" && !state.player.resting && !Sim.sleepReady(state)) {
      show(o.name ?? "Bed", "<p>You are not tired enough to sleep. Lie down to rest, or wait while time passes quickly.</p>" +
        '<div class="item-actions">' + button("Lie down and rest", "context-" + id, false, "primary") + waitButtons(id) +
        button("Back", "interactions") + "</div>", "object-" + id);
      return;
    }
    Sim.contextual(state, o);
    updateHud();
  }

  function interact(o) {
    if (state.player.vehicle && o.action !== "travel") {
      if (o.id === state.player.vehicle) objectPanel(o);
      else Sim.notify(state, "Exit the vehicle to interact.");
      return;
    }
    if (Sim.approach(state, o)) objectPanel(o);
  }

  function interactions(choices = nearbyObjects(true), talk = canTalk()) {
    if (!active() || state.player.vehicle) return;
    const rows = choices.map(o => {
      const description = [formatWeight(Sim.distance(state.player, o)) + " m"];
      if (o.action === "loot" && o.kind !== "car") description.push(o.loot.reduce((sum,item) => sum + item.qty, 0) + " items");
      if (Sim.unreadClueAt(state, o)) description.push("Unread note");
      if (Sim.isSupplyCache(state, o)) description.push("Mara’s cache");
      return '<div class="item-row bag-item"><div><div class="item-top"><b>' + esc(o.name) + '</b></div><div class="item-meta">' +
        description.join(" · ") + '</div></div><div class="item-actions">' +
        button(o.action === "door" ? "Manage" : interactionLabel(o), "choose-" + objectIndex(o), false, "primary") + "</div></div>";
    });
    if (talk) rows.push('<div class="item-row bag-item"><div class="item-top"><b>Eva</b></div><div class="item-actions">' +
      button("Talk", "talk-nearby", false, "primary") + "</div></div>");
    show("Nearby actions", '<div class="interaction-list">' + (rows.join("") || '<div class="empty">Move closer to an object or a survivor.</div>') +
      '</div><div class="item-actions">' + button("Open nearby inventory", "bag-open") + "</div>", "interactions");
  }

  function nearbyAction(useClosest = false) {
    if (!active() || dialog.open) return;
    if (state.player.vehicle) {
      const exit = nearbyExit();
      if (exit) objectPanel(exit);
      else { Sim.exitVehicle(state); updateHud(); save(); }
      return;
    }
    const choices = nearbyObjects(), talk = canTalk();
    const bat = guidedBat(choices);
    if (bat || useClosest === true && choices.length) {
      const closest = bat || choices.reduce((a, b) => Sim.distance(state.player, a) <= Sim.distance(state.player, b) ? a : b);
      if (closest.kind === "drop" && !closest.corpse && closest.loot?.length === 1) {
        const {id} = closest.loot[0], qty = Sim.collect(state, closest, 0, true);
        if (qty) {
          Sim.notify(state, "Took " + qty + " × " + Sim.itemName(state,id) + ".");
          save();
        }
        updateHud();
      } else objectPanel(closest);
      return;
    }
    const o = choices[0];
    // LCZ-034: Arcade/demo, one unambiguous door or window in reach: one deliberate tap opens or closes it, no modal mid-wave.
    if (state.waves?.phase === "active" && o && choices.length === 1 && !talk && o.action === "door" &&
        !(Sim.available(state, "wood") > 0 && Sim.available(state, "nails") > 0)) { if (Sim.contextual(state, o)) save(); updateHud(); return; }   // with boards and nails, the panel keeps Reinforce
    if (taskTarget(o) || o && choices.length === 1 && !talk) objectPanel(o);
    else if (!talk && choices.length > 1 && choices.every(choice => choice.action === "loot" && choice.kind !== "car")) bag("nearby");
    else if (choices.length) interactions(choices, talk);
    else if (talk) npcPanel();
    else if (Sim.inspectTrack(state)) { save(); updateHud(); }
    else {
      // Nothing in reach: point at the closest thing a step or two away instead of opening an empty Nearby list.
      const far = !Sim.containers(state).length && state.world.objects.filter(o => o.active && o.action && o.action !== "harvest" && !o.decor &&
        Sim.distance(state.player, o) < 2.8).sort((a, b) => Sim.distance(state.player, a) - Sim.distance(state.player, b))[0];
      if (far) { Sim.notify(state, "Move closer to the " + (far.action === "door" ? far.kind : far.name.toLowerCase()) + "."); updateHud(); }
      else bag("nearby");
    }
  }

  function strike(enemy = Sim.attackTarget(state)) {
    if (state.player.vehicle || state.player.cooldown > 0) return;
    if (Sim.inAttackRange(state, enemy)) Sim.attack(state, enemy);
    else if (!state.notice?.danger || state.notice.until < state.elapsed) {
      state.notice = {text: "No infected within reach.", range: true, danger: false, until: state.elapsed + 1.8};
    }
  }

  function quickUse(id, wound) {
    const index = id === "flashlight" ? state.player.bag.indexOf(Sim.beltItem(state, id)) : state.player.bag.findIndex(item => item.id === id);
    if (index >= 0) return Sim.use(state, index, wound);
    Sim.notify(state, "You do not have " + Data.items[id].name + ".");
    return false;
  }

  // `focus` names the button to focus again after a toggle redraws the menu (default Resume).
  function pause(why, focus = "resume") {
    const auto = why === "auto";
    if (!active()) return;
    if (dialog.open) { close(); return; }
    const intro = auto ? '<p class="auto-pause-note">Parent mode paused the game: ' + autoPause + " seconds with no touch or key, so we froze the apocalypse. " +
      "Kids? Doorbell? Something boiling over? Go. The infected will wait (they are very patient, being dead).</p>" +
      "<p>Nothing moves until you press Resume. Playing without interruptions? Turn parent mode off here, or change its delay in Pause or Options.</p>" : "<p>The game is paused.</p>";
    const resume = button("Resume", "resume", false, "primary") + (noVending() ? button("Stash", "wave-shop") : "");
    // Short like most pause menus: Resume, Save and exit, then one door each for settings and the save file. Rarely used
    // switches live on the Settings screen, so the pause menu fits a phone without scrolling.
    show(auto ? "Paused (auto)" : "Paused", intro + '<div class="item-actions pause-resume">' + resume + (auto ? button("Turn off parent mode", "auto-pause-off") : "") + "</div>" +
      '<div class="item-actions pause-group">' + button(arcade() ? "Return to main menu" : "Save and return to main menu", "menu") + button("Settings", "settings") + (arcade() ? "" : button("Save file", "save-file")) +
      (lesson || arcade() ? "" : button("Start a new run", "new-run")) + button("Stuck? Free me", "unstick") + "</div>", "pause");
    focusIn("pause", focus);
  }

  function focusIn(view, focus) {
    if (dialogView === view) (body.querySelector('[data-action="' + focus + '"]') || body.querySelector("[data-action]"))?.focus({preventScroll: true});
  }

  const pauseGroup = (label, html) => html ? '<div class="section-label pause-label">' + label + '</div><div class="item-actions pause-group">' + html + "</div>" : "";
  const backToPause = () => '<div class="item-actions pause-resume">' + button("Back", "pause-back", false, "primary") + "</div>";

  // Pause > Settings: how the run plays, then screen and sound. A toggle redraws this screen with its new value.
  function settingsMenu(focus = "pause-back") {
    if (!active()) return;
    const help = lesson ? "" : state.longHaul ? button("Guidance: " + ($("guide-enabled").checked ? "on" : "off"), "guide-toggle") :
      state.guideStep === undefined ? button("Objective help: " + (Sim.assistLevel(state) === "off" ? "off" : "on"), "assist-toggle") : "";
    show("Settings", backToPause() +
      pauseGroup("PLAY", help + (lesson || Sim.assistLevel(state) === "off" ? "" : button("Objective on screen: " + (showObjective ? "on" : "off"), "objective-toggle")) + (lesson ? "" : button("Difficulty and assists", "difficulty-options")) + button(parentLabel(), "auto-pause-toggle") +
        (lesson ? "" : button(read(permadeathKey) === "1" ? "Permadeath: on" : "Permadeath: off (restart the day)", "permadeath-toggle"))) +
      pauseGroup("SCREEN AND SOUND", button("Sound, text, controls", "atmosphere-options") + button("Graphics: " + {dark: "Dark pixel", fast: "Fast", classic: "Classic"}[look], "gfx-toggle") +
        button(noiseRings ? "Noise rings: on" : "Noise rings: off", "noise-toggle") + button(state.lookahead === false ? "Driving camera · fixed" : "Driving camera · look ahead", "lookahead")), "settings");
    focusIn("settings", focus);
  }

  // Pause > Save file: the game autosaves; this is for saving now and moving a save to another device.
  function saveFileMenu(focus = "pause-back") {
    if (!active()) return;
    show("Save file", backToPause() + "<p>The game saves by itself. Export keeps a copy you can import on another device.</p>" +
      '<div class="item-actions pause-group">' + button("Save now", "save") + button("Export", "export") + button("Import", "import") + "</div>", "save-file");
    focusIn("save-file", focus);
  }

  function visualAtmosphere() {
    return Object.hasOwn(atmosphereLabels, atmosphereChoice) ? atmosphereChoice : look === "fast" ? "reduced" : "full";
  }

  function atmospherePanel() {
    const selected = Object.hasOwn(atmosphereLabels, atmosphereChoice) ? atmosphereChoice : "default";
    const options = Object.entries({default:"Graphics default (" + (look === "fast" ? "Reduced" : "Full") + ")", ...atmosphereLabels})
      .map(([id,label]) => '<option value="' + id + '"' + (id === selected ? " selected" : "") + '>' + label + '</option>').join("");
    const displayHtml = '<div class="section-label">TEXT AND CONTROLS</div><div class="rules-grid">' +
      Object.entries(displayChoices).map(([id, choices]) => '<label>' + displayLabels[id] + '<select name="display-' + id + '">' +
        Object.entries(choices).map(([v, label]) => '<option value="' + v + '"' + (display[id] === v ? " selected" : "") + '>' + label + '</option>').join("") +
        '</select></label>').join("") + '</div>';
    show("Options", '<form id="atmosphere-form">' + displayHtml + '<div class="section-label">ATMOSPHERE</div><div class="rules-grid"><label>Effects<select name="effects">' +
      options + '</select></label></div><label class="onboarding-option"><input type="checkbox" name="reduce-flicker"' +
      (reduceFlicker ? " checked" : "") + '> Reduce flicker</label><label class="onboarding-option"><input type="checkbox" name="vibration"' +
      (vibration ? " checked" : "") + '> Vibrate on hits (phones)</label><div class="rules-grid"><label>Parent mode (pause when idle): <output id="auto-pause-value">' + autoPauseText(autoPause) +
      '</output><input type="range" name="auto-pause" id="auto-pause-range" min="0" max="' + Data.autoPause.max + '" step="1" value="' + autoPause +
      '" aria-label="Parent mode delay in seconds, 0 is off"></label></div><div class="section-label">SOUND</div><div class="rules-grid">' +
      Object.entries(volumeLabels).map(([id,label]) => '<label>' + label + '<input type="range" name="vol-' + id + '" min="0" max="100" step="5" value="' +
        Math.round(soundVolumes[id] * 100) + '"></label>').join("") + '</div><div class="item-actions">' +
      '<button type="submit" class="small-button primary">Apply</button></div></form>', "atmosphere-options");
    $("auto-pause-range").addEventListener("input", event => { $("auto-pause-value").textContent = autoPauseText(autoPauseSlider(Number(event.target.value))); });
  }
  // Slider: far left is off; 1 and 2 s are too short to play, so they count as the minimum.
  const autoPauseSlider = n => n <= 0 ? 0 : Math.min(Data.autoPause.max, Math.max(Data.autoPause.min, Math.round(n)));
  const autoPauseText = n => n ? "after " + n + " s" : "off";

  function applyAtmosphere(event) {
    event.preventDefault();
    const form = new FormData(event.target);
    const choice = form.get("effects");
    atmosphereChoice = Object.hasOwn(atmosphereLabels, choice) ? choice : "";
    reduceFlicker = form.has("reduce-flicker");
    write(atmosphereKey, atmosphereChoice);
    write(flickerKey, reduceFlicker ? "1" : "0");
    vibration = form.has("vibration");
    write(vibrationKey, vibration ? "1" : "0");
    autoPause = autoPauseDelay(autoPauseSlider(Number(form.get("auto-pause"))), autoPause);
    write(autoPauseKey, String(autoPause));
    soundVolumes = Soundscape.setVolumes(Object.fromEntries(Object.keys(volumeLabels).map(id => [id, Number(form.get("vol-" + id)) / 100])));
    write(volumeKey, JSON.stringify(soundVolumes));
    for (const id of Object.keys(displayChoices)) {
      const v = form.get("display-" + id);
      if (Object.hasOwn(displayChoices[id], v)) { display[id] = v; write(displayKeys[id], v); }
    }
    applyDisplay();
    close();
  }

  // A 1200×630 card of the run (the last frame of the world, days, kills, cause) for the phone's share sheet or a download.
  // Every death becomes something a player can post; the link brings new players in.
  const gameLink = "https://last-clonez.pro-vfm.workers.dev/";
  function runCard() {
    const card = document.createElement("canvas"); card.width = 1200; card.height = 630;
    const g = card.getContext("2d"), days = day(), region = Regions.definitions[state.world.region].name;
    g.fillStyle = "#0f120f"; g.fillRect(0, 0, 1200, 630);
    if (canvas.width && canvas.height) {                 // the place it ended, cropped to fill the card
      const k = Math.max(1200 / canvas.width, 630 / canvas.height), w = canvas.width * k, h = canvas.height * k;
      g.filter = "brightness(1.7) saturate(1.1)"; g.drawImage(canvas, (1200 - w) / 2 + 220, (630 - h) / 2, w, h); g.filter = "none";
    }
    const shade = g.createLinearGradient(0, 0, 1200, 0);
    shade.addColorStop(0, "#0f120ff7"); shade.addColorStop(.42, "#0f120fd8"); shade.addColorStop(.7, "#0f120f30"); shade.addColorStop(1, "#0f120f00");
    g.fillStyle = shade; g.fillRect(0, 0, 1200, 630);
    g.textBaseline = "alphabetic";
    g.fillStyle = "#dfb579"; g.font = "700 20px ui-monospace, monospace"; g.fillText("LAST CLONEZ · " + region.toUpperCase(), 64, 92);
    g.fillStyle = "#f1ead6"; g.font = "900 96px system-ui, sans-serif";
    g.fillText("Survived " + (days === 1 ? "1 day" : days + " days"), 60, 214);
    g.font = "600 34px system-ui, sans-serif"; g.fillStyle = "#d5d0bd";
    g.fillText(state.player.name + " fell on day " + days + " at " + time(state.minutes) + ".", 64, 274);
    const lines = [state.kills + " infected killed", "Killed by " + (state.deathCause || "unknown causes")];
    if (afterlifeResult) lines.push("After death: " + afterlifeResult);
    g.font = "500 28px system-ui, sans-serif"; g.fillStyle = "#c9c3ae";
    lines.forEach((t, i) => g.fillText(t.length > 54 ? t.slice(0, 53) + "…" : t, 64, 350 + i * 44));
    g.fillStyle = "#dfb579"; g.fillRect(64, 516, 410, 56);
    g.fillStyle = "#1a1912"; g.font = "800 24px system-ui, sans-serif"; g.fillText("How long can you last?", 84, 553);
    g.fillStyle = "#a4b29a"; g.font = "600 20px ui-monospace, monospace"; g.fillText(gameLink.replace(/^https:\/\/|\/$/g, ""), 500, 552);
    return card;
  }

  function shareRun() {
    const text = state.player.name + " survived " + day() + (day() === 1 ? " day" : " days") + " in Last CloneZ and killed " + state.kills +
      " infected. How long can you last?";
    runCard().toBlob(async blob => {
      const file = blob && new File([blob], "last-clonez-day-" + day() + ".png", {type: "image/png"});
      try {
        if (file && navigator.canShare?.({files: [file]})) return await navigator.share({files: [file], text, url: gameLink});
        if (navigator.share) return await navigator.share({text, url: gameLink});
      } catch (e) { if (e?.name === "AbortError") return; }
      if (!blob) return;
      const url = URL.createObjectURL(blob), link = document.createElement("a");
      link.href = url; link.download = file.name; document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  }

  function exportSave() {
    const blob = new Blob([JSON.stringify(Sim.snapshot(state))], {type: "application/json"});
    const url = URL.createObjectURL(blob), link = document.createElement("a");
    link.href = url; link.download = "Last-CloneZ-" + state.seed + "-Day-" + day() + ".json";
    document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url);
  }

  function refreshPanel() {
    if (dialogView === "bag") updateInventoryLists();
    else if (dialogView === "craft") crafting(craftIngredient);
    else if (dialogView === "health") health();
    else if (dialogView?.startsWith("object-")) objectPanel(state.world.objects[Number(dialogView.slice(7))]);
    updateHud();
  }

  function bagChanged(changed, previousNotice) {
    if (changed) save();
    refreshPanel();
    const status = $("bag-feedback");
    const notice = state.notice !== previousNotice ? state.notice : null;
    status.textContent = notice?.text || "";
    status.hidden = !notice;
    status.classList.toggle("warn", Boolean(notice?.danger));
  }

  function changeInventory(kind, index, second, source) {
    const previousNotice = state.notice, p = state.player, item = p.bag[index];
    let changed = false;
    if (kind === "use") changed = Sim.use(state, index);
    else if (kind === "drop" || kind === "store") {
      const store = kind === "store" ? storageTarget() : null;
      if (kind === "store" && !store) return;
      changed = Sim.drop(state, index, store || false, Boolean(store));
      if (changed) Sim.notify(state, (store ? "Stored " : "Dropped ") + changed + " × " + Sim.itemName(state,item.id) + ".");
    } else if (kind === "pin" && item) {
      const position = p.pinned.indexOf(item.id);
      if (position >= 0) p.pinned.splice(position, 1);
      else p.pinned.push(item.id);
      changed = true;
    } else if (["take", "takegear", "all"].includes(kind)) {
      const entry = source?.loot?.[Number(second)];
      if (!entry || bagSource && bagSource !== source.id || !matches(entry)) return;
      const data = Data.items[entry.id], before = p.bag.length;
      changed = Sim.collect(state, source, Number(second), kind === "all");
      if (changed) {
        Sim.notify(state, "Took " + changed + " × " + data.name + ".");
        if (kind === "takegear" && (data.damage || data.slot && p.gear[data.slot] !== entry.id || data.use === "backpack" && !p.backpack)) {
          const acquired = data.damage ? before : p.bag.findIndex(owned => owned.id === entry.id);
          Sim.use(state, acquired);
        }
      }
    }
    bagChanged(changed, previousNotice);
  }

  body.addEventListener("submit", event => {
    if (event.target.id === "ai-form") {
      event.preventDefault();
      if (Sim.aiSend(state, $("ai-input").value)) { save(); aiChat(); }
    }
    else if (event.target.id === "pin-form") { event.preventDefault(); savePinForm(); }
    else if (event.target.id === "difficulty-form") applyDifficulty(event);
    else if (event.target.id === "atmosphere-form") applyAtmosphere(event);
    else if (event.target.id === "profile-form" && dialogView === "edit-survivor" && active()) {
      event.preventDefault();
      Object.assign(state.player,survivorProfile("profile"));
      save();
      gear();
    }
    else applyWorldRules(event);
  });
  body.addEventListener("change", event => {
    const slot = event.target.dataset?.beltSlot;
    if (dialogView !== "belt" || slot === undefined || !Sim.setBelt(state, Number(slot), event.target.value || null)) return;
    save();
    updateHud();
    $("belt-status").textContent = "Slot " + (Number(slot) + 1) + " saved.";
  });

  body.addEventListener("click", event => {
    const filter = event.target.closest("[data-filter]")?.dataset.filter;
    if (filter && dialogView === "bag") {
      bagTab = filter;
      for (const tab of document.querySelectorAll(".bag-filters button")) tab.setAttribute("aria-pressed", String(tab.dataset.filter === filter));
      updateInventoryLists();
      return;
    }
    const action = event.target.closest("[data-action]")?.dataset.action;
    if (action === "ai-suggest") {
      const text = Sim.aiSuggestions(state, Date.now())[Number(event.target.closest("[data-action]").dataset.index)];
      if (text && Sim.aiSend(state, text)) { save(); aiChat(); }
      return;
    }
    if (!action || navigation === "discover" && mapAction.test(action)) return;
    if (action === "opening-discover" || action === "opening-locations") {
      setNavigation(action.slice(8));
      close(false);
      $("advanced-start").open = true;
      $("start-btn").focus();
      return;
    }
    if (action === "bag-carried" && lesson?.stage === 3) lesson.stage = 4;
    if (action === "resume") close();
    else if (action === "settings") { close(false); settingsMenu(); }
    else if (action === "save-file") { close(false); saveFileMenu(); }
    else if (action === "pause-back") { const from = dialogView; close(false); pause(null, from === "save-file" ? "save-file" : "settings"); }
    else if (action === "difficulty-options" && active() && !lesson) difficultyPanel(true);
    else if (action === "atmosphere-options" && active()) atmospherePanel();
    else if (action === "guide-toggle") {
      const setting = $("guide-enabled");
      setting.checked = !setting.checked;
      write(guideKey, setting.checked ? "1" : "0");
      close();
      updateHud();
      settingsMenu(action);
    }
    else if (action === "assist-toggle") {
      state.assist = Sim.assistLevel(state) === "off" ? "standard" : "off";
      state.hint = null;
      close();
      updateHud();
      settingsMenu(action);
    }
    else if (action === "objective-toggle") { showObjective = !showObjective; write(objectiveKey, showObjective ? "1" : "0"); close(); settingsMenu(action); }
    else if (action === "noise-toggle") { noiseRings = !noiseRings; close(); settingsMenu(action); }
    else if (action === "permadeath-toggle") { write(permadeathKey, read(permadeathKey) === "1" ? "0" : "1"); close(); settingsMenu(action); }
    else if (action === "restart-day") restartDay();
    else if (action === "auto-pause-off" || action === "auto-pause-toggle") {
      // the Pause button steps through the delays, then off, then back to the shortest
      const choices = Data.autoPause.choices, next = choices.find(n => n > autoPause) ?? 0;
      autoPause = action === "auto-pause-toggle" ? (autoPause ? next : choices[0]) : 0;
      write(autoPauseKey, String(autoPause));
      close();
      action === "auto-pause-off" ? pause(null, "resume") : settingsMenu(action);
    }
    else if (action === "gfx-toggle") { look = look === "dark" ? "fast" : look === "fast" ? "classic" : "dark"; try { localStorage.setItem("clonez-gfx", look); } catch {} close(); settingsMenu(action); }
    else if (action === "unstick") { close(); Sim.unstick(state); updateHud(); }
    else if (action === "menu") menu();
    else if (action === "new-run") newRunMenu();
    else if (action === "prologue-story") { close(false); startPrologue(() => startStory(true)); }
    else if (action === "story-direct") { close(false); startStory(true); }
    else if (action === "level-pick") pickLevel(event.target.closest("[data-level]")?.dataset.level);
    else if (action === "new") { if (lesson) endLesson(); else titleScreen(); }
    else if (action === "afterlife") startAfterlife();
    else if (action === "afterlife-skip") skipAfterlife();
    else if (action === "save") { save(true); updateHud(); }
    else if (action === "export") exportSave();
    else if (action === "share-run") shareRun();
    else if (action === "import") $("import-input").click();
    else if (action === "diary") diary();
    else if (action === "playtest") playtestReport();
    else if (action === "copy-playtest") copyPlaytest();
    else if (action === "outbreak-log") outbreakLog();
    else if (action === "field-ledger") fieldLedger();
    else if (action === "daily-summary") dailySummary();
    else if (action === "journal") diary();
    else if (action === "inspect-tracks" && Sim.inspectTrack(state)) close();
    else if (action === "ledgerreport") ledgerReport();
    else if (action.startsWith("ledgerread-")) ledgerEntry(action.slice(11));
    else if (action === "regional-map") map();
    else if (action === "belt-edit") beltPanel();
    else if (action === "edit-survivor") editSurvivor();
    else if (action === "gear-open") gear();
    else if (action === "watch-wait" && dialogView === "gear" && itemCount("watch")) {
      const sheltered = state.longHaul && World.tileAt(state.world,state.player.x,state.player.y)?.building === state.world.base?.id &&
        Boolean(state.world.base);
      const waits = sheltered ? [15,30,60,480] : [15,30,60];
      show("Wait with wristwatch", "<p>Choose how long to wait. Nearby danger interrupts waiting." +
        (sheltered ? " The eight-hour wait also stops if food or water runs low." : "") + "</p>" +
        '<div class="item-actions">' + waits.map(minutes => button(minutes === 480 ? "8 hours" : minutes + " min", "wait-" + minutes)).join("") +
        button("Cancel", "gear-open") + "</div>", "watch-wait");
    }
    else if (action.startsWith("wait-") && dialogView === "watch-wait") {
      if (Sim.waitWithWatch(state, Number(action.slice(5)))) close();
      else { gear(); if (state.notice) $("dialog-title").textContent = state.notice.text; }
      updateHud();
    }
    else if (action === "arm-watch" && dialogView === "gear") { if (Sim.armWatch(state)) close(); updateHud(); }
    else if (action === "pinhere" && active()) map({x:state.player.x, y:state.player.y});
    else if (action === "pincancel") map();
    else if (action.startsWith("pinedit-") && active()) map(state.mapPins.find(pin => pin.id === action.slice(8)));
    else if (action.startsWith("pindestination-") && active()) { if (Sim.markPin(state, action.slice(15))) close(); updateHud(); }
    else if (action.startsWith("pinremove-") && active()) { if (Sim.removePin(state, action.slice(10))) save(); map(); }
    else if (action === "bag-open") bag("nearby");
    else if (action === "equipment") gear();
    else if (action === "equipment-backpack") bag("carried");
    else if (action === "bag-nearby" || action === "bag-carried") { bagPane = action.slice(4); updateInventoryLists(); }
    else if (action === "reset-rules") worldRulesEditor(true);
    else if (action === "interactions") interactions();
    else if (action === "talk-nearby" && canTalk()) npcPanel();
    else if (action === "supply-run") supplyRun();
    else if (action === "supply-checkin" && state.supplyRun === "complete") storyEntry("checkin");
    else if (action === "collect-cache") {
      if (dialogView === "bag" && Sim.collectSupplyCache(state)) {
        save();
        supplyRun();
      }
    }
    else if (action.startsWith("clue-")) {
      const id = action.slice(5);
      if (dialogView === "bag" && Sim.readClue(state, id)) {
        save();
        storyEntry(id);
      }
    }
    else if (action === "water-project") waterProject();
    else if (action === "garden-project") gardenProject();
    else if (action === "utilities") utilities();
    else if (action === "craft-open") crafting();
    else if (action === "recipes-back") bag(bagPane, Sim.containers(state).find(o => o.id === bagSource));
    else if (action.startsWith("recipes-") && dialogView === "bag") crafting(action.slice(8));
    else if (action === "lookahead") { state.lookahead = state.lookahead === false; close(); settingsMenu(action); }
    else if (action === "exit-car") { if (Sim.exitVehicle(state)) close(); updateHud(); }
    else if (action.startsWith("wave-buy-")) { if (Sim.buyWave(state, action.slice(9))) save(); waveShop(); }
    else if (action === "wave-shop") waveShop();
    else if (action === "wave-start") { Sim.startWave(state); close(); }
    else if (action.startsWith("waves-mode-") && Data.modes[action.slice(11)]?.parallel) { close(); startWaves(action.slice(11)); }
    else if (action === "waves-continue") { close(); resumeArcade(); }
    else if (action === "waves-intro") close();
    else if (action === "demo-continue") { close(false); resumeArcade(demoSaveKey); }
    else if (action === "demo-title") { close(false); titleScreen(); }
    else if (action === "demo-sound") { $("sound-btn")?.click(); demoTitle(); }
    else if (action === "waves-menu") { close(); wavesMenu(); }
    else if (action === "wave-box") { if (Sim.openBox(state)) save(); waveShop(); }
    else if (action === "wave-pap") { if (Sim.upgradeWeapon(state)) save(); waveShop(); }
    else if (action.startsWith("mark-")) { Sim.markDestination(state, action.slice(5)); close(); updateHud(); }
    else if (action.startsWith("drive-")) { if (Sim.enterVehicle(state, state.world.objects[Number(action.slice(6))])) close(); updateHud(); }
    else if (action.startsWith("refuel-")) { Sim.refuel(state, state.world.objects[Number(action.slice(7))]); objectPanel(state.world.objects[Number(action.slice(7))]); }
    else if (action.startsWith("trunk-")) bag("nearby", state.world.objects[Number(action.slice(6))]);
    else if (action === "loot-all" && dialogView === "bag") {
      const source = Sim.containers(state).find(o => o.id === bagSource);
      if (bagSource && !source) return;
      const before = state.notice;
      bagChanged(Sim.collectAll(state, source, matches), before);
    }
    else if (action === "stash" && dialogView === "bag") {
      const before = state.notice;
      bagChanged(Sim.stash(state, storageTarget(), matches), before);
    }
    else if (action === "recruit") { if (Sim.recruit(state)) { close(); save(); } else npcPanel(); }
    else if (action === "garden-help") { if (Sim.toggleGardenHelp(state)) { save(); npcPanel(); } }
    else if (action === "npc-refuge") {
      if (Sim.evaAtShelter(state)) { state.world.npc.mode = "refuge"; close(); }
    }
    else if (action.startsWith("npc-")) { state.world.npc.mode = action.slice(4) === "follow" ? "follow" : "wait"; close(); }
    else if (action.startsWith("quick-")) { if (quickUse(action.slice(6))) save(); refreshPanel(); }
    else if (action.startsWith("craft-")) {
      Sim.craft(state, action.slice(6));
      if (state.blueprint) close(); else refreshPanel();
    } else {
      const [kind, first, second] = action.split("-");
      const index = Number(first), o = state.world.objects[index];
      if (kind === "restwait" && dialogView === "object-" + index) {
        if (Sim.beginWait(state, o, /^\d+$/.test(second) ? Number(second) : second)) close();
        else if (state.notice) $("dialog-title").textContent = state.notice.text;
        updateHud();
        return;
      }
      if (Sim.isFurniture(o) && Sim.reachableObject(state, o)) {
        if (kind === "seatrest" && dialogView === "object-" + index) {
          if (Sim.restOnSeat(state, o)) { close(); updateHud(); }
          return;
        }
        if (kind === "furnituremenu" && dialogView === "object-" + index) {
          show("Dismantle " + o.name + "?", "<p>This removes the furniture and leaves two scrap and one plank.</p>" +
            '<div class="item-actions">' + button("Dismantle", "furnitureconfirm-" + index, false, "danger") +
            button("Cancel", "furniturecancel-" + index) + "</div>", "furniture-" + index);
          body.querySelector('[data-action="furniturecancel-' + index + '"]')?.focus();
          return;
        }
        if (dialogView === "furniture-" + index) {
          if (kind === "furniturecancel") { objectPanel(o); return; }
          if (kind === "furnitureconfirm" && Sim.dismantleFurniture(state, o)) { close(); updateHud(); return; }
        }
      }
      if (kind === "patchcar" && dialogView === "car-" + index && o?.kind === "car") {
        if (Sim.repairVehicle(state,o)) save();
        objectPanel(o,state.notice?.text);
        updateHud();
        return;
      }
      if (kind === "listen" && dialogView === "object-" + index && Sim.canListen(state,o)) {
        objectPanel(o,Sim.listenAtDoor(state,o));
        return;
      }
      if (kind === "unequip" && ["bag","gear"].includes(dialogView)) {
        if (state.player.bag[index] !== Sim.weapon(state)) return;
        Sim.unequipWeapon(state);
        if (dialogView === "gear") {
          save();
          gear();
          updateHud();
        } else bagChanged(true, state.notice);
        return;
      }
      if (dialogView === "bag" && ["use", "drop", "store", "pin", "take", "takegear", "all"].includes(kind)) {
        changeInventory(kind, index, second, o);
        return;
      }
      if (kind === "choose" && dialogView === "interactions" && Sim.reachableObject(state, o)) { objectPanel(o); return; }
      if (kind === "cross" && dialogView === "object-" + index && o?.action === "travel") {
        const problem = Sim.travelProblem(state, o);
        if (problem) objectPanel(o, problem);
        else {
          crossing = {exit:o, displayed:false};
          show("Entering " + o.name, '<p role="status">Loading terrain and your saved progress…</p>', "crossing");
        }
        return;
      }
      if (kind === "wild" && dialogView === "object-" + index) {
        if (Sim.useWild(state, o)) close();
        else if (o?.active) objectPanel(o, state.notice?.text);
        updateHud();
        return;
      }
      if (kind === "mushroom" && dialogView === "object-" + index) {
        if (Sim.harvestMushroom(state,o)) close();
        else if (o?.active) objectPanel(o,state.notice?.text);
        updateHud();
        return;
      }
      if (kind === "landmarkuse" && dialogView === "object-" + index) {
        if (Sim.landmarkUse(state, o)) save();
        objectPanel(o, state.notice?.text ?? state.messages.at(-1)?.text ?? "");
        updateHud();
        return;
      }
      if (kind === "touchfungus" && dialogView === "object-" + index) {
        if (Sim.touchFungus(state,o)) close();
        updateHud();
        return;
      }
      if (dialogView === "object-" + index && kind === "ledgerclue" && o?.action === "ledger-event" && Chronicle.has(state.ledger,second)) {
        const clue = Chronicle.entries[second];
        show(clue.title, ledgerEntryText(clue) + '<div class="item-actions">' + button("Back to " + esc(o.name), "ledgerback-" + index, false, "primary") + '</div>', "object-" + index);
        return;
      }
      if (dialogView === "object-" + index && kind === "ledgerback" && o?.action === "ledger-event") { ledgerPanel(o); return; }
      if (dialogView === "object-" + index && (kind === "ledgertrigger" || kind === "ledgerplay") && o?.action === "ledger-event") {
        if (Sim.resolveScene(state,o,kind === "ledgerplay" ? Number(second) : undefined)) save();
        ledgerPanel(o);
        if (kind === "ledgerplay") {
          (body.querySelector('[data-action="' + kind + "-" + index + "-" + Number(second) + '"]') ||
            body.querySelector('[data-action="ledgerloot-' + index + '"]'))?.focus();
        }
        updateHud();
        return;
      }
      if (dialogView === "object-" + index && kind === "ledgertransmit" && o?.action === "ledger-desk") {
        if (Sim.sendDispatch(state,o,second)) save();
        ledgerPanel(o);
        updateHud();
        return;
      }
      if (dialogView === "object-" + index && kind === "ledgerloot" && Chronicle.isScene(o) && !state.player.vehicle) {
        const cache = state.world.objects.find(item => item.id === Chronicle.cacheFor(o.record));
        if (Sim.reachableObject(state,cache)) bag("nearby",cache);
        return;
      }
      if (kind === "relayparcel" && dialogView === "ledger-report" && o?.delivery && Sim.reachableObject(state,o) && !state.player.vehicle) {
        bag("nearby",o);
        return;
      }
      if (kind === "firepanel" && dialogView === "craft" && o?.kind === "campfire" && Sim.reachableObject(state, o)) { objectPanel(o); return; }
      if (["light", "battery"].includes(kind) && dialogView === "gear" && state.player.bag[index]?.id === "flashlight") {
        if (kind === "light" ? Sim.use(state, index) : Sim.replaceBattery(state, state.player.bag[index])) save();
        gear();
        updateHud();
        return;
      }
      if (kind === "radiopin" && dialogView === "object-" + index) {
        state.flags.radioPin = !state.flags.radioPin; save(); objectPanel(o); updateHud();
        return;
      }
      if (kind === "climb" && dialogView === "object-" + index) {
        if (Sim.climbThrough(state, o)) { save(); close(); updateHud(); }
        else objectPanel(o, state.notice?.text ?? "");
        return;
      }
      if (["pry", "smash", "door"].includes(kind) && dialogView === "object-" + index && Sim.reachableObject(state, o)) {
        const before = state.notice;
        const changed = kind === "door" ? Sim.door(state, o) : Sim.breach(state, o, kind);
        if (changed) save();
        objectPanel(o, state.notice !== before ? state.notice.text : "");
        updateHud();
        return;
      }
      if (["tapdrink", "tapfill", "power", "genfuel"].includes(kind) && dialogView === "object-" + index) {
        const previous = state.notice;
        const changed = kind.startsWith("tap") ? Sim.useTap(state, o, kind === "tapfill") : Sim.useGenerator(state, o, kind === "genfuel");
        if (changed) save();
        objectPanel(o, state.notice !== previous ? state.notice.text : "");
        updateHud();
        return;
      }
      if (kind === "repairitem" && dialogView === "gear") {
        const item = state.player.bag[index];
        if (item && Sim.craft(state,Sim.canMend(item) ? "mend" : "repair",item)) save();
        gear();
        updateHud();
        return;
      }
      if (kind === "equip" && dialogView === "gear") {
        const data = Data.items[state.player.bag[index]?.id];
        if ((data?.damage || data?.slot || data?.use === "backpack") && Sim.use(state, index)) {
          save();
          gear();
          updateHud();
        }
        return;
      } else if (kind === "treat" && dialogView === "health") {
        if (quickUse(second, index)) save();
      } else if (kind === "board") Sim.barricade(state, o);
      else if (kind === "unboard") Sim.unboard(state, o);
      else if (kind === "removebarrier") { if (Sim.removeBarrier(state, o)) close(); }
      else if (kind === "station") { if (Sim.markStation(state, o)) close(); }
      else if (kind === "boil") { if (Sim.startBoiling(state, o)) close(); }
      else if (kind === "bottles") { if (Sim.collectBoiledWater(state, o)) close(); }
      else if (kind === "cook") { if (Sim.startFireBatch(state, o, second)) close(); }
      else if (kind === "meal") { if (Sim.collectCookedFood(state, o)) close(); }
      else if (kind === "sow") { if (Sim.sow(state, o, second)) save(); }
      else if (kind === "irrigate") { if (Sim.waterGarden(state, o, second)) save(); }
      else if (kind === "harvest") { if (Sim.harvestGarden(state, o)) save(); }
      else if (kind === "context") {
        if (Sim.contextual(state, o) && o.action === "radio") {
          save();
          storyEntry(state.supplyRun === "complete" ? "checkin" : "reply");
        } else close();
      }
      refreshPanel();
    }
  });

  $("import-input").addEventListener("change", async event => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      if (file.size > 2000000) throw new Error("The file is too large.");
      const restored = Sim.restore(JSON.parse(await file.text()));
      activate(restored);
      save();
      Sim.notify(state, "Save imported.");
      importSummary();
    } catch (error) { show("Import rejected", "<p>" + esc(error.message) + "</p><p>Your current game is still open.</p>", "save"); }
    event.target.value = "";
  });

  const actionPointer = event => (event.pointerType === "touch" || event.isPrimary) && event.button === 0;
  const dragged = (start, event) => Math.hypot(event.clientX - start.x, event.clientY - start.y) > 14;

  function bindTap(element, action) {
    const control = element !== canvas;
    const available = () => (active() || afterlife && control) && !dialog.open && !element.disabled && !element.hidden;
    const press = event => {
      const start = presses.get(event.pointerId);
      return start?.element === element ? start : null;
    };
    const cancel = event => {
      if (!press(event)) return;
      presses.delete(event.pointerId);
      if (!control) lastTap = null;
    };
    element.addEventListener("pointerdown", event => {
      if (!actionPointer(event) || !available()) return;
      presses.set(event.pointerId, {element, x: event.clientX, y: event.clientY});
      if (control) {
        event.preventDefault();
        element.setPointerCapture?.(event.pointerId);
      }
    });
    element.addEventListener("pointermove", event => {
      const start = press(event);
      if (start && dragged(start, event)) cancel(event);
    });
    for (const type of ["pointercancel", "lostpointercapture", "pointerleave"]) element.addEventListener(type, cancel);
    element.addEventListener("pointerup", event => {
      const start = press(event);
      if (!start) return;
      presses.delete(event.pointerId);
      const bounds = element.getBoundingClientRect();
      if (!actionPointer(event) || !available() || dragged(start, event) ||
          event.clientX < bounds.left || event.clientX >= bounds.right ||
          event.clientY < bounds.top || event.clientY >= bounds.bottom) {
        if (!control) lastTap = null;
        return;
      }
      action(event);
    });
    if (control) element.addEventListener("click", event => {
      // Keyboard and assistive activation have no pointer press.
      if (event.detail === 0 && available()) action(event);
    });
  }

  bindTap(canvas, event => {
    wakeSound();
    const hit = View.locate(event.clientX, event.clientY, state);
    const touch = event.pointerType === "touch";
    if (state.blueprint) {
      if (Number.isFinite(hit.x)) { if (Sim.place(state, hit.x, hit.y)) save(); }
      else Sim.notify(state, "Choose a clear spot on the ground.", true);
      return;
    }
    if (hit.enemy) {
      if (touch || stick.x || stick.y || [...keys].some(key => key !== "shift")) strike(hit.enemy);
      else Sim.target(state, hit.enemy);
      lastTap = null; return;
    }
    if (hit.npc) {
      if (Data.modes[state.difficulty]?.waves && hit.npc.mode === "asleep") { lastTap = null; return; }   // Arcade/demo: Eva is not a target (LCZ-026)
      if (state.player.vehicle) { Sim.notify(state, "Exit the vehicle to talk to Eva."); return; }
      state.target = null;
      if (Sim.distance(state.player, hit.npc) <= 1.85) npcPanel();
      else { Sim.approach(state, hit.npc); state.interaction = "eva"; }
      lastTap = null; return;
    }
    if (hit.object) { interact(hit.object); lastTap = null; return; }
    const now = performance.now();
    const run = touch && lastTap && now - lastTap.time < 330 && Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 45;
    lastTap = touch ? {time: now, x: event.clientX, y: event.clientY} : null;
    Sim.walkTo(state, hit.x, hit.y, Boolean(run));
  });
  canvas.addEventListener("contextmenu", event => event.preventDefault());

  function updateStick(event) {
    const bounds = stickElement.getBoundingClientRect();
    const dx = event.clientX - stick.originX, dy = event.clientY - stick.originY;
    const length = Math.hypot(dx, dy), radius = Math.min(bounds.width, bounds.height) * .30;
    const deadZone = radius * .16;
    const strength = length > deadZone ? Math.min(1, (length - deadZone) / (radius - deadZone)) : 0;
    stick.x = strength ? dx / length * strength : 0;
    stick.y = strength ? dy / length * strength : 0;
    $("stick-knob").style.transform = "translate(" + stick.x * radius + "px," + stick.y * radius + "px)";
  }
  stickElement.addEventListener("pointerdown", event => {
    if (!actionPointer(event) || !(active() || afterlife) || dialog.open || stick.pointer !== null) return;
    event.preventDefault();
    stick.pointer = event.pointerId;
    stick.originX = event.clientX; stick.originY = event.clientY;
    if (stickElement.setPointerCapture) stickElement.setPointerCapture(event.pointerId);
    state.player.path = []; state.target = null; state.interaction = null;
    state.dash = false;
    lastTap = null;
  });
  stickElement.addEventListener("pointermove", event => {
    if (event.pointerId === stick.pointer) updateStick(event);
  });
  const releaseStick = event => {
    if (event.pointerId === stick.pointer) clearStick();
  };
  for (const event of ["pointerup","pointercancel","lostpointercapture"]) stickElement.addEventListener(event, releaseStick);

  function shoveOrBrake() {
    if (state.player.vehicle) { resetInput(); Sim.brake(state); }
    else Sim.shove(state);
  }

  // In a vehicle the touch Attack and Use buttons become Gas and Brake pedals (held), and Shove becomes Exit.
  for (const [id, key] of [["touch-attack", "gas"], ["touch-use", "brake"]]) {
    const element = $(id);
    element.addEventListener("pointerdown", event => {
      if (!state.player.vehicle || !active() || dialog.open || afterlife) return;
      pedal[key] = true;
      element.classList.add("held");
      element.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) element.addEventListener(type, () => {
      pedal[key] = false;
      element.classList.remove("held");
    });
  }
  const touchExit = () => {
    if (!state.player.vehicle) return false;
    const exit = nearbyExit();
    if (exit) objectPanel(exit);
    else { Sim.exitVehicle(state); updateHud(); save(); }
    return true;
  };

  bindTap($("touch-use"), () => afterlife ? afterlifeAction("grab") : state.player.vehicle ? null : nearbyAction(true));
  bindTap($("touch-attack"), () => afterlife ? afterlifeAction("bite") : state.player.vehicle ? null : strike(Sim.touchAttackTarget(state)));
  bindTap($("touch-shove"), () => afterlife ? afterlifeAction("groan") : touchExit() || shoveOrBrake());
  bindTap($("touch-run"), () => {
    touchRun = !touchRun;
    if (touchRun) state.quiet = false;
    else state.dash = false;
    updateHud();
  });

  const handlers = {
    "opening-btn":opening, "intro-btn":startLesson,
    "opening-skip": () => { if (Sim.skipOpening(state)) { updateHud(); save(); } },
    "hint-hide": () => { hiddenHint = $("guide-hint").textContent; updateHud(); }, "hint-btn": () => { const text = Sim.askHint(state); if (text) { Sim.notify(state, text, false, true); updateHud(); } }, "lesson-exit":() => endLesson(true), "prologue-btn":() => startPrologue(), "afterlife-exit":endAfterlife,
    "start-btn": () => { runLevel = null; start(); }, "waves-btn": wavesMenu, "story-btn": () => chooseLevel("story"), "recommended-btn": () => chooseLevel("survival"), "longhaul-btn": () => start(true), "easy-first-btn": () => start(true), "continue-btn": resumeSaved, "new-run-btn": () => showNewRunChoices(true), "rules-btn": () => worldRulesEditor(),
    "setup-assists": () => difficultyPanel(), "map-btn": () => map(), "journal-btn": diary, "diary-btn": diary,
    "help-btn": help, "pause-btn": pause, "search-btn": nearbyAction, "attack-btn": () => strike(),
    "shove-btn": shoveOrBrake, "pack-btn": bag, "gear-btn": gear, "craft-btn": crafting,
    "run-btn": () => { touchRun = !touchRun; if (touchRun) state.quiet = false; else state.dash = false; updateHud(); },
    "sneak-btn": () => { state.quiet = !state.quiet; state.dash = false; touchRun = false; updateHud(); },
    "condition-bar": health, "close-dialog": () => { close(); if (demoMode && state.mode === "menu") demoTitle(); }, "save-btn": () => save(true), "destination-btn": () => map(),
    "fullscreen-btn": toggleFullscreen,
    "roof-toggle": () => { state.roofsHidden = !state.roofsHidden; updateHud(); save(); },
    "zoom-in": () => { state.zoom = Math.min(1.75, (state.zoom || 1) + .15); updateHud(); },
    "zoom-out": () => { state.zoom = Math.max(.75, (state.zoom || 1) - .15); updateHud(); }
  };
  for (const [id, handler] of Object.entries(handlers)) $(id).addEventListener("click", handler);
  document.querySelectorAll("[data-panel]").forEach(button => button.addEventListener("click", health));
  $("navigation-mode").value = navigation;
  $("advanced-start").open = read(startChoiceKey) === "advanced" || !read(startChoiceKey) && Boolean(read(setupKey));
  requestAnimationFrame(focusTitle);
  $("guide-enabled").checked = read(guideKey) !== "0";
  $("playtest-enabled").checked = read(playtestKey) === "1";
  if (!testerTools) $("playtest-enabled").closest("label").style.display = "none";
  $("guide-enabled").addEventListener("change", event => write(guideKey, event.target.checked ? "1" : "0"));
  $("playtest-enabled").addEventListener("change", event => {
    write(playtestKey, event.target.checked ? "1" : "0");
    if (!event.target.checked) write(skipKey, "");
  });
  $("navigation-mode").addEventListener("change",event => setNavigation(event.target.value));
  $("sound-btn").addEventListener("click", () => { muted = !muted; write(soundKey, muted ? "1" : "0"); syncSound(); wakeSound(); });
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    if (dialogView === "afterlife-offer") skipAfterlife();
    else { close(); if (demoMode && state.mode === "menu") demoTitle(); }   // the demo has no title page behind its dialog
  });
  const displayChanged = () => { resetInput(); updateDisplayMode(); };
  document.addEventListener("fullscreenchange", displayChanged);
  document.addEventListener("webkitfullscreenchange", displayChanged);
  $("quick-belt").innerHTML = Data.beltDefaults.map((_, slot) => '<button class="belt-slot" type="button" id="belt-' + slot +
    '" aria-keyshortcuts="' + (slot + 1) + '"><kbd>' + (slot + 1) + '</kbd><i class="belt-glyph" aria-hidden="true"><svg class="icon"><use id="belt-icon-' + slot +
    '" href="#pack"/></svg><i class="belt-art" id="belt-art-' + slot + '" hidden></i></i><span id="belt-label-' + slot + '"></span><small id="belt-info-' + slot + '"></small></button>').join("");
  Data.beltDefaults.forEach((_, slot) => $("belt-" + slot).addEventListener("click", () => useBelt(slot)));

  // A button focused by mouse or touch (Gear, then the dialog closing) must not take Space from Attack; Tab gives it back.
  let pointerFocus = false;
  window.addEventListener("pointerdown", () => { pointerFocus = true; }, true);
  window.addEventListener("keydown", event => { if (event.key === "Tab") pointerFocus = false; }, true);
  window.addEventListener("keydown", event => {
    const move = codeKeys[event.code] ?? (event.key === "Shift" ? "shift" : null), key = event.key.toLowerCase();
    if (dialog.open || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!event.repeat && (key === "enter" && event.shiftKey && !["INPUT", "SELECT", "TEXTAREA"].includes(event.target?.tagName) || key === "escape" && expandedView && !afterlife)) {
      event.preventDefault();
      return toggleFullscreen();
    }
    if (afterlife) {
      if (move) keys.add(move);
      else if (!event.repeat && key === "escape") endAfterlife();
      else if (!event.repeat && key === " ") afterlifeAction("bite");
      else if (!event.repeat && (key === "f" || key === "e")) afterlifeAction("grab");
      else if (!event.repeat && (key === "x" || key === "q")) afterlifeAction("groan");
      else return;
      event.preventDefault();
      return;
    }
    if (!active()) return;
    if (move) {
      if (!event.repeat) keys.add(move);
      event.preventDefault();
      return;
    }
    if (key === " " && (!(event.target instanceof HTMLButtonElement) || pointerFocus)) {
      if (event.target instanceof HTMLButtonElement) event.target.blur();
      event.preventDefault();
      if (!event.repeat) strike();
      return;
    }
    if (event.repeat) return;
    if (key === "escape" && state.blueprint) { state.blueprint = null; updateHud(); }
    else if (key === "escape" || key === "p") pause();
    else if (key === "f" || key === "e") nearbyAction();
    else if (key === "k") interactions();
    else if (key === "x" || key === "q" || event.code === "KeyQ") handlers["shove-btn"]();
    else if (key === "v" && state.player.vehicle) { Sim.exitVehicle(state); save(); }
    else if (key === "c") handlers["sneak-btn"]();
    else if (key === "t") handlers["roof-toggle"]();
    else if (key === "n") { noiseRings = !noiseRings; Sim.notify(state, "Noise rings " + (noiseRings ? "on" : "off") + "."); }
    else if (key === "i") bag();
    else if (key === "g") gear();
    else if (key === "b") crafting();
    else if (key === "j") diary();
    else if (key === "h") health();
    else if (key === "m") map();
    else if (/^[1-4]$/.test(key)) useBelt(Number(key) - 1);
    else if (key === "l") { if (quickUse("flashlight")) save(); updateHud(); }
    else if (key === "r") { if (quickUse("bandage")) save(); }
    else return;
    event.preventDefault();
  });
  window.addEventListener("keyup", event => { keys.delete(codeKeys[event.code] ?? event.key.toLowerCase()); keys.delete(event.key.toLowerCase()); });
  const pauseOnInterruption = () => {
    if (active()) save();
    if (active() && !dialog.open) pause();
    else resetInput();
  };
  window.addEventListener("blur", pauseOnInterruption);
  const orientation = window.screen?.orientation;
  if (orientation?.addEventListener) orientation.addEventListener("change", pauseOnInterruption);
  else window.addEventListener("orientationchange", pauseOnInterruption);
  window.addEventListener("pagehide", () => {
    if (active()) pauseOnInterruption();
    else if (state.mode !== "menu") save();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseOnInterruption();
  });

  for (const type of ["keydown", "pointerdown", "pointermove", "wheel", "touchstart"])
    addEventListener(type, () => { idleSince = performance.now(); }, {capture: true, passive: true});

  let sleepWake = false;                              // a tap or key while asleep: wake up on the next frame
  addEventListener("keydown", () => { if (state.sleepRun || state.waitRun) sleepWake = true; }, true);
  addEventListener("pointerdown", () => { if (state.sleepRun || state.waitRun) sleepWake = true; }, true);
  function frame(now) {
    const delta = Math.min(.2, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    if (crossing?.displayed) {
      const {exit} = crossing;
      const next = Sim.travel(state, exit);
      crossing = null;
      if (next) {
        activate(next);
        save();
      } else objectPanel(exit, state.notice?.text);
    }
    if (crossing) crossing.displayed = true;
    if ((active() || afterlife) && !dialog.open && !document.hidden) {
      const input = {
        x: stick.x || Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft")),
        y: stick.y || Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup")),
        // The Run toggle also applies to keyboard movement (touchscreen PCs show the touch buttons next to WASD).
        run: keys.has("shift") || (touchRun && (stick.pointer !== null || keyboardMoving()))
      };
      // Touch driving: the stick steers, the Gas and Brake buttons are pedals held down. WASD keeps keyboard driving
      // even where the touch buttons show (touchscreen PCs), unless a pedal is held.
      if (state.player.vehicle && $("touch-controls").offsetParent && (!keyboardMoving() || pedal.gas || pedal.brake))
        Object.assign(input, {pedals: true, throttle: pedal.gas, brake: pedal.brake});
      const steps = Math.max(1, Math.ceil(delta / .03));
      if (afterlife) {
        const movement = Afterlife.screenInput(input);
        for (let i = 0; i < steps && afterlife; i++) {
          if (Afterlife.tick(afterlife,delta/steps,movement)) endAfterlife();
          else for (const cue of afterlife.cues.splice(0)) {
            // the moaning that guides you is a real infected recording too, not the synth drone
            const voice = cue.kind === "distant" || cue.kind === "near" ? {...cue, kind: "zombie.common.idle", entity: "afterlife-prey"} : cue;
            if (!muted) Soundscape.play(audio,voice,afterlife.player);
          }
        }
      } else {
        const previousDay = state.daily.day;
        state.liveSleep = true;                         // sleep plays out on screen: a few sim steps per frame until you move
        if (state.waitRun) {                            // sitting or lying awake while time runs fast, like sleep
          if (input.x || input.y || sleepWake) { state.player.resting = false; Sim.endWait(state, "You get up. "); }
          else {
            const want = Math.ceil(Math.min(delta, .1) * Data.sleepSpeed / (.25 * state.rules.clock)), stop = performance.now() + 8;
            for (let done = 0; done < want && state.waitRun && performance.now() < stop; done += 2) Sim.waitStep(state, Math.min(2, want - done));
          }
          sleepWake = false;
        }
        else if (state.sleepRun) {
          if (input.x || input.y || sleepWake) Sim.wake(state, "You get up. ");
          else {
            // Fast-forward: enough sim steps for Data.sleepSpeed game minutes per real second, whatever the clock and
            // frame rate, within ~8 ms a frame so slow phones still draw (the night then takes a little longer).
            const want = Math.ceil(Math.min(delta, .1) * Data.sleepSpeed / (.25 * state.rules.clock)), stop = performance.now() + 8;
            for (let done = 0; done < want && state.sleepRun && performance.now() < stop; done += 2) Sim.sleepStep(state, Math.min(2, want - done));
          }
          sleepWake = false;
        }
        else if (now >= hitStopUntil) for (let i = 0; i < steps && active(); i++) Sim.tick(state, delta / steps, input);
        feelHits(now);
        updateLesson();
        if (state.campaign?.epilogue === "pending" && !dialog.open && Sim.seeEpilogue(state)) {
          save();
          show(Data.epilogue.title, Data.epilogue.pages.map(t => "<p>" + esc(t) + "</p>").join("") + button("Stay", "resume", false, "primary"), "epilogue");
        }
        if (state.interaction) {
          const o = state.interaction === "eva" ? state.world.npc : state.world.objects.find(o => o.id === state.interaction);
          if (o && o.active !== false && Sim.distance(state.player, o) <= 1.85 && Sim.lineOfSight(state, state.player, o)) {
            state.player.path = []; state.interaction = null;
            if (o === state.world.npc) npcPanel();
            else objectPanel(o);
          } else if (!state.player.path.length) state.interaction = null;
        }
        if (!state.flags.supplies && state.world.base) {
          const supplies = [state.player.bag, ...state.world.objects.filter(o => o.storage && o.building === state.world.base.id).map(o => o.loot)];
          let food = 0, water = 0;
          for (const bag of supplies) for (const item of bag) {
            if (item.id === "water") water += item.qty;
            else if (Data.items[item.id].use === "food" && !Sim.isSpoiled(state, item)) food += item.qty;
          }
          if (food >= 4 && water >= 3) state.flags.supplies = true;
        }
        if (state.daily.day !== previousDay) dayCheckpointDue = true;
        takeDayCheckpoint();
        const waveBreak = arcade() && state.waves?.phase === "intermission" && lastWavePhase === "active";
        lastWavePhase = state.waves?.phase;
        if (!lesson && (state.daily.day !== previousDay || state.elapsed >= nextSave || waveBreak)) save();
        const holding = keys.size || stick.pointer !== null || pedal.gas || pedal.brake;
        if (holding || !idleSince) idleSince = now;
        if (autoPause && autoPauseSupported && !dialog.open && Sim.autoPauseDue(state, (now - idleSince) / 1000, autoPause)) {
          save();
          pause("auto");
        }
      }
    } else idleSince = now;                             // menus, dialogs and hidden tabs: the idle clock starts again on resume
    if (state.mode === "play" && state.waves?.phase === "complete" && !deathShown) { deathShown = true; demoComplete(); }
    if (state.mode === "dead" && !deathShown && !afterlife) {
      deathShown = true;
      afterlifeResult = "";
      save();
      if (state.afterlifePending) {
        deathOfferUntil = now + afterlifeOfferMs;
        show("Something moves", "<p>A sound reaches you. Follow it to try the afterlife. If you wait 12 seconds, the run summary opens automatically.</p>" +
          '<div class="item-actions death-actions">' + button("Follow the sound","afterlife",false,"primary") +
          button("Skip to summary","afterlife-skip") + "</div>","afterlife-offer");
      } else deathSummary();
    }
    if (dialogView === "afterlife-offer" && deathOfferUntil !== null && now >= deathOfferUntil) skipAfterlife();
    if (state.sounds.length) for (const sound of state.sounds.splice(0)) if (!muted) Soundscape.play(audio,sound,state.player);
    updateSoundscape();
    if (now >= nextHud) { updateHud(); nextHud = now + 150; }
    if (now >= nextMap) {
      if (!afterlife && !state.hideNavigation && minimap.clientWidth) View.minimap(minimap, state);
      nextMap = now + 500;
    }
    // Menu, paused and dead screens barely change, so draw them at ~15 fps to save battery and CPU.
    // Options > Frame rate 30 draws every other screen refresh in play (the simulation still runs every frame).
    const playGap = display.fps === "30" ? 30 : 0;
    if ((active() || afterlife) && !dialog.open && now - lastRender >= playGap || now - lastRender >= 66) {
      state.showNoise = noiseRings;
      state.fastGround = look !== "classic";
      state.look = look;
      state.visualAtmosphere = visualAtmosphere();
      state.reduceFlicker = reduceFlicker;
      state.shakeScale = {full:1, half:.5, off:0}[display.shake];
      if (afterlife) View.renderAfterlife(afterlife);
      else View.render(state, now / 1000, Math.min(.2, (now - lastRender) / 1000));
      lastRender = now;
    }
    requestAnimationFrame(frame);
  }

  $("intro-btn").textContent = read(introKey) ? "Replay controls tutorial" : "Controls tutorial";
  const canResume = Boolean(savedText || read(backupKey));
  $("continue-btn").hidden = !canResume;
  showNewRunChoices(false);
  continueLabel();
  arcadeTitle();
  const startPoint = $("start-point");
  startPoint.innerHTML = Object.entries(Data.control.starts).map(([id, point]) => '<option value="' + id + '">' + esc(point.name) + "</option>").join("");
  startPoint.value = "shelter";
  startPoint.addEventListener("change", showStartDetail);
  const presets = $("difficulty");
  const headline = ["campaign","longhaul","relaxed","survival","harsh"];
  const presetOption = id => '<option value="' + id + '"' + (Data.modes[id].parallel ? " hidden" : "") + '>' + Data.modes[id].name + '</option>';   // parallel modes have their own button
  presets.innerHTML = headline.map(presetOption).join("") + '<optgroup label="More modes">' +
    Object.keys(Data.modes).filter(id => !headline.includes(id)).map(presetOption).join("") +
    '<option value="custom">Custom</option></optgroup>';
  presets.value = "survival";
  $("role").innerHTML = Object.entries(Data.roles).map(([id,role]) => '<option value="' + id + '">' + role.name + "</option>").join("");
  $("role").value = "carer";
  $("role").addEventListener("change",showStartDetail);
  $("appearance").innerHTML = appearanceOptions("male");
  $("setup-style-fields").innerHTML = survivorFields("setup",Data.character());
  $("setup-style-fields").addEventListener("change",() => updateSurvivorPreview("setup"));
  $("appearance").addEventListener("change",() => updateSurvivorPreview("setup"));
  $("trait-choices").innerHTML = Object.entries(Data.traits).sort((a,b) => b[1].points - a[1].points || a[1].name.localeCompare(b[1].name)).map(([id,t]) =>
    '<label><input type="checkbox" value="' + id + '"><span>' + t.name + ' (' + (t.points > 0 ? "−" : "+") + Math.abs(t.points) + ')<small>' +
    t.description + '</small></span></label>').join("");
  $("trait-choices").addEventListener("change",showTraitPoints);
  setSetupSurvivor(Data.character());
  try {
    const setup = JSON.parse(read(setupKey));
    if (setup) {
      if (Object.hasOwn(Data.modes, setup.customBase)) customBase = setup.customBase;
      if (setup.customRules) customRules = Data.worldRules(customBase, setup.customRules);
      if (Object.hasOwn(Data.modes, setup.preset) || setup.preset === "custom" && customRules) presets.value = setup.preset;
      if (Object.hasOwn(Data.roles, setup.role)) $("role").value = setup.role;
      if (Object.hasOwn(Data.control.starts, setup.start)) startPoint.value = setup.start;
      if (typeof setup.seed === "string" && /^\d{1,9}$/.test(setup.seed)) $("world-seed").value = setup.seed;
      setSetupSurvivor(setup.profile);
    }
  } catch { /* Ignore a damaged menu preference. */ }
  presets.addEventListener("change", () => {
    showStartDetail();
    if (presets.value === "custom" && !customRules) worldRulesEditor();
  });
  showStartDetail();
  syncSound();
  updateDisplayMode();
  // Test link: ?afterlife=crow|rot|horde|brains|trapped|chardonnay plays that death game in a throwaway town.
  // The real run stays in the menu, so nothing is saved or replaced.
  try {
    const wanted = new URLSearchParams(location.search).get("afterlife");
    if (wanted && Object.hasOwn(Afterlife.games, wanted)) {
      const town = Sim.create(Math.floor(Math.random()*1000000000), "survival", "carer");
      afterlife = Afterlife.start(town, Math.random(), Math.random(), wanted);
      afterlifeDemo = true;
      $("hero").hidden = true;
      const wake = () => { wakeSound(); removeEventListener("pointerdown",wake); removeEventListener("keydown",wake); };
      addEventListener("pointerdown",wake);
      addEventListener("keydown",wake);
    }
  } catch { afterlife = null; afterlifeDemo = false; }
  if (demoMode) demoTitle();
  updateHud();
  requestAnimationFrame(frame);
})();
