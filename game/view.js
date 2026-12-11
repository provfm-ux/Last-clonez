"use strict";

const View = (() => {
  const canvas = document.getElementById("world");
  let ctx = canvas.getContext("2d", {alpha: false});
  const mainCtx = ctx;
  let lowCanvas = null, lowCtx = null, darkLook = false;
  const halfW = 32, halfH = 16;
  const wallWidth = .14, wallInset = (1 - wallWidth) / 2;
  const camera = {x: 0, y: 0, zoom: 1, ready: false};
  // Hit spray (game feel): a few dark specks thrown away from the blow, arcing up and falling, fading with the effect.
  // At most ~15 small rects per landed blow, so it stays cheap.
  function drawBurst(effect) {
    const t = 1 - effect.life / (effect.span || .45), along = (effect.dx - effect.dy) * halfW, down = (effect.dx + effect.dy) * halfH;
    const len = Math.hypot(along, down) || 1, ux = along / len, uy = down / len;
    const [ox, oy] = p(effect.x, effect.y, 18);
    ctx.globalAlpha = Math.min(1, effect.life * 3); ctx.fillStyle = effect.color;
    for (let i = 0; i < effect.burst; i++) {
      const h = Math.sin((effect.seed + 1) * 12.9898 + i * 78.233) * 43758.5453, r = h - Math.floor(h);
      const spread = (r - .5) * 1.5, speed = 16 + 26 * ((i * .37 + r) % 1);
      const vx = ux * Math.cos(spread) - uy * Math.sin(spread), vy = ux * Math.sin(spread) + uy * Math.cos(spread);
      const size = i % 3 ? 2 : 3;
      ctx.fillRect(ox + vx * speed * t - size / 2, oy + vy * speed * t * .6 - 14 * t + 30 * t * t - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  // Combat effects (Pixel Lab, tools/pixelforge `fx`): 64 x 48 cells, anchor at the cell centre. Rows: 0 muzzle flash (4,
  // pointing right), 1 gun smoke (8), 2 blood spray (8, thrown right), 3 severed heads (3), 4 blood pools (4).
  let fxAtlas = null;
  function fxReady() {
    if (!fxAtlas && typeof Image !== "undefined") { fxAtlas = new Image(); fxAtlas.src = "assets/fx/fx.png?v=1"; }
    return Boolean(fxAtlas?.complete && fxAtlas.naturalWidth > 0);
  }
  function fxCell(row, col, x, y, k = 1, angle = 0, flip = false) {
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    if (angle) ctx.rotate(angle);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(fxAtlas, col * 64, row * 48, 64, 48, -32 * k, -24 * k, 64 * k, 48 * k);
    ctx.restore();
  }
  const screenDir = (dx, dy) => [(dx - dy) * halfW, (dx + dy) * halfH];
  // A shot: a flash at the muzzle with a warm glow on the ground for the first tenth of a second, then a smoke puff rising.
  // With a drawn gun (per-weapon sheet) the flash comes out of the muzzle the sprite shows (charTip of the player this frame).
  function drawShot(effect, soft = false) {
    const e = (effect.span || .9) - effect.life, {dx, dy} = effect.shot, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    const wx = effect.x + ux * .45, wy = effect.y + uy * .45, [sx, sy] = screenDir(ux, uy);
    const [mx, my] = playerMuzzle ?? p(wx, wy, 20);
    if (e < .12) {
      glow(wx, wy, "#ffcf7a", 70, (1 - e / .12) * (soft ? .25 : .55));   // Options > Reduce flicker: a softer flash
      fxCell(0, Math.min(3, Math.floor(e / .03)), mx, my, .9, Math.atan2(sy, sx));
    }
    if (e > .05 && e < .85) {
      ctx.globalAlpha = Math.min(1, (.85 - e) * 3);
      fxCell(1, Math.min(7, Math.floor((e - .05) / .1)), mx + sx / Math.hypot(sx, sy) * 6 + e * 4, my - e * 16, 1);
      ctx.globalAlpha = 1;
    }
  }
  // Blood thrown away from the blow (the sprite throws right: mirrored when the blow goes left on screen).
  function drawSpray(effect) {
    const t = 1 - effect.life / (effect.span || .45), [sx] = screenDir(effect.dx ?? 1, effect.dy ?? 0), [x, y] = p(effect.x, effect.y, 18);
    fxCell(2, Math.min(7, Math.floor(t * 8)), x + (sx < 0 ? -8 : 8), y, .8, 0, sx < 0);
  }
  // A head taken off: it spins along an arc to where it lands (the splat with the same head shows it from then on).
  function drawFlyingHead(effect) {
    const t = 1 - effect.life / (effect.span || .7), {n, tx, ty, spin} = effect.head;
    const wx = effect.x + (tx - effect.x) * t, wy = effect.y + (ty - effect.y) * t, [x, y] = p(wx, wy, 26 * (1 - t) + 34 * Math.sin(t * Math.PI));
    fxCell(3, n, x, y, .42, spin * t * Math.PI * 3);
    if (t < .6) { ctx.fillStyle = BLOOD[2]; ctx.fillRect(Math.round(x - spin * 6 * t), Math.round(y + 4 + 10 * t), 2, 2); }
  }

  // Screen shake (game-feel): effects with an `impact` add trauma; the shake is trauma^2 on the final draw offset only,
  // decays in real time and never touches the simulation or the cached ground. Off with Reduce flicker.
  const feltImpacts = new WeakSet(), shakeDecay = 1.2;
  let trauma = 0, shakeClock = 0;
  const size = {width: 0, height: 0, dpr: 1};
  const objectLabels = [];
  const windowLights = new WeakMap();
  const wetGround = [];
  const nearbyFires = [];
  let labelledWorld = null;
  const p = (x, y, z = 0) => [(x - y) * halfW, (x + y) * halfH - z];
  const unproject = (x, y) => ({x:(x / halfW + y / halfH) / 2, y:(y / halfH - x / halfW) / 2});
  const sq = (x, y, radius) => x * x + y * y <= radius * radius;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    // The dark look draws the world at about 1 CSS pixel and blows it up by a whole number of screen pixels, so the main
    // canvas uses the screen's full density (up to 3): no browser rescale, no blur, every sprite pixel the same size.
    const dpr = Math.min(darkLook ? 3 : 1.7, window.devicePixelRatio || 1);
    if (size.width === bounds.width && size.height === bounds.height && dpr === size.dpr) return;
    Object.assign(size, {width: bounds.width, height: bounds.height, dpr});
    canvas.width = Math.max(1, Math.round(bounds.width * dpr));
    canvas.height = Math.max(1, Math.round(bounds.height * dpr));
    camera.ready = false;
  }
  new ResizeObserver(resize).observe(canvas);

  function updateCamera(state, dt) {
    const {width, height} = size;
    const tall = width < 540 && height > width * .75;
    if (state.mode === "menu") {
      camera.zoom = tall ? .39 : clamp(width / 1350, .45, .75);
      const [x, y] = p(Level.overview.x, Level.overview.y);
      camera.x = width * (tall ? .55 : .62) - x * camera.zoom;
      camera.y = height * (tall ? .27 : .45) - y * camera.zoom;
      camera.ready = false;
      return;
    }
    const baseZoom = tall ? clamp(width / 465, .74, .98) : clamp(width / 870, .82, 1.12);
    camera.zoom = baseZoom * (state.zoom || 1) * (state.player.vehicle ? .85 : 1);
    const look = state.player.vehicle && state.lookahead !== false ? .20 : 0;
    const [x, y] = p(state.player.x + (state.player.velocityX || 0) * look, state.player.y + (state.player.velocityY || 0) * look);
    const targetX = width * .50 - x * camera.zoom;
    const targetY = height * .54 - y * camera.zoom;
    const follow = camera.ready ? Math.min(1, dt * 11) : 1;
    camera.x += (targetX - camera.x) * follow;
    camera.y += (targetY - camera.y) * follow;
    camera.ready = true;
  }

  function poly(points, fill, stroke) {
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }

  function line(a, b, stroke, width = 1) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.lineWidth = 1;
  }

  function shadow(x, y, rx, ry, color = "#090e0a70") {
    const [sx, sy] = p(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function box(x, y, z, w, d, h, c) {
    const a = p(x, y, z + h), b = p(x + w, y, z + h);
    const cc = p(x + w, y + d, z + h), dd = p(x, y + d, z + h);
    poly([dd, cc, p(x + w, y + d, z), p(x, y + d, z)], c[1]);
    poly([cc, b, p(x + w, y, z), p(x + w, y + d, z)], c[2]);
    poly([a, b, cc, dd], c[0]);
  }

  function tint(hex, amount) {
    const n = Number.parseInt(hex.slice(1), 16);
    const shade = c => clamp(c + amount, 0, 255);
    return "rgb(" + shade(n >> 16) + "," + shade(n >> 8 & 255) + "," + shade(n & 255) + ")";
  }

  // Autumn palette (chosen Dec 2026): late summer turning to autumn. Greys lose their green cast, grass and leaves
  // turn to dry ochre, low warm sun on the light faces. Applied once to colour constants and the cached ground,
  // never per pixel per frame. Returns a hex colour (tint() and the glow cache expect hex).
  const autumnCache = new Map();
  function autumn(hex) {
    let c = autumnCache.get(hex);
    if (c) return c;
    const n = Number.parseInt(hex.slice(1, 7), 16), alpha = hex.slice(7);
    let r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min || 1e-9;
    let h = max === r ? ((g - b) / d + 6) % 6 * 60 : max === g ? ((b - r) / d + 2) * 60 : ((r - g) / d + 4) * 60;
    let s = max ? (max - min) / max : 0, v = Math.min(1, max * 1.1);
    if (h > 55 && h < 160 && s > .17) { h = h * .4 + 24; s = Math.min(.6, s * 1.7); }
    else if (s >= .17) s = Math.min(.8, s * 1.2);
    else s *= .35;
    const k = q => (q + h / 60) % 6, f = q => v - v * s * Math.max(0, Math.min(k(q), 4 - k(q), 1));
    [r, g, b] = [f(5), f(3), f(1)];
    const lum = clamp(.299 * r + .587 * g + .114 * b, 0, 1);
    const light = (x, low, high) => clamp(Math.round(x * (low * (1 - lum) + high * lum) * 255), 0, 255).toString(16).padStart(2, "0");
    c = "#" + light(r, .9, 1.08) + light(g, .92, 1) + light(b, 1.02, .86) + alpha;
    autumnCache.set(hex, c);
    return c;
  }

  function prepare(world) {
    camera.ready = false;
    plainGround = farmPreview && Boolean(world.arenaProps);
    const buildings = new Map(world.buildings.map(b => [b.id, b]));
    windowLights.set(world, world.objects.filter(o => o.kind === "window" && buildings.has(o.building)).map(window => {
      const building = buildings.get(window.building);
      const acrossX = World.tileAt(world, window.x, window.y)?.wallAxis !== "x";
      const x = acrossX ? window.x + (window.x < building.x + building.w / 2 ? -1 : 1) : window.x;
      const y = acrossX ? window.y : window.y + (window.y < building.y + building.h / 2 ? -1 : 1);
      return {window, x, y};
    }));
    world.roofTiles = new Map(world.buildings.map(b => [b.id, []]));
    for (const home of world.buildings.filter(b => b.type === "home")) {
      for (let y = Math.max(0, home.y - 2); y < Math.min(world.height, home.y + home.h + 2); y++) {
        for (let x = Math.max(0, home.x - 2); x < Math.min(world.width, home.x + home.w + 2); x++) {
          world.tiles[y * world.width + x].nearHome = true;
        }
      }
    }
    const surfaces = {grass:world.region === "ridge" ? "#435944" : world.region === "fields" ? "#526244" : "#45553a",
      asphalt:"#484d43",path:"#77806e",trail:"#77684e",water:world.region === "coast" ? "#325961" : "#3b6164",
      rock:world.underground ? "#393f40" : "#656d64",concrete:"#61635d",rail:"#615952",sand:"#a39771",bridge:"#88745c",field:"#726247"};
    for (const [index, t] of world.tiles.entries()) {
      if (t.kind === "void") continue;
      const building = buildings.get(t.building);
      if (t.nearHome && t.surface === "path") {
        t.kerbEdges = [[-1, 0], [0, -1], [1, 0], [0, 1]].map(([dx, dy]) =>
          World.tileAt(world, t.x + dx, t.y + dy)?.surface === "asphalt");
      }
      if (building) world.roofTiles.get(building.id).push(index);
      if (t.kind === "wall") {
        const joins = (dx, dy, axis) => {
          const next = World.tileAt(world, t.x + dx, t.y + dy);
          if (!next || next.building !== t.building) return false;
          if (next.kind === "wall") return t.wallAxis === axis || next.wallAxis === axis;
          return Boolean(next.doorId) && next.wallAxis === axis;
        };
        const lo = wallInset, hi = lo + wallWidth;
        const left = joins(-1, 0, "x"), right = joins(1, 0, "x");
        const back = joins(0, -1, "y"), front = joins(0, 1, "y");
        if (!back && !front && t.wallAxis === "x") {
          t.wallOutline = [[0, lo], [1, lo], [1, hi], [0, hi]];
        } else if (!left && !right && t.wallAxis === "y") {
          t.wallOutline = [[lo, 0], [hi, 0], [hi, 1], [lo, 1]];
        } else {
          // Each arm meets its neighbour at the tile edge. One cap covers the joint.
          t.wallOutline = [
            [lo, lo], ...(back ? [[lo, 0], [hi, 0]] : []),
            [hi, lo], ...(right ? [[1, lo], [1, hi]] : []),
            [hi, hi], ...(front ? [[hi, 1], [lo, 1]] : []),
            [lo, hi], ...(left ? [[0, hi], [0, lo]] : [])
          ];
        }
        t.wallShape = t.wallOutline.map(point => point.join(",")).join(";");
      }
      const floors = {home: t.room ? "#80735f" : "#787d69", clinic: "#708078", market: "#7d8071", workshop: "#6b6354", police: "#6d7669", fuel: "#747566"};
      if (building?.compact) floors.home = t.room === "Bedroom" ? "#6c665b" : building.color;
      const base = surfaces[t.surface] || floors[building?.type] || world.zones[t.zone].color;
      const color = t.surface === "grass" ? livingGrass(base) : autumn(base);
      const variance = t.surface === "water" ? Math.floor(t.tint * 6 - 3) : Math.floor(t.tint * 14 - 7) + ((t.x + t.y) % 2 ? -3 : 4);
      t.color = tint(color, variance);
      if (t.surface === "grass") t.grassColor = tint(color, Math.floor(t.tint * 4 - 2));   // textured grass: barely varies
    }
  }

  const BLOOD = ["#4a0c0f", "#6a1216", "#8c1a1c", "#2c070a"];
  const GROUND_BLOOD = "#53333765";
  const dot = (x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  // Critical-kill gore (Sim critical): ribs, guts and chunks in flight, then lying in the grass and fading out.
  const BONE = ["#e8dcc4", "#b8a890"], GUTS = ["#c86a72", "#9a4850", "#e08a8c"];
  function gore(list) {
    const fade = Data.waves.gore.fade, life = Data.waves.gore.life;
    for (const b of list) {
      const [gx, gy] = p(b.x, b.y, b.z * 32), turn = b.spin % 2, x = 0, y = 0;
      ctx.globalAlpha = Math.min(1, (life - b.age) / fade);
      if (b.z > 0) dot(...p(b.x, b.y), 10, 3, "#0d120f50");                         // shadow while it flies
      ctx.save(); ctx.translate(Math.round(gx), Math.round(gy)); ctx.scale(1.8, 1.8);
      if (b.kind === "ribs") {
        dot(x - 1, y - 8, 2, 12, BONE[1]);                                           // spine
        for (let r = 0; r < 4; r++) { const w = 9 - r; dot(x - w + 1, y - 7 + r * 3, w - 1, 2, BONE[0]); dot(x + 1, y - 7 + r * 3, w - 1, 2, BONE[0]);
          dot(x - w + 1, y - 6 + r * 3 + turn, 2, 1, BLOOD[2]); }
        dot(x - 3, y + 4, 6, 2, BLOOD[1]);
      } else if (b.kind === "guts") {
        for (let i = 0; i < 7; i++) { const u = i * 2 - 7, v = Math.round(Math.sin(i * 1.3 + b.spin) * 3);
          dot(x + (turn ? v : u), y + (turn ? u / 2 : v), 4, 3, GUTS[i % 2]); }
        dot(x - 1, y - 1, 2, 1, GUTS[2]);
      } else { dot(x - 3, y - 2, 6, 4, BLOOD[1]); dot(x - 2, y - 2, 3, 2, GUTS[1]); dot(x + 1 - turn, y, 2, 1, BONE[0]); }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function bloodPool(wx, wy, rx, ry, seed) {
    const ring = (k, color) => poly(Array.from({length: 10}, (_, i) => p(wx + Math.cos(i / 10 * 6.283) * rx * k * (1 + .18 * Math.sin(seed + i * 2.3)), wy + Math.sin(i / 10 * 6.283) * ry * k)), color);
    ring(1, BLOOD[3]); ring(.72, BLOOD[0]); ring(.34, BLOOD[1]);
    const [hx, hy] = p(wx - rx * .2, wy - ry * .1); dot(hx, hy, 3, 2, BLOOD[2]);
  }
  // Grass stays mostly green (only a quarter of the way to the autumn ochre): the dry look read as dead ground.
  function livingGrass(hex) {
    const a = Number.parseInt(hex.slice(1, 7), 16), b = Number.parseInt(autumn(hex).slice(1, 7), 16);
    return "#" + [16, 8, 0].map(k => Math.round((a >> k & 255) * .75 + (b >> k & 255) * .25).toString(16).padStart(2, "0")).join("");
  }
  const TUFTS = ["#2a3a22", "#4b5f38", "#364a2a", "#5d6e42"].map(autumn);
  const WALL_OUT = ["#667369", "#454e44", "#343f35"].map(autumn), WALL_IN = ["#727b6c", "#475248", "#39463e"].map(autumn);
  const WALL_BRICK = ["#81665a", "#705147", "#513f3a"].map(autumn), TRUNK = ["#41382c", "#786653", "#302c24", "#8f795a"].map(autumn);
  function microDetail(t) {
    const {x, y} = t, h = ((x * 73856093) ^ (y * 19349663)) >>> 0, at = (u, v) => p(x + u, y + v);
    if (t.surface === "grass" || t.surface === "field") {
      if (!(t.surface === "grass" && groundReady())) for (let k = 0; k < 6; k++) { const q = ((h + k * 977) * 2246822519) >>> 0, [px, py] = at(.12 + (q % 76) / 100, .12 + ((q >> 7) % 76) / 100);
        dot(px, py - 3, 2, 4, TUFTS[k % 3]); if (k === 2) dot(px + 2, py - 2, 2, 3, TUFTS[3]); }
      if (t.nearHome && h % 17 === 0) {
        const [px, py] = at(.64, .62);
        dot(px, py - 2, 1, 3, autumn("#647252"));
        dot(px + 1, py - 3, 2, 1, autumn("#a29371"));
      }
      if (h % 6 === 0) { const [px, py] = at(.3 + (h % 40) / 100, .35); dot(px, py, 7, 3, "#4a3d26"); dot(px + 2, py - 1, 3, 2, "#5e4f30"); }
      if (h % 9 === 1) { const [px, py] = at(.55, .45); dot(px, py, 4, 3, "#6a6a62"); dot(px + 1, py - 1, 3, 1, "#8c8c82"); dot(px, py + 2, 4, 1, "#3a3a36"); }
    } else if (t.surface === "asphalt") {
      if (h % 4 === 0) { const [a, b] = at(.2, .3), [c, d] = at(.5, .55), [e, f] = at(.8, .5); line([a, b], [c, d], "#141212c0", 1); line([c, d], [e, f], "#141212c0", 1); }
      for (let k = 0; k < 3; k++) { const q = ((h + k * 31) * 2654435761) >>> 0, [px, py] = at((q % 80) / 100 + .1, ((q >> 8) % 80) / 100 + .1); dot(px, py, 2, 2, k % 2 ? "#3a3a3a" : "#777168"); }
      if (h % 11 === 0) {
        const grate = [at(.54,.65),at(.74,.65),at(.74,.86),at(.54,.86)];
        poly(grate, "#242830", "#73746b");
        for (const r of [.69,.74,.79,.84]) line(at(.56,r),at(.72,r),"#77796f");
      } else if (h % 7 === 0) {
        const stain = [at(.25,.51),at(.48,.44),at(.67,.61),at(.54,.78),at(.31,.72)];
        poly(stain, "#23262c61");
        const [sx, sy] = at(.44,.58);
        dot(sx,sy,3,1,"#9b9e8552");
      }
    } else if (t.surface === "path" || t.surface === "concrete") {
      if (h % 3 === 0) {
        line(at(.24,.16),at(.38,.37),"#353b33");
        line(at(.38,.37),at(.32,.52),"#353b33");
        const [sx, sy] = at(.33,.53);
        dot(sx,sy-2,1,3,"#767f4f");
        dot(sx+1,sy-1,2,1,"#94987a");
      }
      if (h % 5 === 0) {
        line(at(.58,.27),at(.83,.27),"#c2b79859");
        line(at(.58,.30),at(.81,.30),"#464a3e69");
      }
    } else if (t.surface === "tile" || t.surface === "sand") {
      for (let k = 0; k < 4; k++) { const q = ((h + k * 733) * 2654435761) >>> 0, [px, py] = at((q % 80) / 100 + .1, ((q >> 8) % 80) / 100 + .1); dot(px, py, 2, 2, t.surface === "sand" ? "#c9b98c" : k % 2 ? "#2c2820" : "#5a5444"); }
    }
    if (t.surface === "tile" && t.room && h % 4 === 0) {
      line(at(.21,.40),at(.71,.40),"#ab967458");
      line(at(.26,.43),at(.63,.43),"#52463264");
    }
    if (t.nearHome && (t.surface === "tile" || t.surface === "path") && h % 29 === 0) {
      const [px, py] = at(.36, .57);
      dot(px, py, 3, 2, GROUND_BLOOD);
      dot(px + 5, py + 2, 1, 1, GROUND_BLOOD);
    }
  }

  // Ground textures (Pixel Lab tiles, built by tools/pixelforge `ground`): one atlas of 64 x 32 cells. Row 0 = grass DETAIL
  // (black / white at low alpha over the tile's own colour, so grass keeps one even colour) by corner mask: 1 bottom, 2 left,
  // 4 right, 8 top corner in tall grass. Rows 1-3 = full colour: asphalt (4 + 4 puddles), path (4 slabs + 4 gravel),
  // dirt (4 + 4 mud). Drawn into the cached ground chunks only; until the atlas loads the plain diamonds stand in.
  let groundAtlas = null;
  // Preview C (game.js `?farm=c`, off by default): on the arcade farm, plain ground instead of the textures and a lighter fence
  // with a dark outline; solid fence pieces never look broken. Not shipped as the default until approved.
  let farmPreview = false, plainGround = false;
  function setFarmPreview(on) { farmPreview = Boolean(on); }
  // Item atlas (assets/icons/items.png, the inventory's 16 px pixel art): game.js hands over its index once it loads, so a
  // single item on the ground shows as itself instead of a box.
  let itemAtlas = null, itemIndex = null;
  function setItemIcons(index) { itemIndex = index?.icons && Number.isInteger(index.cols) ? index : null; }
  function itemAtlasReady() {
    if (!itemAtlas && itemIndex && typeof Image !== "undefined") { itemAtlas = new Image(); itemAtlas.src = "assets/icons/items.png?v=icons-7"; }
    return Boolean(itemAtlas?.complete && itemAtlas.naturalWidth > 0);
  }
  function groundReady() {
    if (plainGround) return false;
    if (!groundAtlas && typeof Image !== "undefined") { groundAtlas = new Image(); groundAtlas.src = "assets/ground/ground.png?v=1"; }
    return Boolean(groundAtlas?.complete && groundAtlas.naturalWidth > 0);
  }
  const gHash = (x, y) => ((((x * 73856093) ^ (y * 19349663)) >>> 0) * 2654435761 >>> 0) / 4294967296;
  // Tall grass grows in patches: smooth value noise over the tile corners (a fixed function of position, never rng()).
  function tallCorner(x, y) {
    const S = 6, gx = Math.floor(x / S), gy = Math.floor(y / S), fx = x / S - gx, fy = y / S - gy;
    const ease = v => v * v * (3 - 2 * v), u = ease(fx), v = ease(fy);
    const top = gHash(gx, gy) * (1 - u) + gHash(gx + 1, gy) * u, bottom = gHash(gx, gy + 1) * (1 - u) + gHash(gx + 1, gy + 1) * u;
    return top * (1 - v) + bottom * v > .7;
  }
  const GROUND_ROW = {grass: 0, asphalt: 1, path: 2, concrete: 2, trail: 2, field: 3};
  function groundCell(t) {
    const row = GROUND_ROW[t.surface];
    if (row === undefined || t.building || t.room) return null;
    const {x, y} = t, h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
    if (row === 0) return [0, (tallCorner(x, y + 1) ? 1 : 0) | (tallCorner(x, y) ? 2 : 0) | (tallCorner(x + 1, y + 1) ? 4 : 0) | (tallCorner(x + 1, y) ? 8 : 0)];
    const rare = row === 1 ? h % 13 === 0 : row === 3 ? h % 9 === 0 : t.surface === "trail";   // puddle, mud, gravel
    return [row, h % 4 + (rare ? 4 : 0)];
  }

  function tileArt(t) {
    const {x, y} = t;
    const a = p(x, y), b = p(x + 1, y), c = p(x + 1, y + 1), d = p(x, y + 1);
    const points = [a, b, c, d];
    const cell = groundReady() && groundCell(t), even = cell && cell[0] === 0;   // textured grass: no tile edge, one even colour
    poly(points, even ? t.grassColor : t.color, t.surface === "water" || even ? null : (t.surface === "grass" || t.surface === "field" || t.surface === "sand") ? "#101b1318" : "#101b1349");
    if (cell) ctx.drawImage(groundAtlas, cell[1] * 64, cell[0] * 32, 64, 32, a[0] - 32, a[1], 64, 32);
    if (t.surface === "asphalt") {
      const town = t.roadLine === undefined;
      if ((town ? x === 29 : t.roadLine === "y") && y % 4 < 2) line(p(x+.5,y+.08),p(x+.5,y+.88),"#c4ae737d",2);
      if ((town ? y === 29 : t.roadLine === "x") && x % 4 < 2) line(p(x+.1,y+.5),p(x+.9,y+.5),"#c4ae737d",2);
      if (town && (x === 27 || x === 31)) line(p(x+.08,y),p(x+.08,y+1),"#b7b49b42");
    } else if (t.surface === "grass") {
      if (t.marks > .5) {
        line(p(x+.3,y+.6),p(x+.3,y+.6,5),"#83926866");
        line(p(x+.6,y+.3),p(x+.6,y+.3,3),"#a2a27b3d");
      }
    } else if (t.surface === "water") {
      if (t.marks > .49) line(p(x+.12,y+.53),p(x+.63,y+.53),"#9ac4b338",1.5);
      if (t.marks > .86) line(p(x+.48,y+.74),p(x+.94,y+.74),"#d9d8aa42");
    } else if (t.surface === "rock" && t.marks > .42) {
      box(x+.14,y+.12,0,.72,.68,4+Math.round(t.tint*8),["#777d72","#565f57","#4e5851"]);
    } else if (t.surface === "cave" && t.marks > .56) {
      line(p(x+.16,y+.58),p(x+.51,y+.69),"#20272776",2);
      if (t.marks > .86) shadow(x+.58,y+.52,7,3,"#364b4e96");
    } else if (t.surface === "rail") {
      for (const row of [.18,.78]) line(p(x,y+row),p(x+1,y+row),"#b29d7da8",2);
      line(p(x+.5,y),p(x+.5,y+1),"#3d3532",3);
    } else if (t.surface === "bridge" || t.surface === "field") {
      const paint = t.surface === "bridge" ? "#413b2e9e" : "#524832a8";
      for (const row of [.2,.5,.8]) {
        if (t.boardAxis === "y") line(p(x+row,y),p(x+row,y+1),paint,2);
        else line(p(x,y+row),p(x+1,y+row),paint,2);
      }
    } else if (t.surface === "sand" && t.marks > .65) {
      line(p(x+.2,y+.5),p(x+.65,y+.5),"#d8c89c65");
    } else if (darkLook && t.nearHome && t.surface === "path") {
      line(p(x, y + .5), p(x + 1, y + .5), "#30353250");
      for (const offset of [.25, .75]) line(p(x + offset, y), p(x + offset, y + .5), "#30353255");
      line(p(x + .5, y + .5), p(x + .5, y + 1), "#30353255");
      if (t.kerbEdges) {
        const edges = [[a, d], [a, b], [b, c], [d, c]];
        for (const [index, [from, to]] of edges.entries()) {
          if (t.kerbEdges[index]) line(from, to, "#b4b2a666", 2);
        }
      }
      if (t.marks > .6) {
        line(p(x + .12, y + .73), p(x + .44, y + .73), "#b2b2a342");
        const [sx, sy] = p(x + .74, y + .59);
        dot(sx, sy, 2, 1, "#5c6056");
      }
    } else if (t.surface === "tile") {
      if (darkLook && t.nearHome && t.room) {
        for (const row of [.24, .49, .74]) {
          line(p(x, y + row), p(x + 1, y + row), "#322b2549");
          const seam = (y + Math.round(row * 4)) % 2 ? .32 : .68;
          line(p(x + seam, y + row), p(x + seam, y + row + .24), "#332d2770");
        }
      } else if (t.room) {
        line(p(x+.25,y),p(x+.25,y+1),"#423c2e4a");
        line(p(x+.62,y),p(x+.62,y+1),"#b9a48130");
      }
      if (!darkLook && t.marks > .985 && t.kind === "floor") shadow(x+.4,y+.6,8,3,"#77453a8a");
    }
    if (darkLook) microDetail(t);
  }

  // (tileArt ends above; the dark look adds micro texture and blood on top of it)
  function tendril(t, stirred) {
    const {x, y} = t;
    if (t.tendril) {
      const branch = p(x+.44,y+.52,1);
      const strands = [[.03,.36],[.32,.02],[.93,.77],[.55,.97]];
      for (const [dx,dy] of strands) {
        const tip = p(x+dx,y+dy,1);
        line(branch,tip,"#273b29",4);
        line(branch,tip,stirred ? "#8a8658" : "#bac982",1.5);
      }
      shadow(x+.44,y+.52,5,2,stirred ? "#766d43" : "#e2d89e");
    }
  }

  function tile(t, player, menu, playerZone, stirred) {
    tileArt(t);
    tendril(t, stirred);
    const {x, y} = t, points = [p(x, y), p(x + 1, y), p(x + 1, y + 1), p(x, y + 1)];
    if (menu) return;
    const dist = Math.hypot(x + .5 - player.x, y + .5 - player.y);
    const sameZone = t.zone === playerZone;
    const shade = clamp((dist - 3.2) * .05, 0, .47) + (sameZone ? 0 : .1);
    if (shade > .025) {
      ctx.globalAlpha = shade;
      poly(points, "#09130d");
      ctx.globalAlpha = 1;
    }
  }

  // Each glow is a fixed colour and radius, so the gradient is painted once into a
  // small sprite and reused instead of building a new gradient every frame.
  const glowSprites = new Map();
  function glowSprite(color, radius) {
    const key = color + "|" + radius;
    let sprite = glowSprites.get(key);
    if (!sprite) {
      if (glowSprites.size >= 24) glowSprites.clear();
      sprite = document.createElement("canvas");
      sprite.width = sprite.height = Math.ceil(radius * 2);
      const g2 = sprite.getContext("2d"), g = g2.createRadialGradient(radius, radius, 1, radius, radius, radius);
      g.addColorStop(0, color);
      g.addColorStop(1, "transparent");
      g2.fillStyle = g;
      g2.fillRect(0, 0, sprite.width, sprite.height);
      glowSprites.set(key, sprite);
    }
    return sprite;
  }

  function glow(x, y, color, radius, opacity) {
    ctx.save();
    ctx.translate((x-y)*halfW, (x+y)*halfH);
    ctx.scale(1, .58);
    ctx.globalAlpha = opacity;
    ctx.drawImage(glowSprite(color, radius), -radius, -radius, radius * 2, radius * 2);
    ctx.restore();
  }

  const brickWalls = new Map();
  function wall(t, player, menu) {
    const {x, y, wallOutline: outline} = t;
    const fullHeight = t.outside ? 34 : 26;
    const dx = x + .5 - player.x, dy = y + .5 - player.y;
    const cutaway = !menu && dx + dy > 0 && sq(dx, dy, 3.3);
    const height = cutaway ? 10 : fullHeight;
    if (!darkLook || !t.outside || !t.nearHome) {
      paintWall(x, y, outline, height, t.outside ? WALL_OUT : WALL_IN);
      return;
    }
    const key = t.wallShape + ":" + height;
    let sprite = brickWalls.get(key);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = 2 * halfW + 2; sprite.height = height + 2 * halfH + 2;
      const previous = ctx;
      try {
        ctx = sprite.getContext("2d");
        ctx.translate(halfW + 1, height + 1);
        paintWall(0, 0, outline, height, WALL_BRICK, true);
      } finally { ctx = previous; }
      brickWalls.set(key, sprite);
    }
    const [sx, sy] = p(x, y);
    ctx.drawImage(sprite, sx - halfW - 1, sy - height - 1);
  }

  function paintWall(x, y, outline, height, [cap, south, east], brick = false) {
    const top = outline.map(([u, v]) => p(x + u, y + v, height));
    for (let i = 0; i < outline.length; i++) {
      const j = (i + 1) % outline.length;
      const [u, v] = outline[i], [nextU, nextV] = outline[j];
      if (nextU < u || nextV > v) {
        const bottom = p(x + u, y + v), end = p(x + nextU, y + nextV);
        poly([top[i], top[j], end, bottom], nextU < u ? south : east);
        if (brick && Math.abs(nextU - u) + Math.abs(nextV - v) > .4) {
          const mortar = "#2c25233d";
          for (let level = 5; level < height; level += 6) {
            line([bottom[0], bottom[1] - level], [end[0], end[1] - level], mortar);
            const offset = level % 12 === 5 ? .32 : .68;
            const seamX = bottom[0] + (end[0] - bottom[0]) * offset;
            const seamY = bottom[1] + (end[1] - bottom[1]) * offset - level;
            line([seamX, seamY], [seamX, seamY + 3], mortar);
          }
        }
      }
    }
    poly(top, cap);
  }

  const iron = ["#6b8279", "#425954", "#30463e"].map(autumn);
  const plastic = ["#a5aa9a", "#68756b", "#505c53"].map(autumn);
  const olive = ["#8e9673", "#5b684c", "#414f3b"].map(autumn);
  const wood = ["#927d60", "#635540", "#493e32"].map(autumn);
  const rubber = ["#454d43", "#262e26", "#202820"].map(autumn);
  const red = ["#b86751", "#794538", "#633b32"].map(autumn);
  const teal = ["#779e91", "#466f64", "#355952"].map(autumn);
  const cream = ["#bfc1a9", "#8f927e", "#747c6d"].map(autumn);

  const gardenTrees = [];
  function gardenTree(x, y, tintValue, wind, pine) {
    const variant = Number.isFinite(tintValue) ? clamp(Math.floor(tintValue * 4), 0, 3) : 0;
    const key = variant + (pine ? 4 : 0);
    let sprite = gardenTrees[key];
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = 54; sprite.height = 61;
      const c = sprite.getContext("2d");
      const crown = pine ? [[27, 11, 7], [26, 20, 10], [29, 29, 13], [26, 36, 16]] : [[16, 29, 12], [38, 30, 12], [27, 35, 14], [13, 20, 9],
        [36, 16, 12], [23, 13, 12], [28, 22, 15]];
      const leaves = [["#344334", "#43533b", "#566649", "#687652"],
        ["#3e4834", "#50583d", "#656b48", "#7b7e55"],
        ["#35463b", "#455a48", "#58705a", "#6f8062"],
        ["#444838", "#555b40", "#696d4a", "#7a7c54"]][variant].map(autumn);
      for (const [cx, cy, radius] of crown) {
        for (let py = cy - radius; py <= cy + radius; py += 2) {
          for (let px = cx - radius; px <= cx + radius; px += 2) {
            const noise = ((px * 73856093 ^ py * 19349663 ^ variant * 83492791) >>> 0) % 7;
            const dx = px - cx, dy = (py - cy) * 1.25;
            if (pine && Math.abs(dx) > (py - cy + radius) * .75 + noise * .55) continue;
            if (dx * dx + dy * dy > (radius - noise * .65) ** 2) continue;
            const shade = clamp(Math.floor(1.3 - (dx + dy) / radius + noise * .22), 0, 3);
            c.fillStyle = leaves[shade]; c.fillRect(px, py, 2, 2);
            if (noise === 2 && shade > 0) {
              c.fillStyle = leaves[shade - 1]; c.fillRect(px + 1, py + 1, 1, 1);
            }
          }
        }
      }
      gardenTrees[key] = sprite;
    }
    const [sx, sy] = p(x, y);
    shadow(x, y, 24, 9, "#10171090");
    const left = Math.round(sx) - 27, top = Math.round(sy) - 60;
    ctx.fillStyle = TRUNK[0]; ctx.fillRect(left + 25, top + 29, 5, 31);
    ctx.fillStyle = TRUNK[1]; ctx.fillRect(left + 25, top + 34, 2, 24);
    ctx.fillStyle = TRUNK[2]; ctx.fillRect(left + 28, top + 43, 1, 15);
    ctx.fillStyle = TRUNK[3]; ctx.fillRect(left + 26, top + 52, 1, 4);
    ctx.drawImage(sprite, left + wind, top);
  }

  const furnitureSprites = new Map();
  const furnitureKinds = new Set(["bed", "fridge", "sink", "washstand", "cupboard", "wardrobe", "sideboard", "shelf", "table", "sofa", "armchair", "rug", "crate", "generator", "barrel", "radio", "bench", "chair", "cart", "tent", "vending"]);

  function paintFurniture(kind, variant, powered) {
    const oak = ["#947859", "#735943", "#514035"];
    const cloth = variant === 0 ? ["#879174", "#656e59", "#475143"] :
      variant === 1 ? ["#8f6e62", "#6c514b", "#533e3a"] : ["#668182", "#50686b", "#374c52"];
    const enamel = ["#c7c9b4", "#a3a796", "#777e76"];
    const metal = ["#b1b7aa", "#818c86", "#576965"];
    const edge = (a, b, color) => line(p(...a), p(...b), color);
    const mark = (position, color, width = 1, height = 1) => {
      const [x, y] = p(...position);
      dot(x, y, width, height, color);
    };
    if (kind !== "rug" && kind !== "door" && kind !== "window") shadow(0, 0, kind === "bed" || kind === "sofa" ? 28 : 23, 9, "#0d120f70");

    switch (kind) {
      case "door":
      case "window": {
        const horizontal = Boolean(variant & 1);
        const open = Boolean(variant & 2);
        const broken = Boolean(variant & 4);
        const glass = kind === "window";
        const slab = (along, depth, z, length, thickness, height, colors) =>
          horizontal ? box(along, depth, z, length, thickness, height, colors) :
            box(depth, along, z, thickness, length, height, colors);
        const face = (along, z, depth = .084) => horizontal ? [along, depth, z] : [depth, along, z];
        const hardware = glass ? metal : ["#b8a790", "#8b7b69", "#5d554a"];
        if (broken) {
          slab(-.47, -.07, 0, .94, .16, 3, hardware);
          for (const offset of [-.35, -.06, .26]) {
            slab(offset, -.045, 3, .09, .08, glass ? 2 : 4, glass ? enamel : oak);
          }
          break;
        }
        if (open) {
          box(-.43, -.31, 0, .10, .65, 29, glass ? metal : oak);
          edge([-.321, -.29, 25], [-.321, .31, 25], hardware[0]);
          mark([-.32, .24, 13], "#d0ba88", 2, 1);
          break;
        }
        slab(-.48, -.07, 0, .96, .14, 29, glass ? metal : oak);
        slab(-.39, .069, 3, .78, .015, 22, glass ?
          ["#80998c", "#516c68", "#415653"] : ["#8f7355", "#765b46", "#594537"]);
        for (const z of glass ? [4, 14, 25] : [3, 13, 25]) edge(face(-.39, z), face(.39, z), hardware[0]);
        for (const offset of glass ? [-.38, 0, .38] : [-.38, .38]) {
          edge(face(offset, 4), face(offset, 25), "#baa98a");
        }
        if (glass) {
          edge(face(-.30, 20), face(-.10, 23), "#a6c0b4");
          edge(face(.08, 7), face(.25, 10), "#849e93");
          mark(face(.10, 13), "#ccbf9f", 2, 1);
        } else {
          for (const offset of [-.28, -.12, .06, .24]) {
            edge(face(offset, 5), face(offset, 11), "#5c4839");
            edge(face(offset, 15), face(offset, 23), "#654e3e");
          }
          mark(face(.27, 14), "#c6af7b", 2, 2);
          mark(face(-.35, 8), "#65574b", 2, 1);
        }
        break;
      }
      case "campfire": {
        box(-.35, -.15, 0, .70, .30, 4, oak);
        box(-.15, -.35, 3, .30, .70, 4, oak);
        const [x, y] = p(0, 0, 7);
        const tip = [0, 2, -2, 1][variant];
        poly([[x-8,y],[x-6,y-8],[x-3,y-7],[x+tip,y-18],[x+4,y-10],[x+7,y-11],[x+8,y]], "#a75336");
        poly([[x-5,y],[x-3,y-6],[x+tip,y-12],[x+4,y-5],[x+5,y]], "#e2a564");
        ctx.fillStyle = "#f1cf87";
        ctx.fillRect(x-2,y-4,4,3);
        break;
      }
      case "barrel": {
        const paint = ["#56746d", "#3f6059", "#304b46"];
        box(-.29, -.29, 0, .58, .58, 4, paint);
        box(-.31, -.31, 3, .62, .62, 2, metal);
        box(-.29, -.29, 5, .58, .58, 11, paint);
        box(-.31, -.31, 15, .62, .62, 2, metal);
        box(-.29, -.29, 17, .58, .58, 6, paint);
        box(-.32, -.32, 22, .64, .64, 2, metal);
        box(-.26, -.26, 24, .52, .52, 1, powered ? ["#486963", "#344e48", "#2a403c"] : paint);
        edge([-.13, .293, 6], [-.13, .293, 15], "#92a08a");
        edge([.18, .293, 6], [.18, .293, 15], "#2c483e");
        mark([-.23, .295, 14], "#b28c64", 2, 2);
        mark([.12, .295, 7], "#8d6249", 3, 1);
        mark([.11, -.13, 25], "#aeb29a", 2, 2);
        if (powered) edge([-.2, .05, 25], [.09, .05, 25], "#9cae9d");
        break;
      }
      case "radio":
        box(-.35, -.27, 0, .70, .54, 19, oak);
        box(-.26, -.20, 19, .52, .40, 11, iron);
        edge([.14, -.16, 30], [.14, -.16, 43], "#a3a999");
        mark([.14, -.16, 43], "#c4bda0", 1, 2);
        box(-.22, .20, 21, .19, .03, 7, rubber);
        for (const z of [22, 24, 26]) edge([-.20, .235, z], [-.06, .235, z], "#68726a");
        mark([.04, .235, 26], powered ? "#c0d58f" : "#745945", 4, 2);
        mark([.15, .235, 22], "#c1b298", 2, 2);
        mark([-.12, .275, 16], "#9eaa9c", 2, 1);
        break;
      case "bench":
      case "chair": {
        const half = kind === "bench" ? .47 : .24;
        for (const x of [-half + .03, half - .10]) {
          box(x, -.22, 0, .07, .08, 23, metal);
          box(x, .15, 0, .07, .08, 10, metal);
        }
        for (const y of [-.22, -.06, .10]) box(-half, y, 9, half * 2, .13, 2, oak);
        for (const z of [15, 20]) {
          box(-half, -.24, z, half * 2, .085, 3, oak);
          edge([-half + .04,-.15,z+2],[half - .06,-.15,z+2],"#b59b73");
          for (const x of [-half + .10, half - .11]) mark([x,-.149,z+1],"#485650");
        }
        break;
      }
      case "cart":
        for (const x of [-.30,.22]) for (const y of [-.23,.16]) box(x,y,0,.10,.10,5,rubber);
        box(-.37,-.28,4,.74,.56,3,metal);
        box(-.34,-.25,7,.68,.50,8,variant === 2 ? red : iron);
        box(-.31,-.22,15,.62,.44,1,["#3a4945","#35443d","#2f3e37"]);
        edge([-.30,.25,12],[.30,.25,12],"#8d9b90");
        for (const x of [-.24,-.08,.08,.24]) edge([x,.253,8],[x,.253,13],"#a5a68f");
        box(-.36,-.27,10,.06,.06,9,metal);
        box(-.36,.19,10,.06,.06,9,metal);
        box(-.38,-.27,19,.10,.52,2,metal);
        if (powered) box(-.21,.26,9,.42,.26,2,metal);
        else mark([.02,.256,10],"#c3b391",3,1);
        break;
      case "crate":
        box(-.35, -.31, 0, .70, .62, 17, oak);
        for (const z of [4, 9, 14]) {
          edge([-.35, .312, z], [.35, .312, z], "#493b30");
          edge([.352, -.31, z], [.352, .31, z], "#493b30");
        }
        for (const x of [-.32, .24]) box(x, .31, 1, .075, .045, 16, metal);
        edge([-.23, -.18, 17], [.23, -.18, 17], "#b89b74");
        for (const x of [-.29, .27]) for (const z of [3, 13]) mark([x, .361, z], "#d1c09b");
        for (const z of [6, 11, 15]) {
          edge([-.19, .313, z], [.09, .313, z], "#a0835b");
          mark([.16, .314, z - 1], "#574332", 2);
        }
        const stencil = ["#baad83", "#a6a18d", "#917050"][variant];
        mark([-.12, .315, 11], stencil, 3, 2);
        mark([-.03, .315, 10], stencil, 2);
        break;
      case "generator":
        box(-.38, -.30, 0, .76, .60, 3, rubber);
        box(-.31, -.25, 3, .62, .50, 13, red);
        box(-.26, -.22, 16, .52, .44, 2, metal);
        box(-.28, .25, 5, .34, .05, 9, iron);
        for (const z of [6, 8, 10, 12]) edge([-.25, .305, z], [.02, .305, z], "#293533");
        box(.10, .25, 9, .12, .05, 5, rubber);
        box(.13, .305, 11, .06, .03, 2, powered ? ["#bfd391", "#95aa6a", "#7c8f55"] : metal);
        edge([-.20, -.12, 18], [.14, -.12, 18], "#e0ceb1");
        mark([.16, .09, 18], "#414a44", 3, 2);
        mark([.312, .11, 11], "#bf9169", 2, 2);
        for (const x of [-.25, .02]) mark([x, .307, 13], "#c5baa1");
        break;
      case "tent": {
        const canvas = ["#8a8f5e", "#6c7448", "#525a37"];
        box(-.44, -.46, 0, .88, .92, 2, ["#5c5a4a", "#4a4a3c", "#3c3d33"]);
        box(-.36, -.42, 2, .72, .84, 6, canvas);
        box(-.26, -.42, 8, .52, .84, 6, canvas);
        box(-.15, -.42, 14, .30, .84, 5, canvas);
        box(-.05, -.42, 19, .10, .84, 3, canvas);
        box(-.10, .40, 2, .20, .04, 10, ["#2d3323", "#262b1e", "#20241a"]);
        break;
      }
      case "bed": {
        for (const side of [-.32, .26]) for (const end of [-.43, .38]) box(side, end, 0, .07, .07, 9, oak);
        box(-.37, -.51, 7, .74, 1.02, 3, oak);
        box(-.34, -.46, 10, .68, .93, 5, enamel);
        box(-.29, -.42, 15, .55, .24, 3, enamel);
        edge([-.23, -.33, 18], [.18, -.33, 18], "#e9dfc080");
        box(-.35, -.13, 15, .70, .60, 2, cloth);
        box(-.35, -.16, 17, .70, .10, 1, cloth);
        for (const seam of [0, .16, .33]) edge([-.31, seam, 17], [.31, seam, 17], "#ddd0ad48");
        for (const seam of [-.16, .13]) edge([seam, -.04, 17], [seam, .43, 17], "#222d2f62");
        box(-.38, -.53, 7, .76, .064, 18, oak);
        for (const upright of [-.27, .26]) edge([upright, -.46, 13], [upright, -.46, 24], "#b5956766");
        break;
      }
      case "vending": {                                   // arcade vending machine: red cabinet, lit glass front, coin panel
        const red = ["#c0473a", "#8f2f28", "#5e1f1c"], glass = ["#9fd2d0", "#6fa3a6", "#41686c"];
        box(-.34, -.30, 0, .68, .60, 3, rubber);
        box(-.38, -.34, 3, .76, .68, 36, red);
        box(-.33, .34, 9, .44, .04, 26, glass);
        for (const z of [14, 20, 26, 32]) edge([-.32, .385, z], [.10, .385, z], "#e9d27a");
        box(.15, .34, 18, .17, .04, 12, ["#2c2a26", "#22201d", "#171512"]);
        mark([.24, .39, 27], powered ? "#9be07a" : "#7b8a72", 3, 2);
        box(-.30, .34, 4, .60, .05, 4, ["#3a3532", "#2a2624", "#1b1918"]);
        box(-.38, -.34, 39, .76, .68, 3, ["#e9d27a", "#c4ad5c", "#8a7840"]);
        break;
      }
      case "fridge": {
        box(-.32, -.29, 0, .64, .58, 3, rubber);
        box(-.37, -.32, 3, .74, .64, 30, enamel);
        box(-.35, .30, 5, .70, .054, 18, enamel);
        box(-.35, .30, 24, .70, .054, 8, enamel);
        edge([-.34, .36, 23], [.34, .36, 23], "#4f5d55");
        box(-.26, .36, 18, .20, .035, 2, metal);
        box(-.26, .36, 26, .16, .035, 2, metal);
        const [px, py] = p(.24, .36, 28);
        dot(px, py, 2, 1, powered ? "#ceda91" : "#666f61");
        dot(px - 10, py + 7, 3, 2, "#a480697d");
        mark([.14, .36, 17], "#b19069", 3, 2);
        mark([.15, .36, 16], "#c9b38b", 2);
        edge([-.31, .36, 7], [.29, .36, 7], "#818a7a");
        mark([.22, .36, 8], "#927b65", 2);
        break;
      }
      case "sink":
      case "washstand": {
        box(-.34, -.28, 2, .68, .56, 15, oak);
        edge([0, .287, 3], [0, .287, 16], "#3e342b");
        for (const pull of [-.19, .10]) box(pull, .28, 12, .09, .035, 1, metal);
        box(-.39, -.31, 17, .78, .62, 3, enamel);
        box(-.30, -.20, 20, .37, .36, 1, ["#596d69", "#455552", "#343f40"]);
        edge([-.29, .15, 21], [.07, .15, 21], "#d4d8ba");
        for (const rib of [.17, .25, .33]) edge([rib, -.22, 20], [rib, .16, 20], "#65746f");
        box(-.12, -.26, 20, .055, .06, 6, metal);
        box(-.12, -.22, 25, .055, .19, 1, metal);
        break;
      }
      case "cupboard":
      case "wardrobe":
      case "sideboard": {
        const tall = kind !== "sideboard", height = tall ? 34 : 18;
        for (const foot of [-.32, .26]) box(foot, .19, 0, .06, .07, 4, oak);
        box(-.39, -.29, 4, .78, .58, height - 4, oak);
        box(-.41, -.31, height, .82, .62, 2, oak);
        for (const door of [-.34, .025]) {
          box(door, .286, 6, .31, .036, height - 9, oak);
          edge([door + .035, .33, 8], [door + .035, .33, height - 5], "#a9895c");
          edge([door + .035, .33, height - 5], [door + .275, .33, height - 5], "#a9895c");
        }
        box(-.09, .33, height * .60, .045, .027, 3, metal);
        box(.05, .33, height * .60, .045, .027, 3, metal);
        if (!tall) box(.14, -.13, height + 2, .13, .16, 1, cloth);
        break;
      }
      case "shelf": {
        box(-.36, -.29, 1, .72, .06, 23, oak);
        for (const side of [-.38, .30]) box(side, -.29, 0, .07, .56, 25, oak);
        for (const level of [4, 13, 23]) {
          box(-.32, -.27, level, .64, .54, 2, oak);
          if (level < 23) {
            box(-.24, -.12, level + 2, .12, .12, 5, cloth);
            box(-.05, -.14, level + 2, .12, .14, 4, enamel);
          }
        }
        break;
      }
      case "table": {
        for (const side of [-.34, .28]) for (const end of [-.31, .25]) box(side, end, 0, .065, .065, 17, oak);
        box(-.43, -.40, 17, .86, .80, 3, oak);
        for (const joint of [-.24, 0, .21]) edge([-.40, joint, 20], [.40, joint, 20], "#48362f60");
        edge([-.39, .36, 20], [.38, .36, 20], "#ad8b62");
        box(-.23, -.10, 20, .21, .17, 1, enamel);
        edge([-.20, -.05, 21], [-.06, -.05, 21], "#707164");
        box(.13, -.18, 20, .10, .10, 4, cloth);
        break;
      }
      case "sofa":
      case "armchair": {
        const half = kind === "sofa" ? .49 : .37;
        for (const side of [-half + .06, half - .12]) for (const end of [-.24, .22]) box(side, end, 0, .06, .06, 5, oak);
        box(-half, -.32, 4, 2 * half, .65, 9, cloth);
        box(-half + .04, -.34, 12, 2 * half - .08, .17, 13, cloth);
        const seats = kind === "sofa" ? 2 : 1, width = (2 * half - .24) / seats;
        for (let seat = 0; seat < seats; seat++) {
          const side = -half + .12 + width * seat;
          box(side, -.14, 13, width - .015, .44, 3, cloth);
          edge([side + .02, .285, 16], [side + width - .03, .285, 16], "#d5c3ad60");
        }
        for (const side of [-half, half - .11]) box(side, -.21, 13, .11, .52, 7, cloth);
        box(half - .28, -.14, 16, .14, .18, 4, enamel);
        break;
      }
      case "rug": {
        const corners = [p(-.46, -.42), p(.46, -.42), p(.46, .42), p(-.46, .42)];
        poly(corners, "#5b4844", "#372e30");
        poly([p(-.40, -.36), p(.40, -.36), p(.40, .36), p(-.40, .36)], "#876d59", "#b29a78");
        for (const row of [-.27, -.13, .01, .15, .29]) edge([-.37, row, 0], [.37, row, 0], row > 0 ? "#b89b704f" : "#4338385e");
        for (const side of [-.3, -.15, 0, .15, .3]) {
          edge([side, -.48, 0], [side, -.42, 0], "#c0aa89");
          edge([side, .42, 0], [side, .48, 0], "#c0aa89");
        }
        break;
      }
    }
  }

  function drawFurniture(kind, x, y, variant, powered) {
    const key = kind + ":" + variant + ":" + Number(powered);
    let sprite = furnitureSprites.get(key);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = 72;
      sprite.height = 64;
      const previous = ctx;
      try {
        ctx = sprite.getContext("2d");
        ctx.translate(36, 49);
        paintFurniture(kind, variant, powered);
      } finally { ctx = previous; }
      furnitureSprites.set(key, sprite);
    }
    const [sx, sy] = p(x, y);
    ctx.drawImage(sprite, Math.round(sx) - 36, Math.round(sy) - 49);
  }

  // Set pieces (Data.setPieces): bigger one-off scenery, painted once with the box primitives into a cached canvas.
  // [canvas width, height, origin x, origin y, painter]
  // A bus shelter on the marsh with a water-park octopus wrapped round it (the unlikely encounter in Lowtide), or the same
  // octopus let down over the roof once its valve is turned.
  function paintShelter(flat) {
    const steel = ["#8f9690", "#6b726d", "#515752"], glass = ["#7d949a", "#5d7379", "#4a5c61"];
    const pink = ["#e0697f", "#b84a61", "#8e3549"], light = "#f2a3b3";
    shadow(0, 0, 50, 14, "#0d120f70");
    box(-1, -.32, 0, 2, .04, 28, glass);                                     // back panel
    for (const px of [-1, .94]) box(px, -.32, 0, .06, .06, 30, steel);
    box(-.8, -.25, 0, 1.5, .2, 8, ["#7a6a55", "#5a4d3e", "#41372c"]);       // bench
    box(-.3, -.15, 8, .07, .06, 4, ["#e5c13a", "#b79a2c", "#8b7521"]);      // the very small wellies
    box(-.2, -.15, 8, .07, .06, 4, ["#e5c13a", "#b79a2c", "#8b7521"]);
    dot(...p(.2, -.1, 9), 4, 2, "#e8e1cc");                                  // the note
    box(1.15, .2, 0, .05, .05, 30, steel);                                   // timetable post and board
    box(1.05, .17, 22, .25, .1, 12, ["#e5e0cd", "#bdb8a6", "#97927f"]);
    box(-1.05, -.45, 30, 2.15, .8, 3, steel);                                // roof
    if (flat) {
      poly([p(-.9, -.4, 34), p(.9, -.45, 34), p(1.0, .35, 33), p(-.6, .4, 33)], pink[1]);
      poly([p(-.5, -.25, 36), p(.5, -.3, 37), p(.6, .2, 35), p(-.3, .25, 35)], pink[0]);
      dot(...p(.1, .05, 37), 3, 1, "#3a2a2e"); dot(...p(.3, 0, 37), 3, 1, "#3a2a2e");    // squashed eyes
      for (const [tx, ty] of [[-.95, .3], [-.2, .42], [.5, .42], [1.0, .1]]) line(p(tx, ty, 33), p(tx + .02, ty + .05, 12), pink[2], 3);
      dot(...p(1.17, .27, 28), 6, 1, "#3d3f3a"); dot(...p(1.17, .27, 26), 5, 1, "#3d3f3a");   // timetable now readable
    } else {
      for (const [tx, ty, ex, ey, ez] of [[-.6, .3, -1.15, .45, 4], [-.1, .35, -.35, .55, 2], [.4, .35, .65, .6, 3], [.75, .15, 1.2, .25, 27], [-.8, -.2, -1.2, -.3, 18]]) {
        line(p(tx, ty, 40), p(ex, ey, ez + 8), pink[2], 8);
        line(p(tx, ty, 40), p(ex, ey, ez + 8), pink[1], 4);
        line(p(ex, ey, ez + 8), p(ex + .1, ey + .06, ez), pink[1], 5);
        line(p(ex + .1, ey + .06, ez), p(ex + .2, ey + .02, ez + 3), pink[0], 3);   // the curled tip
        dot(...p(ex + .2, ey + .02, ez + 3), 2, 2, light);
      }
      // the head: a big round inflated dome sitting on the roof, shaded like vinyl
      const [hx, hy] = p(.05, .05, 52), blob = (dx, dy, rx, ry, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(hx + dx, hy + dy, rx, ry, 0, 0, Math.PI * 2); ctx.fill(); };
      blob(0, 16, 30, 11, pink[2]);                                          // the skirt where the arms start
      blob(0, 0, 29, 25, pink[1]);
      blob(-5, -6, 22, 18, pink[0]);
      blob(-11, -14, 6, 4, light);                                           // shine on the vinyl
      for (const ex of [-9, 9]) { blob(ex, 8, 6, 6, "#f4efe6"); blob(ex + 1, 9, 3, 4, "#1a1416"); }   // eyes
      for (const [ax, ay] of [[-14, 20], [-4, 22], [6, 22], [15, 19]]) for (let k = 0; k < 3; k++) blob(ax + k * 2, ay + k * 4, 2, 1, light);   // suckers
    }
  }

  const pieceSprites = new Map();
  const pieceArt = {
    whale:[270, 175, 135, 112, () => {
      const skin = ["#59616b", "#3e454e", "#2d3239"], head = ["#626a74", "#454c55", "#32373e"], bone = "#d8cfb8";
      bloodPool(-.1, .95, 1.3, .45, 3); bloodPool(-1.4, 1.05, .5, .25, 5);
      for (const [bx, by] of [[-2.2, -1.25], [2.3, -1.1], [-2.9, .9]]) {        // pines it snapped on the way down
        box(bx, by, 0, .16, .16, 9, ["#6b5640", "#4b3c2d", "#372b20"]);
        line(p(bx + .08, by + .08, 9), p(bx + .55, by + .35, 2), "#5c4a37", 3);
        dot(...p(bx + .5, by + .4, 1), 6, 2, "#3f5a45");
      }
      poly([p(-2.55, -.08, 1), p(-3.25, -.95, 1), p(-3.05, -.05, 1), p(-3.25, .85, 1), p(-2.55, .1, 1)], skin[2]);   // tail flukes, flat on the ground
      line(p(-3.25, -.95, 1), p(-3.05, -.05, 2), skin[1]); line(p(-3.05, -.05, 2), p(-3.25, .85, 1), skin[1]);
      for (let i = 0; i < 21; i++) {
        const x = -2.68 + i * .25, t = i / 20, big = t > .58, nose = i >= 19 ? (i - 18) * .12 : 0;
        const shape = big ? 1 : Math.sin(t / .58 * Math.PI / 2);
        const d = (.3 + .95 * shape) * (1 - nose), h = (big ? 26 : 4 + 20 * shape) * (1 - nose * .6), c = big ? head : skin;
        // a rounded cross-section: wide belly, narrower flank, narrow back
        box(x, -d / 2, 0, .27, d, h * .5, c);
        box(x, -d * .42, h * .5, .27, d * .84, h * .32, c);
        box(x, -d * .25, h * .82, .27, d * .5, h * .18, c);
        if (i === 8 || i === 10) box(x + .05, -.08, h, .14, .16, 3, skin);   // the knuckles along the back
        if (i % 3 === 1) line(p(x, d * .42, h * .7), p(x + .2, d * .42, h * .62), "#2f353d");   // wrinkles
      }
      for (const z of [9, 15, 20]) line(p(1.7, .64, z), p(2.3, .58, z), "#363c44");
      line(p(1.2, .64, 3), p(2.45, .52, 3), "#1c1f23", 2);                     // the long lower jaw
      for (let k = 0; k < 6; k++) dot(...p(1.35 + k * .2, .64, 5), 1, 2, bone);
      dot(...p(1.4, .64, 11), 2, 2, "#0f1113");                                 // eye
      // the wound the infected are eating from: torn flesh and ribs on the near side
      poly([p(-.75, .64, 2), p(-.65, .58, 15), p(.35, .58, 16), p(.5, .64, 3)], BLOOD[0]);
      poly([p(-.55, .65, 5), p(-.45, .6, 12), p(.2, .6, 13), p(.3, .65, 5)], BLOOD[1]);
      for (const rx of [-.42, -.22, -.02, .18]) line(p(rx, .66, 5), p(rx + .04, .62, 13), bone, 2);
      dot(...p(-.2, .7, 2), 5, 2, BLOOD[2]); dot(...p(.62, .7, 1), 4, 2, BLOOD[2]);
    }],
    petunias:[60, 46, 30, 34, () => {
      shadow(0, 0, 12, 4, "#0d120f60");
      box(-.12, -.08, 0, .2, .18, 5, ["#b46a48", "#8d4f36", "#6a3a28"]);
      for (const [dx, dy, c] of [[.16, .1, "#9a573b"], [-.2, .15, "#8d4f36"], [.08, -.2, "#b46a48"]]) dot(...p(dx, dy, 1), 3, 2, c);
      dot(...p(-.02, .05, 5), 6, 2, "#3b2c22");
      for (const [dx, dy, z, c] of [[-.05, 0, 9, "#c65a9c"], [.05, .05, 11, "#e08cc4"], [-.1, .1, 7, "#a84a86"], [.12, -.05, 8, "#d06aac"]]) {
        line(p(dx, dy, 5), p(dx, dy, z - 1), "#4f7a43"); dot(...p(dx, dy, z), 3, 3, c); dot(...p(dx, dy, z - 1), 1, 1, "#f2d36b");
      }
    }],
    gameshed:[150, 120, 75, 86, () => {
      const plank = ["#8b7155", "#6a5541", "#4d3d2f"];
      box(-1, -.45, 0, 2, .1, 34, plank);                                     // back wall
      box(-1, -.45, 0, .1, .8, 34, plank);                                    // side wall
      for (const z of [8, 16, 24]) line(p(-.9, -.35, z), p(1, -.35, z), "#5d4a38");
      poly([p(-1.1, -.55, 40), p(1.1, -.55, 40), p(1.1, .45, 33), p(-1.1, .45, 33)], "#55493e");   // roof
      line(p(-1.1, .45, 33), p(1.1, .45, 33), "#2f2821", 2);
      box(-.2, -.3, 0, .5, .35, 9, ["#947859", "#735943", "#514035"]);        // crate
      box(-.12, -.25, 9, .34, .22, 11, ["#3a3d42", "#2a2c30", "#1f2124"]);    // the telly
      poly([p(-.1, -.025, 11), p(.2, -.025, 11), p(.2, -.025, 19), p(-.1, -.025, 19)], "#7fb8e8");
      dot(...p(.05, -.02, 16), 3, 1, "#c8e6ff");
      box(.36, -.25, 0, .22, .16, 5, ["#2c2f2c", "#202320", "#161816"]);      // car battery
      dot(...p(.2, -.1, 9), 2, 2, "#d8d1c0");                                 // the cup of tea
      box(.28, .48, 0, .08, .08, 13, ["#7a6a55", "#5a4d3e", "#41372c"]);      // the post
      line(p(.32, .52, 9), p(.05, .7, 5), "#9aa09a");
      line(p(.05, .7, 5), p(0, .68, 10), "#9aa09a");
    }],
    graves:[110, 78, 55, 56, () => {
      const stone = ["#959790", "#6f726c", "#535651"];
      for (const [gx, tall, cross] of [[-.75, 14, false], [-.1, 17, true], [.55, 12, false]]) {
        box(gx - .05, .02, 0, .36, .5, 2, ["#5c5040", "#463c30", "#352d24"]);
        if (cross) {
          box(gx + .08, -.06, 0, .08, .08, tall + 4, stone);
          box(gx - .02, -.06, tall - 3, .28, .08, 4, stone);
        } else {
          box(gx, -.08, 0, .26, .1, tall, stone);
          dot(...p(gx + .13, .02, tall - 4), 4, 1, "#4a4d49");
        }
      }
      dot(...p(.3, .35, 1), 4, 2, "#a33b4a"); dot(...p(.32, .37, 2), 2, 1, "#d46a7a");   // flowers someone left
    }],
    // The Malt house rifle (Data.setPieces.pub): on two brass hooks over a wooden board on the back wall; hooks alone once taken.
    riflemount:[80, 70, 40, 52, () => pubRifle(true)],
    riflehooks:[80, 70, 40, 52, () => pubRifle(false)],
    pubsign:[90, 110, 30, 86, () => {
      shadow(0, 0, 10, 4, "#0d120f70");
      const post = ["#5b4632", "#433426", "#30251b"];
      box(-.06, -.06, 0, .12, .12, 62, post);                                    // the post
      box(-.06, -.05, 60, .78, .08, 4, post);                                    // the arm
      line(p(.14, 0, 60), p(.14, 0, 54), "#2a2a26"); line(p(.62, 0, 60), p(.62, 0, 54), "#2a2a26");
      box(.06, -.03, 26, .64, .05, 28, ["#3c4a3b", "#2e3a2e", "#202a21"]);       // the board, green with a gold frame
      for (const z of [27, 52]) line(p(.08, .03, z), p(.7, .03, z), "#b49452", 2);
      line(p(.08, .03, 27), p(.08, .03, 52), "#b49452", 2); line(p(.7, .03, 27), p(.7, .03, 52), "#b49452", 2);
      box(.3, .03, 32, .14, .01, 12, ["#e3c27a", "#d2a85a", "#a0803f"]);        // the pint
      dot(...p(.31, .03, 46), 8, 2, "#f1ead6");                                 // its head
      line(p(.55, .03, 31), p(.6, .03, 47), "#d3b25e", 2);                     // a barley ear
      for (const z of [37, 41, 45]) dot(...p(.58, .03, z), 2, 1, "#e9cf7a");
      dot(...p(.03, .08, 18), 4, 6, "#d9d2bd");                                 // the chalked note on the post
    }],
    kegs:[70, 54, 35, 38, () => {
      shadow(0, 0, 20, 7, "#0d120f70");
      const steel = ["#9aa3a0", "#737c79", "#545c5a"];
      for (const [kx, ky, kz] of [[-.32, -.12, 0], [.08, -.18, 0], [-.12, .1, 0], [-.1, -.15, 14]]) {
        box(kx, ky, kz, .26, .26, 13, steel);
        line(p(kx, ky + .26, kz + 4), p(kx + .26, ky + .26, kz + 4), "#454c4a");
        line(p(kx, ky + .26, kz + 9), p(kx + .26, ky + .26, kz + 9), "#454c4a");
        dot(...p(kx + .13, ky + .13, kz + 13), 2, 1, "#2f3433");
      }
    }],
    oldsedan:[150, 96, 75, 62, () => {
      const paint = ["#6f8782", "#516763", "#3c4d4a"], glass = ["#4d5f68", "#3b4a52", "#2c383f"], tyre = ["#262624", "#1b1b1a", "#121211"];
      shadow(0, 0, 50, 15, "#0d120f80");
      for (const [wx, wy] of [[-.68, -.42], [.5, -.42], [-.68, .34], [.5, .34]]) box(wx, wy, 0, .2, .08, 7, tyre);
      box(-.98, -.4, 3, 1.96, .8, 9, paint);
      box(-.98, -.4, 3, .1, .8, 6, ["#c7c3ae", "#a19e8c", "#7f7c6e"]);        // chrome bumper
      box(.88, -.4, 3, .1, .8, 6, ["#c7c3ae", "#a19e8c", "#7f7c6e"]);
      box(-.45, -.34, 12, .95, .68, 9, glass);
      box(-.42, -.31, 20, .89, .62, 2, paint);
      dot(...p(.98, -.25, 9), 3, 2, "#e8dca0"); dot(...p(.98, .25, 9), 3, 2, "#e8dca0");
      line(p(-.3, .41, 11), p(.4, .41, 11), "#4a4d44");
      dot(...p(.1, .35, 15), 3, 2, "#e9e3cc");                                // the note on the dash
    }],
    octopus:[180, 160, 90, 118, () => paintShelter(false)],
    "octopus-flat":[180, 160, 90, 118, () => paintShelter(true)],
    vhsvan:[180, 124, 90, 88, () => {
      const body = ["#d9d3c1", "#b3ad9c", "#8c8779"], tyre = ["#262624", "#1b1b1a", "#121211"];
      shadow(0, 0, 52, 15, "#0d120f80");
      for (const [wx, wy] of [[-.75, -.4], [.55, -.4], [-.75, .32], [.55, .32]]) box(wx, wy, 0, .2, .08, 7, tyre);
      box(-1.0, -.4, 3, 2.0, .8, 22, body);
      box(.55, -.4, 3, .45, .8, 14, body);                                     // the cab, lower
      box(.62, -.36, 17, .3, .72, 7, ["#4d5f68", "#3b4a52", "#2c383f"]);       // windscreen
      for (const [z, c] of [[11, "#c0477e"], [14, "#3fa6b8"]]) line(p(-.95, .41, z), p(.5, .41, z), c, 2);   // 80s stripes
      for (let k = 0; k < 5; k++) dot(...p(-.75 + k * .14, .41, 19), 3, 2, "#2c2a35");   // VIDEO in block letters
      box(-.35, .4, 6, .34, .02, 5, ["#3a3d42", "#2a2c30", "#1f2124"]);        // the return slot
      dot(...p(-.18, .43, 9), 3, 1, "#e0473c");
      for (let k = 0; k < 4; k++) box(-.9 + k * .16, .41, 4, .1, .01, 3, [["#7a3b3b", "#3b5a7a", "#6a6a3b", "#4a3b6a"][k], "#222", "#222"]);   // tapes in the hatch
    }],
    rentlocker:[64, 70, 32, 54, () => {
      shadow(0, 0, 12, 4, "#0d120f70");
      box(-.18, -.14, 0, .36, .28, 24, ["#8d948f", "#6a716d", "#4f5552"]);
      line(p(-.14, .15, 3), p(-.14, .15, 22), "#3d4240"); dot(...p(.1, .15, 13), 2, 2, "#c9b37a");
    }],
    "rentlocker-open":[64, 70, 32, 54, () => {
      shadow(0, 0, 12, 4, "#0d120f70");
      box(-.18, -.14, 0, .36, .28, 24, ["#8d948f", "#6a716d", "#4f5552"]);
      poly([p(-.15, .15, 2), p(.15, .15, 2), p(.15, .15, 22), p(-.15, .15, 22)], "#1d2120");
      poly([p(.16, .15, 2), p(.4, .38, 2), p(.4, .38, 22), p(.16, .15, 22)], "#7c837f");   // the door swung open
    }],
    forecast:[76, 112, 38, 94, () => {
      shadow(0, 0, 12, 4, "#0d120f70");
      box(-.04, -.04, 0, .08, .08, 44, ["#9aa09a", "#727872", "#565b56"]);     // mast
      box(-.16, -.1, 14, .32, .2, 14, ["#cfcbbd", "#a9a597", "#848173"]);     // instrument box
      poly([p(-.12, .105, 17), p(.12, .105, 17), p(.12, .105, 22), p(-.12, .105, 22)], "#23272a");   // split-flap board
      for (let k = 0; k < 5; k++) dot(...p(-.1 + k * .045, .11, 21), 1, 2, "#e6dfc6");
      line(p(.17, 0, 20), p(.3, .05, 18), "#6b5a44", 2); dot(...p(.3, .05, 18), 2, 2, "#8a7356");   // crank
      for (const a of [0, 2.1, 4.2]) line(p(0, 0, 46), p(Math.cos(a) * .12, Math.sin(a) * .12, 46), "#8f958f");   // anemometer
      for (const a of [0, 2.1, 4.2]) dot(...p(Math.cos(a) * .12, Math.sin(a) * .12, 46), 2, 2, "#d0ccbd");
    }],
  };

  // Dressing (see `dressing` below): small props that give each kind of place its own look. [w, h, origin x, origin y, painter].
  const small = paint => [64, 64, 32, 48, paint];
  const can = (x, y, r, h, c, z = 0) => box(x - r, y - r, z, r * 2, r * 2, h, c);
  const green = ["#4f6b4a", "#3a5237", "#2a3c28"], terracotta = ["#b46a48", "#8d4f36", "#6a3a28"], orange = ["#e07a32", "#b85e22", "#8a4518"];
  const crate = ["#a2845c", "#7c6344", "#5a4732"], tyre = ["#2e302e", "#202220", "#161716"], card = ["#b49a6a", "#8f7a52", "#6b5b3e"];
  Object.assign(pieceArt, {
    "d-bin":small(() => { shadow(0, 0, 9, 4, "#0d120f70"); box(-.16, -.16, 0, .32, .32, 17, green); box(-.18, -.18, 17, .36, .36, 2, ["#5f7d58", "#46603f", "#33472f"]);
      dot(...p(.1, .17, 2), 2, 2, "#141614"); dot(...p(-.12, .17, 2), 2, 2, "#141614"); }),
    "d-pots":small(() => { shadow(0, 0, 12, 4, "#0d120f60");
      for (const [x, y, h, c] of [[-.22, -.05, 6, "#4f7a43"], [.05, -.15, 8, "#6a8f4c"], [.08, .12, 5, "#a84a86"]]) {
        can(x, y, .09, h, terracotta); dot(...p(x, y, h + 1), 5, 3, c); dot(...p(x + .02, y, h + 3), 2, 2, c === "#a84a86" ? "#e08cc4" : "#8fbf6a"); } }),
    "d-gnome":small(() => { shadow(0, 0, 5, 2, "#0d120f70"); can(0, 0, .06, 6, ["#4a6aa0", "#38527c", "#283c5c"]);
      dot(...p(0, 0, 9), 3, 3, "#e8d0b0"); dot(...p(0, .02, 8), 3, 3, "#eeeae0"); poly([p(-.07, 0, 10), p(.07, 0, 10), p(0, 0, 17)], "#c03a2e"); }),
    "d-bike":small(() => { shadow(0, 0, 14, 3, "#0d120f50");
      for (const x of [-.3, .3]) { ctx.strokeStyle = "#1c1e1c"; ctx.lineWidth = 2; ctx.beginPath(); const [cx, cy] = p(x, .05, 7); ctx.ellipse(cx, cy, 6, 7, 0, 0, 6.3); ctx.stroke(); }
      line(p(-.3, .05, 7), p(0, .05, 7), "#a83a32", 2); line(p(0, .05, 7), p(.3, .05, 7), "#a83a32", 2); line(p(-.12, .05, 14), p(.18, .05, 14), "#a83a32", 2);
      line(p(0, .05, 7), p(-.12, .05, 14), "#a83a32", 2); line(p(.3, .05, 7), p(.2, .05, 17), "#888"); dot(...p(-.14, .05, 16), 4, 2, "#222"); ctx.lineWidth = 1; }),
    "d-mailbox":small(() => { shadow(0, 0, 5, 2, "#0d120f70"); box(-.03, -.03, 0, .06, .06, 14, wood); box(-.1, -.07, 14, .2, .14, 7, ["#c0392e", "#952a22", "#6e1e18"]);
      dot(...p(-.02, .08, 18), 4, 1, "#2a1a14"); }),
    "d-wheelchair":small(() => { shadow(0, 0, 10, 4, "#0d120f70"); box(-.15, -.12, 7, .3, .24, 2, ["#3a4a5a", "#2c3a48", "#1e2934"]);
      box(-.15, -.14, 9, .04, .28, 9, ["#3a4a5a", "#2c3a48", "#1e2934"]);
      for (const y of [-.16, .16]) { ctx.strokeStyle = "#9aa3a8"; ctx.beginPath(); const [cx, cy] = p(-.02, y, 6); ctx.ellipse(cx, cy, 5, 6, 0, 0, 6.3); ctx.stroke(); } }),
    "d-medbin":small(() => { shadow(0, 0, 7, 3, "#0d120f70"); box(-.12, -.12, 0, .24, .24, 11, ["#e2c33a", "#b89c28", "#8a741c"]); box(-.13, -.13, 11, .26, .26, 2, ["#c0392e", "#952a22", "#6e1e18"]);
      dot(...p(0, .12, 6), 3, 3, "#2a2a2a"); }),
    "d-tyres":small(() => { shadow(0, 0, 10, 4, "#0d120f80"); for (let i = 0; i < 3; i++) { can(0, 0, .17, 4, tyre, i * 4.5); dot(...p(0, 0, i * 4.5 + 4), 5, 2, "#0c0c0c"); } }),
    "d-pallet":small(() => { shadow(0, 0, 14, 5, "#0d120f60"); for (const x of [-.28, -.08, .12]) box(x, -.25, 0, .14, .5, 3, crate);
      for (const y of [-.25, -.05, .15]) box(-.3, y, 3, .58, .1, 2, ["#b3966a", "#8c7350", "#6a563c"]); }),
    "d-drum":small(() => { shadow(0, 0, 7, 3, "#0d120f80"); can(0, 0, .13, 17, ["#4c6a86", "#3a5268", "#2a3c4c"]);
      for (const z of [5, 11]) line(p(-.13, .13, z), p(.13, .13, z), "#7a5a3a"); dot(...p(.05, .13, 13), 3, 2, "#8a5a32"); }),
    "d-gasbottles":small(() => { shadow(0, 0, 8, 3, "#0d120f70"); for (const [x, c] of [[-.1, ["#c8c4b8", "#a09c90", "#7a776e"]], [.12, ["#2f6a3a", "#24522c", "#1a3c20"]]]) {
      can(x, 0, .07, 18, c); can(x, 0, .03, 3, ["#a0a0a0", "#7a7a7a", "#555"], 18); } }),
    "d-trolley":small(() => { shadow(0, 0, 11, 4, "#0d120f60"); const m = "#a8b0ae";
      for (const [x, y] of [[-.2, -.12], [.2, -.12], [-.2, .12], [.2, .12]]) dot(...p(x, y, 1), 2, 2, "#1a1a1a");
      for (const z of [4, 9, 14]) { line(p(-.22, .14, z), p(.22, .14, z), m); line(p(.22, .14, z), p(.22, -.14, z), m); }
      line(p(-.22, .14, 4), p(-.22, .14, 16), m); line(p(.22, .14, 4), p(.22, .14, 14), m); line(p(-.24, -.16, 16), p(-.24, .16, 16), "#c03a2e", 2); }),
    "d-produce":small(() => { shadow(0, 0, 12, 4, "#0d120f60"); box(-.25, -.12, 0, .26, .24, 7, crate); box(.04, -.12, 0, .26, .24, 7, crate);
      for (const [x, c] of [[-.12, "#b8352c"], [-.18, "#c94a2c"], [-.06, "#a52a24"], [.12, "#6f9a3c"], [.2, "#86b048"]]) dot(...p(x, 0, 8), 3, 3, c); }),
    "d-aboard":small(() => { shadow(0, 0, 7, 3, "#0d120f60"); poly([p(-.1, .1, 0), p(.12, -.12, 0), p(0, 0, 20)], "#5a4632");
      poly([p(-.08, .08, 2), p(.1, -.1, 2), p(.06, -.06, 17), p(-.04, .04, 17)], "#26302a");
      for (const z of [6, 10, 14]) line(p(-.04, .04, z), p(.06, -.06, z), "#d8d2c0"); }),
    "d-cones":small(() => { for (const [x, y] of [[-.15, .05], [.15, -.08]]) { shadow(x, y, 5, 2, "#0d120f70"); box(x - .08, y - .08, 0, .16, .16, 2, orange);
      poly([p(x - .06, y + .06, 2), p(x + .06, y - .06, 2), p(x, y, 14)], "#e07a32"); line(p(x - .03, y + .03, 7), p(x + .03, y - .03, 7), "#f2efe6", 2); } }),
    "d-barrier":small(() => { shadow(0, 0, 14, 3, "#0d120f60"); for (const x of [-.3, .3]) box(x - .03, -.03, 0, .06, .06, 12, ["#cfcfc6", "#a4a49c", "#7a7a74"]);
      for (let i = 0; i < 6; i++) line(p(-.33 + i * .11, 0, 12), p(-.22 + i * .11, 0, 12), i % 2 ? "#f0ece0" : "#c0392e", 3); }),
    "d-oilcans":small(() => { shadow(0, 0, 8, 3, "#0d120f60"); for (const [x, y, c] of [[-.12, 0, "#c0392e"], [.05, -.1, "#2e5a8a"], [.1, .1, "#c0392e"]]) {
      box(x - .05, y - .04, 0, .1, .08, 8, [c, c, "#222"]); dot(...p(x, y, 9), 2, 1, "#ddd"); } }),
    "d-haybale":small(() => { shadow(0, 0, 13, 5, "#0d120f70"); box(-.28, -.18, 0, .56, .36, 11, ["#d2b85e", "#b0983e", "#8a7630"]);
      for (const x of [-.1, .1]) line(p(x, .18, 0), p(x, .18, 11), "#7a5a2a"); dot(...p(-.2, .18, 6), 2, 1, "#e8d27a"); }),
    "d-churns":small(() => { shadow(0, 0, 9, 3, "#0d120f70"); for (const x of [-.12, .12]) { can(x, 0, .08, 12, ["#b8c0be", "#8e9694", "#6a7270"]); can(x, 0, .05, 4, ["#b8c0be", "#8e9694", "#6a7270"], 12); } }),
    "d-wheelbarrow":small(() => { shadow(0, 0, 12, 4, "#0d120f60"); box(-.16, -.15, 5, .32, .3, 6, ["#5e7a6a", "#44594d", "#334338"]);
      dot(...p(.26, 0, 4), 4, 5, "#1c1c1c"); line(p(-.16, -.1, 7), p(-.38, -.12, 6), "#6a5038", 2); line(p(-.16, .1, 7), p(-.38, .12, 6), "#6a5038", 2); dot(...p(.0, 0, 11), 6, 2, "#5a4a32"); }),
    "d-logpile":small(() => { shadow(0, 0, 14, 5, "#0d120f70");
      for (const [y, z] of [[-.15, 0], [0, 0], [.15, 0], [-.07, 6], [.08, 6], [0, 12]]) { box(-.3, y - .06, z, .55, .12, 6, ["#7a5a3a", "#5a4228", "#40301e"]); dot(...p(.25, y, z + 3), 4, 4, "#c8a878"); } }),
    "d-stump":small(() => { shadow(0, 0, 8, 3, "#0d120f70"); can(0, 0, .14, 7, ["#c8a878", "#6a5038", "#4a3826"]);
      line(p(0, 0, 7), p(.1, .05, 17), "#8a6a48", 2); box(.06, .02, 14, .1, .03, 5, ["#9aa3a0", "#737c79", "#545c5a"]); }),
    "d-lobsterpots":small(() => { shadow(0, 0, 12, 4, "#0d120f60"); for (const [x, z] of [[-.15, 0], [.15, 0], [0, 8]]) {
      box(x - .13, -.13, z, .26, .26, 8, ["#6a7a5e", "#4c5a44", "#36402f"]); line(p(x - .13, .13, z + 4), p(x + .13, .13, z + 4), "#a89870"); } }),
    "d-buoys":small(() => { shadow(0, 0, 9, 3, "#0d120f60"); for (const [x, y, c] of [[-.12, .04, "#e0562e"], [.1, -.08, "#e8c23a"], [.12, .12, "#e0562e"]]) {
      const [sx, sy] = p(x, y, 4); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(sx, sy, 4, 0, 6.3); ctx.fill(); dot(sx - 2, sy - 3, 2, 1, "#fff6"); } }),
    "d-rope":small(() => { shadow(0, 0, 9, 4, "#0d120f50"); for (let r = 8; r > 2; r -= 2) { ctx.strokeStyle = r % 4 ? "#b09a6a" : "#8a7650"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, -2, r, r / 2, 0, 0, 6.3); ctx.stroke(); } ctx.lineWidth = 1; }),
    "d-plant":small(() => { shadow(0, 0, 6, 3, "#0d120f70"); can(0, 0, .09, 7, terracotta);
      for (const [dx, z, w] of [[-4, 12, 4], [2, 15, 4], [-1, 19, 3], [-5, 17, 3], [3, 10, 3]]) dot(...p(0, 0, z), w + 2, 3, "#4f7a43"), dot(p(0, 0, z)[0] + dx, p(0, 0, z)[1], w, 2, "#6a9a52"); }),
    "d-boxes":small(() => { shadow(0, 0, 11, 4, "#0d120f70"); box(-.22, -.18, 0, .3, .3, 9, card); box(.06, -.12, 0, .22, .22, 7, card); box(-.16, -.14, 9, .22, .22, 7, card);
      line(p(-.22, .12, 9), p(.08, .12, 9), "#c8b080"); line(p(-.05, -.03, 16), p(-.05, .08, 16), "#d8c8a0"); }),
    "d-laundry":small(() => { shadow(0, 0, 8, 3, "#0d120f60"); box(-.14, -.1, 0, .28, .2, 7, ["#c8c0a8", "#a09880", "#7a7460"]);
      for (const [x, c] of [[-.08, "#6a8ab0"], [0, "#c06a6a"], [.08, "#e8e4d8"]]) dot(...p(x, 0, 8), 4, 2, c); }),
    "d-lamp":small(() => { shadow(0, 0, 5, 2, "#0d120f70"); can(0, 0, .07, 2, rubber); line(p(0, 0, 2), p(0, 0, 26), "#3a3a36", 2);
      poly([p(-.09, 0, 24), p(.09, 0, 24), p(.06, 0, 31), p(-.06, 0, 31)], "#d8c8a0"); }),
    "d-toolbox":small(() => { shadow(0, 0, 8, 3, "#0d120f70"); box(-.16, -.09, 0, .32, .18, 7, ["#c0392e", "#952a22", "#6e1e18"]); line(p(-.06, 0, 9), p(.06, 0, 9), "#333", 2); }),
    "d-drip":small(() => { shadow(0, 0, 6, 2, "#0d120f70"); line(p(0, 0, 0), p(0, 0, 30), "#a0a8aa", 2); line(p(-.08, 0, 28), p(.08, 0, 28), "#a0a8aa");
      box(.02, -.02, 20, .07, .04, 7, ["#d8e8ec", "#b0c4c8", "#8aa0a4"]); for (const [x, y] of [[-.1, -.1], [.1, .1], [-.1, .1]]) dot(...p(x, y, 0), 2, 1, "#555"); }),
    "d-jukebox":small(() => { shadow(0, 0, 8, 3, "#0d120f70"); box(-.15, -.12, 0, .3, .24, 22, ["#8a4a2a", "#6a3a20", "#4a2816"]);
      poly([p(-.12, .12, 12), p(.12, .12, 12), p(.12, .12, 20), p(-.12, .12, 20)], "#e8b048"); for (const x of [-.06, 0, .06]) line(p(x, .12, 3), p(x, .12, 10), "#c8783a"); }),
    "d-stools":small(() => { for (const [x, y] of [[-.15, 0], [.15, -.05]]) { shadow(x, y, 4, 2, "#0d120f70"); line(p(x, y, 0), p(x, y, 13), "#3a3a36", 2); can(x, y, .07, 2, ["#8a3a2a", "#6a2a1e", "#4a1e16"], 13); } })
  });

  // Wreckage (see `wreckage` below): the street mess of an apocalypse. Burnt-out car hulks, rubbish, papers, glass, scorch marks.
  const shell = ["#5e5249", "#3a322d", "#2a2420"], rust = ["#8a4a26", "#6a3a22", "#4e2a18"];
  function burntCar(alongX) {
    const b = (x, y, z, w, d, h, c) => alongX ? box(x, y, z, w, d, h, c) : box(y, x, z, d, w, h, c);
    const at = (u, v, z) => alongX ? p(u, v, z) : p(v, u, z);
    poly([at(-1.05, -.62, 0), at(1.05, -.62, 0), at(1.05, .62, 0), at(-1.05, .62, 0)], "#0b0908a0");    // scorched tarmac
    for (const u of [-.55, .5]) for (const v of [-.46, .46]) dot(...at(u, v, 2), 4, 3, "#151315");    // bare rims
    b(-.82, -.44, 2, 1.64, .88, 10, shell);
    b(-.45, -.38, 12, .86, .76, 9, [shell[0], "#0e0c0b", "#120f0d"]);                                // burnt-out cabin, no glass
    for (const [u, v] of [[-.45, .38], [.41, .38], [.41, -.38], [-.05, .38]]) line(at(u, v, 12), at(u, v, 21), "#5c5049");   // pillars
    b(-.43, -.36, 21, .82, .72, 1, ["#3e3530", "#2a2420", "#201b18"]);                               // roof
    b(.46, -.3, 12, .3, .6, .5, rust); b(-.8, -.25, 12, .22, .5, .5, rust);                          // paint burnt off bonnet and boot
    for (const [u, v, z] of [[-.6, .44, 7], [.2, .44, 5], [.7, .44, 9], [-.2, .44, 9]]) dot(...at(u, v, z), 3, 2, rust[1]);
    for (const [u, v] of [[-.2, .58], [.3, .64], [.05, -.6], [.72, .56], [-.7, -.55]]) dot(...at(u, v, 0), 2, 1, "#a8c4cc");  // glass on the road
  }
  function fencePiece(alongX, broken) {
    const at = (u, v, z) => alongX ? p(u, v, z) : p(v, u, z), wood = "#7a5a3a", dark = "#4e3824";
    for (const u of [-.45, .45]) { line(at(u, 0, 0), at(u, 0, 17), dark, 4); line(at(u, 0, 0), at(u, 0, 17), wood, 2); }
    line(at(-.45, 0, 6), at(.45, 0, 6), wood, 3);
    if (broken) { line(at(-.45, 0, 13), at(.05, 0, 13), wood, 3); line(at(.12, 0, 12), at(.45, .12, 1), dark, 3); }
    else line(at(-.45, 0, 13), at(.45, 0, 13), wood, 3);
  }
  // Preview C: pale wood, a dark outline and wider posts, so the fence reads against grass by day and night. Always whole:
  // a solid piece never looks like a gap (real gaps are empty tiles).
  function fencePieceC(alongX) {
    const at = (u, v, z) => alongX ? p(u, v, z) : p(v, u, z), wood = "#d8b98a", dark = "#1d140c";
    for (const u of [-.45, .45]) { line(at(u, 0, 0), at(u, 0, 18), dark, 6); line(at(u, 0, 0), at(u, 0, 18), wood, 3); }
    for (const z of [6, 13]) { line(at(-.45, 0, z), at(.45, 0, z), dark, 5); line(at(-.45, 0, z), at(.45, 0, z), wood, 3); }
  }
  function tractor() {
    const red = ["#b0402a", "#8a301e", "#6a2416"], tyreDark = "#1a1918", wheel = (u, v, r) => {
      const [x, y] = p(u, v, r); ctx.fillStyle = tyreDark; ctx.beginPath(); ctx.ellipse(x, y, r * .9, r, 0, 0, 6.3); ctx.fill();
      ctx.fillStyle = "#c8a040"; ctx.beginPath(); ctx.ellipse(x, y, r * .35, r * .4, 0, 0, 6.3); ctx.fill(); };
    shadow(0, 0, 60, 26, "#0d120f70");
    wheel(-.5, -.72, 17); wheel(.62, -.55, 10);                                         // far wheels
    box(-.15, -.32, 8, 1.05, .64, 12, red);                                            // engine
    box(-.15, -.32, 20, .55, .64, 2, ["#5a5a56", "#3e3e3a", "#2e2e2a"]);              // grille top
    box(-.85, -.45, 10, .72, .9, 8, red);                                              // rear body
    box(-.7, -.2, 18, .3, .4, 8, ["#2e2e2a", "#1e1e1c", "#141412"]);                   // seat
    for (const [u, v] of [[-.82, -.4], [-.82, .4], [-.25, -.4], [-.25, .4]]) line(p(u, v, 18), p(u, v, 44), "#3a3a36", 2);   // roll frame
    box(-.84, -.42, 44, .62, .84, 2, ["#8a301e", "#6a2416", "#4a1a10"]);              // canopy
    line(p(.6, -.2, 20), p(.6, -.2, 36), "#2a2826", 3);                               // exhaust
    wheel(-.5, .72, 17); wheel(.62, .55, 10);                                          // near wheels
    dot(...p(.2, .33, 12), 6, 3, rust[0]); dot(...p(-.4, .46, 14), 4, 2, rust[1]);     // rust patches
    poly([p(.95, .1, 0), p(1.2, .3, 0), p(1.0, .45, 0)], "#1a120ca0");                // oil stain
  }
  function parkedCar() {
    const paint = ["#4a6a8a", "#36506a", "#283c50"];
    poly([p(-1, -.55, 0), p(1, -.55, 0), p(1, .55, 0), p(-1, .55, 0)], "#0b090860");
    for (const u of [-.55, .5]) for (const v of [-.46, .46]) dot(...p(u, v, 2), 5, 4, "#151315");
    box(-.9, -.44, 3, 1.8, .88, 10, paint);
    box(-.45, -.38, 13, .9, .76, 8, ["#a8c4cc", "#6a8a98", "#58707c"]);              // glass
    box(-.43, -.36, 21, .86, .72, 1, paint);                                          // roof
    dot(...p(.9, -.3, 8), 3, 2, "#f0e8c8"); dot(...p(.9, .3, 8), 3, 2, "#f0e8c8");    // headlights
    dot(...p(-.2, .44, 6), 4, 1, "#1e2a36");                                           // door line
  }
  Object.assign(pieceArt, {
    "w-wreck-x":[160, 96, 80, 62, () => burntCar(true)],
    "w-wreck-y":[160, 96, 80, 62, () => burntCar(false)],
    // Arcade farm obstacles (see `arenaProps`).
    "a-hay":[72, 64, 36, 42, () => { shadow(0, .1, 26, 11, "#0d120f70"); box(-.45, -.45, 0, .9, .9, 20, ["#ecd05a", "#c9a834", "#a68826"]);
      for (const v of [-.18, .18]) { line(p(-.45, v, 20), p(.45, v, 20), "#7a5a22", 2); line(p(.45, v, 20), p(.45, v, 0), "#6a4c1c", 2); }
      for (const u of [-.3, .1, .3]) dot(...p(u, .45, 12), 2, 1, "#f6e48a"); }],
    "a-fence-x":[72, 56, 36, 40, () => fencePiece(true, false)],
    "a-fence-y":[72, 56, 36, 40, () => fencePiece(false, false)],
    "a-fence-x-broken":[72, 56, 36, 40, () => fencePiece(true, true)],
    "a-fence-y-broken":[72, 56, 36, 40, () => fencePiece(false, true)],
    "a-fence-x-c":[72, 56, 36, 40, () => fencePieceC(true)],
    "a-fence-y-c":[72, 56, 36, 40, () => fencePieceC(false)],
    "a-tractor":[176, 140, 88, 92, tractor],
    "a-car":[160, 96, 80, 62, parkedCar],
    "w-bags":small(() => { shadow(0, 0, 12, 4, "#0d120f70");
      for (const [x, y, r, c] of [[-.12, .04, 6, "#1d1f22"], [.1, -.06, 7, "#24262a"], [.02, .14, 5, "#2f4a32"], [-.02, -.12, 5, "#1d1f22"]]) {
        const [sx, sy] = p(x, y, 4); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(sx, sy, r, r * .8, 0, 0, 6.3); ctx.fill();
        dot(sx - 2, sy - r * .6, 3, 1, "#4a4e55"); dot(sx - 1, sy - r * .8 - 2, 2, 2, c); }
      dot(...p(.24, .12, 0), 3, 2, "#c8c0a8"); dot(...p(-.25, .2, 0), 2, 2, "#8a3a2a"); }),
    "w-bin-over":small(() => { shadow(0, 0, 12, 4, "#0d120f60"); box(-.3, -.1, 0, .4, .22, 9, green);
      dot(...p(.12, 0, 4), 5, 4, "#141614");
      for (const [x, y, c] of [[.22, .05, "#c8c0a8"], [.3, -.08, "#6a5a3a"], [.34, .14, "#1d1f22"], [.18, .2, "#a84a32"], [.4, .02, "#d8d2c0"]]) dot(...p(x, y, 0), 3, 2, c); }),
    "w-papers":small(() => { for (const [x, y, c] of [[-.25, .05, "#d8d2c0"], [-.05, -.15, "#c8c0a8"], [.15, .1, "#e0dccf"], [.3, -.05, "#bfb8a4"], [.02, .22, "#d0c8b0"]]) {
      poly([p(x - .07, y, 0), p(x, y - .05, 0), p(x + .07, y, 0), p(x, y + .05, 0)], c); line(p(x - .03, y, 0), p(x + .03, y, 0), "#8a8478"); } }),
    "w-glass":small(() => { for (const [x, y] of [[-.2, .05], [-.1, -.1], [0, .12], [.12, -.02], [.22, .1], [.05, -.2]]) dot(...p(x, y, 0), 2, 1, "#b8d0d6");
      dot(...p(-.05, 0, 0), 3, 1, "#e8f2f4"); }),
    "w-scorch":small(() => { for (const [k, c] of [[1, "#0d0b0a55"], [.65, "#0d0b0a70"], [.3, "#1a120c90"]]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, 22 * k, 10 * k, 0, 0, 6.3); ctx.fill(); }
      dot(...p(.1, .05, 0), 3, 2, "#3a2a1e"); }),
    "w-tyre":small(() => { shadow(0, 0, 8, 3, "#0d120f60"); can(0, 0, .17, 4, tyre); dot(...p(0, 0, 4), 6, 2, "#0c0c0c"); dot(...p(.12, .1, 4), 3, 1, "#3a3634"); }),
    "w-suitcase":small(() => { shadow(0, 0, 10, 4, "#0d120f60"); box(-.2, -.14, 0, .4, .28, 4, ["#6a3a2a", "#4e2a1e", "#3a1e16"]);
      box(-.2, -.18, 4, .4, .04, 12, ["#6a3a2a", "#4e2a1e", "#3a1e16"]);
      for (const [x, c] of [[-.1, "#6a8ab0"], [.02, "#e8e4d8"], [.12, "#c06a6a"]]) dot(...p(x, 0, 4), 4, 2, c);
      dot(...p(.3, .16, 0), 5, 2, "#6a8ab0"); })
  });

  function pubRifle(loaded) {
    const board = ["#8a6642", "#6b4e33", "#4e3926"], brass = "#e0c070", y = -.47;
    box(-.46, -.5, 17, .92, .03, 20, board);
    line(p(-.46, y, 37), p(.46, y, 37), "#a37c52");
    for (const hx of [-.24, .18]) { dot(...p(hx, y, 27), 3, 2, brass); dot(...p(hx, y, 25), 2, 3, brass); }
    if (!loaded) { dot(...p(-.05, y, 21), 10, 1, "#3a2a1c"); return; }                       // a paler patch where it hung
    poly([p(-.43, y, 21), p(-.2, y, 25), p(-.2, y, 30), p(-.43, y, 30)], "#a8693a");           // stock
    line(p(-.42, y, 29), p(-.22, y, 29), "#cf9258");
    poly([p(-.2, y, 25), p(-.04, y, 25), p(-.04, y, 30), p(-.2, y, 30)], "#454c4e");            // receiver
    line(p(-.19, y, 29), p(-.06, y, 29), "#8e989a");
    line(p(-.17, y, 24), p(-.08, y, 22), "#2b2f30", 2); line(p(-.08, y, 22), p(-.05, y, 25), "#2b2f30", 2);   // the lever loop
    line(p(-.04, y, 29), p(.44, y, 29), "#353b3c", 3);                                          // barrel
    line(p(-.04, y, 30), p(.44, y, 30), "#7d8789");
    line(p(-.04, y, 26.5), p(.26, y, 26.5), "#a8693a", 3);                                      // forend
    dot(...p(.43, y, 32), 1, 2, "#b8c0c2");                                                      // front sight
  }

  // Dressing: a few view-only props around and inside every building, picked by kind of place. Chosen once per world by a position
  // hash (no rng, nothing saved, no collision: they stand against walls and in corners, clear of doors, windows, exits and furniture).
  const dressOutside = {
    home:["d-bin", "d-pots", "d-gnome", "d-bike", "d-mailbox", "d-pots", "d-bin"], clinic:["d-wheelchair", "d-medbin", "d-bin"],
    workshop:["d-tyres", "d-pallet", "d-drum", "d-gasbottles"], industrial:["d-drum", "d-pallet", "d-gasbottles", "d-tyres"],
    warehouse:["d-pallet", "d-drum", "d-boxes", "d-pallet"], market:["d-trolley", "d-produce", "d-aboard", "d-trolley"],
    police:["d-cones", "d-barrier", "d-bin"], fuel:["d-tyres", "d-oilcans", "d-cones"], farm:["d-haybale", "d-churns", "d-wheelbarrow", "d-haybale"],
    ranger:["d-logpile", "d-stump", "d-logpile"], coastal:["d-lobsterpots", "d-buoys", "d-rope"], house:["d-pots", "d-bin", "d-logpile"],
    store:["d-pallet", "d-drum"], office:["d-bin", "d-cones"], tower:["d-drum", "d-rope"], district:["d-bin", "d-pallet", "d-cones", "d-bike", "d-boxes"]
  };
  const dressInside = {
    home:["d-plant", "d-boxes", "d-laundry", "d-lamp"], clinic:["d-drip", "d-boxes", "d-plant"], workshop:["d-toolbox", "d-drum", "d-boxes"],
    industrial:["d-toolbox", "d-boxes"], warehouse:["d-boxes", "d-pallet"], market:["d-boxes", "d-produce"], police:["d-boxes", "d-plant"],
    fuel:["d-oilcans", "d-boxes"], farm:["d-churns", "d-boxes"], ranger:["d-logpile", "d-boxes"], coastal:["d-rope", "d-lobsterpots"],
    house:["d-plant", "d-lamp"], store:["d-boxes"], office:["d-plant", "d-boxes"], tower:["d-boxes"], district:["d-boxes", "d-plant", "d-lamp"]
  };
  const pubInside = ["d-jukebox", "d-stools"];
  const dressings = new WeakMap();
  function dressing(world) {
    let list = dressings.get(world);
    if (list) return list;
    list = [];
    dressings.set(world, list);
    if (world.underground || world.region === "cinema") return list;
    const hash = (x, y, k) => (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(k + 7, 83492791)) >>> 0;
    const taken = new Set(world.objects.map(o => Math.floor(o.x) + "," + Math.floor(o.y)));
    const openings = world.objects.filter(o => o.action === "door" || o.action === "travel" || o.kind === "window" || o.kind === "exit");
    const clearOf = (x, y, r) => !openings.some(o => Math.abs(o.x - x - .5) < r && Math.abs(o.y - y - .5) < r);
    const solid = (x, y) => { const t = World.tileAt(world, x, y); return !t || t.solid || t.baseSolid; };
    const outdoor = new Set(["grass", "path", "concrete", "field", "sand"]);
    for (const b of world.buildings) {
      const seed = [...b.id].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261);
      const outside = dressOutside[b.type] ?? dressOutside.district, inside = b.name === Data.setPieces.pub.building ? pubInside : dressInside[b.type] ?? dressInside.district;
      // Against the outer walls: one tile out, leaning towards the wall.
      let placed = 0;
      for (let y = b.y - 1; y <= b.y + b.h && placed < 4; y++) for (let x = b.x - 1; x <= b.x + b.w && placed < 4; x++) {
        const ring = x === b.x - 1 || x === b.x + b.w || y === b.y - 1 || y === b.y + b.h;
        const corner = (x === b.x - 1 || x === b.x + b.w) && (y === b.y - 1 || y === b.y + b.h);
        const t = World.tileAt(world, x, y);
        if (!ring || corner || !t || t.solid || t.building || !outdoor.has(t.surface) || taken.has(x + "," + y) || !clearOf(x, y, 1.8)) continue;
        const h = hash(x, y, seed);
        if (h % 4) continue;
        const dx = x < b.x ? .22 : x >= b.x + b.w ? -.22 : 0, dy = y < b.y ? .22 : y >= b.y + b.h ? -.22 : 0;
        list.push({id:"dress-" + x + "-" + y, kind:outside[(h >>> 5) % outside.length], x:x + .5 + dx, y:y + .5 + dy, building:null, active:true, decor:true});
        taken.add(x + "," + y); placed++;
      }
      if (b.base || b.id === world.base?.id) continue;
      // Inside: corners and wall sides of the rooms, never next to furniture or a door.
      let indoors = 0;
      for (let y = b.y + 1; y < b.y + b.h - 1 && indoors < (b.name === Data.setPieces.pub.building ? 2 : 3); y++) for (let x = b.x + 1; x < b.x + b.w - 1; x++) {
        const t = World.tileAt(world, x, y);
        if (!t || t.solid || t.building !== b.id || !clearOf(x, y, 1.6)) continue;
        if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([u, v]) => taken.has((x + u) + "," + (y + v)))) continue;
        const walls = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([u, v]) => solid(x + u, y + v));
        const h = hash(x, y, seed + 1);
        if (walls.length < 2 && h % 3) continue;
        if (!walls.length) continue;
        const [u, v] = walls[0];
        list.push({id:"dress-" + x + "-" + y, kind:inside[(h >>> 4) % inside.length], x:x + .5 + u * .2, y:y + .5 + v * .2, building:b.id, active:true, decor:true});
        taken.add(x + "," + y); indoors++;
        if (indoors >= 3) break;
      }
    }
    wreckage(world, list, taken, clearOf, hash);
    if (world.arenaProps) arenaProps(world, list);
    return list;
  }
  // Arcade farm obstacles (Sim.arenaProps marks the solid tiles): a bale or fence piece on every tile, one tractor or car per anchor.
  function arenaProps(world, list) {
    for (let y = 0; y < world.height; y++) for (let x = 0; x < world.width; x++) {
      const t = world.tiles[y * world.width + x];
      if (!t.prop) continue;
      const id = "arena-" + x + "-" + y;
      if (t.prop === "hay") list.push({id, kind:"a-hay", x:x + .5, y:y + .5, building:null, active:true, decor:true});
      else if (t.prop === "fence") list.push({id, kind:(t.propAnchor === "fence-y" ? "a-fence-y" : "a-fence-x") + (farmPreview ? "-c" : (x * 5 + y * 3) % 4 ? "" : "-broken"),
        x:x + .5, y:y + .5, building:null, active:true, decor:true});
      else if (t.propAnchor === "tractor") list.push({id, kind:"a-tractor", x:x + 1, y:y + 1, building:null, active:true, decor:true});
      else if (t.propAnchor === "car") list.push({id, kind:"a-car", x:x + 1, y:y + .5, building:null, active:true, decor:true});
    }
  }

  // Wreckage: burnt-out cars on the roads, rubbish, papers and glass on roads and pavements. View only, like the dressing:
  // a position hash picks the tiles (no rng, nothing saved). Cars only on roads, clear of exits, doors and other objects.
  const litter = ["w-bags", "w-papers", "w-glass", "w-bin-over", "w-papers", "w-scorch", "w-tyre", "w-suitcase", "w-glass", "d-trolley"];
  function wreckage(world, list, taken, clearOf, hash) {
    const town = world.region === "coldvale" || Object.hasOwn(Expedition.districts, world.region);
    const road = (x, y) => { const t = World.tileAt(world, x, y); return t && !t.solid && !t.building && t.surface === "asphalt" && !taken.has(x + "," + y); };
    let cars = 0, mess = 0;
    const maxCars = town ? 8 : 3, maxMess = town ? 150 : 60;
    for (let y = 2; y < world.height - 2; y++) for (let x = 2; x < world.width - 2; x++) {
      const t = World.tileAt(world, x, y);
      if (!t || t.solid || t.building || taken.has(x + "," + y)) continue;
      const h = hash(x, y, 911);
      if (t.surface === "asphalt" && cars < maxCars && h % (town ? 110 : 260) === 0 && clearOf(x, y, 2.5)) {
        const alongX = road(x - 1, y) && road(x + 1, y), alongY = road(x, y - 1) && road(x, y + 1);
        if (alongX || alongY) {
          const kind = alongX && (!alongY || h & 32) ? "w-wreck-x" : "w-wreck-y";
          list.push({id:"wreck-" + x + "-" + y, kind, x:x + .5, y:y + .5, building:null, active:true, decor:true, smoulder:(h >>> 7) % 3 === 0});
          for (const [u, v] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) taken.add((x + u) + "," + (y + v));
          cars++; continue;
        }
      }
      if (mess >= maxMess || !["asphalt", "path", "concrete"].includes(t.surface) || h % (town ? 13 : 29) !== 3 || !clearOf(x, y, 1.4)) continue;
      const kind = litter[(h >>> 9) % litter.length];
      list.push({id:"litter-" + x + "-" + y, kind, x:x + .3 + ((h >>> 3) % 5) / 10, y:y + .3 + ((h >>> 13) % 5) / 10, building:null, active:true, decor:true,
        flat:kind === "w-papers" || kind === "w-glass" || kind === "w-scorch"});
      taken.add(x + "," + y); mess++;
    }
  }

  function drawPiece(kind, x, y) {
    const [w, h, ox, oy, paint] = pieceArt[kind];
    let sprite = pieceSprites.get(kind);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = w; sprite.height = h;
      const previous = ctx;
      try {
        ctx = sprite.getContext("2d");
        ctx.translate(ox, oy);
        paint();
      } finally { ctx = previous; }
      pieceSprites.set(kind, sprite);
    }
    const [sx, sy] = p(x, y);
    ctx.drawImage(sprite, Math.round(sx) - ox, Math.round(sy) - oy);
  }

  let smokeSprite;
  function campfireSmoke(x, y, clock) {
    if (!smokeSprite) {
      smokeSprite = document.createElement("canvas");
      smokeSprite.width = 16; smokeSprite.height = 12;
      const smoke = smokeSprite.getContext("2d");
      smoke.fillStyle = "#767771";
      smoke.fillRect(2, 4, 12, 4); smoke.fillRect(5, 2, 7, 8);
      smoke.fillStyle = "#a6a59a";
      smoke.fillRect(4, 4, 7, 3);
    }
    const alpha = ctx.globalAlpha;
    for (let i = 0; i < 3; i++) {
      const age = (clock * .64 + i / 3) % 1;
      const size = Math.round(9 + age * 11);
      ctx.globalAlpha = alpha * .38 * Math.sin(age * Math.PI);
      ctx.drawImage(smokeSprite, Math.round(x - 5 + age * 15), Math.round(y - 15 - age * 38), size, Math.round(size * .75));
    }
    ctx.globalAlpha = alpha;
  }

  function prop(o, state, clock, motion, smoke) {
    const {x, y, kind, tint: tone} = o;
    if (kind === "piece-block") return;
    if (kind === "riflemount") { drawPiece(o.loot?.some(item => item.id === "leverrifle") ? "riflemount" : "riflehooks", x, y); return; }
    if (Object.hasOwn(pieceArt, kind)) {
      drawPiece(kind === "octopus" && o.turned ? "octopus-flat" : kind === "rentlocker" && (o.loot?.length || o.searched) ? "rentlocker-open" : kind, x, y);
      if (smoke && o.smoulder) campfireSmoke(...p(x + .1, y, 18), clock);
      if (kind === "forecast" && Math.floor(clock * 1.5) % 2 === 0) { const [bx, by] = p(x - .1, y + .11, 25); dot(bx, by, 3, 2, "#9be07a"); }   // ALL CLEAR
      return;
    }
    if (darkLook) {
      const furniture = kind === "locker" && !o.opened && World.tileAt(state.world, x, y)?.room === "Bedroom" ? "cupboard" : kind;
      if (kind === "tent" && drawPropSprite("tent", x, y)) return;
      if (furnitureKinds.has(furniture)) {
        const variant = Number.isFinite(tone) ? clamp(Math.floor(tone * 3), 0, 2) : 0;
        const powered = kind === "generator" ? Boolean(o.running) :
          kind === "barrel" ? Sim.rainBottles(o) > 0 :
          kind === "radio" ? Boolean(state.flags.radio) :
          kind === "cart" ? Boolean(o.opened) :
          kind === "vending" ? state.waves?.phase === "intermission" :
          kind === "fridge" && Sim.hasPower(state, o);
        drawFurniture(furniture, x, y, variant, powered);
        if (kind === "generator" && powered) glow(x, y, "#9dca77", 30, .35);
        return;
      }
    }
    const f = (dx, dy, z, w, d, h, c) => box(x + dx, y + dy, z, w, d, h, c);
    if (kind === "vending") {                                 // fast and classic looks: the same red cabinet, plainer
      f(-.38,-.34,0,.76,.68,36,["#c0473a","#8f2f28","#5e1f1c"]);
      f(-.33,.32,9,.44,.06,26,["#9fd2d0","#6fa3a6","#41686c"]);
      return;
    }
    if (kind === "fungus") {
      const sap = state.atmosphere.awake ? olive : ["#c3c98b","#778752","#566449"];
      for (const [dx,dy,h] of [[-.28,.1,2],[.07,-.14,4],[.13,.19,3]]) f(dx,dy,1,.13,.12,h,sap);
      return;
    }
    if (kind === "projector") {
      f(-.26,-.29,0,.53,.55,15,rubber);
      f(-.14,-.20,15,.33,.34,8,olive);
      f(-.23,-.26,18,.12,.12,4,state.atmosphere.awake && state.world.cinema === "projector" ? cream : rubber);
      return;
    }
    if (kind === "beertap") { // small bar with three brass taps
      f(-.3,-.2,0,.6,.4,11,["#6a4a33","#4d3626","#362619"]);
      for (const dx of [-.18,-.03,.12]) f(dx,-.06,11,.05,.05,7,["#d6b25a","#9c7d39","#6b5426"]);
      return;
    }
    if (kind === "terminal") {
      f(-.22,-.2,0,.44,.38,10,["#59605a","#3f4540","#2c312d"]);
      f(-.14,-.12,10,.28,.06,9,o.read ? ["#3b4a3c","#2c372d","#1f2720"] : ["#7fd08a","#4f8f5a","#2f5a36"]);
      return;
    }
    if (kind === "statue") {
      if (!o.active) return;
      // A classic squat golden idol on a stone altar: low seated body, big round head, small ears.
      // On a tall stand so it shows above the seats from the back of the hall; a one-pixel glint blinks on its head.
      const gold = ["#ffd45c","#c9952f","#7d5c1f"], shade = ["#d9a640","#9a7228","#5f4519"], h = 8;
      f(-.24,-.24,0,.48,.48,12+h,["#6b6257","#4e473f","#37322c"]);
      f(-.27,-.27,12+h,.54,.54,2,["#80776a","#5d554c","#433d36"]);
      f(-.14,-.12,14+h,.28,.24,3,shade);
      f(-.07,-.06,17+h,.14,.12,5,gold);
      f(-.13,-.12,22+h,.26,.24,9,gold);
      f(-.16,-.03,24+h,.03,.08,5,shade);
      f(.13,-.03,24+h,.03,.08,5,shade);
      f(-.08,.12,26+h,.16,.015,2,["#2b2418","#2b2418","#2b2418"]);
      if (state.reduceFlicker || Math.sin(clock * 3.1) > .2) f(.02,-.1,31+h,.04,.04,1,["#fffbe6","#fff1b8","#ffe38a"]);
      return;
    }
    if (kind === "cinema-body") {
      f(-.13,-.08,12,.35,.31,8,rubber);
      f(.08,-.05,17,.22,.20,4,olive);
      return;
    }
    if (kind === "cinema-guest") {
      if (state.elapsed >= (state.cinemaGuestUntil ?? 0)) return;
      f(-.09,-.08,0,.3,.28,20,olive);
      f(-.05,-.07,20,.22,.19,7,cream);
      return;
    }
    if (kind === "sleeper") {
      if (state.atmosphere.awake) return;
      shadow(x,y,19,7);
      f(-.38,-.15,0,.58,.31,6,rubber);
      f(-.22,-.18,4,.45,.36,6,olive);
      f(.21,-.12,0,.19,.21,7,["#9c9677","#716b56","#534d42"]);
      return;
    }
    if (kind === "crib") {
      shadow(x,y,27,11);
      f(-.45,-.37,1,.90,.74,11,wood);
      f(-.38,-.28,12,.76,.56,3,cream);
      const rise = state.atmosphere.nursery ? 3*Math.sin(clock*3) : 0;
      f(-.18,-.14,15,.39,.34,5+Math.max(0,rise),olive);
      if (state.atmosphere.nursery) {
        f(.13,-.08,17+rise,.21,.18,8,["#a3a289","#7d856d","#5d6554"]);
        const [sx,sy] = p(x+.31,y+.1,23+rise);
        ctx.fillStyle="#dedbb5";ctx.fillRect(sx-2,sy,2,1.5);ctx.fillRect(sx+2,sy-1,2,1.5);
      }
      for (const edge of [-.36,.32]) {
        f(-.45,edge,29,.90,.055,3,wood);
        for (const dx of [-.40,-.22,-.04,.14,.33]) f(dx,edge,11,.045,.055,18,cream);
      }
      return;
    }
    if (kind === "dogbowl") {
      shadow(x,y,14,6);
      f(-.20,-.17,0,.4,.34,4,["#6792a5","#406b83","#385263"]);
      f(-.13,-.11,4,.26,.22,1,rubber);
      return;
    }
    if (kind === "seedbox") {
      if (Chronicle.has(state.ledger,o.record)) return;
      f(-.33,-.22,0,.66,.44,12,olive);
      f(-.34,-.23,12,.68,.46,3,iron);
      f(-.07,.22,7,.14,.04,4,cream);
      return;
    }
    if (kind === "parade-wheel") {
      shadow(x,y,22,8);
      const [sx,sy] = p(x,y,12);
      ctx.fillStyle = "#8b5a30";
      ctx.beginPath(); ctx.ellipse(sx,sy+5,16,8,0,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = "#cc9d54";
      ctx.beginPath(); ctx.ellipse(sx,sy,16,8,0,0,Math.PI*2); ctx.fill();
      ctx.strokeStyle = "#e6c380";
      ctx.beginPath(); ctx.ellipse(sx,sy,12,5.5,0,0,Math.PI*2); ctx.stroke();
      f(-.14,-.13,14,.28,.22,1,cream);
      return;
    }
    if (kind === "wardrobe" || kind === "sideboard") {
      const height = kind === "wardrobe" ? 43 : 20;
      f(-.43,-.28,0,.86,.56,height,wood);
      f(-.4,-.3,height,.8,.6,2,kind === "wardrobe" ? wood : cream);
      line(p(x,y+.285,2),p(x,y+.285,height-1),"#2b3025",2);
      for (const dx of [-.11,.08]) f(dx,.28,height*.54,.045,.035,3,iron);
      return;
    }
    if (kind === "bookcase" || kind === "toolrack") {
      for (const dx of [-.42,.36]) f(dx,-.23,0,.06,.43,39,kind === "bookcase" ? wood : iron);
      for (const z of [4,14,25,37]) f(-.38,-.23,z,.76,.42,2,wood);
      for (const [dx,z] of [[-.31,6],[-.19,6],[.03,16],[.14,16],[-.27,27],[-.16,27],[.06,27]]) f(dx,-.17,z,.08,.23,7,kind === "toolrack" ? iron : z%2 ? teal : red);
      return;
    }
    if (kind === "armchair") {
      shadow(x,y,22,8);
      f(-.36,-.34,0,.72,.68,9,wood);
      f(-.31,-.26,9,.62,.55,8,tone < .5 ? teal : red);
      f(-.36,-.34,13,.72,.14,20,tone < .5 ? teal : red);
      for (const dx of [-.34,.25]) f(dx,-.21,14,.09,.54,9,wood);
      return;
    }
    if (kind === "sink" || kind === "washstand") {
      f(-.35,-.28,0,.70,.56,21,kind === "sink" ? iron : wood);
      f(-.39,-.30,21,.78,.60,3,cream);
      f(-.21,-.18,24,.43,.34,1,teal);
      f(.07,-.27,24,.07,.11,8,iron);
      f(.07,-.23,31,.07,.19,2,plastic);
      return;
    }
    if (kind === "milk-bottles") {
      for (const dx of [-.24,0,.24]) f(dx,-.1,0,.15,.16,7,cream);
      return;
    }
    if (kind === "sample-case") {
      f(-.28,-.24,0,.56,.48,10,iron);
      f(-.16,-.12,10,.20,.21,6,teal);
      f(.09,-.12,10,.15,.16,4,olive);
      return;
    }
    if (kind === "broken-recorder") {
      f(-.26,-.18,0,.52,.36,4,rubber);
      f(-.2,-.11,4,.12,.12,2,iron);
      f(.1,-.13,4,.13,.13,2,iron);
      return;
    }
    if (kind === "carriage-door") {
      f(-.37,-.18,0,.74,.24,4,iron);
      f(-.30,-.12,4,.64,.11,32,teal);
      f(-.23,-.13,23,.48,.12,10,rubber);
      line(p(x-.26,y-.11,12),p(x+.28,y-.11,19),"#ab825d",2);
      return;
    }
    if (kind === "record" && o.action === "field-note") {   // a note pinned to a standing signpost by the entrance
      shadow(x,y,9,4);
      f(-.04,-.04,0,.08,.08,30,wood);
      f(-.2,-.05,22,.4,.06,13,wood);
      f(-.15,-.06,25,.3,.02,8,["#d9c9a2","#9d8c6c","#756b57"]);
      for (const z of [27.5,29.5,31.5]) line(p(x-.11,y-.07,z),p(x+.1,y-.07,z),"#6b5e48",1);
      return;
    }
    if (kind === "record") {
      shadow(x,y,11,4);
      f(-.2,-.17,1,.4,.34,2,["#d9c9a2","#9d8c6c","#756b57"]);
      for (const offset of [-.08,.025,.105]) line(p(x-.13,y+offset,3.1),p(x+.12,y+offset,3.1),"#6b5e48",1.5);
      return;
    }
    if (kind === "relay" || kind === "dispatch") {
      const opened = kind === "relay" && Chronicle.has(state.ledger,o.record);
      if (opened && Chronicle.entries[o.record].reward) return;
      shadow(x,y,19,6);
      f(-.31,-.25,0,.62,.50,kind === "dispatch" ? 19 : 12,kind === "dispatch" ? wood : iron);
      f(-.22,-.19,kind === "dispatch" ? 19 : 12,.43,.39,4,rubber);
      const powered = kind === "dispatch" ? state.ledger.dispatch : opened;
      f(.08,.10,kind === "dispatch" ? 23 : 16,.11,.10,2,powered ? ["#b2cf89","#809d69","#5a7751"] : ["#dbb278","#9d7a59","#705a44"]);
      return;
    }
    if (kind === "exit") {
      shadow(x,y,24,9);
      if (state.world.underground || o.id === "exit-" + Regions.cavern) {
        f(-.40,-.32,0,.80,.64,3,rubber);
        f(-.40,-.18,0,.13,.15,32,wood);
        f(.26,-.18,0,.13,.15,32,wood);
        line(p(x-.34,y-.11,31),p(x+.33,y-.11,31),"#978568",3);
        line(p(x-.01,y-.11,31),p(x-.01,y+.13,2),"#ccb685",2.5);
        return;
      }
      f(-.07,-.07,0,.14,.14,44,wood);
      f(-.49,-.08,27,.98,.16,16,["#d9be84","#937148","#755839"]);
      const [sx,sy] = p(x,y,35);
      poly([[sx-10,sy-1],[sx+2,sy-1],[sx+2,sy-5],[sx+11,sy+1],[sx+2,sy+7],[sx+2,sy+3],[sx-10,sy+3]],"#f7dfab");
      return;
    }
    if (o.action === "mushroom") {
      if (o.harvested) return;
      // A little patch of capped mushrooms: pale stem, domed cap with a dark rim, a highlight and a few spots.
      const bitter = o.species === "bitterfold";
      const capTop = bitter ? "#c9b46a" : "#b07a52", capRim = bitter ? "#8a7a3e" : "#6e4632", spot = bitter ? "#efe3b0" : "#e9d6b8";
      shadow(x, y, 15, 5);
      for (const [dx, dy, size] of [[-.22, -.08, 1], [.12, .1, .82], [.2, -.16, .62], [-.04, .2, .55]]) {
        const [sx, sy] = p(x + dx, y + dy, 0), s = size;
        ctx.fillStyle = "#e6dcc4"; ctx.fillRect(Math.round(sx - 1.5 * s), Math.round(sy - 7 * s), Math.max(2, Math.round(3 * s)), Math.round(7 * s));
        ctx.fillStyle = "#bfb39a"; ctx.fillRect(Math.round(sx + .5 * s), Math.round(sy - 7 * s), Math.max(1, Math.round(1 * s)), Math.round(7 * s));
        ctx.fillStyle = capRim; ctx.beginPath(); ctx.ellipse(sx, sy - 7 * s, 7 * s, 3 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = capTop; ctx.beginPath(); ctx.ellipse(sx, sy - 8 * s, 6.5 * s, 5 * s, 0, Math.PI, Math.PI * 2); ctx.fill();
        ctx.fillRect(Math.round(sx - 6.5 * s), Math.round(sy - 8.5 * s), Math.round(13 * s), Math.max(1, Math.round(1.5 * s)));
        ctx.fillStyle = spot;
        ctx.fillRect(Math.round(sx - 3 * s), Math.round(sy - 11 * s), Math.max(1, Math.round(1.6 * s)), Math.max(1, Math.round(1.4 * s)));
        ctx.fillRect(Math.round(sx + 2 * s), Math.round(sy - 10 * s), Math.max(1, Math.round(1.2 * s)), Math.max(1, Math.round(1.2 * s)));
      }
      if (o.colony === "active") {
        const glow = state.reduceFlicker || Math.floor(state.elapsed * 2) % 2 === 0 ? "#e8ac78" : "#a88767";
        line(p(x-.38,y-.01,1),p(x-.08,y+.18,1),glow,2);
        line(p(x+.27,y-.24,1),p(x+.38,y+.21,1),glow,2);
      }
      return;
    }
    if (kind === "forage") {
      shadow(x,y,17,6);
      if (o.resource === "bait") {
        f(-.34,-.1,0,.62,.24,5,wood);
        f(.07,-.24,0,.30,.12,4,cream);
      } else {
        f(-.31,-.33,0,.64,.66,9,olive);
        f(-.2,-.21,9,.45,.45,7,["#5b7049","#495e40","#3e5337"]);
        if (!o.forageAt || o.forageAt <= state.minutes) {
          const berries = o.resource === "apple" ? red : ["#ab8391","#69455e","#58405a"];
          f(-.19,.12,9,.1,.11,4,berries);
          f(.08,-.13,16,.12,.12,4,berries);
          f(.19,.09,9,.11,.10,4,berries);
        }
      }
      return;
    }
    if (kind === "spring") {
      shadow(x,y,19,7);
      f(-.32,-.32,0,.65,.54,9,iron);
      f(-.22,-.25,9,.43,.28,3,teal);
      line(p(x-.10,y+.04,12),p(x-.10,y+.42,1),"#a2cbca",3);
      return;
    }
    if (kind === "fish") {
      f(-.23,-.30,0,.46,.60,7,wood);
      f(.14,.09,7,.10,.10,22,iron);
      if (o.fishUntil != null) {
        line(p(x+.14,y+.10,29),p(x+.55,y-.31,2),"#e4dbc0b0");
        shadow(x+.56,y-.31,5,3,o.fishUntil <= state.minutes ? "#e9bb7d" : "#d68365");
      }
      return;
    }
    if (kind === "cargo") {
      const casing = tone < .45 ? red : teal;
      shadow(x,y,24,9);
      f(-.47,-.46,0,.94,.92,26,casing);
      for (const r of [-.33,-.11,.11,.33]) line(p(x+r,y+.465,3),p(x+r,y+.465,23),"#222f2a8a",2);
      f(-.47,.45,0,.94,.04,3,iron);
      f(-.47,.45,23,.94,.04,3,iron);
      return;
    }
    if (kind === "bed") {
      shadow(x, y, 27, 10);
      for (const dx of [-.33, .26]) {
        for (const dy of [-.46, .37]) f(dx, dy, 0, .07, .07, 11, iron);
      }
      f(-.39, -.50, 10, .78, 1.02, 4, iron);
      f(-.35, -.45, 14, .70, .92, 5, tone < .5 ? plastic : teal);
      f(-.22, -.39, 19, .44, .24, 3, cream);
      f(-.35, -.02, 19, .70, .45, 1, tone < .5 ? teal : olive);
      f(-.38, -.51, 16, .76, .06, 12, iron);
      f(-.38, .47, 12, .76, .07, 10, iron);
      return;
    }
    if (kind === "iv") {
      shadow(x, y, 10, 4);
      f(-.16, -.12, 0, .32, .24, 2, rubber);
      f(-.025, -.025, 2, .055, .055, 30, iron);
      f(-.09, -.04, 28, .18, .12, 7, plastic);
      line(p(x + .08, y + .08, 29), p(x + .12, y + .08, 12), "#97ac98a8");
      return;
    }
    if (kind === "shelf" || kind === "locker") {
      const lootable = kind === "locker";
      const c = lootable ? tone > .5 ? teal : olive : wood;
      shadow(x, y, 25, 9);
      f(-.40, -.31, 0, .80, .62, lootable ? 34 : 25, c);
      for (const z of [8, 17, 26]) {
        if (!lootable && z === 26) break;
        line(p(x - .39, y + .315, z), p(x + .38, y + .315, z), "#29372ec0");
        if (!lootable) f(-.29 + (z % 2) * .16, .18, z, .16, .15, 5, tone < .48 ? plastic : red);
      }
      if (lootable) {
        f(-.26, .30, 19, .17, .044, 3, o.opened ? rubber : cream);
        if (o.opened) f(.02, .32, 4, .28, .08, 27, iron);
      }
      return;
    }
    if (kind === "counter") {
      shadow(x, y, 24, 8);
      f(-.45, -.32, 0, .90, .64, 17, wood);
      f(-.49, -.35, 17, .98, .70, 3, plastic);
      f(-.14, -.16, 20, .25, .23, 5, rubber);
      f(-.15, -.17, 25, .27, .05, 8, iron);
      return;
    }
    if (kind === "chair" || kind === "bench") {
      const long = kind === "bench" ? .93 : .49;
      shadow(x, y, 17, 5);
      f(-long / 2, -.23, 0, long, .46, 6, rubber);
      f(-long / 2, -.24, 6, long, .47, 4, teal);
      f(-long / 2, -.25, 8, long, .08, 9, iron);
      return;
    }
    if (kind === "cart") {
      shadow(x, y, 22, 7);
      f(-.28, -.30, 0, .56, .60, 3, rubber);
      f(-.34, -.33, 3, .68, .66, 15, tone > .5 ? red : teal);
      f(-.37, -.36, 18, .74, .72, 2, plastic);
      if (o.opened) f(-.22, .35, 11, .46, .23, 3, iron);
      line(p(x - .20, y + .34, 10), p(x + .18, y + .34, 10), "#dae0c695", 1.6);
      return;
    }
    if (Sim.isBarrier(o)) {
      if (!o.hp) {
        f(-.34, -.24, 0, .68, .47, 3, wood);
        return;
      }
      const connects = (dx, dy) => state.world.objects.some(other => other.active && other.hp > 0 && Sim.isBarrier(other) &&
        (other.x === x + dx && other.y === y + dy || other.x === x - dx && other.y === y - dy));
      const alongX = connects(1, 0), alongY = connects(0, 1);
      const axis = alongX === alongY ? o.axis : alongX ? "x" : "y";
      if (o.material === "stone") {
        const horizontal = axis === "x";
        f(horizontal ? -.48 : -.20,horizontal ? -.20 : -.48,0,horizontal ? .96 : .40,
          horizontal ? .40 : .96,24,["#898783","#646460","#50504d"]);
        return;
      }
      const rails = (horizontal, open) => {
        for (const offset of [-.43, .38]) f(horizontal ? offset : -.06, horizontal ? -.06 : offset, 0, .11, .11, 28, wood);
        if (open) { f(-.43, -.06, 3, .09, .50, 21, olive); return; }
        for (const z of [3, 10, 17]) f(horizontal ? -.47 : -.065, horizontal ? -.065 : -.47, z,
          horizontal ? .94 : .13, horizontal ? .13 : .94, 6, kind === "gate" ? olive : wood);
      };
      rails(axis === "x", o.open);
      if (kind === "fence" && alongX && alongY) rails(axis !== "x", false);
      return;
    }
    if (kind === "door" || kind === "window") {
      const t = World.tileAt(state.world,x,y), horizontal=t.wallAxis==="x";
      if (darkLook) {
        const open = o.open && !o.boards, broken = o.broken && !o.boards;
        const variant = Number(horizontal) | (open ? 2 : 0) | (broken ? 4 : 0);
        drawFurniture(kind, x, y, variant, false);
        for (let i = 0; i < (o.boards || 0); i++) {
          const board = 7 + i * 7;
          f(horizontal ? -.44 : -.13, horizontal ? -.13 : -.44, board,
            horizontal ? .88 : .26, horizontal ? .26 : .88, 3, olive);
        }
        if (!open && !broken && (o.locked || o.latched)) {
          f(horizontal ? .22 : .07, horizontal ? .07 : .24, 13, .08, .08, 3, olive);
        }
        return;
      }
      if (o.broken && !o.boards) {
        f(horizontal ? -.47 : -.06, horizontal ? -.06 : -.47, 0, horizontal ? .94 : .12, horizontal ? .12 : .94, 4, iron);
        if (kind === "window") for (const offset of [-.31, -.06, .22]) {
          f(horizontal ? offset : -.08, horizontal ? -.08 : offset, 0, .12, .10, 1, cream);
        }
        return;
      }
      if (o.open && !o.boards) {
        f(-.4,-.3,0,.08,.65,29,wood);
      } else {
        f(horizontal ? -.48 : -wallWidth / 2, horizontal ? -wallWidth / 2 : -.48, 0,
          horizontal ? .96 : wallWidth, horizontal ? wallWidth : .96, 29, kind === "window" ? iron : wood);
        for(let i=0;i<(o.boards||0);i++) f(-.44,-.13,7+i*7,.88,.26,3,olive);
        if (o.locked || o.latched) f(horizontal ? .22 : .07, horizontal ? .07 : .24, 13, .08, .08, 3, olive);
      }
      return;
    }
    if(kind==="fridge") {
      f(-.38,-.33,0,.76,.66,33,cream);
      line(p(x-.36,y+.34,12),p(x+.36,y+.34,12),"#465348");
      f(-.25,.34,18,.07,.045,8,iron);
      f(.19,.34,25,.08,.045,2,Sim.hasPower(state, o) ? ["#aec784","#81965b","#809757"] : rubber);
      return;
    }
    if (kind === "tap") {
      f(-.34,-.28,0,.68,.56,15,wood);
      f(-.36,-.31,15,.72,.62,3,cream);
      f(-.25,-.20,18,.50,.37,1,iron);
      f(.11,-.23,19,.07,.07,8,cream);
      f(.04,-.23,26,.13,.14,2,cream);
      return;
    }
    if (kind === "generator") {
      shadow(x,y,22,9);
      f(-.38,-.30,0,.76,.60,3,rubber);
      f(-.31,-.25,3,.62,.50,13,red);
      f(-.23,-.22,16,.46,.44,2,iron);
      f(-.31,.25,5,.33,.05,9,iron);
      f(.08,.25,10,.08,.045,2,o.running ? ["#b7dc86","#849d69","#768951"] : rubber);
      if (o.running) glow(x, y, "#9dca77", 30, .35);
      return;
    }
    if(kind==="drop" && o.corpse) {
      if (darkLook) bloodPool(o.x, o.y, .5, .3, Math.floor(o.died ?? 0) % 9);
      shadow(x,y,22,7);
      f(-.45,-.14,0,.32,.28,2,["#5b5a47","#44432f","#34331f"]);
      f(-.16,-.17,0,.46,.34,3,["#6d7452","#555b3f","#454a33"]);
      f(.3,-.12,0,.22,.24,4,["#8d9a79","#6f7b5f","#5b664e"]);
      return;
    }
    if (kind === "drop") {
      const item = o.loot?.find(i => Object.hasOwn(weaponArt,i.id));
      if (item) {
        const [sx,sy] = p(x,y,2);
        shadow(x,y,12,4);
        drawHeldWeapon(item.id,sx-7,sy,1,4);
        return;
      }
      if (!o.loot?.length) return;
      // Three loot silhouettes: a weapon (above), one item (its own icon on the ground), a pile (a tied sack).
      const n = o.loot.length === 1 ? itemIndex?.icons?.[o.loot[0].id] : undefined;
      if (Number.isInteger(n) && itemAtlasReady()) {
        const [sx, sy] = p(x, y, 3), cell = itemIndex.cell ?? 16, size = cell * 1.25;
        shadow(x, y, 10, 4);
        ctx.drawImage(itemAtlas, n % itemIndex.cols * cell, Math.floor(n / itemIndex.cols) * cell, cell, cell,
          Math.round(sx - size / 2), Math.round(sy - size + 3), size, size);
        return;
      }
      if (o.loot.length > 1) {
        const [sx, sy] = p(x, y, 0);
        shadow(x, y, 15, 6);
        ctx.fillStyle = "#4f3f29"; ctx.beginPath(); ctx.ellipse(sx, sy - 7, 11, 8, 0, 0, Math.PI * 2); ctx.fill();   // sack body
        ctx.fillStyle = "#8a7350"; ctx.beginPath(); ctx.ellipse(sx - 1, sy - 8, 9.5, 7, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#a88f66"; ctx.beginPath(); ctx.ellipse(sx - 3, sy - 10, 4, 3, 0, 0, Math.PI * 2); ctx.fill();
        poly([[sx - 3, sy - 15], [sx + 3, sy - 15], [sx + 5, sy - 21], [sx - 5, sy - 21]], "#7a6444");               // neck
        ctx.fillStyle = "#c9a56a"; ctx.fillRect(sx - 4, sy - 16, 8, 2);                                                // the tie
        return;
      }
    }
    if(kind==="crate" || kind==="drop") {
      const small=kind==="drop";
      shadow(x,y,19,7);
      f(-.34,-.30,0,.68,.60,small?7:19,small?olive:wood);
      for(const z of [5,13]) if(!small)line(p(x-.34,y+.305,z),p(x+.34,y+.305,z),"#292f23");
      return;
    }
    if(kind==="tree") {
      if (darkLook) {
        const wind = motion ? Math.round(Math.sin(clock * 1.6 + x * .8 + y * .4) * (state.weather === "Rain" ? 3 : 2)) : 0;
        gardenTree(x, y, tone, wind, o.treeType === "pine");
        return;
      }
      shadow(x,y,30,11);
      f(-.1,-.1,0,.2,.2,24,wood);
      if (o.treeType === "pine") {
        const [sx,sy] = p(x,y,5), height = 44 + tone*22;
        for (let i = 0; i < 3; i++) {
          const base = sy - 19 - i*11, tip = sy - height - i*8, breadth = 27 - i*5;
          poly([[sx,tip],[sx-breadth,base],[sx,base+5]],i===2?"#688466":"#486448");
          poly([[sx,tip],[sx+breadth,base],[sx,base+5]],i===2?"#506e54":"#344f3e");
        }
        return;
      }
      f(-.38,-.39,17,.76,.78,19,["#536a42","#3d5233","#34482f"]);
      f(-.28,-.29,36,.56,.58,12,["#61784b","#4c623c","#405737"]);
      return;
    }
    if (kind === "sofa") {
      shadow(x,y,29,9);
      f(-.47,-.32,0,.94,.64,10,wood);
      f(-.45,-.29,10,.9,.58,5,teal);
      f(-.46,-.35,10,.92,.12,14,teal);
      f(-.48,-.29,10,.13,.60,9,iron);
      f(.35,-.29,10,.13,.60,9,iron);
      line(p(x,y-.22,15),p(x,y+.28,15),"#3e5f54");
      return;
    }
    if (kind === "table") {
      shadow(x,y,29,9);
      for (const dx of [-.35,.28]) for (const dy of [-.33,.26]) f(dx,dy,0,.07,.07,19,wood);
      f(-.44,-.41,19,.88,.82,3,wood);
      f(-.15,-.10,22,.25,.18,1,plastic);
      return;
    }
    if (kind === "rug") {
      f(-.49,-.49,.1,.98,.98,.1,["#7b5b47","#543e31","#543e31"]);
      return;
    }
    if (kind === "drum") {
      f(-.31,-.31,0,.62,.62,21,iron);
      f(-.35,-.35,21,.70,.70,2,olive);
      line(p(x-.3,y+.32,7),p(x+.3,y+.32,7),"#2b3931",2);
      return;
    }
    if (kind === "pump") {
      f(-.34,-.25,0,.68,.50,6,iron);
      f(-.27,-.20,6,.54,.40,26,red);
      f(-.21,-.21,23,.42,.42,13,cream);
      f(-.14,.215,27,.28,.045,5,rubber);
      line(p(x+.31,y,30),p(x+.43,y+.17,10),"#17221a",3);
      return;
    }
    if (kind === "lamp") {
      f(-.06,-.06,0,.12,.12,58,iron);
      f(-.05,-.08,55,.70,.16,3,iron);
      f(.45,-.12,54,.32,.24,3,cream);
      return;
    }
    if (kind === "car") {
      const heading = o.heading ?? (o.axis === "x" ? Math.PI : -Math.PI / 2);
      const forwardX = Math.cos(heading), forwardY = Math.sin(heading);
      const at = (side, forward, z) => p(x + side * -forwardY + forward * forwardX, y + side * forwardX + forward * forwardY, z);
      const panel = (side, front, z, width, length, height, colors, inset = 0) => {
        const footprint = [[side, front], [side + width, front], [side + width, front + length], [side, front + length]];
        const signs = [[-forwardX, -forwardY], [-forwardY, forwardX], [forwardX, forwardY], [forwardY, -forwardX]];
        const bottom = footprint.map(([u, v]) => at(u, v, z));
        const top = footprint.map(([u, v], i) => at(u + (i === 0 || i === 3 ? inset : -inset),
          v + (i < 2 ? inset : -inset), z + height));
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          if (signs[i][0] + signs[i][1] > 0) poly([bottom[i], bottom[j], top[j], top[i]], colors[1 + i % 2]);
        }
        poly(top, colors[0]);
      };
      poly([at(-.59, -.88, 0), at(.59, -.88, 0), at(.59, .87, 0), at(-.59, .87, 0)], "#090e0a75");
      const body = o.hp <= 0 ? rubber : tone > .55 ? teal : red;
      for (const side of [-.48, .29]) for (const axle of [-.59, .38]) panel(side, axle, 0, .19, .25, 7, rubber);
      panel(-.46, -.82, 5, .92, 1.64, 10, body);
      panel(-.42, -.47, 15, .84, .86, 11, [body[0], "#354d4b", "#263b39"], .11);
      panel(-.43, .44, 15, .86, .31, 2, body);
      const frontVisible = forwardX + forwardY > 0;
      for (const side of [-.37, .19]) {
        panel(side, frontVisible ? .78 : -.84, 10, .18, .06, 3, frontVisible ? cream : red);
      }
      return;
    }
    if(kind==="radio") {
      f(-.35,-.27,0,.7,.54,19,wood);
      f(-.24,-.18,19,.48,.36,12,iron);
      f(.14,-.16,31,.035,.035,18,plastic);
      const col=state.flags.radio?["#d4e9ac","#839768","#566743"]:red;
      f(-.13,.19,23,.16,.04,4,col);
      return;
    }
    if(kind==="barrel") {
      f(-.34,-.34,0,.68,.68,23,teal);
      f(-.27,-.27,23,.54,.54,1,Sim.rainBottles(o) ? teal : iron);
      return;
    }
    if (kind === "garden") {
      const g = o.garden, crop = Data.crops[g.crop];
      shadow(x, y, 23, 8);
      f(-.46,-.37,0,.92,.74,7,wood);
      const wet = g.moisture >= Data.garden.minMoisture;
      f(-.37,-.28,7,.74,.56,1,[wet ? "#514638" : "#806c4e", "#46392e", "#382d26"]);
      if (crop) {
        const maturity = g.growth / crop.minutes;
        const height = 3 + maturity * 9;
        for (const [dx,dy] of [[-.23,-.12],[.03,-.12],[.25,-.12],[-.17,.12],[.11,.12]]) {
          const [sx,sy] = p(x + dx, y + dy, 8);
          line([sx,sy],[sx,sy-height],wet ? "#a6bb73" : "#9f985e",1.5);
          poly([[sx,sy-height+2],[sx-4,sy-height-1],[sx-5,sy-height+2],[sx-1,sy-height+4]],wet ? "#829f62" : "#827647");
          poly([[sx,sy-height+2],[sx+4,sy-height-2],[sx+6,sy-height],[sx+2,sy-height+3]],wet ? "#9ab76b" : "#a8995b");
          if (maturity >= 1) poly([[sx-3,sy],[sx,sy-3],[sx+3,sy],[sx,sy+2]],g.crop === "strawberry" ? "#d07160" : g.crop === "radish" ? "#c68172" : "#cbb579");
        }
      }
      return;
    }
    if(kind==="campfire") {
      const [xx,yy]=p(x,y,8);
      if (smoke) campfireSmoke(xx, yy, clock);
      if (darkLook) {
        drawFurniture("campfire", x, y, motion ? Math.floor(clock * 7) % 4 : 0, false);
      } else {
        f(-.35,-.15,0,.7,.3,4,wood);
        f(-.15,-.35,3,.3,.7,4,wood);
        const sway = state.reduceFlicker ? 0 : Math.sin(clock*11)*3;
        poly([[xx-8,yy],[xx-4,yy-13-sway],[xx+2,yy-8],[xx+6,yy-18],[xx+9,yy]],"#efb16a");
      }
      const batch = Sim.fireBatch(state, o);
      if (batch) {
        f(-.22,-.22,14,.44,.44,6,iron);
        f(-.18,-.18,20,.36,.36,1,batch.remaining ? iron : teal);
      }
      return;
    }
  }

  const roofSprites = new WeakMap();

  function roof(building) {
    if (!darkLook) { roofArt(building); return; }
    let sprite = roofSprites.get(building);
    if (!sprite) {
      const {x, y, w, h} = building;
      const left = Math.floor((x - y - h) * halfW - 16);
      const top = Math.floor((x + y) * halfH - 72);
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil((w + h) * halfW + 32);
      canvas.height = Math.ceil((w + h) * halfH + 100);
      const previous = ctx;
      try {
        ctx = canvas.getContext("2d");
        ctx.translate(-left, -top);
        roofArt(building);
      } finally { ctx = previous; }
      sprite = {canvas, left, top};
      roofSprites.set(building, sprite);
    }
    ctx.drawImage(sprite.canvas, sprite.left, sprite.top);
  }

  function roofArt(building) {
    const {x,y,w,h}=building;
    const z=41, peak=building.compact ? 52 : 58;
    shadow(x+w*.5,y+h*.5,w*24,h*10,"#080c0980");
    const a=p(x-.1,y-.1,z), b=p(x+w+.1,y-.1,z);
    const c=p(x+w+.1,y+h+.1,z), d=p(x-.1,y+h+.1,z);
    const ridgeA=p(x+w*.5,y-.1,peak), ridgeB=p(x+w*.5,y+h+.1,peak);
    const slate = darkLook && building.type === "home" ? (building.compact ? "#56575a" : "#655653") : building.roof;
    poly([a,ridgeA,ridgeB,d],slate,"#343d32");
    poly([ridgeA,b,c,ridgeB],tint(slate,-10),"#343d32");
    poly([d,ridgeB,c,p(x+w+.1,y+h+.1,33),p(x-.1,y+h+.1,33)],"#696852");
    for(let i=1;i<h;i++) {
      line(p(x-.1,y+i,z),p(x+w*.5,y+i,peak),"#a8a48c22");
      line(p(x+w*.5,y+i,peak),p(x+w+.1,y+i,z),"#a8a48c1a");
    }
    if (darkLook) {
      for (const side of [-1, 1]) {
        const slope = w / 2 + .1;
        const rows = Math.ceil(slope / .38);
        for (let row = 1; row < rows; row++) {
          const t = row / rows, xx = x + w / 2 + side * slope * t;
          const zz = peak + (z - peak) * t;
          line(p(xx, y, zz), p(xx, y + h, zz), "#24262966");
          for (let yy = y + .22 + (row % 2) * .22; yy < y + h; yy += .49) {
            const next = (row + 1) / rows;
            line(p(xx, yy, zz), p(x + w / 2 + side * slope * next, yy, peak + (z - peak) * next), "#22252950");
          }
        }
      }
      line(ridgeA, ridgeB, "#9b8c7e", 2);
      if (building.type === "home") {
        for (const edge of [[a,d],[b,c]]) line(edge[0],edge[1],"#837c69",2);
        const gableY = y + h + .11;
        line(p(x-.05,gableY,39),p(x+w*.5,gableY,peak-2),"#302d29",2);
        line(p(x+w*.5,gableY,peak-2),p(x+w+.05,gableY,39),"#302d29",2);
        const ventX = x + w * .5;
        box(ventX-.18,gableY- .025,44,.36,.05,4,["#756758","#453b33","#40382e"]);
        for (const offset of [-.11,0,.11]) line(p(ventX+offset,gableY+.034,45),p(ventX+offset,gableY+.034,47),"#292923");
      }
    }
    if (!building.compact || (x+y) % 2 === 0) {
      const chimneyX = x+w*.72, chimneyY = y+h*.2;
      box(chimneyX,chimneyY,42,.55,.55,21,["#866b58","#5b493d","#493d32"]);
      if (darkLook && building.type === "home") {
        box(chimneyX-.035,chimneyY-.035,62,.62,.62,2,["#a28b70","#786958","#5f5548"]);
        box(chimneyX+.13,chimneyY+.12,64,.30,.3,1,["#363733","#423b31","#38342b"]);
        for (const z of [56,59]) line(p(chimneyX,chimneyY+.551,z),p(chimneyX+.55,chimneyY+.551,z),"#aa8a6e67");
      }
    }
  }

  function roofCoversPlayer(b, player) {
    if (b.x + b.y + b.w + b.h - .5 <= player.x + player.y) return false;
    const [px, py] = p(player.x, player.y);
    const left = (b.x - b.y - b.h) * halfW, right = (b.x + b.w - b.y) * halfW;
    const top = (b.x + b.y) * halfH - 60, bottom = (b.x + b.y + b.w + b.h) * halfH - 30;
    return px >= left && px <= right && py >= top && py - 31 <= bottom;
  }

  // A label over an infected next to the survivor (combat: "Counter!", "Down: hit it!"...) is lifted above the survivor's head,
  // so a message never hides the player's sprite. Labels over the survivor themselves already sit at playerLabelZ.
  const playerLabelZ = 62, survivorHeight = 50;
  function clearOfSurvivor(m, player) {
    const [x, y, z, text] = m;
    if (x === player.x && y === player.y) return m;
    const k = Math.min(1, 1.2 / (camera.zoom || 1)), half = (String(text).length * 7.2 + 15) / 2 * k + 12;
    const [lx, ly] = p(x, y, z), [px, py] = p(player.x, player.y);
    if (Math.abs(lx - px) > half || ly - 10 * k > py || ly + 17 * k < py - survivorHeight) return m;
    const lifted = [...m];
    lifted[2] = z + (ly + 17 * k) - (py - survivorHeight) + 2;      // box bottom (arrow tip) just above the head
    return lifted;
  }

  function marker(x, y, z, text, color = "#ebc278", alpha = 1) {
    const [sx, sy] = p(x, y, z);
    // Labels keep one size on screen: zooming in enlarges the world, not the label over the survivor's head.
    const k = Math.min(1, 1.2 / (camera.zoom || 1));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(sx, sy); ctx.scale(k, k);
    ctx.fillStyle = "#111811dd";
    ctx.strokeStyle = color;
    ctx.font = "700 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const w = ctx.measureText(text).width + 15;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -10, w, 20, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 1);
    poly([[-3, 12], [3, 12], [0, 17]], color);
    ctx.restore();
    return {x:sx, y:sy, width:w * k};
  }

  // Frame cells share a native pixel grid and fixed equipment palettes.
  const actorFrames = new Map(), actorAtlases = [], strides = new WeakMap();
  const spriteWidth = 36, spriteHeight = 48, spriteGround = 46;
  const backpackCloth = "#985b40", backpackLight = "#c4875e";
  const backpackPixels = [
    "...#######...",
    "..#hhhhhhh#..",
    ".#hmmmmmmhh#.",
    "#hhmmmmmmhms#",
    "#mKKmmmmKKms#",
    "#mLLmmmmLLms#",
    "#mKKmmmmKKms#",
    "#mmmmmmmmms#",
    "#msshhhhssms#",
    "#msmmmmmsms#",
    "#msmmmmmsms#",
    "#mssssssssms#",
    "#mmmmmmmmmss#",
    ".#sssssssss#.",
    "..#########.."
  ];
  const backpackPalette = {
    "#":"#3b2822", h:backpackLight, m:backpackCloth, s:"#714534", K:"#513629", L:"#e0b784"
  };

  function survivorPalette(player) {
    const options = Data.survivorStyle;
    const colour = (key,fallback) => options[key].options[player[key]]?.color ?? fallback;
    const female = player.appearance === "female";
    return {
      skin:colour("skinTone","#bca383"),
      hair:colour("hairColor",female ? "#624c39" : "#413e35"),
      jacket:colour("jacketColor","#748d7a"),
      cut:player.hairStyle && player.hairStyle !== "default" ? player.hairStyle : female ? "tied" : "short",
      beard:player.beard === "full" || (player.beard !== "none" && !female)          // by appearance: men bearded
    };
  }

  function actorFrame(shirt, trousers, skin, hair, direction, pose, step, lift, pack, gesture, cut = "short") {
    const back = (direction & 2) !== 0, axial = (direction & 4) !== 0, profile = (direction & 8) !== 0;
    const showPack = back && pack && pose !== "dead";
    const key = [shirt, trousers, skin, hair, direction, pose, step, lift, showPack, gesture, cut].join("|");
    if (actorFrames.has(key)) return actorFrames.get(key);
    const index = actorFrames.size, slot = index % 128, page = Math.floor(index / 128);
    if (!actorAtlases[page]) {
      const canvas = document.createElement("canvas");
      canvas.width = 16 * spriteWidth;
      canvas.height = 8 * spriteHeight;
      actorAtlases[page] = canvas;
    }
    const canvas = actorAtlases[page], c = canvas.getContext("2d");
    const left = slot % 16 * spriteWidth, top = Math.floor(slot / 16) * spriteHeight;
    const mirrored = (direction & 1) !== 0;
    const ink = "#222a29", boot = "#3f3831";
    const jacketDark = tint(shirt,-28), jacketLight = tint(shirt,28);
    const jeanDark = tint(trousers,-19), jeanLight = tint(trousers,22);
    const skinDark = tint(skin,-32), skinLight = tint(skin,23);
    const rect = (x, y, w, h, color) => {
      const x0 = Math.max(0, x), y0 = Math.max(0, y);
      const x1 = Math.min(spriteWidth, x + w), y1 = Math.min(spriteHeight, y + h);
      if (x1 <= x0 || y1 <= y0) return;
      c.fillStyle = color;
      c.fillRect(left + (mirrored ? spriteWidth - x1 : x0),top+y0,x1-x0,y1-y0);
    };
    const shape = (points,color) => {
      const rows = points.map(([,y]) => y);
      for (let y = Math.max(0,Math.min(...rows)); y < Math.min(spriteHeight,Math.max(...rows)); y++) {
        const cuts = [];
        for (let i=0; i<points.length; i++) {
          const [x0,y0]=points[i], [x1,y1]=points[(i+1)%points.length];
          if ((y0>y+.5) !== (y1>y+.5)) cuts.push(x0+(x1-x0)*(y+.5-y0)/(y1-y0));
        }
        cuts.sort((a,b)=>a-b);
        for (let i=0; i+1<cuts.length; i+=2) {
          const start=Math.ceil(cuts[i]-.5), end=Math.ceil(cuts[i+1]-.5);
          rect(start,y,end-start,1,color);
        }
      }
    };
    let grip = null;
    if (pose === "dead") {
      shape([[3,42],[7,39],[17,40],[21,37],[29,38],[33,42],[30,45],[8,45]],ink);
      rect(7,41,10,3,trousers); rect(17,39,9,5,jacketDark);
      rect(24,40,3,2,shirt); rect(28,41,3,2,skinDark); rect(29,39,3,2,hair);
    } else {
      const strike = pose === "strike" || pose === "chase";
      const ready = pose === "ready";
      const running = pose === "run";
      const crouch = pose === "rest" ? 7 : pose === "sneak" ? 4 : running ? 1 : 0;
      const lean = pose === "hurt" ? -3 : strike ? [-2,1,3][gesture] : running ? 4 : pose === "sneak" ? 2 : 0;
      const x = 18 + (axial ? Math.sign(lean) : lean);
      const y = 15 + crouch - Number(lift !== 0) - (pose === "idle" ? gesture : 0);
      const hip = Math.min(34,y+14);
      const legs = profile ? [19,16] : [21,15];
      for (const [leg,root] of legs.entries()) {
        const stride = (leg ? step : -step) * (axial ? 1 : running ? 4 : 3);
        const knee = root + Math.round(stride*.6) + Number(crouch>0), foot = root + (axial ? 0 : stride);
        const depth = axial ? Math.min(0,Math.sign(stride)*(back ? -2 : 2)) : 0;
        const sole = 45 + depth - (lift === (leg ? -1 : 1) ? 3 : 0);
        const bend = Math.min(sole-4,hip+6);
        shape([[root-4,hip-2],[root+3,hip-2],[knee+3,bend],[foot+2,sole-3],
          [foot+5,sole-2],[foot+5,sole+1],[foot-4,sole+1],[foot-3,sole-4],[knee-3,bend]],ink);
        shape([[root-3,hip-1],[root+2,hip-1],[knee+2,bend],[foot+1,sole-4],
          [foot-2,sole-4],[knee-2,bend]],leg ? trousers : jeanDark);
        if (leg) {
          rect(knee-2,bend-2,3,2,jeanLight);
          rect(knee,bend-3,2,1,jeanLight);
        }
        rect(knee-1,bend,3,1,jeanLight);
        rect(knee,bend+1,2,1,jeanDark);
        rect(foot-2,sole-3,5,2,boot);
        rect(foot+1,sole-2,3,1,"#a58a6b");
        rect(foot-1,sole-3,2,1,"#b99b74");
        rect(foot-3,sole,7,1,"#65574a");
      }
      const swing = Math.sign(step);
      const armSwing = swing * (running ? 5 : 2);
      const farHand = x-(profile ? 5 : 9)+armSwing;
      const farY = Math.min(41,y+14-(running ? 4 : 1)*Math.max(0,swing));
      shape([[x-7,y],[x-4,y+2],[farHand+3,y+8],[farHand+2,farY+2],
        [farHand-2,farY+2],[farHand-2,y+7],[x-9,y+3]],ink);
      shape([[x-7,y+1],[x-5,y+2],[farHand+1,y+8],[farHand+1,farY-1],
        [farHand-1,farY-1],[farHand-1,y+7],[x-8,y+3]],jacketDark);
      rect(farHand-1,farY-1,2,2,skinDark);

      const torsoLeft = x - (profile ? 5 : 7), torsoRight = x + (profile ? 5 : 7);
      shape([[torsoLeft+1,y-2],[torsoRight-3,y-2],[torsoRight+1,y+1],[torsoRight-1,y+6],
        [x+4,hip],[x-5,hip],[torsoLeft+1,hip-4],[torsoLeft-1,y+2]],ink);
      shape([[torsoLeft+1,y-1],[torsoRight-4,y-1],[torsoRight-1,y+1],[torsoRight-2,y+6],
        [x+3,hip-1],[x-4,hip-1],[torsoLeft+2,hip-5],[torsoLeft,y+2]],shirt);
      shape([[torsoLeft+1,y],[torsoRight-4,y],[x+2,y+2],[x-4,y+3],[torsoLeft+1,y+2]],jacketLight);
      shape([[torsoRight-2,y+4],[x+4,y+9],[x+3,hip-1],[x-3,hip-1],[x+1,hip-4]],jacketDark);
      rect(x-3,hip-2,5,1,jacketDark);
      if (!back) {
        const zipper = x + (axial ? 0 : profile ? 3 : 1);
        rect(zipper,y+1,1,hip-y-4,jacketDark);
        rect(zipper,y+3,1,2,"#ded0ac");
        rect(x-4,y+5,3,1,jacketDark);
        rect(x-4,y+6,2,1,jacketLight);
        rect(x-5,y+2,1,1,"#c4ad80");
        rect(x-3,hip-4,2,1,jacketLight);
      }

      const handX = Math.min(32,strike ? x+[6,13,11][gesture] : x+(ready ? 11 : profile ? 5 : 8)-armSwing);
      const handY = strike ? y+[4,6,3][gesture] : ready ? y+5 : Math.min(41,y+14+swing-(running ? 3 : 0));
      const elbow = strike ? x+7 : x+(profile ? 4 : 7) - (running ? swing * 2 : 0);
      shape([[x+3,y],[x+7,y],[elbow+2,y+6],[handX+2,handY-1],
        [handX+2,handY+3],[handX-2,handY+3],[elbow-2,y+9],[x+2,y+3]],ink);
      shape([[x+3,y+1],[x+6,y+1],[elbow+1,y+6],[handX+1,handY-1],
        [handX-1,handY],[elbow-1,y+8]],shirt);
      rect(elbow,y+5,2,2,jacketLight);
      rect(elbow-1,y+7,2,1,jacketDark);
      rect(handX-1,handY-1,3,1,jacketDark);
      rect(handX-1,handY,3,2,skin);
      rect(handX-1,handY,1,1,skinLight);
      rect(handX+1,handY+1,1,1,skinDark);
      grip = [mirrored ? spriteWidth-handX-1 : handX+1, handY+1];

      // Draw the same bag above the back of the jacket, with no layers on the front.
      if (showPack) {
        const bagX = x-7, bagY = y-1;
        for (const [row,line] of backpackPixels.entries()) {
          for (let col=0; col<line.length; col++) {
            const color=backpackPalette[line[col]];
            if (color) rect(bagX+col,bagY+row,1,1,color);
          }
        }
      }
      const hx = x + (profile ? 2 : Number(!axial && !back)), hy = y-11;
      shape([[hx-5,hy+1],[hx-3,hy-1],[hx+3,hy-1],[hx+6,hy+2],[hx+6,hy+6],
        [hx+3,hy+10],[hx-3,hy+9],[hx-5,hy+6]],ink);
      shape([[hx-4,hy+2],[hx-2,hy],[hx+3,hy],[hx+5,hy+2],[hx+4,hy+6],
        [hx+2,hy+9],[hx-2,hy+8],[hx-4,hy+5]],back ? hair : skinDark);
      if (cut === "shaved") {
        rect(hx-3,hy+1,7,2,tint(hair,14));
        rect(hx-2,hy+1,4,1,tint(hair,31));
      } else {
        shape([[hx-4,hy+2],[hx-2,hy],[hx+3,hy],[hx+5,hy+2],[hx+2,hy+3],
          [hx-1,hy+3],[hx-3,hy+6],[hx-4,hy+5]],hair);
        shape([[hx-3,hy+1],[hx+2,hy],[hx+4,hy+2],[hx+1,hy+3],[hx-3,hy+3]],tint(hair,24));
        rect(hx-2,hy+1,3,1,tint(hair,38));
        if (cut === "wavy") {
          rect(hx-3,hy-1,3,2,hair);
          rect(hx+2,hy-1,2,2,hair);
          rect(hx-4,hy+3,2,2,tint(hair,17));
          rect(hx+3,hy+1,2,2,tint(hair,21));
        }
        if (cut === "tied") {
          const tie = axial && !back ? hx-6 : hx-5;
          shape([[tie,hy+4],[tie+3,hy+4],[tie+3,hy+7],[tie+1,hy+10],[tie-2,hy+10],[tie-1,hy+7]],hair);
          rect(tie,hy+6,2,1,"#a88c69");
          rect(tie-1,hy+8,1,2,tint(hair,18));
        }
      }
      if (back) {
        rect(hx-2,hy+8,4,1,skinDark);
        rect(hx-3,hy+9,6,1,jacketLight);
      } else if (axial) {
        shape([[hx-4,hy+4],[hx+4,hy+4],[hx+3,hy+7],[hx+2,hy+9],[hx-2,hy+9],[hx-3,hy+7]],skin);
        rect(hx-3,hy+5,2,1,ink); rect(hx+1,hy+5,2,1,ink);
        rect(hx-2,hy+6,4,1,skinLight);
        rect(hx-1,hy+8,2,1,skinDark);
      } else {
        shape([[hx,hy+3],[hx+4,hy+3],[hx+6,hy+6],[hx+4,hy+7],[hx+3,hy+9],
          [hx-1,hy+8],[hx-2,hy+6]],skin);
        rect(hx+(profile ? 3 : 2),hy+4,2,1,ink);
        rect(hx+2,hy+6,4,1,skinLight);
        rect(hx,hy+5,1,2,skinDark);
        rect(hx+1,hy+8,2,1,skinDark);
      }
      if (pose === "hurt" && !back) rect(hx-2,hy+7,2,1,"#a86452");
    }
    const frame = {canvas, left, top, grip};
    actorFrames.set(key, frame);
    return frame;
  }

  const woodGrip = "#775239", lightWood = "#b18a5a";
  const steel = "#747f80", lightSteel = "#a6b0ad", darkSteel = "#394446";
  const weaponArt = {
    bat: [[1,0,4,2,woodGrip],[5,-1,8,3,woodGrip],[6,-1,6,1,lightWood]],
    pipe: [[1,-1,11,2,steel],[10,-2,3,4,darkSteel],[11,-1,2,2,lightSteel]],
    flintknife: [[1,0,3,2,woodGrip],[4,-1,3,2,darkSteel],[6,-1,2,1,steel]],
    carvedspear: [[1,0,12,1,lightWood],[11,-1,3,3,lightWood],[14,0,2,1,lightWood]],
    spear: [[1,0,12,1,lightWood],[12,-1,3,3,steel],[15,0,1,1,lightSteel]],
    axe: [[1,0,10,2,woodGrip],[8,-3,4,4,darkSteel],[11,-4,2,5,lightSteel]],
    pistol: [[1,-2,7,2,darkSteel],[2,-3,6,1,steel],[2,0,2,3,darkSteel]],
    shotgun: [[-4,-1,6,3,woodGrip],[2,-2,8,2,darkSteel],[2,0,8,1,steel],[9,-1,3,2,lightWood],[-2,-1,2,1,lightWood]],
    leverrifle: [[-3,-1,5,3,woodGrip],[-2,-1,3,1,lightWood],[2,-2,4,3,darkSteel],[3,1,2,2,darkSteel],[6,-1,6,2,woodGrip],[6,-2,11,1,darkSteel],[16,-3,1,1,steel]],
    knife: [[1,0,2,2,woodGrip],[3,-1,4,2,lightSteel],[7,-1,1,1,steel]],
    machete: [[1,0,3,2,darkSteel],[4,-2,7,3,steel],[5,-2,7,1,lightSteel]],
    shovel: [[1,0,9,2,lightWood],[9,-2,4,5,steel],[12,-1,2,3,lightSteel]],
    golfclub: [[1,0,3,2,darkSteel],[4,0,9,1,steel],[12,0,3,3,lightSteel]],
    crowbar: [[1,0,11,2,"#87564a"],[11,-2,2,3,"#a56e5b"],[12,-2,2,1,lightSteel]],
    foundrymaul: [[1,0,11,2,woodGrip],[2,0,9,1,lightWood],[10,-3,5,7,darkSteel],[11,-3,3,1,lightSteel],[14,-2,1,5,steel]],
    hatchet: [[1,0,8,2,woodGrip],[7,-1,3,3,darkSteel],[9,-3,3,6,steel],[12,-2,1,4,lightSteel]],
    wrench: [[1,0,8,2,darkSteel],[2,0,6,1,steel],[8,-2,3,5,steel],[11,-2,2,1,lightSteel],[11,2,2,1,lightSteel]],
    fryingpan: [[1,0,7,2,darkSteel],[7,-2,7,6,darkSteel],[8,-3,5,1,steel],[8,4,5,1,steel],[13,-1,2,4,steel],[9,-1,3,3,"#4c5553"]],
    broom: [[1,0,11,1,lightWood],[11,-2,2,5,woodGrip],[13,-3,3,7,"#9e7643"],[14,-2,2,1,"#d1ae6a"],[14,1,2,1,"#c79b59"]],
    harpoon: [[1,0,15,1,lightWood],[14,-1,3,3,darkSteel],[17,-2,2,5,steel],[18,0,2,1,lightSteel],[16,-3,2,1,steel],[16,3,2,1,steel]],
    torch: [[1,0,8,2,woodGrip],[8,-1,3,3,"#4a3a2b"],[10,-3,3,3,"#d6561f"],[11,-4,2,3,"#f2a23a"],[12,-3,1,1,"#ffe08a"]],
    rollingpin: [[1,0,13,1,lightWood],[3,-2,8,5,woodGrip],[4,-2,6,1,lightWood],[4,2,6,1,"#825132"]]
  };
  const weaponSprites = new Map();
  const weaponAngles = [-1.15, -.45, .38, .95, 0, -.25, 1.28, -1.9, -.35, 1.2];   // 7-9: overhead chop (raised, mid, down)
  const chopWeapons = new Set(["axe", "hatchet", "foundrymaul"]);
  const guns = new Set(["pistol", "leverrifle", "shotgun"]);                                      // aimed and fired: no swing
  const chopPhase = t => t > .17 ? 7 : t > .09 ? 8 : 9;                                // swing time left -> chop phase
  // Per-weapon player sheets (tools/pixelforge anim WEAPON_ANIMS): the weapon is drawn in the sprite, so drawHeldWeapon is skipped.
  // strike_bat and the wield_* melee sheets: 0 guard, 1 raised, 2 swing (contact), 3 follow-through. fire_pistol: 0 aim (the shot), 1 recoil, 2 settling, 3 aim.
  const weaponAnims = {bat: "strike_bat", pistol: "fire_pistol", shotgun: "fire_shotgun", leverrifle: "fire_rifle",
    pipe: "wield_pipe", golfclub: "wield_golfclub", machete: "wield_machete", axe: "wield_axe"};   // crowbar, shovel, knife, spear: generic strike (drawn sheets detach the weapon)
  const weaponAnim = (id, generic, frame) => weaponAnims[id] ? [weaponAnims[id], frame, generic] : generic;
  const weaponExtent = 36;

  function drawHeldWeapon(id, x, y, side, phase) {
    const art = weaponArt[id];
    if (!art) return;
    const key = id + ":" + side + ":" + phase;
    let sprite = weaponSprites.get(key);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = sprite.height = weaponExtent;
      const c = sprite.getContext("2d"), pivot = weaponExtent / 2;
      const angle = weaponAngles[phase], cos = Math.cos(angle), sin = Math.sin(angle);
      for (const [left, top, w, h, color] of art) {
        c.fillStyle = color;
        for (let dy = top; dy < top + h; dy++) for (let dx = left; dx < left + w; dx++) {
          c.fillRect(pivot + side * Math.round(dx * cos - dy * sin),
            pivot + Math.round(dx * sin + dy * cos), 1, 1);
        }
      }
      if (guns.has(id) && phase === 5) {                       // muzzle flash at the end of the barrel
        const reach = id === "leverrifle" ? 16 : 10;
        c.fillStyle = "#e59f52";
        c.fillRect(pivot + side * reach - 1, pivot - 6, 3, 3);
        c.fillStyle = "#ffdf98";
        c.fillRect(pivot + side * reach, pivot - 5, 1, 1);
      }
      weaponSprites.set(key, sprite);
    }
    ctx.drawImage(sprite, x - weaponExtent / 2, y - weaponExtent / 2);
  }

  const weaponIcons = new Map();
  function weaponIcon(id) {
    if (!Object.hasOwn(weaponArt,id)) return "";
    if (!weaponIcons.has(id)) {
      const canvas = document.createElement("canvas"), left = Math.min(0, ...weaponArt[id].map(r => r[0]));   // the rifle stock starts behind the grip
      canvas.width = Math.max(34, 2 * Math.max(...weaponArt[id].map(r => r[0] + r[2])) - 2 * left);
      canvas.height = 20;
      const icon = canvas.getContext("2d");
      for (const [x,y,w,h,color] of weaponArt[id]) {
        icon.fillStyle = color;
        icon.fillRect((x-left)*2,(y+5)*2,w*2,h*2);
      }
      weaponIcons.set(id,canvas.toDataURL());
    }
    return weaponIcons.get(id);
  }

  const zombieAtlasLink = document.getElementById("micro-zombie-atlas");
  let zombieAtlas, mirroredZombieAtlas;
  const zombieWidth = 24, zombieHeight = 40;

  function drawZombieSprite(zombie, x, y, scale, direction, stride, clock) {
    if (!zombieAtlasLink?.href || typeof Image !== "function") return false;
    // Five views per pose, with the three side-facing views mirrored in the cache.
    const viewCount = 5, columns = 28, rows = 4 * viewCount, width = zombieWidth, height = zombieHeight;
    const back = (direction & 2) !== 0, axial = (direction & 4) !== 0;
    const facesLeft = (direction & 1) !== 0;
    const view = axial ? (back ? 4 : 0) : direction & 8 ? 2 : back ? 3 : 1;
    if (!zombieAtlas) {
      zombieAtlas = new Image();
      zombieAtlas.src = zombieAtlasLink.href;
    }
    if (zombieAtlas.naturalWidth !== columns * width || zombieAtlas.naturalHeight !== rows * height) return false;
    let atlas = zombieAtlas;
    if (facesLeft) {
      if (!mirroredZombieAtlas) {
        mirroredZombieAtlas = document.createElement("canvas");
        mirroredZombieAtlas.width = columns * width;
        mirroredZombieAtlas.height = rows * height;
        const mirror = mirroredZombieAtlas.getContext("2d");
        mirror.translate(mirroredZombieAtlas.width, 0);
        mirror.scale(-1, 1);
        mirror.drawImage(zombieAtlas, 0, 0);
      }
      atlas = mirroredZombieAtlas;
    }
    // Spawn phase is persisted in saves and keeps each infected's outfit stable.
    const phase = Number.isFinite(zombie.phase) ? zombie.phase : 0;
    const outfit = clamp(Math.floor(phase * 7 / 8), 0, 6);
    let row = 0, frame = Math.floor(Math.max(0, clock + phase) * 4) % 4;
    if (zombie.flash > 0) {
      row = 3;
      frame = zombie.flash > .18 ? 0 : zombie.flash > .10 ? 1 : zombie.flash > .04 ? 2 : 3;
    } else if (zombie.windup > 0 || zombie.swing > 0) {
      row = 2;
      frame = zombie.windup > .16 ? 0 : zombie.windup > 0 ? 1 : zombie.swing > .08 ? 3 : 2;
    } else if (zombie.moving) {
      row = 1;
      frame = Math.floor(stride * 4);
    }
    const column = outfit * 4 + frame;
    ctx.drawImage(atlas, (facesLeft ? columns - 1 - column : column) * width, (row * viewCount + view) * height, width, height,
      Math.round(x - width / 2 * scale), Math.round(y - (height - 2) * scale),
      Math.round(width * scale), Math.round(height * scale));
    return true;
  }

  // 8-direction character atlases (game/assets/characters, one row of 8 cells per character, order N NE E SE S SW W NW).
  // Idle is one static pose per direction; walking uses a baked 8-frame cycle (legs and forearms rotated about their joints),
  // and strike / recoil stay procedural (lunge, recoil). Until the atlas has loaded, or when it cannot
  // (single.html has no asset folder), the old zombie atlas / procedural sprites are drawn instead. Debug: ?chars=off|mini|game|hd.
  const charTiers = {mini: 1, game: .5, hd: .25};      // world-size multiplier: the mini tier is the 40 px reference
  const charVectors = [[0, -1], [.7, -.7], [1, 0], [.7, .7], [0, 1], [-.7, .7], [-1, 0], [-.7, -.7]];
  const charImages = new Map(), charEntries = new Map();
  let charHand = null;                               // screen position of the weapon hand of the sprite drawn last (player only)
  let charTip = null;                                // screen position of the drawn muzzle of the sprite drawn last (per-weapon sheet)
  let playerMuzzle = null;                           // the player's charTip this frame, where drawShot puts the flash
  let charAnim = null;                               // baked player animation of the sprite drawn last ("strike", "run"...), or null
  let charTier = "mini", charState = 0;              // 0 not started, 1 loading, 2 ready, -1 unavailable
  // ?debugSprites=1: a line on the canvas says, each frame, whether the survivor's sprite was drawn (diagnosis of missing sprites).
  const debugSprites = typeof location !== "undefined" && /[?&]debugSprites=1\b/.test(location.search);
  let playerDebug = null;
  // Sprites must survive a deploy (playtest: they vanished after an update until a reload). The index is revalidated and its
  // fingerprint goes on every sheet URL, so a page never mixes a new index with old cached sheets; a failed index or sheet
  // download is retried with backoff instead of leaving the game without sprites until the page is reloaded.
  let charVersion = "", indexTries = 0, indexRetryAt = 0;
  const sheetTries = new Map();
  const fingerprint = text => { let h = 5381; for (let i = 0; i < text.length; i++) h = (h * 33 ^ text.charCodeAt(i)) >>> 0; return h.toString(36); };
  try {
    const wanted = /[?&]chars=(off|mini|game|hd)\b/.exec(location.search)?.[1];
    if (wanted) charTier = wanted;
  } catch {}
  // Mix of plain infected, as [character, weight]. The two cut-off-arm variants show up "sometimes" (2 of 9 here): edit the weights.
  const plainInfected = [["walker", 4], ["limping", 2], ["elderly_female", 1], ["missing_left_arm", 1], ["missing_right_forearm", 1]];
  const plainTotal = plainInfected.reduce((sum, [, weight]) => sum + weight, 0);
  function pickPlainInfected(phase) {
    let t = phase * plainTotal;
    for (const [id, weight] of plainInfected) { if (t < weight) return id; t -= weight; }
    return plainInfected[0][0];
  }
  const infectedByOutfit = {worker: "construction", medic: "paramedic", patrol: "police", hiker: "hiker"};
  // The big infected ("brute" kind) are obese men and women. The muscular Brute sprite is kept for mutated infected: kind "mutant"
  // (nothing spawns it yet).
  const bigInfected = ["obese_male", "obese_female"];
  const bigKind = kind => kind === "brute" || kind === "bloater";
  const bossScale = 1.14;
  // Special infected borrow existing sprites (crawler, elderly_female, obese_*, police); lookKinds below gives them their own colours.

  // Player customisation on top of the sprites: skin, hair and jacket are recoloured from region masks when the atlas loads
  // (target colour x source brightness, so the shading survives). Masks and reference colours come from index.json (recolor).
  const recoloured = new Map();
  const hexRgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  // returns the recoloured canvas, undefined while the mask is still loading, null if it cannot be done (use the plain atlas)
  // colours: [skin, hair, jacket, beard?]; mask value 128 is the beard (pixelforge beard). Clean-shaven (beard = skin) keeps
  // only a hint of the beard's shading so the jaw reads as skin, not as pale stubble.
  const BEARD_MASK = 128;
  const recolourRetryAt = new Map();
  function recolouredAtlas(img, maskFile, refs, colours, shaven = false) {
    const key = maskFile + "|" + colours.join("|") + (shaven ? "|shaven" : "");
    if (recoloured.has(key)) return recoloured.get(key);
    if ((recolourRetryAt.get(key) ?? 0) > Date.now()) return null;
    const mask = charImage(maskFile);
    if (mask.naturalWidth !== img.naturalWidth || mask.naturalHeight !== img.naturalHeight) return undefined;
    let out = null;
    try {
      const w = img.naturalWidth, h = img.naturalHeight;
      const canvas = document.createElement("canvas"), side = document.createElement("canvas");
      canvas.width = side.width = w; canvas.height = side.height = h;
      const c = canvas.getContext("2d"), m = side.getContext("2d");
      c.drawImage(img, 0, 0); m.drawImage(mask, 0, 0);
      const pix = c.getImageData(0, 0, w, h), regions = ["skin", "hair", "jacket"];
      const md = m.getImageData(0, 0, w, h).data, d = pix.data;
      const lum = (r, g, b) => .299 * r + .587 * g + .114 * b;
      for (let i = 0; i < d.length; i += 4) {
        const beard = Math.abs(md[i] - BEARD_MASK) <= 10;
        const region = beard ? (colours[3] ? 4 : 2) : Math.round(md[i] / 85);
        if (!region || d[i + 3] === 0) continue;
        const target = colours[region - 1], ref = (beard && refs.beard) || refs[regions[Math.min(region, 3) - 1]];
        const raw = lum(d[i], d[i + 1], d[i + 2]) / lum(ref[0], ref[1], ref[2]);
        const ratio = beard && shaven ? Math.min(1.06, Math.max(.86, raw ** .3)) : Math.min(1.7, Math.max(.35, raw));
        d[i] = Math.min(255, target[0] * ratio); d[i + 1] = Math.min(255, target[1] * ratio); d[i + 2] = Math.min(255, target[2] * ratio);
      }
      c.putImageData(pix, 0, 0);
      out = canvas;
    } catch {}
    if (out) recoloured.set(key, out); else recolourRetryAt.set(key, Date.now() + 3000);   // a failed recolour is tried again, never kept
    return out;
  }

  // Zombie looks (tools/pixelforge looks): no two infected look alike. Each one picks clothes, skin, hair and blood from its
  // spawn phase (same infected, same look, also as a corpse). index.json gives every palette colour of the sprite a region,
  // per body zone [head, torso, legs, feet] cut by lines in pixels above the feet, so walk and reach frames follow. Each atlas
  // is recoloured once per look (target colour x the pixel's brightness relative to the region's mean: shading survives).
  // A few new sheets per frame and a capped cache; until a sheet is made, the sprite shows its own colours.
  const lookRegions = [null, "skin", "hair", "top", "bottom", "blood"];   // region numbers 1-5 of index.json looks
  const lookColours = {                                     // [colour, weight]; null keeps the colour as drawn
    skin: [["#7f9c6b", 4], ["#8e958d", 3], ["#b3b5a1", 2], ["#8f7e96", 2], [null, 2]],   // greenish, grey, pale, purplish
    hair: [["#2a2523", 3], ["#45322a", 3], ["#6a4a34", 2], ["#7c3f2a", 1], ["#a38a5b", 1], ["#86837d", 2], ["#bdb8ad", 1], [null, 2]],
    top: [["#34425c", 2], ["#4a6684", 2], ["#6b2f35", 2], ["#8a3b33", 1], ["#3d5a3e", 2], ["#676a3d", 2], ["#9b7f38", 1], ["#6d4f37", 2],
      ["#8b7f60", 1], ["#707270", 2], ["#3a3c41", 2], ["#5a3f5c", 1], ["#3c6a68", 1], ["#b2aa92", 1], ["#975a2e", 1], [null, 3]],
    bottom: [["#3e5274", 4], ["#2c3a54", 3], ["#2b2b2f", 2], ["#5d5f62", 2], ["#847657", 2], ["#5c4836", 1], ["#545a3a", 1], [null, 3]],
    blood: [["#4b2a22", 3], [null, 4], ["#8e171b+", 3]]     // dried, as drawn, fresh ("+": the stain colours turn to blood too)
  };
  const lookOwn = {                                         // per sprite: other choices, or null = always as drawn (uniforms)
    elderly_female: {hair: [["#86837d", 3], ["#a19d95", 3], ["#c4c0b6", 2], [null, 2]],
      top: [["#9b7f38", 2], ["#6b2f35", 2], ["#5a3f5c", 2], ["#676a3d", 1], ["#b2aa92", 1], ["#4a6684", 1], [null, 3]],
      bottom: [["#5d5f62", 2], ["#3a3c41", 2], ["#34425c", 1], ["#5c4836", 1], ["#545a3a", 1], [null, 3]]},
    obese_female: {top: null, hair: null, bottom: [["#5a3f5c", 2], ["#3d5a3e", 1], ["#6b2f35", 2], ["#34425c", 2], ["#707270", 1], ["#9b7f38", 1], [null, 3]]},
    hiker: {top: [["#3d5a3e", 3], ["#8a3b33", 2], ["#975a2e", 1], ["#34425c", 2], ["#3c6a68", 2], ["#9b7f38", 1], [null, 3]]},
    police: {top: null, bottom: null}, paramedic: {top: null, bottom: null}, construction: {top: null, bottom: null},
    obese_male: {bottom: null}
  };
  const lookKinds = {                                       // special infected (by kind): their own scheme on the sprite they borrow
    screamer: {skin: [["#cfcab9", 1]], hair: [["#e6e2d8", 2], ["#bdb8ad", 1]], top: [["#b2aa92", 1], ["#8b7f60", 1], ["#707270", 1]],
      bottom: [["#5d5f62", 1], ["#3a3c41", 1]], blood: [["#8e171b+", 1]]},                     // pale, white hair, fresh blood
    bloater: {skin: [["#9aae4f", 2], ["#a9b45c", 1], ["#86a04a", 1]], top: [["#676a3d", 1], ["#8b7f60", 1], ["#545a3a", 1]],
      bottom: [["#3a3c41", 1], ["#545a3a", 1]], blood: [["#4b2a22", 1], ["#8e171b+", 1]]},     // sickly yellow-green, stained
    armored: {top: [["#4b5563", 1]], bottom: [["#2f343c", 1]]}                                // riot gear: slate steel over the uniform
  };
  // Infected types by recolour: a job you tell at a glance, on the sprites that fit it. About a quarter of the infected of the listed
  // outfits wear one (picked from the spawn phase); an outfit with the job's name always does.
  const lookJobs = {
    prisoner: {from: ["plain", "watch"], sprites: ["walker", "limping", "missing_left_arm", "missing_right_forearm"],
      top: [["#bd5f2a", 1]], bottom: [["#b35a29", 1]]},                                         // orange jumpsuit
    soldier: {from: ["plain", "watch", "hiker"], sprites: ["walker", "hiker", "missing_right_forearm", "limping"],
      top: [["#566139", 1]], bottom: [["#4c5434", 1]], hair: [["#2a2523", 2], ["#45322a", 1]]},  // olive drab
    doctor: {from: ["plain", "medic"], sprites: ["walker", "paramedic", "elderly_female", "limping"],
      top: [["#d0d1c9", 1]], bottom: [["#4f7f7a", 2], ["#3e5274", 1], [null, 1]]},             // white coat over scrubs
    firefighter: {from: ["plain", "watch"], sprites: ["walker", "limping", "missing_left_arm", "missing_right_forearm"],
      top: [["#a8873a", 1]], bottom: [["#9a7c36", 1]]},                                         // turnout gear
    cook: {from: ["plain", "watch"], sprites: ["walker", "missing_left_arm", "missing_right_forearm", "limping"],
      top: [["#dad7cc", 1]], hair: [["#e2dfd6", 1]], bottom: [["#3a3c41", 1]]}                  // whites and a cap
  };
  const lookJobShare = .25;
  const lookTables = new Map(), lookBases = new Map(), lookSheets = new Map(), lookPicks = new Map();
  let lookBudget = 0, lookFrame = 0;
  const lookLimit = () => charTier === "mini" ? 64 : 24;   // recoloured sheets kept (a mini walk sheet is ~0.3 MB)
  const lookLum = c => .299 * c[0] + .587 * c[1] + .114 * c[2];

  function lookTable(entry) {                               // index.json looks of this tier -> colour map, zone lines, region means
    if (lookTables.has(entry.id)) return lookTables.get(entry.id);
    const looks = entry.looks?.[charTier];
    let table = null;
    if (looks) {
      const colours = new Map(), refLum = lookRegions.map(name => name && looks.refs[name] ? Math.max(1, lookLum(looks.refs[name])) : 0);
      const present = new Set();
      for (const [hex, region] of Object.entries(looks.colors)) {
        colours.set(parseInt(hex, 16), region);
        for (const r of String(region)) if (+r && refLum[+r]) present.add(+r);
      }
      table = {colours, lines: looks.lines, refLum, present, stains: new Set((looks.stains ?? []).map(hex => parseInt(hex, 16)))};
    }
    lookTables.set(entry.id, table);
    return table;
  }

  function lookRandom(phase, salt) {                        // 0..1, stable per infected and per choice
    let h = Math.imul(((phase * 1e6) | 0) ^ Math.imul(salt, 0x9e3779b1), 0x85ebca6b);
    h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  function lookJob(id, outfit = "plain", phase = 0) {      // the job look of this infected (prisoner, soldier...), or null
    if (lookJobs[outfit]) return outfit;
    if (lookRandom(phase, 11) >= lookJobShare) return null;
    const fits = Object.keys(lookJobs).filter(job => lookJobs[job].from.includes(outfit) && lookJobs[job].sprites.includes(id));
    return fits.length ? fits[Math.floor(lookRandom(phase, 12) * fits.length)] : null;
  }

  function infectedLook(id, kind, outfit, phase, table) {
    const key = id + ":" + kind + ":" + outfit + ":" + phase;
    let look = lookPicks.get(key);
    if (look) return look;
    const job = lookKinds[kind] ? null : lookJob(id, outfit, phase);   // special infected keep their own scheme
    const own = lookOwn[id] ?? {}, special = lookKinds[kind] ?? lookJobs[job] ?? {}, colours = [null], names = [];
    let bloody = false;
    for (let r = 1; r < lookRegions.length; r++) {
      const name = lookRegions[r], list = name in special ? special[name] : name in own ? own[name] : lookColours[name];
      let pick = null;
      if (list && (table.present.has(r) || r === 5 && table.stains.size)) {
        let total = 0;
        for (const [, w] of list) total += w;
        let t = lookRandom(phase, r) * total;
        pick = list.find(([, w]) => (t -= w) < 0)?.[0] ?? null;
      }
      if (pick?.endsWith("+")) { bloody = true; pick = pick.slice(0, -1); }
      else if (r === 5 && !table.present.has(5)) pick = null;   // no blood drawn on this sprite: only the stains can show it
      colours.push(pick ? hexRgb(pick) : null);
      names.push(pick ? pick + (bloody && r === 5 ? "+" : "") : "-");
    }
    look = {colours, bloody, job, key: names.join("")};
    if (lookPicks.size > 1024) lookPicks.clear();
    lookPicks.set(key, look);
    return look;
  }

  // Once per atlas: its pixels, and the region (+8: a stain colour) and brightness (x64, relative to the region's mean)
  // of every pixel.
  function lookBase(img, src, table) {
    let base = null;
    try {
      const w = img.naturalWidth, h = img.naturalHeight, canvas = document.createElement("canvas");
      canvas.width = w; canvas.height = h;
      const c = canvas.getContext("2d");
      c.drawImage(img, 0, 0);
      const data = c.getImageData(0, 0, w, h).data, region = new Uint8Array(w * h), bright = new Uint8Array(w * h);
      const ch = src.cell[1], feet = src.anchor[1], [neck, hip, ankle] = table.lines;
      for (let p = 0, i = 0; p < w * h; p++, i += 4) {
        if (!data[i + 3]) continue;
        const rgb = data[i] << 16 | data[i + 1] << 8 | data[i + 2];
        let r = table.colours.get(rgb);
        if (typeof r === "string") {                     // one region per zone: "2044" = hair on the head, legs and feet trousers
          const up = feet - Math.floor(p / w) % ch;
          r = +r[up >= neck ? 0 : up >= hip ? 1 : up >= ankle ? 2 : 3];
        }
        if (!r || !table.refLum[r]) continue;
        region[p] = r | ((r === 3 || r === 4) && table.stains.has(rgb) ? 8 : 0);
        bright[p] = Math.min(255, Math.round(64 * lookLum([data[i], data[i + 1], data[i + 2]]) / table.refLum[r]));
      }
      base = {w, h, data, region, bright};
    } catch {}
    return base;
  }

  function paintLook(base, look) {
    const {w, h, data, region, bright} = base, colours = look.colours;
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const c = canvas.getContext("2d"), out = c.createImageData(w, h), d = out.data;
    d.set(data);
    const paint = (p, t) => {
      const k = bright[p] / 64, i = p * 4;
      d[i] = t[0] * k; d[i + 1] = t[1] * k; d[i + 2] = t[2] * k;
    };
    const splash = look.bloody ? colours[5] : null;         // a bloody look: the stain colours of the clothes turn to blood
    for (let p = 0; p < w * h; p++) {
      const r = region[p], t = r & 8 && splash ? splash : colours[r & 7];
      if (t) paint(p, t);
    }
    c.putImageData(out, 0, 0);
    return canvas;
  }

  // The atlas to draw for this infected: its own look, or the plain atlas while that is not ready (or for the bosses).
  function infectedSheet(img, src, entry, a) {
    const table = lookTable(entry);
    if (!table) return img;
    const look = infectedLook(entry.id, a.kind, a.outfit, Number.isFinite(a.phase) ? a.phase : 0, table);
    const key = src.file + "|" + look.key, hit = lookSheets.get(key);
    if (hit) { hit.used = lookFrame; return hit.canvas; }
    if (lookBudget <= 0) return img;
    let base = lookBases.get(src.file);
    if (base === undefined) { lookBudget--; base = lookBase(img, src, table); lookBases.set(src.file, base); }
    if (!base || lookBudget <= 0) return img;
    if (lookSheets.size >= lookLimit()) {                   // full: drop the sheet unused for longest, if not used lately
      let old = null;
      for (const [k, v] of lookSheets) if (lookFrame - v.used > 90 && (!old || v.used < lookSheets.get(old).used)) old = k;
      if (!old) return img;
      lookSheets.delete(old);
    }
    lookBudget--;
    const canvas = paintLook(base, look);
    canvas.look = key;                                      // "<atlas file>|<skin hair top bottom blood>": for tests and debugging
    lookSheets.set(key, {canvas, used: lookFrame});
    return canvas;
  }

  function characterFor(a, isPlayer) {
    if (isPlayer) return a.appearance === "female" ? "survivor_female" : "protagonist";
    if (a.kind === "pierwoman") return "woman";      // the story bosses of FatHill
    if (a.kind === "david") return "david";
    if (a.kind === "vic") return "friend";
    if (a.kind === "pip") return "pip";
    if (a.stats) {                                    // infected: kind, then outfit, then a stable pick from the spawn phase
      if (a.kind === "runner") return "runner";
      if (a.kind === "mutant") return "brute";
      if (a.kind === "crawler") return "crawler";
      if (a.kind === "screamer") return "elderly_female";
      if (a.kind === "armored") return "police";
      if (bigKind(a.kind)) return bigInfected[Math.floor((Number.isFinite(a.phase) ? a.phase : 0) * 997) % bigInfected.length];
      const phase = Number.isFinite(a.phase) ? a.phase : 0;
      return infectedByOutfit[a.outfit] ?? pickPlainInfected(phase % 1);
    }
    return a.id === "eva" ? "eva" : null;
  }

  // Story bosses (tools/pixelforge bosses): the coat or vest is off once the guard is broken; Vic's helmet locked while guarded.
  // The variant atlas has the cells of the original; until it is loaded the original stands in.
  function bossVariant(a, entry) {
    const v = entry.variants;
    if (!v || !a.stats?.boss) return null;
    return a.kind === "vic" ? (a.guard ? v.locked : null) : a.guard === false ? v.bare : null;
  }

  // Bosses stand a little taller than the infected around them, so they read at a glance on a phone.
  // Share of a boss's guard still standing (1 = untouched); Vic's locked helmet takes no damage, so it stays full.
  function bossGuardLeft(a) {
    if (a.kind === "vic") return 1;
    const max = a.kind === "pip" ? Data.pipFight?.guardDamage : Data.fatHill?.guardDamage;
    return max ? Math.max(0, 1 - (a.guardDmg ?? 0) / max) : 1;
  }
  const actorScale = a => bigKind(a.kind) ? 1.28 : a.kind === "runner" ? .94 : a.stats?.boss ? bossScale : 1;

  function charImage(file) {
    let img = charImages.get(file);
    if (!img) {
      img = new Image();
      const tries = sheetTries.get(file) ?? 0;
      // A failed sheet (dropped connection, or a deploy in progress) is asked for again after 2, 4, 8... s, capped at 30 s, for as long as the page runs.
      img.onerror = () => { sheetTries.set(file, tries + 1); setTimeout(() => { if (charImages.get(file) === img) charImages.delete(file); }, Math.min(30000, 2000 * 2 ** Math.min(tries, 4))); };
      img.src = "assets/characters/" + file + (charVersion ? "?v=" + charVersion + (tries ? "-" + tries : "") : "");
      charImages.set(file, img);
    }
    return img;
  }

  // Rest poses (Pixel Lab sheet, tools/pixelforge poses): sitting on a seat, lying on a bed, head out of a sleeping bag.
  let restPoses = null, deferredPose = null;
  const seatKinds = new Set(["sofa", "armchair", "chair"]);
  function restPoseFor(state, a) {
    const near = kinds => state.world.objects.filter(o => o.active && kinds(o) && Math.hypot(o.x - a.x, o.y - a.y) < 1.6)
      .sort((m, n) => Math.hypot(m.x - a.x, m.y - a.y) - Math.hypot(n.x - a.x, n.y - a.y))[0];
    const wake = state.wakePose && state.elapsed < state.wakePose.until && !a.moving ? state.wakePose : null;
    if (!a.resting && !wake) return null;
    const gear = wake?.gear;
    if (gear === "bag") return {pose: "bag", x: wake.x, y: wake.y, lift: 0};
    const bed = near(o => o.action === "bed");
    if (bed?.kind === "tent") return {pose: "bag", x: bed.x + .35, y: bed.y + .55, lift: 0};
    if (bed && (a.resting || gear)) return {pose: "lie", x: bed.x, y: bed.y + .04, lift: 13, fit: .9};   // beds run along world y, pillow at the far end
    const seat = a.resting && near(o => seatKinds.has(o.kind));
    if (seat) return {pose: "sit", x: seat.x, y: seat.y, lift: 9};
    if (a.sleeping || wake) return {pose: "lie", x: a.x, y: a.y, lift: 0};   // no bed, bag or seat: asleep on the bare floor
    return null;
  }

  // Something drawn after the player hides them: a wall tile or tall solid furniture just in front (screen-below) of them.
  const tallFurniture = new Set(["wardrobe", "fridge", "shelf", "cupboard", "locker", "bookcase", "sideboard", "generator", "tent", "car", "vending"]);   // vending: LCZ-018A, the Arcade shop hid the survivor
  function occluded(world, a) {
    const tx = Math.floor(a.x), ty = Math.floor(a.y);
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) {
      const t = World.tileAt(world, tx + dx, ty + dy);
      if (t && t.solid && (t.kind === "wall" || t.surface === "rock")) return true;
    }
    return world.objects.some(o => o.active && o.solid && tallFurniture.has(o.kind) && o.x + o.y > a.x + a.y && Math.abs(o.x - a.x) < 1.4 && Math.abs(o.y - a.y) < 1.4);
  }

  function drawPropSprite(name, x, y) {
    const set = restPoses?.props, sprite = set?.sprites[name];
    if (!sprite) return false;
    const img = charImage(set.file);
    if (!img.naturalWidth) return false;
    const size = {tent: 1.7}[name] ?? 1;            // the sheet drew the tent at figure scale; a two-person tent is bigger
    const z = charTiers.hd * restPoses.scale * size, [sx, sy] = p(x, y), [rx, ry, w, h] = sprite.rect;
    ctx.drawImage(img, rx, ry, w, h, Math.round(sx - sprite.anchor[0] * z), Math.round(sy - sprite.anchor[1] * z), Math.round(w * z), Math.round(h * z));
    return true;
  }

  function drawRestPose(a, rest, scale) {
    const set = restPoses?.[a.appearance === "female" ? "f" : "m"], sprite = set?.sprites[rest.pose];
    if (!sprite) return false;
    const img = charImage(set.file);
    if (!img.naturalWidth) return false;
    let sheet = img;
    const pal = survivorPalette(a);
    const hair = pal.cut === "shaved" ? mixRgb(hexRgb(pal.skin), [40, 30, 28], .45) : hexRgb(pal.hair);
    const jacket = hexRgb(a.gear?.body === "raincoat" ? "#9b8652" : pal.jacket);
    const tinted = recolouredAtlas(img, set.mask, set.refs, [hexRgb(pal.skin), hair, jacket, pal.beard ? hexRgb(pal.hair) : hexRgb(pal.skin)], !pal.beard);
    if (tinted === undefined) return false;
    sheet = tinted || img;
    const z = scale * charTiers.hd * restPoses.scale * (rest.fit ?? 1), [sx, sy] = p(rest.x, rest.y, rest.lift);
    const [rx, ry, w, h] = sprite.rect;
    if (rest.pose === "sit") {
      ctx.drawImage(sheet, rx, ry, w, h, Math.round(sx - sprite.anchor[0] * z), Math.round(sy - sprite.anchor[1] * z), Math.round(w * z), Math.round(h * z));
      return true;
    }
    ctx.save();                                       // lying figures follow the bed: the world y axis on screen, head on the pillow
    ctx.translate(Math.round(sx), Math.round(sy));
    ctx.scale(-1, 1);
    ctx.rotate(Math.atan2(halfH, halfW));
    ctx.drawImage(sheet, rx, ry, w, h, -Math.round(sprite.anchor[0] * z), -Math.round(sprite.anchor[1] * z), Math.round(w * z), Math.round(h * z));
    ctx.restore();
    return true;
  }

  function charactersReady() {
    if (charState < 0 || charTier === "off" || typeof Image !== "function" || typeof fetch !== "function") return false;
    if (charState === 0 && Date.now() >= indexRetryAt) {
      charState = 1;
      // No index (offline, or a deploy in progress): try again after 2, 4, 8... s, capped at 30 s. Never gives up: the page says so after 3 failures.
      const failed = () => { indexTries++; charState = 0; indexRetryAt = Date.now() + Math.min(30000, 1000 * 2 ** Math.min(indexTries, 5)); };
      try {
        fetch("assets/characters/index.json", {cache: "no-cache"}).then(r => { if (r.ok === false) throw new Error("index " + r.status); return r.json(); }).then(index => {
          if (!Array.isArray(index?.characters)) throw new Error("bad index");
          charVersion = fingerprint(JSON.stringify(index));
          for (const c of index.characters) charEntries.set(c.id, c);
          restPoses = index.poses ?? null;
          charState = 2;
          preloadCharacters();
        }).catch(failed);
      } catch { failed(); }
      return false;
    }
    if (restSheets) preloadRest();
    return charState === 2;
  }

  // Start decoding every atlas (and the player's recolour masks) of the tier now, so a sprite never drops to the procedural
  // figure, or to another pose, the first time an animation plays (seconds on a slow connection).
  // The idle and walk sheets (and their masks) come first; the other animations only once those are in (or after 4 s), so the
  // sheets every actor needs are not queued behind a hundred others.
  let restSheets = null, restAt = 0, veilUntil = 0;
  function preloadCharacters() {
    const rest = [];
    for (const c of charEntries.values()) {
      for (const anim of ["tiers", "walk", "run", "sneak", "strike", "strike_bat", "fire_pistol", "hurt", "reach", "climb", "death", "death_headless", "grab", "knocked", "scream", "feed", "struggle", "shove", "search"])
        if (c[anim]?.[charTier]) (anim === "tiers" || anim === "walk" ? charImage : f => rest.push(f))(c[anim][charTier].file);
      for (const [key, file] of Object.entries(c.recolor?.[charTier] ?? {}))
        if (typeof file === "string" && file.endsWith(".png")) (key === "mask" || key === "walkMask" ? charImage : f => rest.push(f))(file);
    }
    restSheets = rest; restAt = Date.now() + 4000;
    preloadRest();
  }
  function preloadRest() {
    if (!restSheets) return;
    for (const img of charImages.values()) if (!img.complete && Date.now() < restAt) return;
    const rest = restSheets; restSheets = null;
    for (const file of rest) charImage(file);
  }
  // Starting to play before the idle and walk sheets are in: a dark veil (at most 4 s, once a page) instead of the stand-in figures.
  function loadingVeil(state) {
    if (state.mode !== "play" || veilUntil < 0 || charTier === "off" || charState < 0 || typeof fetch !== "function") return;
    if (charState === 2 && restSheets) preloadRest();
    if (charState === 2 && !restSheets) { veilUntil = -1; return; }
    if (!veilUntil) veilUntil = Date.now() + 4000;
    if (Date.now() > veilUntil) { veilUntil = -1; return; }
    const {width, height, dpr} = size;
    mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mainCtx.fillStyle = "#0c0f0c"; mainCtx.fillRect(0, 0, width, height);
    mainCtx.fillStyle = "#b8c7b0"; mainCtx.font = "14px sans-serif"; mainCtx.textAlign = "center";
    mainCtx.fillText("Loading…", width / 2, height / 2);
  }
  const decoded = (img, cell, frames = 1) => Boolean(img && img.naturalWidth === cell[0] * 8 && img.naturalHeight === cell[1] * frames);

  // anim (player only): [name, frame] of a baked animation (tools/pixelforge anim): "strike" 0 guard 1 raised 2 swing 3 follow-through,
  // "hurt" 0 snap back 1 recover, "run" / "sneak" cycles (frame left out: follows the stride). Falls back to walk / idle until loaded.
  function drawCharacter(a, isPlayer, x, y, scale, direction, stride, clock, reachSide = 0, anim = null) {
    charHand = null; charAnim = null; charTip = null;
    if (!charactersReady()) return false;
    const entry = charEntries.get(characterFor(a, isPlayer)), t = entry?.tiers[charTier];
    if (!t) return false;
    // The player's sheets are recoloured with a mask: an animation counts as ready only once its mask is decoded too,
    // until then the walk or idle sheet stands in (never the procedural figure).
    const rcs = isPlayer && entry.recolor?.[charTier];
    const maskReady = (key, img) => !rcs?.[key] || decoded(charImage(rcs[key]), [img.naturalWidth / 8, 1], img.naturalHeight);
    let named = anim && entry[anim[0]]?.[charTier], namedImg = named && charImage(named.file);
    let posed = Boolean(namedImg && decoded(namedImg, named.cell, named.frames) && maskReady(anim[0] + "Mask", namedImg));
    if (!posed && anim?.[2]) {                         // a per-weapon sheet not loaded (or not drawn for this character): the generic one
      anim = anim[2]; named = entry[anim[0]]?.[charTier]; namedImg = named && charImage(named.file);
      posed = Boolean(namedImg && decoded(namedImg, named.cell, named.frames) && maskReady(anim[0] + "Mask", namedImg));
    }
    // Reaching (infected holding on, or winding up / swinging without a drawn strike): arms out. Straight on (S, N) the
    // diagonal towards the victim.
    const reachSrc = !posed && reachSide && entry.reach?.[charTier], reachImg = reachSrc && charImage(reachSrc.file);
    const reaching = Boolean(reachImg && decoded(reachImg, reachSrc.cell));
    const walk = a.moving && !reaching && !posed ? entry.walk?.[charTier] : null;   // baked walk cycle: rows = 8 frames, columns = 8 directions
    const walkImg = walk && charImage(walk.file);
    const baked = Boolean(walkImg && decoded(walkImg, walk.cell, walk.frames) && maskReady("walkMask", walkImg));
    const src = reaching ? reachSrc : posed ? named : baked ? walk : t;
    let img = reaching ? reachImg : posed ? namedImg : baked ? walkImg : charImage(t.file);
    const variantFile = !isPlayer && bossVariant(a, entry)?.[src.file];   // a boss with its coat or vest off (or Vic locked)
    if (variantFile) { const v = charImage(variantFile); if (decoded(v, src.cell, baked ? walk.frames : 1)) img = v; }
    if (img.naturalWidth !== src.cell[0] * 8 || img.naturalHeight !== src.cell[1] * (posed ? named.frames : baked ? walk.frames : 1)) return false;   // not decoded yet
    let index = direction & 4 ? (direction & 2 ? 0 : 4) : direction & 8 ? (direction & 1 ? 6 : 2) :
      direction & 2 ? (direction & 1 ? 7 : 1) : (direction & 1 ? 5 : 3);
    if (reaching && index === 4) index = reachSide > 0 ? 3 : 5;
    if (reaching && index === 0) index = reachSide > 0 ? 1 : 7;
    const kindScale = bigKind(a.kind) ? 1.28 : a.kind === "runner" ? .94 : 1;   // already baked into those atlases
    const z = scale / kindScale * charTiers[charTier], vec = charVectors[index];
    let sheet = img;                                   // the player's skin, hair and jacket follow the character settings
    const rc = isPlayer && entry.recolor?.[charTier], maskFile = rc && (posed ? rc[anim[0] + "Mask"] : baked ? rc.walkMask : rc.mask);
    if (maskFile) {
      const pal = survivorPalette(a);
      const hair = pal.cut === "shaved" ? mixRgb(hexRgb(pal.skin), [40, 30, 28], .45) : hexRgb(pal.hair);
      const jacket = hexRgb(a.gear?.body === "raincoat" ? "#9b8652" : pal.jacket);
      sheet = recolouredAtlas(img, maskFile, rc.refs, [hexRgb(pal.skin), hair, jacket, pal.beard ? hexRgb(pal.hair) : hexRgb(pal.skin)], !pal.beard);
      sheet ||= img;                                   // mask still loading (undefined) or no recolour (null): the plain atlas
    } else if (!isPlayer && a.stats && entry.looks) sheet = infectedSheet(img, src, entry, a);   // every infected its own look
    // Every infected limps (a sprinting runner excepted): the bad leg drags, so half the cycle is slow and the body dips on it.
    const limp = !isPlayer && a.stats && a.moving && !posed && !reaching && !(a.kind === "runner" && a.alert > 0) && a.kind !== "crawler";
    let dx = 0, dy = 0;
    if (limp) {
      const side = (a.phase ?? 0) * 7 % 1 < .5 ? 1 : -1;            // which leg is bad, stable per infected
      const drag = stride % 1 >= .5, u = drag ? (stride % 1 - .5) * 2 : 0;
      stride = drag ? .5 + u * u * .5 : stride % 1;                  // the dragging step lingers, then catches up
      dy += Math.sin(u * Math.PI) * 1.8 * scale; dx += side * Math.sin(u * Math.PI) * .9 * scale;
    }
    const frame = posed ? anim[1] ?? Math.floor(stride * named.frames) % named.frames : baked ? Math.floor(stride * walk.frames) % walk.frames : 0;
    if (a.moving && !baked && !posed) {                // no baked cycle for this size: step bob + sway on the stride phase
      const wave = Math.sin(stride * Math.PI * 2);
      dy = -Math.abs(wave) * 1.5 * scale; dx = wave * .6 * scale;
    }
    const lunge = a.swing > 0 ? 2.5 : a.windup > 0 ? -1.2 : a.flash > 0 ? -1.5 : 0;   // strike, wind-up, recoil
    dx += vec[0] * lunge * scale; dy += vec[1] * lunge * scale * .5;
    // The crawler has no walk cycle: pressed flat to the ground, it hauls itself forward in jerks (reach, pull, rest).
    let squash = 1;
    if (!isPlayer && a.kind === "crawler" && a.hp > 0 && !entry.walk) {   // no drawn crawl: flattened, lurching forward
      squash = .8;
      if (a.moving) {
        const c = stride % 1, pull = c < .35 ? -c / .35 : c < .6 ? -1 + (c - .35) / .25 * 1.6 : .6 - (c - .6) / .4 * .6;
        dx += vec[0] * pull * 2.2 * scale; dy += vec[1] * pull * 1.1 * scale;
        squash = .8 - Math.max(0, -pull) * .07;                       // flattens as it reaches, rises a little on the pull
      }
    }
    const left = Math.round(x - src.anchor[0] * z + dx), top = Math.round(y - src.anchor[1] * z * squash + dy);
    // Head taken off (Data.gore): everything above the neck line of the look table (or 78 % up) is clipped, a stump drawn.
    const neck = a.headless && !(posed && anim[0].startsWith("death")) ? top + (src.anchor[1] - (entry.looks?.[charTier]?.lines?.[0] ?? src.cell[1] * .78)) * z * squash : null;
    if (neck !== null) { ctx.save(); ctx.beginPath(); ctx.rect(left - 8, neck, src.cell[0] * z + 16, src.cell[1] * z * 2); ctx.clip(); }
    ctx.drawImage(sheet, index * src.cell[0], frame * src.cell[1], src.cell[0], src.cell[1],
      left, top, Math.round(src.cell[0] * z), Math.round(src.cell[1] * z * squash));
    if (neck !== null) {
      ctx.restore();
      const w = Math.max(3, Math.round(src.cell[0] * z * .28)), h = Math.max(2, Math.round(w * .45));   // the stump: dark rim, wet top
      dot(x + dx - w / 2, neck - h / 2, w, h, BLOOD[3]);
      dot(x + dx - w / 2 + 1, neck - h / 2, Math.max(1, w - 2), Math.max(1, h - 1), BLOOD[1]);
    }
    const hand = posed ? named.hands?.[frame]?.[index] : baked ? walk.hands?.[frame]?.[index] : t.hands?.[index];   // the weapon hand on this pose
    if (hand) charHand = [left + hand[0] * z, top + hand[1] * z];
    const tip = posed && named.tips?.[0]?.[index];     // the muzzle at the shot (frame 0): the flash stays there through the recoil
    if (tip) charTip = [left + tip[0] * z, top + tip[1] * z];
    if (posed) charAnim = anim[0];
    return true;
  }

  function microActor(a, isPlayer, state, alive, x, y, scale, clock = 0) {
    if (isPlayer && alive && charState === 2 && state.world) {
      const rest = restPoseFor(state, a);
      if (rest && drawRestPose(a, rest, scale)) return;
    }
    const moving = alive && a.moving;
    const running = moving && (isPlayer ? state.running : a.kind === "runner" && a.alert > 0);
    const stride = strides.get(a) ?? {x:a.x, y:a.y, phase:(a.phase || 0) % 1};
    const distance = Math.hypot(a.x - stride.x, a.y - stride.y);
    if (moving && distance < 1) stride.phase = (stride.phase + distance / (running ? .94 : .70)) % 1;
    stride.x = a.x; stride.y = a.y;
    strides.set(a, stride);
    const frameIndex = moving ? Math.floor(stride.phase * 6) : 0;
    const step = [0, 1, 1, 0, -1, -1][frameIndex] * (running ? 2 : 1);
    const lift = [0, -1, 0, 0, 1, 0][frameIndex];
    const swing = isPlayer && a.swing > 0 ? state.swingVisual : null;
    const heldId = isPlayer ? swing?.weapon ?? Sim.weapon(state).id : null;
    const ready = isPlayer && !moving && !(a.swing > 0) && state.target?.hp > 0 && Object.hasOwn(weaponArt,heldId);
    const pose = !alive ? "dead" : a.flash > 0 ? "hurt" : a.swing > 0 || a.windup > 0 ? "strike" :
      isPlayer && a.resting ? "rest" : isPlayer && state.quiet ? "sneak" :
      running ? "run" : moving ? a.stats && a.alert > 0 ? "chase" : "walk" : ready ? "ready" : "idle";
    const gesture = pose === "strike" ? a.swing > .125 ? 0 : a.swing > .06 ? 2 : 1 :
      pose === "idle" && isPlayer ? Math.floor(clock * 2) % 2 : 0;
    // An infected winding up, striking or holding on turns to its victim: its heading is the last step it took, which after a
    // shove, a stagger or the survivor circling round can point away, and from behind the reaching arms are hidden by the body.
    const lunging = !isPlayer && alive && a.stats && (a.windup > 0 || a.swing > 0 || state.grab?.id === a.id);
    // Kneeling at a carcass (set pieces): turned to it, the arms dip in and out every second or so.
    const feeding = !lunging && !isPlayer && alive && a.feedOn && !moving;
    const victim = feeding ? a.feedOn : lunging && a.windupTarget === "eva" && state.world?.npc ? state.world.npc : state.player;
    const toVictim = (lunging || feeding) && victim && Math.hypot(victim.x - a.x, victim.y - a.y) > .05;
    const dx = ready ? state.target.x - a.x : toVictim ? victim.x - a.x : swing?.dx ?? a.headingX ?? (a.face < 0 ? -1 : 1);
    const dy = ready ? state.target.y - a.y : toVictim ? victim.y - a.y : swing?.dy ?? a.headingY ?? 0;
    const across = dx - dy, depth = dx + dy;
    // Convert to screen-space before selecting the eight directional poses.
    const screenX = Math.abs(across) * halfW, screenY = Math.abs(depth) * halfH;
    const axial = screenX <= screenY * .414;
    const profile = !axial && screenY <= screenX * .414;
    const direction = Number(across < 0) + 2 * Number(depth < 0 && !profile) +
      4 * Number(axial) + 8 * Number(profile);
    const tearing = feeding && (clock * .8 + (a.phase ?? 0)) % 1 < .55;
    const reachSide = (lunging || tearing) && victim ?
      (Math.sign((victim.x - a.x) - (victim.y - a.y)) || 1) : 0;
    // Held weapon angle, and the baked player animation that goes with it (raised, swing, follow-through; guard or aim when ready).
    const weaponPhase = swing ? (guns.has(heldId) ? (a.swing > .145 ? 5 : a.swing > .09 ? 1 : 4) :
      chopWeapons.has(heldId) ? chopPhase(a.swing) : a.swing > .125 ? 0 : a.swing > .06 ? 4 : 3) : pose === "ready" ? (guns.has(heldId) ? 4 : 0) : 6;
    // An infected with a drawn strike (Pixel Lab): wind-up, raised, claw, follow-through; holding on keeps the reach pose.
    const clawing = lunging && state.grab?.id !== a.id && (a.windup > 0 || a.swing > 0);
    // Holding on (the grab): the drawn grab-and-bite loop; a fall (Data.gore or not): the drawn death; climbing: the vault.
    const holding = !isPlayer && alive && state.grab?.id === a.id && drawnAnim(a, false, "grab");
    const anim = a.dying ? a.dying : a.climbing !== undefined ? ["climb", a.climbing] : !alive ? null :
      !isPlayer ? (clawing ? ["strike", a.windup > .16 ? 0 : a.windup > 0 ? 1 : a.swing > .08 ? 2 : 3] :
        holding ? ["grab", Math.floor((state.grab.t ?? 0) * 10) % 8] : infectedAnim(a, state, clock, feeding, sprinting(a, state, moving, running))) :
      a.grabbed > 0 && state.grab ? ["struggle", Math.floor(clock * 10) % 8] :
      swing?.shove ? ["shove", Math.min(7, Math.floor((1 - a.swing / .18) * 8))] :
      searchFrame(state) !== null ? ["search", searchFrame(state)] :
      swing ? weaponAnim(heldId, ["strike", {0: 1, 7: 1, 3: 3, 9: 3}[weaponPhase] ?? 2], guns.has(heldId) ? {5: 0, 1: 1}[weaponPhase] ?? 2 :
        {0: 1, 3: 3}[weaponPhase] ?? 2) :
      pose === "ready" ? weaponAnim(heldId, ["strike", guns.has(heldId) ? 2 : 0], 0) : pose === "hurt" ? ["hurt", a.flash > .2 ? 0 : 1] :
      pose === "sneak" ? ["sneak", moving ? undefined : 0] : pose === "run" ? ["run"] : null;
    const chars = alive && drawCharacter(a, isPlayer, x, y, scale, direction, stride.phase, clock, reachSide, anim);
    if (isPlayer) playerMuzzle = chars && charAnim === weaponAnims[heldId] ? charTip : null;
    if (isPlayer && debugSprites) playerDebug = {chars: Boolean(chars), anim: anim?.[0] ?? "-", tier: charTier, state: charState, moving, x: Math.round(x), y: Math.round(y)};
    if (isPlayer && debugSprites) window.__playerDebug = playerDebug;   // read by tests/browser-sprites.js
    const imported = chars || alive && a.stats && !isPlayer && drawZombieSprite(a, x, y, scale, direction, stride.phase, clock);
    if (!imported || chars && isPlayer) {
      const palette = isPlayer ? survivorPalette(a) : null;
      const shirt = isPlayer ? (a.gear.body === "raincoat" ? "#9b8652" : palette.jacket) :
        Data.outfits[a.outfit]?.shirt || a.stats?.color || "#73705f";
      const frame = actorFrame(shirt, isPlayer ? "#465a5d" : "#56564c",
        palette?.skin ?? (pose === "hurt" ? "#cf9179" : "#99977f"),
        palette?.hair ?? "#413e35", direction, pose, step, lift,
        a.outfit === "hiker" || Boolean(isPlayer && a.backpack), gesture, palette?.cut);
      const left = Math.round(x - spriteWidth * scale / 2), top = Math.round(y - spriteGround * scale);
      if (!chars) ctx.drawImage(frame.canvas, frame.left, frame.top, spriteWidth, spriteHeight, left, top,
        Math.round(spriteWidth * scale), Math.round(spriteHeight * scale));
      const grip = chars && charHand ? charHand : frame.grip && [left + Math.round(frame.grip[0] * scale), top + Math.round(frame.grip[1] * scale)];
      if (isPlayer && grip && !(chars && charAnim === weaponAnims[heldId])) {   // the weapon goes in the sprite's hand, or on the procedural pose's grip point
        const phase = weaponPhase, side = dx < dy ? -1 : 1;
        // The chop: the hand goes up, then down (the baked strike frames already raise the arm).
        const lift = chars && charAnim === "strike" ? null : {7: [-3, -19], 8: [2, -10], 9: [3, 1]}[phase];
        drawHeldWeapon(heldId, Math.round(grip[0] + (lift ? lift[0] * side * scale : 0)), Math.round(grip[1] + (lift ? lift[1] * scale : 0)), side, phase);
      }
    }
    if (alive && !isPlayer && a.stats) headwear(a, x, y - Math.round((imported ? zombieHeight : spriteHeight) * scale), scale);
    if (alive && (a.windup > 0 || a.stats && a.alert > 0)) {
      const height = Math.round((imported ? zombieHeight : spriteHeight) * scale);
      ctx.fillStyle = a.windup > 0 ? "#ff987d" : "#cb735b";
      ctx.fillRect(Math.round(x), Math.round(y) - height - 5, 2, a.windup > 0 ? 5 : 3);
    }
  }

  // Little extras on a head: the chained gamer's headphones, and the odd walker wearing a traffic cone (one in ~45 plain walkers,
  // from a hash of its spawn phase, so it never changes and costs nothing in the simulation).
  const coneHead = a => a.kind === "walker" && !a.headphones && ((Math.floor((a.phase ?? 0) * 104729) >>> 0) % 45) === 7;
  function headwear(a, x, top, scale) {
    const k = Math.max(1, Math.round(scale)), cx = Math.round(x);
    if (a.headphones) {
      dot(cx - 5 * k, top + 6 * k, 2 * k, 4 * k, "#1d1f22"); dot(cx + 3 * k, top + 6 * k, 2 * k, 4 * k, "#1d1f22");
      dot(cx - 4 * k, top + 2 * k, 8 * k, k, "#2c2f33"); dot(cx + 3 * k, top + 7 * k, k, k, "#c94c3c");
    } else if (coneHead(a)) {
      dot(cx - 4 * k, top + 3 * k, 8 * k, 2 * k, "#c8581f");
      dot(cx - 3 * k, top - k, 6 * k, 4 * k, "#e2702a"); dot(cx - 2 * k, top - 4 * k, 4 * k, 3 * k, "#e2702a");
      dot(cx - k, top - 6 * k, 2 * k, 2 * k, "#e2702a"); dot(cx - 3 * k, top + k, 6 * k, k, "#ece4d0");
    }
  }

  function equipmentPortrait(canvas, state) {
    const previous = ctx;
    ctx = canvas.getContext("2d");
    try {
      ctx.clearRect(0,0,canvas.width,canvas.height);
      ctx.imageSmoothingEnabled = false;
      const player = {...state.player, moving:false, resting:false, flash:0, swing:0, headingX:1, headingY:1};
      microActor(player,true,{...state,quiet:false},true,canvas.width/2,canvas.height-5,.9);
    } finally {
      ctx = previous;
    }
  }

  // Seconds-long fall after death, tracked per infected in the view only (0 = just died, 1 = on the ground).
  // Only infected seen alive fall: corpses that were already down when the area loaded stay down.
  const deathTimes = new WeakMap(), seenAlive = new WeakSet(), fallSeconds = .8;
  function deathFall(a, clock) {
    if (!seenAlive.has(a)) return 1;
    if (!deathTimes.has(a)) deathTimes.set(a, clock);
    return Math.min(1, Math.max(0, (clock - deathTimes.get(a)) / fallSeconds));
  }

  // A Pixel Lab animation of this actor's character that is loaded and decoded (the rotation fallbacks stand in until then).
  function drawnAnim(a, isPlayer, name) {
    if (!charactersReady()) return false;
    const n = charEntries.get(characterFor(a, isPlayer))?.[name]?.[charTier];
    return Boolean(n && decoded(charImage(n.file), n.cell, n.frames));
  }
  // Climbing through a window (Sim.climbThrough leaves a `climb` effect): while it runs and the survivor has not moved on,
  // the survivor is drawn sliding from the near side to the far side with the drawn vault.
  function climbingPlayer(state, player) {
    const e = state.effects.find(f => f.climb);
    if (!e || Math.hypot(player.x - e.climb.tx, player.y - e.climb.ty) > .3 || !drawnAnim(player, true, "climb")) return player;
    const {fx, fy, tx, ty} = e.climb, t = Math.min(1, Math.max(0, 1 - e.life / (e.span || .7)));
    return Object.assign(Object.create(player), {x: fx + (tx - fx) * t, y: fy + (ty - fy) * t, moving: false, swing: 0,
      headingX: tx - fx, headingY: ty - fy, climbing: Math.min(7, Math.floor(t * 8))});
  }
  // A hit (a.flash rising): the drawn recoil plays its 8 frames over .32 s from the last blow, even after the flash is gone.
  const hurtSeen = new WeakMap();
  function hurtFrame(a, clock) {
    let h = hurtSeen.get(a);
    if (a.flash > 0 && (!h || a.flash > h.flash + 1e-6)) { h = {at: clock}; hurtSeen.set(a, h); }
    if (!h) return null;
    h.flash = a.flash;
    const f = Math.floor((clock - h.at) / .04);
    return f >= 0 && f < 8 ? f : null;
  }
  // Drawn infected states, most urgent first: a recoil from a blow, shoved over (armored), a scream (screamer), kneeling to
  // climbing through an open window, kneeling to eat (frames 3-7 loop: down on its knees), running (the frame follows the stride).
  function infectedAnim(a, state, clock, feeding, running) {
    const hurt = a.flash > 0 || hurtSeen.has(a) ? hurtFrame(a, clock) : null;
    if (hurt !== null && drawnAnim(a, false, "hurt")) return ["hurt", hurt];
    if (a.kind === "armored" && (a.downUntil ?? 0) > state.elapsed && drawnAnim(a, false, "knocked"))
      return ["knocked", Math.min(7, Math.max(0, Math.floor((1 - (a.downUntil - state.elapsed) / Data.specialInfected.armored.down) * 8)))];
    if (a.kind === "screamer" && a.screamAt !== undefined) {
      const t = state.elapsed - (a.screamAt - Data.specialInfected.scream.every);
      if (t >= 0 && t < .8 && drawnAnim(a, false, "scream")) return ["scream", Math.floor(t / .1)];
    }
    const vault = drawnAnim(a, false, "climb") ? windowVault(a, state) : null;
    if (vault !== null) return ["climb", vault];
    if (feeding && drawnAnim(a, false, "feed")) return ["feed", 3 + Math.floor(clock * 8 + (a.phase ?? 0) * 8) % 5];
    if (running && drawnAnim(a, false, "run")) return ["run"];
    return null;
  }
  // The drawn run: the runner, any infected chasing at a walker's pace or faster (not the brute), Eva keeping up with a running survivor.
  function sprinting(a, state, moving, running) {
    if (!moving) return false;
    if (a.id === "eva" && !a.stats) return Boolean(state.running && !state.quiet);
    return running || Boolean(a.stats && a.alert > 0 && a.stats.speed * (state.rules?.speed ?? 100) / 100 >= .85);
  }
  // An infected crossing an open window (a portal tile, World.sync): the drawn vault, its frame from how far across it is.
  const windowLists = new WeakMap();
  function windowVault(a, state) {
    const objects = state.world?.objects;
    if (!objects || !a.moving) return null;
    let list = windowLists.get(objects);
    if (!list || list.n !== objects.length) { list = objects.filter(o => o.kind === "window" && o.action === "door"); list.n = objects.length; windowLists.set(objects, list); }
    for (const o of list) {
      if (!o.active || !o.open || o.boards > 0) continue;
      const across = o.axis === "x" ? a.y - o.y : a.x - o.x, along = o.axis === "x" ? a.x - o.x : a.y - o.y;
      if (Math.abs(across) >= .5 || Math.abs(along) >= .6) continue;
      const way = Math.sign(o.axis === "x" ? a.headingY ?? 0 : a.headingX ?? 0) || 1;
      return Math.min(7, Math.max(0, Math.floor((across * way + .5) * 8)));
    }
    return null;
  }
  // Searching (Sim.collect leaves a `search` effect): the survivor crouches and rummages while it runs.
  function searchFrame(state) {
    const e = state.effects.find(f => f.search);
    return e ? Math.min(7, Math.floor((1 - e.life / (e.span || .8)) * 8)) : null;
  }
  // The drawn death to use: the headless one for a body that lost its head (the plain one would grow the head back).
  const deathAnim = a => a.headless ? drawnAnim(a, false, "death_headless") && "death_headless" : drawnAnim(a, false, "death") && "death";

  // A crawler that has not noticed anyone lies low in the debris: drawn faint until the survivor is close.
  function actor(a, isPlayer, state, clock, inReach) {
    const lurking = !isPlayer && a.kind === "crawler" && a.hp > 0 && !(a.alert > 0) &&
      Math.hypot(a.x - state.player.x, a.y - state.player.y) > Data.specialInfected.hideRange;
    if (!lurking) return actorBody(a, isPlayer, state, clock, inReach);
    ctx.save(); ctx.globalAlpha *= .3;
    actorBody(a, isPlayer, state, clock, inReach);
    ctx.restore();
  }

  // Arcade: Eva asleep in the farmhouse bed (no lying sprite of her own yet): her standing sprite laid along the bed, a soft
  // shadow, a dashed ring (red while infected are at her) and a slow "z".
  // She lies along the bed's long axis: her head at the pillow end (world -y), centred on the mattress, sized to it.
  function sleepingEva(a, state, x, y, scale, clock) {   // x, y: her own screen point (unused now the bed sets the frame)
    const bed = state.world.objects.find(o => o.name === "Farmhouse bed") ?? a;
    const [hx, hy] = p(bed.x, bed.y - .5), [fx, fy] = p(bed.x, bed.y + .5), [cx, cy] = p(bed.x, bed.y, 16);
    const ux = hx - fx, uy = hy - fy, length = Math.hypot(ux, uy) || 1;
    shadow(bed.x, bed.y, 15 * scale, 6, "#080e0988");
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.atan2(uy, ux) + Math.PI / 2);   // her up-vector onto the head-to-foot axis
    ctx.translate(0, 6 * scale);                    // the sprite stands on its feet: move its middle to the bed's middle
    microActor(Object.assign(Object.create(a), {moving:false, swing:0, resting:false, mode:"wait"}), false, state, true, 0, 0, scale * .8, clock);
    ctx.restore();
    const danger = (state.waves?.evaThreat ?? 0) > 0;   // no ring: she is a sprite, not an interaction highlight (LCZ-033)
    if (!danger && Math.floor(clock * 1.5) % 3 !== 0) {
      ctx.save(); ctx.font = "bold 10px monospace"; ctx.fillStyle = "#b8c7e0"; ctx.fillText("z", hx + 6, hy - 14 - (clock * 6 % 8)); ctx.restore();
    }
  }
  function actorBody(a, isPlayer, state, clock, inReach) {
    const alive = isPlayer || a.hp > 0;
    const [x, y] = p(a.x, a.y);
    const scale = actorScale(a);
    if (!isPlayer && a.id === "eva" && a.mode === "asleep") { sleepingEva(a, state, x, y, scale, clock); return; }
    const posed = isPlayer && darkLook && charState === 2 && restPoses && restPoseFor(state, a);
    if (posed) { deferredPose = {a, state, clock}; return; }   // drawn after the furniture, so the sofa never hides it
    shadow(a.x, a.y, alive ? 11 * scale : 15, alive ? 5 : 7, "#080e09aa");
    if (alive && (inReach || a.windup > 0)) {
      ctx.save();
      ctx.strokeStyle = a.windup > 0 ? "#ff987d" : "#ebcf8b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y + 1, 16 * scale, 7 * scale, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    if (darkLook) {
      // Animation polish (game-feel): infected fall over when they die and squash on a hit; drawing only, pivot at the feet.
      const eva = !isPlayer && !a.stats && a.id === "eva";
      if (alive && (a.stats || eva) || isPlayer && a.hp > 0) { seenAlive.add(a); deathTimes.delete(a); }   // alive again (reused): the next death falls anew
      // The survivor killed in the world (before the death screen), or Eva dying of her wounds: the drawn fall, then lying still.
      if ((isPlayer || eva && a.mode === "dead") && a.hp <= 0 && drawnAnim(a, isPlayer, "death")) {
        microActor(Object.assign(Object.create(a), {hp: 1, flash: 0, moving: false, swing: 0, grabbed: 0, resting: false,
          dying: ["death", Math.min(7, Math.floor(deathFall(a, clock) * 8))]}), isPlayer, state, true, x, y, scale, clock);
        return;
      }
      const fallen = !alive && a.stats ? deathFall(a, clock) : 1;
      const drawnHurt = alive && (a.stats || eva) && drawnAnim(a, false, "hurt") && hurtFrame(a, clock) !== null;   // the drawn recoil replaces the squash
      const hit = alive && a.stats && a.flash > 0 && !drawnHurt ? Math.min(1, a.flash / .25) : 0;
      const down = !alive && a.stats; // infected corpses keep the same sprite they fell with, so there is no pop at the end
      const drawnDeath = down && deathAnim(a);   // Pixel Lab fall (8 frames over the fall), else the rotation below
      const knocked = alive && a.kind === "armored" && (a.downUntil ?? 0) > state.elapsed;   // shoved over, getting back up
      const drawnKnock = knocked && drawnAnim(a, false, "knocked");   // drawn: falls on its back and gets up (no rotation)
      // Attack: the infected leans back on the wind-up and throws its weight towards the survivor on the strike.
      const lean = alive && a.stats && !knocked && hit === 0 ? (a.swing > 0 ? 1 : a.windup > 0 ? -.6 : 0) : 0;
      if (down || knocked || hit > 0 || lean || alive && a.stats && a.flash > .22) {
        const side = (a.face ?? 1) < 0 ? -1 : 1;
        ctx.save();
        ctx.translate(x, y);
        let sink = knocked && !drawnKnock ? 3 : 0;
        if (drawnDeath) sink = 0;
        else if (down) {
          // Death in three beats: the blow staggers it back, the knees give (it sinks), then it topples and bounces once.
          const stagger = Math.min(1, fallen / .3), topple = Math.max(0, (fallen - .3) / .7), ease = topple * topple;
          const bounce = topple >= 1 ? 0 : topple > .8 ? Math.sin((topple - .8) / .2 * Math.PI) * .12 : 0;
          ctx.rotate(side * (-.18 * Math.sin(stagger * Math.PI) * (1 - topple) + ease * 1.35 - bounce));
          if (topple < 1) ctx.scale(1, 1 - .1 * stagger * (1 - topple));
          ctx.globalAlpha *= 1 - .18 * ease;
          sink = ease * 3 + 2 * stagger;
        }
        else if (knocked) { if (!drawnKnock) ctx.rotate(side * 1.2); }
        else if (hit > 0) ctx.scale(1 + .14 * hit, 1 - .12 * hit);
        else if (lean) {
          const toward = state.player.x - a.x - (state.player.y - a.y) < 0 ? -1 : 1;   // survivor left or right on screen
          ctx.rotate(toward * lean * .16);
          if (lean > 0) ctx.scale(1.05, .97);
        }
        ctx.translate(-x, -y + sink);
        const body = down ? Object.assign(Object.create(a), {hp: 1, flash: .03, moving: false, swing: 0, windup: 0, alert: 0,
          dying: drawnDeath ? [drawnDeath, Math.min(7, Math.floor(fallen * 8))] : null}) : a;
        microActor(body, isPlayer, state, true, x, y, scale, clock);
        if (a.flash > .22 && !down) {      // the first frames of a hard hit: the body flashes white (one extra additive blit)
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha *= Math.min(1, (a.flash - .22) / .06) * .7;
          microActor(body, isPlayer, state, true, x, y, scale, clock);
        }
        ctx.restore();
      } else microActor(a, isPlayer, state, alive, x, y, scale, clock);
      if (alive && a.origin === "cinema-winner") {
        const hand = x+(a.face || 1)*9, bob = a.moving ? Math.round(Math.sin(clock*5)*2) : 0;
        ctx.fillStyle = "#d5ad52";
        ctx.fillRect(hand-2,y-22+bob,5,4);
        ctx.fillRect(hand,y-18+bob,1,4);
        ctx.fillRect(hand-2,y-14+bob,5,1);
      }
      if (alive && a.stats && (state.target === a || a.hp < a.stats.hp && a.alert > 0 || a.stats.boss && a.alert > 0)) {
        const w = a.stats.boss ? 28 : 16, top = y - 42 * scale;
        ctx.fillStyle = "#1d261d";
        ctx.fillRect(x - w / 2, top, w, 2);
        ctx.fillStyle = "#e27a5c";
        ctx.fillRect(x - w / 2, top, w * a.hp / a.stats.hp, 2);
        const guard = a.stats.boss && a.guard && bossGuardLeft(a);   // the coat, vest or helmet takes the blows first: steel bar on top
        if (guard) {
          ctx.fillStyle = "#1d261d";
          ctx.fillRect(x - w / 2, top - 3, w, 2);
          ctx.fillStyle = a.guardBroken ? "#d9b25a" : "#a9b4bd";
          ctx.fillRect(x - w / 2, top - 3, Math.max(1, w * guard), 2);
        }
      }
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    if (!alive) {
      ctx.rotate(-.45 + Math.sin(a.phase || 0) * .45);
      ctx.fillStyle = "#643c34a0";
      ctx.fillRect(-13, -3, 25, 8);
      ctx.fillStyle = Data.outfits[a.outfit]?.shirt || a.stats?.color || "#b5a075";
      ctx.fillRect(-7, -3, 13, 6);
      ctx.fillStyle = "#a29171";
      ctx.fillRect(5, -3, 5, 5);
      ctx.restore();
      return;
    }
    ctx.scale((a.face || 1) * scale, scale);
    const step = a.moving ? Math.sin(clock * (isPlayer && state.running ? 17 : 12) + (a.phase || 0)) * 2.5 : 0;
    const crouch = isPlayer && state.quiet ? 5 : 0;
    const top = -25 + crouch - Math.abs(step) * .35;
    if (a.outfit === "hiker" || isPlayer && a.backpack && (a.headingX ?? 0) + (a.headingY ?? 0) < 0) {
      ctx.fillStyle = isPlayer ? backpackCloth : "#3c5041";
      ctx.fillRect(-11, top + 5, 8, 14);
      ctx.fillStyle = isPlayer ? backpackLight : "#667b55";
      ctx.fillRect(-11, top + 7, 5, 7);
    }
    ctx.fillStyle = isPlayer ? "#293e3e" : "#3f4535";
    ctx.fillRect(-5.2, -9 + step, 4.5, 9 - step);
    ctx.fillRect(1.1, -9 - step, 4.6, 9 + step);
    ctx.fillStyle = "#151e17";
    ctx.fillRect(-6, -2 + Math.max(0, step), 6, 2.2);
    ctx.fillRect(.5, -2 + Math.max(0, -step), 6, 2.2);
    const palette = isPlayer ? survivorPalette(a) : null;
    const shirt = isPlayer ? (a.gear.body === "raincoat" ? "#bc9d50" : palette.jacket) : (Data.outfits[a.outfit]?.shirt || a.stats?.color || "#d0a968");
    poly([[-7.5, top + 4], [2.5, top + 3], [6, top + 8], [5, -8 + crouch * .3], [-5.7, -8 + crouch * .3]], shirt, "#16251b");
    ctx.fillStyle = isPlayer ? "#395f61" : "#5c6148";
    ctx.fillRect(-7.2, top + 7, 3.5, 9);
    if (isPlayer) {
      ctx.fillStyle = "#d5b47c";
      ctx.fillRect(-6.7, top + 11, 2.2, 9);
      ctx.fillStyle = "#d9e2c8";
      ctx.fillRect(.3, top + 8, 2.2, 2.2);
    } else {
      ctx.fillStyle = "#805344";
      ctx.fillRect(.6, top + 8, 3.2, 5.8);
    }
    if (a.outfit === "medic") {
      ctx.fillStyle = "#e4d6bb";
      ctx.fillRect(-7.7, top + 9, 4.6, 4.5);
      ctx.fillStyle = "#a5544b";
      ctx.fillRect(-5.9, top + 9.5, 1.2, 3.5);
      ctx.fillRect(-6.9, top + 10.7, 3.2, 1.1);
    }
    const striking = a.swing > 0;
    const reaching = striking || a.windup > 0;
    const handX = reaching ? 14 : isPlayer ? 8 : 11;
    const handY = top + (reaching ? 6 : 12 + step * .28);
    line([4, top + 8], [handX, handY], isPlayer ? "#779b8b" : "#9a8e66", 3.6);
    if (isPlayer) {
      ctx.fillStyle = "#b8aa78";
      ctx.fillRect(striking ? 13 : 7, top + (striking ? 5 : 11), striking ? 7 : 4, 2.5);
    }
    if (isPlayer && alive) {
      const id = a.swing > 0 && state.swingVisual ? state.swingVisual.weapon : Sim.weapon(state).id;
      const phase = a.swing > 0 ? guns.has(id) ? 5 : chopWeapons.has(id) ? chopPhase(a.swing) : a.swing > .12 ? 0 : a.swing > .06 ? 1 : 2 : 4;
      drawHeldWeapon(id,handX,handY,1,phase);
    }
    if (a.origin === "cinema-winner") {
      ctx.fillStyle = "#d5ad52";
      ctx.fillRect(handX-3,handY-6,6,4);
      ctx.fillRect(handX-1,handY-2,2,4);
      ctx.fillRect(handX-3,handY+2,6,1);
    }
    if (a.outfit === "patrol" || isPlayer && a.gear.arms) {
      line([handX - 5, handY], [handX - 1, handY], "#334652", 5.4);
      ctx.fillStyle = "#84979d";
      ctx.fillRect(handX - 5, handY - 1, 2.2, 2);
    }
    if (a.outfit === "watch" || isPlayer && a.gear.wrist) {
      ctx.fillStyle = "#253434";
      ctx.fillRect(handX - 3, handY - 3, 3, 6);
      ctx.fillStyle = "#c6d5a1";
      ctx.fillRect(handX - 3.4, handY - 1.3, 3.7, 2.4);
    }
    if (a.outfit === "worker") {
      line([handX - 2, handY - 1], [handX + 6, handY + 9], "#a3b1ac", 2.8);
      ctx.fillStyle = "#d1b596";
      ctx.fillRect(handX - 1.5, handY - 1.6, 3, 3);
    }
    const tiedHair = palette?.cut === "tied";
    if (tiedHair) {
      ctx.fillStyle = palette.hair;
      ctx.fillRect(-6, top - 1.5, 4, 7);
      ctx.fillRect(-7.5, top + 3 + step * .3, 3.5, 4.5);
      ctx.fillStyle = "#a17c4d";
      ctx.fillRect(-6.4, top + 2, 2.4, 1.6);
    }
    ctx.fillStyle = palette?.skin ?? (a.flash > 0 ? "#ffb096" : "#b0a078");
    ctx.fillRect(-3.3, top - 3, 8, 8.5);
    ctx.fillStyle = palette?.hair ?? "#575c42";
    const cropped = palette?.cut === "shaved";
    ctx.fillRect(tiedHair ? -4.5 : -3.9, top - (cropped ? 4 : 5.5), 8.6, cropped ? 2 : 4.8);
    if (palette?.cut === "wavy") {
      ctx.fillRect(-3,top-6.5,3,2);
      ctx.fillRect(1,top-6,3,2);
    }
    ctx.fillStyle = isPlayer ? "#18261e" : "#df8b62";
    ctx.fillRect(2.9, top + .5, 1.7, 1.5);
    if (a.windup > 0) {
      poly([[0, top - 23], [10, top - 7], [-10, top - 7]], "#ff987d", "#351f18");
      ctx.fillStyle = "#351f18";
      ctx.fillRect(-1, top - 18, 2, 5);
      ctx.fillRect(-1, top - 11.5, 2, 2);
    } else if (!isPlayer && a.alert > 0) {
      ctx.fillStyle = "#fb805e";
      ctx.fillRect(-.5, top - 13, 1.7, 4);
      ctx.fillRect(-.5, top - 8, 1.7, 1.4);
    }
    ctx.restore();
    if (isPlayer) {
      ctx.strokeStyle = "#9bbd9c9c";
      ctx.beginPath();
      ctx.ellipse(x, y + 1, 12, 5.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (a.stats && (state.target === a || a.hp < a.stats.hp && a.alert > 0)) {
      ctx.fillStyle = "#1d261d";
      ctx.fillRect(x - 11, y - 46 * scale, 22, 3);
      ctx.fillStyle = "#e27a5c";
      ctx.fillRect(x - 11, y - 46 * scale, 22 * a.hp / a.stats.hp, 3);
    }
  }

  function beamReach(world, x, y, dx, dy) {
    let reach = 0;
    for (let distance = .25; distance <= Data.flashlight.range; distance += .25) {
      const tile = World.tileAt(world,x+dx*distance,y+dy*distance);
      if (!tile || tile.kind === "wall" || tile.kind === "door" || tile.surface === "rock") break;
      reach = distance;
    }
    return reach;
  }

  function flashlightBeam(state) {
    const player = state.player;
    const bearing = Math.atan2(player.headingY, player.headingX);
    const origin = p(player.x, player.y);
    const points = [origin];
    for (let i = 0; i <= 14; i++) {
      const angle = bearing + Data.flashlight.angle * (i / 7 - 1);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const reach = beamReach(state.world,player.x,player.y,dx,dy);
      points.push(p(player.x + dx * reach, player.y + dy * reach));
    }
    const light = ctx.createRadialGradient(...origin, 1, ...origin, Data.flashlight.range * halfW * 1.25);
    light.addColorStop(0, "#f8eab97a");
    light.addColorStop(.6, "#e9d59b48");
    light.addColorStop(1, "#e9d59b00");
    poly(points, light);
  }

  // Bake the radial falloff and soft angular edges in world-space coordinates.
  let beamSprite;
  function warmBeamSprite() {
    if (beamSprite) return beamSprite;
    const sprite = document.createElement("canvas");
    const extent = 256, center = extent / 2, edge = Data.flashlight.angle;
    sprite.width = sprite.height = extent;
    const paint = sprite.getContext("2d");
    const image = paint.createImageData(extent, extent);
    for (let y = 0; y < extent; y++) for (let x = center; x < extent; x++) {
      const dx = x + .5 - center, dy = y + .5 - center;
      const reach = Math.hypot(dx,dy) / center, angle = Math.abs(Math.atan2(dy,dx));
      if (reach >= 1 || angle >= edge) continue;
      const rim = Math.min(1, (edge-angle) / .17);
      const core = Math.max(0, 1-angle/.22);
      const pixel = (y*extent+x)*4;
      image.data[pixel] = 255;
      image.data[pixel+1] = 200 + 30*core;
      image.data[pixel+2] = 122 + 48*core;
      image.data[pixel+3] = 255 * rim * (1-reach) ** 1.35 * (.36 + .24*core);
    }
    paint.putImageData(image,0,0);
    return beamSprite = sprite;
  }

  function warmFlashlight(state, lamp, clock) {
    const {x,y,headingX,headingY} = state.player, range = Data.flashlight.range;
    const bearing = Math.atan2(headingY,headingX);
    const ox = (x-y)*halfW, oy = (x+y)*halfH;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(ox,oy);
    for (let i = 0; i <= 14; i++) {
      const angle = bearing + Data.flashlight.angle * (i/7-1);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const reach = beamReach(state.world,x,y,dx,dy);
      ctx.lineTo(ox+(dx-dy)*reach*halfW,oy+(dx+dy)*reach*halfH);
    }
    ctx.closePath();
    ctx.clip();
    ctx.translate(ox,oy);
    ctx.transform(halfW,halfH,-halfW,halfH,0,0);
    ctx.rotate(bearing);
    if (!state.reduceFlicker && lamp.charge <= 12) {
      const weakness = 1-lamp.charge/12;
      ctx.globalAlpha = 1 - weakness * (.16 + .13*Math.sin(clock*11 + Math.sin(clock*6)));
    }
    ctx.drawImage(warmBeamSprite(),-range,-range,2*range,2*range);
    ctx.restore();
  }

  function windowGlow(state, full, clock, onScreen, known) {
    const grid = Sim.gridPower(state);
    const {player} = state;
    let budget = full ? 12 : 5;
    const lights = windowLights.get(state.world);
    if (!lights) return;
    for (const light of lights) {
      const {window,x,y} = light;
      if (!window.active || window.boards || !sq(x-player.x,y-player.y,10) ||
          !onScreen(x,y) || !(known(window.x,window.y) || known(x,y))) continue;
      const generated = !grid && Sim.hasPower(state,window);
      let fire = false;
      if (!grid && !generated) for (const o of nearbyFires) {
        if (!sq(o.x-x,o.y-y,3)) continue;
        fire = true;
        break;
      }
      if (!grid && !generated && !fire) continue;
      const flicker = !grid && !state.reduceFlicker ? .88 + .12*Math.sin(clock*5+x) : 1;
      glow(x,y,fire ? "#ffad64" : "#ffd599",fire ? 34 : 52,(fire ? .23 : .54)*flicker);
      if (--budget === 0) break;
    }
  }

  function weatherEffects(state, clock, width, height, full, currentBuilding) {
    const hour = (state.minutes % 1440)/60;
    const twilight = Math.max(0,1-Math.min(Math.abs(hour-6),Math.abs(hour-19))/2);
    ctx.fillStyle = hour < 5 || hour >= 21 ? "#395a80" : hour < 8 ? "#dcb182" : hour >= 17 ? "#cc8d62" : "#d2cb96";
    ctx.globalAlpha = (.035 + twilight*.065) * (full ? 1 : .7);
    ctx.fillRect(0,0,width,height);
    ctx.globalAlpha = 1;
    const coastal = state.world.region === "lowtide" || state.world.region === "coast" || state.world.region === "lighthouse";
    const haze = Math.min(.16,(coastal ? .07 : 0) + twilight*.09);
    if (!currentBuilding && haze > 0) {
      const mist = glowSprite("#a5b9b7",72);
      ctx.globalAlpha = haze;
      for (let i = 0; i < (full ? 3 : 1); i++) {
        const x = (i*width*.53 + clock*(8+3*i)) % (width*1.8) - width*.65;
        ctx.drawImage(mist,x,height*(.32+i*.15),width*.9,height*.5);
      }
      ctx.globalAlpha = 1;
    }
    if (state.weather !== "Rain") return;
    const intensity = state.rules.weather === "rain" ? 1 : state.rules.weather === "showers" ? .76 : .58;
    const streaks = Math.round((full ? 72 : 24) * intensity);
    ctx.strokeStyle = full ? "#bdcdd848" : "#bdcdd838";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < streaks; i++) {
      const x = ((i*97-clock*106)%width+width)%width, y = (i*137+clock*273)%height;
      if (currentBuilding) {
        const a = (x-camera.x)/(camera.zoom*halfW), b = (y-camera.y)/(camera.zoom*halfH);
        if (World.tileAt(state.world,(a+b)/2,(b-a)/2)?.building === currentBuilding) continue;
      }
      ctx.moveTo(x,y);
      ctx.lineTo(x-5,y+(full ? 15 : 11));
    }
    ctx.stroke();
  }

  function drawDestination(state, width, height, zoom) {
    if (state.mode === "menu") return;
    const destination = Sim.destination(state);
    if (!destination || Sim.distance(state.player,destination)<=2.5) return;
    const [rawX,rawY]=p(destination.x,destination.y);
    const targetX=rawX*zoom+camera.x,targetY=rawY*zoom+camera.y;
    const centerX=width*.5,centerY=height*.54;
    const dx=targetX-centerX,dy=targetY-centerY;
    const ratio=Math.max(Math.abs(dx)/(width*.5-30),Math.abs(dy)/(height*.45-30));
    if(ratio>1) {
      const x=centerX+dx/ratio,y=centerY+dy/ratio;
      ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(dy,dx));
      poly([[10,0],[-6,-7],[-3,0],[-6,7]],"#f0ca87","#3a3a26");
      ctx.restore();
    } else {
      const y = targetY - 9;
      poly([[targetX,y-7],[targetX+6,y],[targetX,y+7],[targetX-6,y]],"#e7bc76","#3a3a26");
    }
  }

  const visible = (state, x, y, optics) => Sim.canSee(state, x, y, optics) || Sim.evaRoomShown(state, x, y);

  // Ground cache: the static art of the ground (colour, marks, rocks) is drawn once per 8x8 block of tiles
  // into an offscreen canvas and reused every frame, instead of redrawing ~1000 polygons per frame.
  const CH = 8, chunks = new Map();
  let chunkWorld = null, chunkFrame = 0, fastGround = true;

  function chunkSignature(world, cx, cy, menu) {
    const g = groundReady() ? "g" : "";                     // the ground atlas arriving redraws the cached chunks once
    if (menu) return g + (darkLook ? "dm2" : -1);
    let n = 0;
    const x1 = Math.min(world.width, cx * CH + CH), y1 = Math.min(world.height, cy * CH + CH);
    for (let y = cy * CH; y < y1; y++) for (let x = cx * CH; x < x1; x++) if (world.explored[y * world.width + x]) n++;
    return g + (darkLook ? "d2:" + n : n);
  }

  function buildChunk(world, key, cx, cy, menu, scale, signature, entry) {
    const x0 = cx * CH, y0 = cy * CH, x1 = Math.min(world.width, x0 + CH), y1 = Math.min(world.height, y0 + CH);
    const minX = (x0 - y1) * halfW - 8, maxX = (x1 - y0) * halfW + 8, minY = (x0 + y0) * halfH - 20, maxY = (x1 + y1) * halfH + 4;
    const w = maxX - minX, h = maxY - minY;
    entry = entry ?? {canvas: document.createElement("canvas")};
    entry.canvas.width = Math.ceil(w * scale); entry.canvas.height = Math.ceil(h * scale);
    const target = entry.canvas.getContext("2d");
    target.setTransform(scale, 0, 0, scale, -minX * scale, -minY * scale);
    const main = ctx;
    ctx = target;
    try {
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const index = y * world.width + x, t = world.tiles[index];
        if (t.kind === "void") continue;
        if (!menu && !world.explored[index]) {
          const flat = [p(x, y), p(x + 1, y), p(x + 1, y + 1), p(x, y + 1)];
          if (!t.building) { ctx.globalAlpha = .22; poly(flat, t.color); ctx.globalAlpha = 1; }
          else poly(flat, "#152016");
          continue;
        }
        tileArt(t);
      }
    } finally { ctx = main; }
    Object.assign(entry, {minX, minY, w, h, scale, sig: signature});
    chunks.set(key, entry);
    return entry;
  }

  function groundLayer(world, menu, visibleKeys, cols, rawScale) {
    if (chunkWorld !== world) { chunks.clear(); chunkWorld = world; }
    const scale = Math.max(.4, Math.round(rawScale * 20) / 20);
    const order = [...visibleKeys].sort((a, b) => ((a / cols | 0) + a % cols) - ((b / cols | 0) + b % cols));
    chunkFrame++;
    for (const key of order) {
      const cx = key % cols, cy = key / cols | 0, signature = chunkSignature(world, cx, cy, menu);
      let entry = chunks.get(key);
      if (!entry || entry.sig !== signature || entry.scale !== scale) entry = buildChunk(world, key, cx, cy, menu, scale, signature, entry);
      entry.used = chunkFrame;
      ctx.drawImage(entry.canvas, entry.minX, entry.minY, entry.w, entry.h);
    }
    const limit = Math.max(64, order.length + 12);
    if (chunks.size > limit) for (const [key, entry] of chunks) if (entry.used < chunkFrame - 20) chunks.delete(key);
  }

  // One soft gradient replaces the per-tile darkening polygons: clear within 3.2 tiles of the survivor, 47% dark at 12.6.
  function dimAround(player) {
    const [px, py] = p(player.x, player.y), k = Math.SQRT2 * halfW;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(1, halfH / halfW);
    const gradient = ctx.createRadialGradient(0, 0, 3.2 * k, 0, 0, 12.6 * k);
    gradient.addColorStop(0, "rgba(9,19,13,0)");
    gradient.addColorStop(1, "rgba(9,19,13,.47)");
    ctx.fillStyle = gradient;
    ctx.fillRect(-9000, -9000, 18000, 18000);
    ctx.restore();
  }

  // Restrained tinted shades keep the white navigation cue legible in every scenario.
  const afterlifeArt = {
    crow:{ground:["#252b30","#15191f","#404a52","#89989f"], wall:"#3d4750",
      prop:["...44....","..4434...","...33..4.",".4.33.44.","..43344..","...33....","...33....","..3223..."]},
    rot:{ground:["#2a3025","#191d16","#424b33","#97a272"], wall:"#4b5038",
      prop:["...44....","..4444...","...33..4.","44.33.444",".3.33..3.","..333.33.","..222222."]},
    horde:{ground:["#292632","#18151f","#444052","#9891a5"], wall:"#50485e",
      prop:["...4.....","..444....","...3...4.","...3..443","...3...3.","...3...3.","..333.333"]},
    brains:{ground:["#332522","#201513","#583b36","#b38a78"], wall:"#584341",
      prop:[".4444444.",".4343434.",".4444444.","..33..33.","..344433.","..342433.","..333333."]},
    trapped:{ground:["#222b2d","#131c20","#374d52","#87a4a6"], wall:"#3e5057",
      prop:["..44444..",".4333334.",".4322234.",".4333434.",".4333334.","..33333..","...2.2..."]},
    chardonnay:{ground:["#34282b","#22181d","#594147","#b68989"], wall:"#59464b",
      prop:["....44...","....43...","...4334..","...4334..","...4444..","..222222.","...3..3.."]}
  };

  const afterlifeDetails = {
    crow:[".....44.....","...443344...","..43333334..",".4333322334.","433333223334",".2222222222."],
    rot:[".....4......","...4.4.44...","...44444....",".4..444..4..","..33333333..","...333333...","....2222...."],
    horde:["..444.......","..43344.....","..4333344...","..43333334..","..44444444..","..3....3....","..3....3...."],
    brains:["....4444....","...433334...","..43333334..","..43333334..","...443344...",".....33.....","....2222...."],
    trapped:["...333333...","..34444443..","...333333...",".....33.....","....3333....","...333333...","....2222...."],
    chardonnay:["..333..333..",".34443.343..",".34343.343..",".34443.343..","..333...3...","...3....3...","..222..222.."]
  };

  function afterlifePixels(c, frame, x, y, colors, unit) {
    for (const [row,line] of frame.entries()) {
      for (let col=0;col<line.length;col++) {
        if (line[col] === ".") continue;
        c.fillStyle = colors[Number(line[col])-1];
        c.fillRect(x+col*unit,y+row*unit,unit,unit);
      }
    }
  }

  const afterlifeActors = {
    zombie:[".......333.......","......34443......","......35443......",".......343.......","......22331......",
      ".....2233321.....","...1233333221....","..123.333.221....","..22..332..221...","..44..221...44...",
      "......2221.......",".....22221.......",".....22.221......","....221..221....."],
    human:[".......222.......","......23332......","......34443......",".......343.......","......22221......",
      ".....2333321.....","....233333221....","...221333.222....","...442333..44....",".....22221.......",
      ".....22321.......",".....22.221......","....221..221.....","....221...22....."],
    mannequin:[".......333.......","......34443......","......34443......",".......343.......","......23332......",
      "....233333332....","...23333333332...","..233.333.332....","..33..333..33....","......2222.......",
      "......2222.......","......2222.......",".......22........",".....222222......"]
  };
  const afterlifeFeet = [
    ["....22...221.....","...221....221....","...11......11...."],
    ["....221..221.....","....221..22......","....11...11......"],
    [".....221.22......","......22.221.....","......11..11....."]
  ];
  const afterlifePortraits = new Map();
  function afterlifePortrait(role,colors,step) {
    const key = [role,step,...colors].join(":");
    if (afterlifePortraits.has(key)) return afterlifePortraits.get(key);
    const sprite = document.createElement("canvas");
    sprite.width = 17;
    sprite.height = 16;
    const torso = afterlifeActors[role].slice(0,13);
    afterlifePixels(sprite.getContext("2d"),[...torso,...afterlifeFeet[step]],0,0,colors,1);
    afterlifePortraits.set(key,sprite);
    return sprite;
  }

  // Death games reuse the real character atlases (game tier): the corpse you play, the horde, the victim.
  // index: 0..7 = N NE E SE S SW W NW on screen. lying rotates the figure onto the floor (a fallen victim).
  const afterlifeFacing = new Map();
  let afterlifeSession = null;
  // Character atlases re-shaded for the death games: darker, desaturated and pulled towards the scene colour,
  // while blood (strongly red pixels) keeps more of its colour. One cached canvas per atlas and scene tone.
  const darkAtlases = new Map();
  function darkAtlas(img, tone, mode = "dark") {
    // A sheet still downloading can report its size before its pixels: a copy made now would stay blank all game.
    if (!img.complete || !img.naturalWidth) return img;
    const key = img.src + "|" + tone + "|" + mode;
    if (darkAtlases.has(key)) return darkAtlases.get(key);
    let out = img;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const g = canvas.getContext("2d");
      g.drawImage(img, 0, 0);
      const pix = g.getImageData(0, 0, canvas.width, canvas.height), d = pix.data, [tr, tg, tb] = hexRgb(tone);
      for (let i = 0; i < d.length; i += 4) {
        if (!d[i + 3]) continue;
        const r = d[i], gr = d[i + 1], b = d[i + 2], lum = (.299 * r + .587 * gr + .114 * b) / 255;
        if (mode === "edge") { d[i] = 236; d[i + 1] = 226; d[i + 2] = 206; continue; }   // pale rim for the outline
        const blood = r > gr * 1.6 && r > b * 1.6 && r > 70, light = mode === "light";
        const keep = blood ? .7 : light ? .65 : .35, dark = blood ? .72 : light ? .95 : .58;
        d[i] = ((r * keep + lum * tr * (1 - keep)) * dark);
        d[i + 1] = ((gr * keep + lum * tg * (1 - keep)) * dark);
        d[i + 2] = ((b * keep + lum * tb * (1 - keep)) * dark);
      }
      g.putImageData(pix, 0, 0);
      canvas.dataset.atlas = img.src;
      out = canvas;
    } catch { /* A tainted or missing atlas keeps its own colours. */ }
    darkAtlases.set(key, out);
    return out;
  }

  function afterlifeSprite(c, id, x, y, height, index, moving, clock, lying = 0, seed = 0, grab = false, tone = "", hero = false) {
    if (!charactersReady()) return false;
    const entry = charEntries.get(id), t = entry?.tiers.game;
    if (!t) return false;
    // Standing still, the dead keep reaching: arms come up every few seconds. A bite or grab raises them at once, walking too.
    // The reach and walk sheets are asked for on the first frame (the death games use the game tier, not preloaded), so the
    // first grab already has its arms instead of waiting for the download.
    if (entry.reach?.game) charImage(entry.reach.game.file);
    const lift = !lying && (grab || !moving && (clock * .22 + seed) % 1 < .3);   // arms come up now and then, and stay up a while
    const reach = lift ? entry.reach?.game : null, reachImg = reach && charImage(reach.file);
    const reaching = Boolean(reachImg && reachImg.complete && reachImg.naturalWidth === reach.cell[0] * 8 && reachImg.naturalHeight === reach.cell[1]);
    const walk = moving && !lying && !reaching ? entry.walk?.game : null, walkImg = walk && charImage(walk.file);
    const baked = Boolean(walkImg && walkImg.complete && walkImg.naturalWidth === walk.cell[0] * 8 && walkImg.naturalHeight === walk.cell[1] * walk.frames);
    const src = baked ? walk : reaching ? reach : t;
    let img = baked ? walkImg : reaching ? reachImg : charImage(t.file);
    if (!img.complete || img.naturalWidth !== src.cell[0] * 8 || img.naturalHeight !== src.cell[1] * (baked ? walk.frames : 1)) return false;
    const z = height / 82, frame = baked ? Math.floor(clock * 7) % walk.frames : 0;
    const [cw,ch] = src.cell, [ax,ay] = src.anchor;
    const plain = img;
    if (tone) img = darkAtlas(plain, tone, hero ? "light" : "dark");
    // Your own corpse gets a thin pale rim so it never sinks into the dark floor.
    const edge = hero && tone ? darkAtlas(plain, tone, "edge") : null;
    // Straight on, the reach pose hides the arms: turn to a diagonal, as the main game does.
    if (reaching && (index === 4 || index === 0)) index += seed % .5 < .25 ? -1 : 1, index = (index + 8) % 8;
    c.imageSmoothingEnabled = false;
    if (!lying) {
      // The body bends instead of breaking: thin rows follow one smooth offset curve from the feet (planted)
      // to the head, so the rocking torso, swaying arms and lolling head never open a seam between parts.
      const left = x - ax * z, top = y - ay * z + (moving && !baked ? -Math.abs(Math.sin(clock * 9)) * 2 : 0);
      const drag = moving && !baked ? Math.sin(clock * 9) * 2.4 * z : 0;          // crawler / no walk cycle: arms and legs pull apart
      // Small, slow motions: alive enough to read as undead, calm enough that the sprite stays stable.
      const sway = moving ? 0 : Math.sin(clock * .7 + seed * 7) * 1.1 * z;          // the whole body rocks from the ankles
      const arms = Math.sin(clock * 1.6 + seed * 9) * .9 * z;                        // shoulders and arms swing
      const head = Math.sin(clock * 1.1 + seed * 6) * 1.4 * z;                       // slow loll
      const nod = Math.abs(Math.sin(clock * .8 + seed * 4)) * .8 * z;
      const shuffle = moving ? 0 : Math.sin(clock * 1 + seed * 3) * .5 * z;
      const smooth = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
      const bend = t => sway * (1 - t) + arms * smooth(.62, .4, t) * smooth(.12, .3, t) + head * smooth(.3, .08, t)
        + shuffle * smooth(.6, .85, t) * smooth(1, .9, t) + drag * (.5 - t) * 2;
      const step = 3, dw = Math.round(cw * z), rows = [];
      for (let sy = 0; sy < ch; sy += step) {
        const sh = Math.min(step, ch - sy), t = (sy + sh / 2) / ch;
        rows.push([sy, sh, Math.round(left + bend(t)), Math.round(top + sy * z + nod * smooth(.32, .1, t))]);
      }
      const pass = (sheet, ox, oy) => {
        for (const [sy, sh, dx, dy] of rows)
          c.drawImage(sheet, index * cw, frame * ch + sy, cw, sh, dx + ox, dy + oy, dw, Math.ceil(sh * z) + 1);
      };
      if (edge && edge !== plain) {                    // whole outline first, so no rim row paints over the body
        c.globalAlpha = .55;
        for (const [ox, oy] of [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]]) pass(edge, ox, oy);
        c.globalAlpha = 1;
      }
      pass(img, 0, 0);
      return true;
    }
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(-Math.PI / 2 * lying);
    c.drawImage(img, index * cw, 0, cw, ch, -Math.round(ax * z), -Math.round(ay * z), Math.round(cw * z), Math.round(ch * z));
    c.restore();
    return true;
  }
  function afterlifeDirection(key, vx, vy) {
    if (Math.hypot(vx, vy) > .12) {
      const sx = vx - vy, sy = (vx + vy) / 2, angle = Math.atan2(sx, -sy) / (Math.PI / 4);
      const now = afterlifeFacing.get(key);
      // Turn only when the heading is well past the edge of the current direction, so it never flickers between two.
      const off = now === undefined ? 9 : Math.abs(((angle - now) % 8 + 12) % 8 - 4);
      if (off > .75) afterlifeFacing.set(key, ((Math.round(angle) % 8) + 8) % 8);
    }
    return afterlifeFacing.get(key) ?? 4;
  }
  // Walking or standing, with a gap between the two speeds so the walk cycle does not flicker on and off.
  const afterlifeWalking = new Map();
  function afterlifeStride(key, speed) {
    const was = afterlifeWalking.get(key) ?? false, now = was ? speed > .08 : speed > .25;
    afterlifeWalking.set(key, now);
    return now;
  }
  // Tiny pixel props for the body parts left on the floor.
  const afterlifeParts = {
    finger:["..11..",".1221.","..22..","..22..","..33.."], ear:[".111..","1221..","12.21.",".1221.","..11.."],
    jaw:["1....1","12..21","122221",".3333."], eye:[".11.",".1221","12321",".122.",".11."], tooth:["111","1.1","1.1"],
    hand:["1.1.1.","1.1.1.","11111.","122211",".1221."], nail:["11","13"]
  };

  // What the page lays over the canvas, in canvas CSS pixels: the bottom of the objective panel, and the top of
  // whatever touch control (stick, Bite, Grab, Groan) sits in the centre column where your body is drawn.
  function afterlifeCover(width) {
    const cover = {panel: 0, controls: Infinity};
    try {
      const box = mainCtx.canvas.getBoundingClientRect(), mid = box.left + width / 2;
      const panel = document.getElementById("afterlife-tools")?.getBoundingClientRect();
      if (panel?.height) cover.panel = Math.max(0, panel.bottom - box.top);
      for (const id of ["move-stick", "touch-attack", "touch-use", "touch-shove"]) {
        const el = document.getElementById(id), r = el && !el.hidden && el.offsetParent ? el.getBoundingClientRect() : null;
        if (r?.height && r.left < mid + 46 && r.right > mid - 46) cover.controls = Math.min(cover.controls, r.top - box.top);
      }
    } catch {}
    return cover;
  }

  function renderAfterlife(session) {
    if (!size.width) resize();
    if (afterlifeSession !== session) { afterlifeFacing.clear(); afterlifeWalking.clear(); afterlifeSession = session; }
    const {width,height,dpr} = size, {player,world,target,decoy,id} = session;
    const c = mainCtx, art = afterlifeArt[id];
    const [ground,fringe,grain,rim] = art.ground;
    c.setTransform(dpr,0,0,dpr,0,0);
    c.fillStyle = "#080808";
    c.fillRect(0,0,width,height);
    const radius = Afterlife.range(session);
    const compact = width < 560, cover = afterlifeCover(width), panelBottom = cover.panel;
    // Free band for your body: under the panel (and the phone decay bar), above the bottom bar or the touch controls.
    const freeTop = panelBottom + (compact ? 44 : 8);
    const floor = Math.min(height - (compact ? 16 : 58), cover.controls - 10);
    // Short or crowded screens zoom out until the whole body fits that band, instead of hiding it.
    const base = (compact ? 48 : 66)*1.22/1.1, fit = (floor - freeTop - 16)/base;
    const scale = Math.max(.42, Math.min(1.3, width/380, height/300, fit));
    const unitHeight = Math.round((compact ? 48 : 66)*scale/1.1), heroHeight = Math.round(unitHeight*1.22);   // desktop/landscape: clear of the decay bar at the bottom
    const feetY = Math.round(Math.min(floor, Math.max(height*.55, freeTop + heroHeight + 14)));
    const shaking = session.clock < session.shakeUntil ? session.shake*(session.shakeUntil-session.clock)/.25 : 0;
    const jx = shaking ? Math.round(Math.sin(session.clock*91)*Math.min(6,shaking)) : 0;
    const jy = shaking ? Math.round(Math.cos(session.clock*77)*Math.min(4,shaking*.7)) : 0;
    const project = (x,y) => {
      const [px,py] = p(x-player.x,y-player.y);
      return [Math.round(width*.5+px*scale)+jx,Math.round(feetY+py*scale)+jy];
    };
    const props = [];
    const reach = Math.ceil(radius);
    const px = Math.floor(player.x), py = Math.floor(player.y);
    for (let y=py-reach;y<=py+reach;y++) for (let x=px-reach;x<=px+reach;x++) {
      const d = Math.hypot(x+.5-player.x,y+.5-player.y), tile = World.tileAt(world,x,y);
      if (!tile || d > radius) continue;
      const [sx,sy] = project(x+.5,y+.5), hw = halfW*scale, hh = halfH*scale;
      c.fillStyle = tile.baseSolid ? art.wall : d < radius*.7 ? ground : fringe;
      c.beginPath();
      c.moveTo(sx-hw,sy); c.lineTo(sx,sy-hh); c.lineTo(sx+hw,sy); c.lineTo(sx,sy+hh); c.closePath(); c.fill();
      if (tile.solid) {
        c.fillStyle = "#101010";
        c.fillRect(sx-hw*.54,sy-hh*.45,hw*1.15,hh*.85);
        c.fillStyle = art.wall;
        const height = Math.round(hh*(1+(x+y)%3*.18));
        const top = Math.round(sy-hh*.55-height);
        c.fillRect(sx-hw*.38,top,hw*.76,height);
        c.fillRect(sx-hw*.52,top+4,hw*1.04,height-4);
        c.fillStyle = rim;
        c.fillRect(sx-hw*.32,top,hw*.53,1);
        c.fillRect(sx-hw*.49,top+4,hw*.17,1);
        c.fillStyle = fringe;
        c.fillRect(sx+hw*.28,top+6,hw*.19,height-6);
        c.fillRect(sx-hw*.31,top+height*.61,hw*.41,2);
      } else {
        const pattern = (x*31+y*17)%19;
        c.fillStyle = grain;
        c.fillRect(sx-9+pattern,sy-3,2,1);
        c.fillRect(sx+5-pattern,sy+2,3,1);
        c.fillStyle = "#101010";
        c.fillRect(sx-6,sy+4,4,2);
        if (id === "chardonnay" && (x+y)%2 === 0) {
          c.fillStyle = grain;
          c.fillRect(sx-5,sy-1,11,1);
        }
        if (!session.blind && pattern < 4 && d < radius*.84) props.push([sx,sy,pattern]);
      }
    }
    for (const [x,y,pattern] of props) {
      c.fillStyle = "#070707";
      c.fillRect(x-8,y-2,17,4);
      const detail = pattern%2 ? art.prop : afterlifeDetails[id];
      afterlifePixels(c,detail,x-detail[0].length,y-detail.length*2,["#101010",ground,grain,rim],2);
    }
    const visible = a => a && Math.hypot(a.x-player.x,a.y-player.y) < radius && World.sees(world,player.x,player.y,a.x,a.y);
    const figure = (a,color,lean = 0,role = "zombie",moving = false,squash = 1) => {
      const [x,y] = project(a.x,a.y);
      const step = moving ? Math.floor(session.clock*7)%3 : 1;
      const unit = width < 560 ? 2 : 3;
      const sprite = afterlifePortrait(role,["#101010",grain,color,rim,"#f4ede1"],step);
      const tall = Math.max(unit*3,Math.round(sprite.height*unit*squash));
      c.fillStyle = "#050505";
      c.fillRect(x-8,y-2,16,4);
      c.fillRect(x-5,y+2,11,2);
      c.imageSmoothingEnabled = false;
      c.drawImage(sprite,x-Math.floor(sprite.width*unit/2)+lean,y-tall,sprite.width*unit,tall);
    };
    // Pulsing floor ring under whatever can be bitten or grabbed right now.
    const ready = Afterlife.ready(session);
    if (ready) {
      const goal = session.locked ? session.latch : target;
      const [rx,ry] = project(goal.x,goal.y), grow = 1+Math.sin(session.clock*9)*.12;
      c.strokeStyle = ready === "bite" ? "#c23a32" : "#f1f1f1";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(rx-halfW*.62*scale*grow,ry); c.lineTo(rx,ry-halfH*.62*scale*grow);
      c.lineTo(rx+halfW*.62*scale*grow,ry); c.lineTo(rx,ry+halfH*.62*scale*grow); c.closePath(); c.stroke();
    }
    const bodyHeight = unitHeight, near = a => Math.hypot(a.x-player.x,a.y-player.y) < radius;
    for (const drip of session.trail ?? []) {
      if (!near(drip)) continue;
      const [tx,ty] = project(drip.x,drip.y), age = session.clock-drip.at;
      c.fillStyle = age < 4 ? "#7d1712" : "#4a0f0c";
      c.fillRect(tx-2+(Math.round(drip.x*7)%3),ty-1,3,2);
    }
    for (const drop of session.drops ?? []) {
      if (!near(drop)) continue;
      const [dx,dy] = project(drop.x,drop.y);
      c.fillStyle = "#4a0f0c";
      c.fillRect(dx-5,dy-1,10,3);
      afterlifePixels(c,afterlifeParts[drop.part] ?? afterlifeParts.nail,dx-4,dy-8,["#2c0c0a","#b58a76","#d9d2c2"],2);
    }
    const real = (a,who,moving,lying = 0,key = a) => {
      const [sx,sy] = project(a.x,a.y), facing = afterlifeDirection(key,a.vx ?? 0,a.vy ?? 0);
      const seed = typeof key === "string" ? key.length*.137 : ((a.x*12.9898+a.y*78.233)%1+1)%1;
      const grab = key === "player" && session.gesture?.until > session.clock && session.gesture.kind !== "groan";
      const hero = key === "player";
      return afterlifeSprite(c,who,sx,sy,hero ? Math.round(bodyHeight*1.22) : bodyHeight,facing,moving,session.clock,lying,seed,grab,rim,hero);
    };
    for (const z of world.enemies) if (z.hp > 0 && visible(z)) {
      if (!real(z,characterFor(z,false),Boolean(z.moving))) figure(z,"#595959",1);
    }
    if (visible(decoy)) {
      const [x,y] = project(decoy.x,decoy.y);
      if (id === "brains" && session.fakeLabel.startsWith("A mannequin.")) figure(decoy,"#666666",0,"mannequin");
      else {
        c.fillStyle = "#626262";
        c.fillRect(x-4,y-5+Math.sin(session.clock*5)*Number(id === "rot"),8,4);
      }
    }
    if (visible(target)) {
      if (id === "chardonnay") {
        const [x,y] = project(target.x,target.y);
        c.fillStyle = session.result === "success" ? "#e2e2e2" : "#c9c9c9";
        if (session.result === "success") {
          c.fillRect(x-8,y-2,4,2); c.fillRect(x-1,y-5,2,3); c.fillRect(x+5,y,3,2);
        } else {
          c.fillRect(x-2,y-9,4,9); c.fillRect(x-1,y-12,2,4);
        }
      } else if (session.animal) {
        const [x,y] = project(target.x,target.y);
        c.fillStyle = "#ababab";
        c.fillRect(x-6,y-5,10,4); c.fillRect(x+3,y-7,4,4); c.fillRect(x-10,y-3,5,1);
      } else {
        const fed = session.result === "success" && (id === "brains" || id === "rot");
        if (fed) {
          // The meal goes down and stays down: a pool spreads under it while the card shows.
          const [vx,vy] = project(target.x,target.y), pool = Math.min(1,(session.clock-session.endedAt)/1.8);
          c.fillStyle = "#4f0d0a";
          c.beginPath();
          c.ellipse(vx+6,vy,6+pool*22,3+pool*10,0,0,Math.PI*2);
          c.fill();
        }
        const fall = fed ? Math.min(1,(session.clock-session.endedAt)*2.5) : 0;
        const victim = id === "horde" ? "walker" : id === "crow" ? "limping" : id === "trapped" ? "construction" :
          session.variation < .5 ? "survivor_female" : "survivor_male";
        const step = {vx:Math.sin(session.clock*1.6),vy:-Math.sin(session.clock*1.6)};
        if (!real({...target,...step},victim,!fed,fall,"target"))
          figure(target,id === "horde" ? "#999999" : "#cdcdcd",0,id === "horde" ? "zombie" : "human",true);
        if (id === "horde") {
          for (const [dx,dy,who] of [[.45,0,"obese_male"],[-.35,.55,"elderly_female"],[.6,.7,"police"],[-.6,-.2,"missing_right_forearm"]]) {
            const shadow = {x:target.x+dx,y:target.y+dy,vx:.3,vy:.3};
            if (visible(shadow) && !real(shadow,who,true,0,who)) figure(shadow,"#727272",-1);
          }
        }
      }
    }
    const [x,y] = project(player.x,player.y);
    const fallen = session.result === "failure" ? Math.max(.25,1-(session.clock-session.endedAt)*.6) : 1;
    const walking = afterlifeStride("player",fallen === 1 ? Math.hypot(session.vx,session.vy) : 0);
    {
      const pulse = 1+Math.sin(session.clock*3)*.08;
      c.strokeStyle = "#b3322a";
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(x,y,halfW*.55*scale*pulse,halfH*.55*scale*pulse,0,0,Math.PI*2);
      c.stroke();
    }
    if (!real({...player,vx:session.vx,vy:session.vy},session.body ?? "walker",walking,1-fallen,"player"))
      figure(player,"#ddd",0,"zombie",walking,fallen);
    // Flies: four specks orbiting the head, more of them as the body runs out of time.
    const flies = 2+Math.round(2*(1-Afterlife.remaining(session)/Afterlife.games[id].limit));
    c.fillStyle = "#151515";
    for (let i=0;i<flies;i++) {
      const a = session.clock*(5+i)+i*1.7;
      c.fillRect(Math.round(x+Math.cos(a)*(10+i*3)),Math.round(y-bodyHeight*.85+Math.sin(a*1.3)*6),2,2);
    }
    for (const b of session.bursts) {
      const t = session.clock-b.at;
      if (t < 0 || t > 1.6) continue;
      const [bx,by] = project(b.x+b.vx*t*.55,b.y+b.vy*t*.55);
      const rise = Math.round((b.lift*t-1.6*t*t)*28);
      c.fillStyle = b.kind === "blood" ? t < .5 ? "#a3241f" : "#5e1713" : b.kind === "glass" ? "#e6e6d8" : rim;
      const size = b.kind === "blood" ? 3 : 2;
      c.fillRect(bx,by-14-Math.max(-10,rise),size,size);
    }
    // the crow over the body at the start, and again while it is back (stand still); it hovers lower when you moved
    if (id === "crow" && (!session.crowGone || session.crowReturn && session.clock < session.crowReturn.until)) {
      const flutter = Math.sin(session.clock*13)*5;
      const up = Math.sin(session.clock*13) > 0;
      afterlifePixels(c,up ? ["44.....44",".33...33.","..33333..","...3434..","...233..."] :
        ["...344...","..33334..","443333344",".3322233.","..2...2.."],
        x-9,Math.round(y-59+flutter),["#101010","#353535","#999999","#eee"],2);
    }
    if (session.gesture?.until > session.clock) {
      c.fillStyle = "#fff";
      const {kind} = session.gesture;
      if (kind === "grab") c.fillRect(x+8,y-23,8,3);
      else if (kind === "bite") c.fillRect(x-2,y-29,5,2);
      else { c.fillRect(x+7,y-35,2,2); c.fillRect(x+12,y-38,2,2); }
    }
    if (session.locked && visible(session.latch)) {
      const [lx,ly] = project(session.latch.x,session.latch.y);
      const [ox,oy] = project(session.origin.x,session.origin.y);
      const shelter = session.trap === "car" ?
        [".....3333.....","...43222234...","..4322222234..",".433333333334.","43233333333234","43333333333334",".111......111."] :
        ["...33333333...","..3422222234..","..3422222234..","..3422224234..","..3422222234..","..3333333333..","...11111111..."];
      afterlifePixels(c,shelter,ox-21,oy+1,["#090909",fringe,grain,rim],3);
      c.fillStyle = "#ededed";
      c.fillRect(lx-3,ly-10,6,3);
    }
    // Scent trail: like a line of pellets, dots scattered across the way ahead that drift towards the prey and fade with
    // distance. Warmer (redder, denser) as the prey gets closer. No arrow: the dots are the direction.
    if (session.guidePath?.length && !session.result && !session.blind && !Afterlife.ready(session)) {
      const pts = [{x:player.x,y:player.y}, ...session.guidePath], warmth = Afterlife.heat(session), gap = .42;
      const flow = (session.clock*.9)%gap, reach = radius*.95, dot = Math.max(3,Math.round(4*scale));
      let walked = 0, n = 0;
      for (let i = 1; i < pts.length && walked < reach; i++) {
        const a = pts[i-1], b = pts[i], len = Math.hypot(b.x-a.x,b.y-a.y);
        if (len < 1e-3) continue;
        const ux = (b.x-a.x)/len, uy = (b.y-a.y)/len;
        for (let m = Math.max(0,Math.ceil((walked-flow)/gap)); ; m++) {   // dot m sits at m*gap+flow along the path
          const along = m*gap+flow, d = along-walked;
          if (d >= len || along >= reach) break;
          if (along < .45) continue;
          n++;
          const fade = 1-along/reach, seed = Math.imul(m+1,2654435761)>>>0;
          for (const k of [0,1,2]) {                                       // three dots per step, spread across the way
            const h = ((seed>>(k*8))&255)/255, side = (k-1)*.16+(h-.5)*.18;
            const [fx,fy] = project(a.x+ux*d-uy*side, a.y+uy*d+ux*side);
            c.globalAlpha = Math.max(.25,fade)*(.7+.3*warmth);
            c.fillStyle = "#0a0a0a"; c.fillRect(Math.round(fx-dot/2)-1,Math.round(fy-dot/2)-1,dot+2,dot+2);
            c.fillStyle = warmth > .7 ? "#ff7a66" : warmth > .4 ? "#f2c48e" : "#f4efe0";
            c.fillRect(Math.round(fx-dot/2),Math.round(fy-dot/2),dot,dot);
          }
        }
        walked += len;
      }
      c.globalAlpha = 1;
    }
    afterlifeOverlay(session,width,height,{panelBottom,bodyTop:feetY-heroHeight-12,bodyBottom:feetY+14,compact});
  }

  // Cheap canvas HUD for the death games: decay bar, opening title card and closing result card.
  function afterlifeOverlay(session, width, height, layout) {
    const c = mainCtx, game = Afterlife.games[session.id], left = Afterlife.remaining(session);
    // Phones: the stick and the Bite/Grab/Groan buttons cover the bottom, so the bar and cards sit under the objective panel.
    const {compact,panelBottom,bodyTop,bodyBottom} = layout;
    const below = panelBottom ? panelBottom + 22 : height*.2;
    const barW = Math.min(260,width-48), bx = Math.round((width-barW)/2), by = Math.round(compact ? below : height-28);
    const share = Math.max(0,Math.min(1,left/game.limit)), urgent = !session.result && left <= 10;
    if (urgent) {
      const edge = Math.round(10+(10-left)*2);
      c.fillStyle = Math.floor(session.clock*2)%2 ? "#5a0d0a66" : "#5a0d0a40";
      c.fillRect(0,0,width,edge); c.fillRect(0,height-edge,width,edge);
      c.fillRect(0,edge,edge,height-edge*2); c.fillRect(width-edge,edge,edge,height-edge*2);
    }
    c.fillStyle = "#000000b0";
    c.fillRect(bx-4,by-15,barW+8,26);
    c.fillStyle = "#262626";
    c.fillRect(bx,by,barW,6);
    c.fillStyle = urgent ? (Math.floor(session.clock*4)%2 ? "#d0372e" : "#7c1a15") : session.id === "rot" ? "#8e9a64" : "#bdbdbd";
    c.fillRect(bx,by,Math.round(barW*share),6);
    c.font = "700 10px monospace";
    c.textAlign = "left";
    c.fillStyle = urgent ? "#ff8a7a" : "#9c9c9c";
    c.fillText(session.id === "rot" ? "BODY" : "DECAY",bx,by-4);
    c.textAlign = "right";
    c.fillText(Math.ceil(left) + "s",bx+barW,by-4);
    const card = (title, line, alpha, tone) => {
      if (alpha <= 0) return;
      c.globalAlpha = Math.min(1,alpha);
      // The card goes in the larger gap above or below your body, never across it.
      const top = compact ? by + 12 : panelBottom + 8, bottom = compact ? height - 8 : by - 18;
      const above = bodyTop - top, under = bottom - bodyBottom;
      const cy = Math.round(under >= 62 || under >= above ? bodyBottom + 30 + Math.max(0, (under - 62) * .3) : bodyTop - 32);
      c.fillStyle = "#050505e0";
      c.fillRect(0,cy-30,width,line ? 58 : 44);
      c.fillStyle = tone;
      c.fillRect(0,cy-30,width,2);
      c.textAlign = "center";
      c.font = "800 " + (width < 560 ? 18 : 24) + "px monospace";
      c.fillStyle = "#f2f2f2";
      c.fillText(title,width/2,cy);
      if (line) {
        c.font = "600 11px monospace";
        c.fillStyle = "#a9a9a9";
        c.fillText(line,width/2,cy+18);
      }
      c.globalAlpha = 1;
    };
    if (session.result) {
      const won = session.result === "success";
      card(won ? "YOU ROSE AGAIN" : "YOU ROT IN PLACE", Afterlife.summary(session), (session.clock-session.endedAt-.6)*2,
        won ? "#c23a32" : "#555");
    } else if (session.clock < 2.6) card(game.title.toUpperCase(),"Infected · " + game.limit + " seconds of movement left",(2.6-session.clock)*1.5,"#c23a32");
    c.textAlign = "left";
  }

  function render(state, clock, dt) {
    renderWorld(state, clock, dt);
    if (veilUntil >= 0) loadingVeil(state);
    if (charState !== 2 && indexTries >= 3 && state.mode === "play" && size.width) {   // sprites keep failing: say so, do not hide it
      const {width, height, dpr} = size;
      mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mainCtx.fillStyle = "rgba(0,0,0,.8)"; mainCtx.fillRect(width / 2 - 170, height * .42, 340, 46);
      mainCtx.fillStyle = "#f2d28a"; mainCtx.font = "13px sans-serif"; mainCtx.textAlign = "center";
      mainCtx.fillText("Sprites failed to load. Reload the page.", width / 2, height * .42 + 28);
    }
    if (debugSprites && playerDebug) {
      const d = playerDebug, {dpr} = size;
      mainCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const dy = Math.round(size.height * .42);
      mainCtx.fillStyle = "rgba(0,0,0,.75)"; mainCtx.fillRect(4, dy, 250, 36);
      mainCtx.fillStyle = d.chars ? "#9fe39f" : "#ff8a8a"; mainCtx.font = "11px monospace"; mainCtx.textAlign = "left";
      mainCtx.fillText(`sprite ${d.chars} anim ${d.anim} tier ${d.tier} state ${d.state}`, 8, dy + 15);
      mainCtx.fillText(`moving ${d.moving} x ${d.x} y ${d.y} t ${Math.round(performance.now() / 1000)}`, 8, dy + 31);
    }
  }
  function renderWorld(state, clock, dt) {
    if ((state.look === "dark") !== darkLook) { darkLook = state.look === "dark"; size.width = 0; }   // density depends on the look
    if (Math.min(darkLook ? 3 : 1.7, window.devicePixelRatio || 1) !== size.dpr) size.width = 0;      // or the window changed screen
    if (!size.width) resize();
    if (!size.width || !size.height) return;
    updateCamera(state,dt);
    const {width,height,dpr}=size,{zoom}=camera;
    const world=state.world,player=state.player,menu=state.mode==="menu",cave=world.underground;
    const atmosphere = state.visualAtmosphere ?? "off";
    const effects = !menu && atmosphere !== "off", full = atmosphere === "full";
    const motion = effects && !state.reduceFlicker;
    playerMuzzle = null;                               // set again when the player is drawn with a drawn gun
    const wet = effects && !cave && state.weather === "Rain";
    const night = Sim.isNight(state);
    wetGround.length = 0;
    nearbyFires.length = 0;
    lookFrame++; lookBudget = 4;                                    // zombie looks: at most a few new recoloured sheets a frame
    ctx = mainCtx;
    darkLook = state.look === "dark";
    // Retain individual sprite pixels on phones and ordinary desktop viewports: one world pixel is a whole number of
    // screen pixels (about 1 CSS pixel, or more on wide screens), so the final blow-up is sharp and even.
    const pixCss = darkLook ? Math.max(1, Math.round(dpr * Math.max(1, Math.floor(width / 840)))) / dpr : 1;
    if (darkLook) {
      const lw = Math.ceil(width / pixCss), lh = Math.ceil(height / pixCss);
      if (!lowCanvas) { lowCanvas = document.createElement("canvas"); lowCtx = lowCanvas.getContext("2d"); }
      if (lowCanvas.width !== lw || lowCanvas.height !== lh) { lowCanvas.width = lw; lowCanvas.height = lh; }
      ctx = lowCtx;
      ctx.imageSmoothingEnabled = false;
      ctx.setTransform(1 / pixCss,0,0,1 / pixCss,0,0);
      ctx.setTransform(1,0,0,1,0,0);
    } else ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle=cave ? "#080a0b" : "#162016";ctx.fillRect(0,0,width,height);
    if (darkLook) ctx.setTransform(1 / pixCss,0,0,1 / pixCss,0,0);
    for (const effect of state.effects) if (effect.impact && !feltImpacts.has(effect)) { feltImpacts.add(effect); trauma = Math.min(1, trauma + effect.impact); }
    trauma = Math.max(0, trauma - (dt || 0) * shakeDecay); shakeClock += (dt || 0) * 30;
    const shake = motion ? trauma * trauma * (state.shakeScale ?? 1) : 0;   // Options > Screen shake: full, half or off
    ctx.translate(camera.x + 12 * shake * Math.sin(shakeClock * 1.7), camera.y + 8 * shake * Math.sin(shakeClock * 2.3));ctx.scale(zoom,zoom);
    const optics = Sim.sight(state);
    labelledWorld = world;
    objectLabels.length = 0;
    const currentBuilding=World.tileAt(world,player.x,player.y)?.building;
    const lit = currentBuilding && Sim.hasPower(state, player);
    const playerZone=World.tileAt(world,player.x,player.y)?.zone;
    const margin = 100, xScale = halfW * zoom, yScale = halfH * zoom;
    const onScreen=(x,y)=>{
      const sx=(x-y)*xScale+camera.x,sy=(x+y)*yScale+camera.y;
      return sx>-margin&&sy>-margin&&sx<width+margin&&sy<height+margin;
    };
    const known=(x,y)=>menu||world.explored[Math.floor(y)*world.width+Math.floor(x)];
    const shown=(x,y)=>cave ? visible(state,x,y,optics) : known(x,y);
    const covered=o=>o.building&&o.building!==currentBuilding&&!menu;
    const stack=[];
    const cached = state.fastGround !== false && !cave, visibleChunks = new Set(), tendrils = [], chunkCols = Math.ceil(world.width / CH);
    const minDifference = (-margin - camera.x) / xScale, maxDifference = (width + margin - camera.x) / xScale;
    const minSum = (-margin - camera.y) / yScale, maxSum = (height + margin - camera.y) / yScale;
    const firstRow = Math.max(0,Math.floor((minSum-maxDifference)/2)-1);
    const lastRow = Math.min(world.height-1,Math.ceil((maxSum-minDifference)/2)+1);
    for (let y = firstRow; y <= lastRow; y++) {
      const from = Math.max(0, Math.floor(Math.max(y + minDifference, minSum - y)));
      const to = Math.min(world.width - 1, Math.ceil(Math.min(y + maxDifference, maxSum - y)));
      for (let x = from; x <= to; x++) {
        if (!onScreen(x, y)) continue;
        const index = y * world.width + x, t = world.tiles[index];
        if (t.kind === "void") continue;
        if (wet && wetGround.length < (full ? 32 : 10) && !t.building && world.explored[index] &&
            (x*17+y*31)%7 === 0 && (t.surface === "asphalt" || t.surface === "concrete" || t.surface === "path" ||
              t.surface === "rail" || t.surface === "bridge")) wetGround.push(t);
        if (cave) {
          if (!shown(x+.5,y+.5)) continue;
          ctx.globalAlpha=optics.lamp || optics.fires?.length ? 1 : .29;
          tile(t,player,true,playerZone,false);
          ctx.globalAlpha=1;
          continue;
        }
        if (cached) {
          visibleChunks.add((y >> 3) * chunkCols + (x >> 3));
          if (!menu && !world.explored[index]) continue;
          if (t.tendril) tendrils.push(t);
          if(t.kind==="wall")stack.push({kind:"wall",obj:t,depth:x+y+1});
          continue;
        }
        if (!menu && !world.explored[index]) {
          if (!t.building) {
            ctx.globalAlpha=.22;
            poly([p(x,y),p(x+1,y),p(x+1,y+1),p(x,y+1)],t.color);
            ctx.globalAlpha=1;
          } else poly([p(x,y),p(x+1,y),p(x+1,y+1),p(x,y+1)],"#152016");
          continue;
        }
        tile(t,player,menu,playerZone,state.atmosphere.awake);
        if(t.kind==="wall")stack.push({kind:"wall",obj:t,depth:x+y+1});
      }
    }
    if (cached) {
      groundLayer(world, menu, visibleChunks, chunkCols, zoom / pixCss * (darkLook ? 1 : dpr));
      for (const t of tendrils) tendril(t, state.atmosphere.awake);
      if (!menu) dimAround(player);
    }
    if (wetGround.length) {
      for (const t of wetGround) {
        const sx = (t.x-t.y)*halfW, sy = (t.x+t.y+1)*halfH;
        ctx.fillStyle = "#14263828";
        ctx.fillRect(sx-13,sy-3,26,7);
        ctx.fillStyle = "#a8c4d02a";
        ctx.fillRect(sx-8,sy-2,16+(t.x%5),2);
        if (motion && darkLook) {
          const age = (clock * 1.7 + t.x * .37 + t.y * .23) % 1;
          const spread = Math.floor(age * 6);
          ctx.fillStyle = age < .5 ? "#afc1c66b" : "#879fa840";
          ctx.fillRect(sx - spread, sy - 2, spread * 2 + 1, 1);
          ctx.fillRect(sx - spread + 2, sy + 1, Math.max(1, spread * 2 - 3), 1);
        }
      }
    }
    if (menu || !state.roofsHidden) for (const b of world.buildings) {
      if (b.id === currentBuilding || menu && b.base) continue;
      const left = (b.x-b.y-b.h)*xScale+camera.x, right = (b.x+b.w-b.y)*xScale+camera.x;
      const top = (b.x+b.y)*yScale+camera.y-85*zoom, bottom = (b.x+b.w+b.y+b.h)*yScale+camera.y;
      if (right < -margin || left > width+margin || bottom < -margin || top > height+margin) continue;
      const discovered = menu || world.roofTiles.get(b.id).some(index => world.explored[index]);
      if (discovered) stack.push({kind:"roof",obj:b,depth:b.x+b.y+b.w+b.h-.5,fade:!menu && roofCoversPlayer(b, player)});
    }
    if(!menu) {
      if (optics.lamp) {
        if (effects) warmFlashlight(state,optics.lamp,clock);
        else flashlightBeam(state);
      }
      for(const [i,step] of player.path.slice(0,15).entries()) {
        if (!cave || shown(step.x,step.y)) shadow(step.x,step.y,i===0?5:3,i===0?2.5:1.6,"#dbc48b75");
      }
    }
    let fireBudget = full ? 8 : 4, smokeBudget = full ? 6 : 2;
    if (!menu) for (const d of dressing(world)) if (onScreen(d.x, d.y) && shown(d.x, d.y) && !covered(d)) stack.push({kind:"prop", obj:d, depth:d.x + d.y - (d.flat ? 1.5 : 0)});
    for(const o of world.objects) {
      if(o.active&&onScreen(o.x,o.y)&&shown(o.x,o.y)&&(!covered(o)||o.action==="door"))stack.push({kind:"prop",obj:o,depth:o.x+o.y});
      if (o.active && o.kind === "campfire" && onScreen(o.x,o.y) && (!cave || shown(o.x,o.y))) {
        if (!effects) glow(o.x,o.y,"#efb36c",125,.45);
        else if (sq(o.x-player.x,o.y-player.y,13) && (cave || known(o.x,o.y))) {
          nearbyFires.push(o);
          if (fireBudget > 0) {
            const intensity = state.reduceFlicker ? 1 : .94+.06*Math.sin(clock*6+o.x);
            glow(o.x,o.y,"#ffb46d",cave ? 100 : 103,(night || cave ? .56 : .35)*intensity);
            fireBudget--;
          }
        }
      }
      // The golden idol glows on its stand so it reads from the back of the hall (cached glow sprite: cheap).
      if (o.active && o.kind === "statue" && onScreen(o.x,o.y)) {
        glow(o.x,o.y,"#ffd87a",88,state.reduceFlicker ? .32 : .26+.08*Math.sin(clock*2.2));
        glow(o.x+1.5,o.y+1.5,"#ffd87a",210,.12); // a wide, faint pool of gold that reaches into the hall
      }
      if(o.active&&o.kind==="lamp"&&onScreen(o.x,o.y)&&Sim.gridPower(state)&&night)glow(o.x+.5,o.y,"#ffb35c",170,.32);
      if(o.active&&o.kind==="gameshed"&&onScreen(o.x,o.y)&&night)glow(o.x,o.y,"#8fc4f0",70,state.reduceFlicker?.3:.26+.06*Math.sin(clock*9));
    }
    if (lit && night) glow(player.x, player.y, "#efdc9d", 190, .28);
    if (effects && night && !cave) windowGlow(state,full,clock,onScreen,known);
    for(const z of world.enemies) {
      if(!z.dormant&&onScreen(z.x,z.y)&&(menu&&!cave||visible(state,z.x,z.y,optics)))stack.push({kind:"enemy",obj:z,depth:z.x+z.y});
    }
    const npc=world.npc;
    // Asleep, she is drawn only with her bed: a bed in another building is hidden, and she must not float without it.
    const evaBed = npc.mode === "asleep" ? world.objects.find(o => o.name === "Farmhouse bed") : null;
    // Asleep in the arena she is drawn whenever her bed is (the room is lit), never cut by the sight radius.
    const evaSeen = menu && !cave || visible(state,npc.x,npc.y,optics);
    const evaShown = evaBed ? !covered(evaBed) && (shown(evaBed.x, evaBed.y) || evaSeen) : evaSeen;
    if(!npc.ridingVehicle&&onScreen(npc.x,npc.y)&&evaShown)stack.push({kind:"npc",obj:npc,depth:npc.x+npc.y});
    if(!player.vehicle)stack.push({kind:"player",obj:player,depth:player.x+player.y});
    if (!menu) for (const b of world.splats ?? []) {        // blood where blows landed: a few rects each, under everything
      if (!onScreen(b.x, b.y) || !shown(b.x, b.y)) continue;
      const [bx, by] = p(b.x, b.y), k = b.size * 1.7, q = b.seed;
      if (b.head !== undefined && state.elapsed < b.at) continue;           // still in the air (drawFlyingHead)
      if (fxReady()) {                                                     // a blood pool sprite; a severed head lies on it
        fxCell(4, q % 4, bx, by, b.size * .55);
        if (b.head !== undefined) fxCell(3, b.head, bx, by - 3, .42, (q % 7 - 3) * .3, q % 2 === 1);
        continue;
      }
      dot(bx - 5 * k, by - 1 * k, Math.ceil(10 * k), Math.ceil(3 * k), BLOOD[0]);
      dot(bx - 3 * k + (q % 3), by - 2 * k, Math.ceil(5 * k), Math.ceil(2 * k), BLOOD[1]);
      dot(bx - 1 * k + (q % 2), by - 1.5 * k, Math.ceil(2 * k), Math.ceil(1 * k), BLOOD[2]);
      dot(bx + 4 * k + (q % 5), by + (q % 3 - 1) * k, Math.ceil(2 * k), Math.ceil(2 * k), BLOOD[1]);
      if (b.size > 1) dot(bx - 8 * k + (q % 4), by + 1 * k, Math.ceil(3 * k), Math.ceil(1 * k), BLOOD[1]);
    }
    if (!menu && world.gore?.length) gore(world.gore);
    stack.sort((a,b)=>a.depth-b.depth);
    const reachable = state.mode === "play" ? Sim.attackTarget(state) : null;
    const combatFocus = reachable || state.target;
    const lateMarkers = [];                                 // combat labels go on top of everything, roofs included
    for(const entry of stack) {
      if(entry.kind==="wall")wall(entry.obj,player,menu);
      else if(entry.kind==="prop") {
        const smoke = darkLook && motion && !cave && (entry.obj.kind === "campfire" || entry.obj.smoulder) && smokeBudget > 0;
        if (smoke) smokeBudget--;
        prop(entry.obj, state, clock, motion && !cave, smoke);
      }
      else if(entry.kind==="roof") {
        if (entry.fade) {
          ctx.save();
          ctx.globalAlpha = darkLook ? .42 : .24;
          roof(entry.obj);
          ctx.restore();
        } else roof(entry.obj);
      }
      else {
        const entity = entry.kind === "player" ? climbingPlayer(state, entry.obj) : entry.obj;
        // Edge of sight (no lamp): infected fade in over the last 1.5 tiles of the radius instead of popping in and out.
        const edge = entry.kind === "enemy" && !menu && !optics.lamp ? Math.min(1, Math.max(0, (optics.radius - Math.hypot(entity.x - player.x, entity.y - player.y)) / 1.5)) : 1;
        if (edge < 1) { ctx.save(); ctx.globalAlpha *= Math.max(.15, edge); }
        actor(entity, entry.kind === "player", state, clock, entry.obj === reachable);
        if (edge < 1) ctx.restore();
        if (entry.kind === "enemy" && entity === combatFocus && entity.hp > 0) {
          // Only labels that ask for something: a counter, a downed infected, a weapon problem, the odds of a shot, a special's
          // name. "In range" shows as the target ring, so plain melee in range draws no text over the fight.
          const firearm = Sim.weaponData(state).firearm, inReach = entity === reachable;
          const action = (entity.exposed ?? 0) > state.elapsed ? "Counter!" : (entity.downUntil ?? 0) > state.elapsed ? "Down: hit it!" :
            inReach ? Sim.weaponProblem(state) || (firearm && player.cooldown <= 0 ? Math.round(Sim.aimChance(state, entity) * 100) + "% hit chance" : "") : "";
          // Bosses always carry their name and phase: guarded, loose (shove it), burning or open to hits.
          const phase = !entity.stats.boss ? "" : entity.guard ? (entity.guardBroken ? "Loose: shove!" : "Guarded") :
            (entity.burnUntil ?? 0) > state.elapsed ? "Burning" : "Open";
          const name = entity.origin === "cinema-winner" ? "The El Gordo Winner" : entity.stats.boss ? entity.stats.name + " · " + phase :
            Data.specialInfected.firstSeen[entity.kind] ? entity.stats.name : "";
          const label = entity.origin === "cinema-winner" ? name : [name, action].filter(Boolean).join(" · ");
          if (label) lateMarkers.push([entity.x, entity.y, bigKind(entity.kind) ? 79 : 66, label]);
        }
        // Status over the survivor goes above the head (it used to sit at chest height and hide the sprite, worst when seated).
        if (entry.kind === "player" && state.sleepRun && player.sleeping) lateMarkers.push([player.x, player.y, playerLabelZ, "Sleeping · move to wake", "#b8c7e0", .85]);
        if (entry.kind === "player" && state.waitRun) lateMarkers.push([player.x, player.y, playerLabelZ, "Waiting · move to stop", "#b8c7e0", .85]);
        if (entry.kind === "player" && state.grab && player.grabbed > 0) {   // the grab: how long before it bites
          lateMarkers.push([player.x, player.y, 88, "Break free! " + Math.max(0, Data.grab.biteAt - state.grab.t).toFixed(1) + " s", "#e3a289"]);
        }
      }
    }
    if (deferredPose) {                                    // the survivor sitting, lying or in a bag: over the seat, bed or bag
      const {a, state: st, clock: ck} = deferredPose; deferredPose = null;
      const [px, py] = p(a.x, a.y);
      microActor(a, true, st, true, px, py, 1, ck);
    }
    else if (!menu && darkLook && occluded(world, player)) {   // x-ray: a wall or tall furniture in front, so draw a faint copy on top
      const grabber = player.grabbed > 0 ? world.enemies.find(z => z.hp > 0 && z.id === state.grab?.id) : null;   // the one holding on (it reaches)
      ctx.save();
      ctx.globalAlpha = .42;
      if (grabber) { const [gx, gy] = p(grabber.x, grabber.y); microActor(grabber, false, state, true, gx, gy, actorScale(grabber), clock); }
      const [px, py] = p(player.x, player.y);
      microActor(player, true, state, true, px, py, 1, clock);
      ctx.restore();
    }
    for (const m of lateMarkers) marker(...(menu || player.vehicle ? m : clearOfSurvivor(m, player)));
    if(!menu) {
      const track = Sim.nearbyTrack(state);
      if (track) marker(track.x,track.y,4,"Tracks","#c4ad87");
      const idol = state.campaign && world.objects.find(o => o.id === "cinema-statue" && o.active);
      if (idol && onScreen(idol.x,idol.y)) marker(idol.x,idol.y,44,"Golden idol","#ffd87a");
      {
        const hasNote = o => Boolean(Sim.unreadClueAt(state, o));
        const hasCache = o => Sim.isSupplyCache(state, o);
        const hasHarvest = o => o.kind === "garden" && Boolean(Sim.gardenYield(state, o));
        // grabbed, resting or an infected in reach: no object labels over the survivor or over the combat label
        const held = Boolean(state.grab && player.grabbed > 0) || player.resting || Boolean(reachable);
        const actions = held ? [] : Sim.nearby(state).filter(o => (o.action || Sim.isFurniture(o)) && (!player.vehicle || o.action === "travel") &&
          !(o.action==="loot"&&o.searched&&!o.loot.length&&!Sim.isStash(o)&&!hasNote(o)&&!hasCache(o)));
        const priority = o => {
          if (o.action === "travel") return 4;
          if ((o.action === "campfire" && Sim.fireBatch(state, o)?.remaining === 0) || hasHarvest(o)) return 3;
          if (Chronicle.isUnseen(state.ledger,o) && !Sim.sceneProblem(state,o)) return 2;
          if (hasCache(o) || o.action === "radio" && state.supplyRun === "return") return 2;
          return Number(o.action === "loot" && (o.loot.length > 0 || hasNote(o)));
        };
        actions.sort((a,b) => priority(b)-priority(a) ||
          Sim.distance(player,a)-Sim.distance(player,b));
        for (const [index,o] of actions.entries()) {
          if (!index) {
            const batch = o.kind === "campfire" ? Sim.fireBatch(state, o) : null;
            let label = o.name;
            if (o.kind === "drop" && !o.corpse && o.loot.length === 1) label = Sim.itemName(state,o.loot[0].id);
            if (o.action === "travel") label = "Crossing · " + o.name;
            else if (o.action === "door" && o.kind !== "fence") label = o.boards ? "Barricade · " + o.boards :
              o.broken ? "Broken " + o.kind : o.locked ? "Locked door" : o.latched ? "Latched window" : o.open ? "Close" : "Open";
            else if (batch) {
              if (batch.id === "water") label = batch.remaining ? "Boiling water" : "Water ready";
              else if (batch.remaining) label = "Cooking";
              else label = Sim.isSpoiled(state, {id: batch.recipe.product, born: batch.readyAt}) ? "Food spoiled" : "Food ready";
            }
            else if (hasHarvest(o)) label = "Harvest " + Data.crops[o.garden.crop].name.toLowerCase();
            else if (o.kind === "garden" && o.garden.crop && o.garden.moisture < Data.garden.minMoisture) label = "Garden · Needs water";
            else if (o.action === "campaign-page" && !o.read) label += " · Story";
            else if (["eva-diary", "vic-diary", "grotto-plate", "westfields-ledger", "ai-terminal"].includes(o.action) && !o.read) label += " · Story";
            else if (o.id?.startsWith("find-") && !o.searched) label += " · Find";
            else if (hasCache(o)) label += " · Cache";
            else if (hasNote(o)) label += " · Note";
            if (Sim.isSeat(o)) label += " · Sit";
            const lz = ["locker","fridge","exit"].includes(o.kind)||o.action==="field-note"?47:34, [lx, ly] = p(o.x,o.y,lz), [px, py] = p(player.x,player.y,22);
            // a label over the survivor (or an infected) fades so the sprite under it stays readable
            const covers = (x, y) => Math.abs(x - lx) < label.length * 4 + 14 && Math.abs(y - ly) < 30;
            const over = covers(px, py) || world.enemies.some(z => z.hp > 0 && Math.abs(z.x - o.x) < 2 && Math.abs(z.y - o.y) < 2 && covers(...p(z.x, z.y, 22)));
            objectLabels.push({...marker(o.x,o.y,lz,label,"#ebc278",over ? .45 : 1), object:o});
          }
          else {
            const [x,y]=p(o.x,o.y,30);
            poly([[x-4,y],[x,y-5],[x+4,y],[x,y+5]],"#d8bd85");
            objectLabels.push({x, y, width:19, object:o});
          }
        }
      }
      if(!npc.ridingVehicle&&visible(state,npc.x,npc.y,optics)&&npc.hp>0&&(Sim.distance(player,npc)<4||state.waves&&npc.mode==="asleep"))marker(npc.x,npc.y,47,npc.mode==="injured"?"Eva · needs help":npc.mode==="follow"?"Eva · following":npc.mode==="asleep"?(npc.hp<100?"Eva · "+Math.ceil(npc.hp)+"%":"Eva · asleep"):"Eva · waiting","#b8d8b1");
      if(state.showNoise&&state.noiseRings){
        for(const ring of state.noiseRings){
          const age=(state.elapsed-ring.t)/1.2;
          if(age<0||age>1)continue;
          const radius=ring.r*(.4+.6*age);
          ctx.save();ctx.strokeStyle="rgba(232,198,120,"+(.55*(1-age)).toFixed(2)+")";ctx.lineWidth=1.5;ctx.beginPath();
          for(let k=0;k<=32;k++){const a=k/32*Math.PI*2,[rx,ry]=p(ring.x+Math.cos(a)*radius,ring.y+Math.sin(a)*radius);k?ctx.lineTo(rx,ry):ctx.moveTo(rx,ry);}
          ctx.stroke();ctx.restore();
        }
      }
      for(const fire of state.fires ?? []){
        if(fire.until<=state.elapsed)continue;
        const left=Math.min(1,(fire.until-state.elapsed)/2);
        for(let k=0;k<7;k++){
          const a=k/7*Math.PI*2+state.elapsed*.7,r=(k%3)*.55,[fx,fy]=p(fire.x+Math.cos(a)*r,fire.y+Math.sin(a)*r,4);
          const flick=Math.sin(state.elapsed*13+k*2.1)*.5+.5;
          ctx.globalAlpha=.55*left+.25*flick;ctx.fillStyle=flick>.5?"#f2a23a":"#d6561f";
          ctx.beginPath();ctx.ellipse(fx,fy,7+flick*4,4+flick*3,0,0,Math.PI*2);ctx.fill();
        }
        ctx.globalAlpha=1;
      }
      for (const cloud of state.gasClouds ?? []) {        // bloater gas: three soft green blobs, fading as it clears
        const left = Math.max(0, Math.min(1, (cloud.until - state.elapsed) / 2));
        ctx.fillStyle = "#9fb85a";
        for (let k = 0; k < 3; k++) {
          const a = state.elapsed * .6 + k * 2.1, [gx, gy] = p(cloud.x + Math.cos(a) * .35, cloud.y + Math.sin(a) * .35, 8 + k * 4);
          ctx.globalAlpha = .16 * left; ctx.beginPath(); ctx.ellipse(gx, gy, 30 - k * 4, 15 - k * 2, 0, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      // Waves power-ups on the ground: a bobbing label, blinking in its last 5 seconds. A handful at most.
      for (const d of state.waves?.drops ?? []) {
        const [x,y]=p(d.x,d.y,18+Math.sin(state.elapsed*4)*3);
        ctx.globalAlpha=d.life<5?.5+.5*Math.sin(state.elapsed*12):1;ctx.fillStyle="#7dff6a";ctx.font="800 13px monospace";ctx.textAlign="center";
        ctx.fillText(Data.waves.drops.labels[d.kind],x,y);ctx.globalAlpha=1;
      }
      for(const effect of state.effects){
        if (effect.climb || effect.search) continue;                      // drawn as the player (climbingPlayer, searchFrame)                                         // drawn as the player (climbingPlayer)
        if (effect.shot) { if (fxReady()) drawShot(effect, state.reduceFlicker); continue; }
        if (effect.head) { if (fxReady()) drawFlyingHead(effect); continue; }
        if (effect.burst) { drawBurst(effect); if (fxReady()) drawSpray(effect); if (!effect.text) continue; }
        if (effect.boss) {                                               // a boss phase change: large outlined words over it
          const [x,y]=p(effect.x,effect.y,92+(effect.span-effect.life)*14);
          ctx.globalAlpha=Math.min(1,effect.life*1.5);ctx.font="900 21px monospace";ctx.textAlign="center";ctx.lineWidth=4;ctx.strokeStyle="#140d08";
          ctx.strokeText(effect.text,x,y);ctx.fillStyle=effect.color;ctx.fillText(effect.text,x,y);ctx.globalAlpha=1;ctx.lineWidth=1;
          continue;
        }
        if ((effect.span ?? 0) >= 3) {                                    // long jokes (the wave-100 snore) keep their size, over the bed
          const [x,y]=p(effect.x,effect.y,25+(1-effect.life)*23);
          ctx.globalAlpha=Math.min(1,effect.life*2);ctx.fillStyle=effect.color;ctx.font="800 15px monospace";ctx.textAlign="center";ctx.fillText(effect.text,x,y);ctx.globalAlpha=1;
          continue;
        }
        // LCZ-036: hit words and numbers are cosmetic: about 25% smaller, at most 60% opaque, beside the body at chest height
        // (one side per effect), never centred over the survivor or an infected.
        const [x,y]=p(effect.x,effect.y,22+(1-effect.life)*12), side=effect.side??=((Math.floor((effect.x+effect.y)*7)&1)?1:-1);
        ctx.globalAlpha=Math.min(.6,effect.life*1.2);ctx.fillStyle=effect.color;ctx.font="800 11px monospace";ctx.textAlign=side>0?"left":"right";
        ctx.fillText(effect.text,x+side*12,y);ctx.globalAlpha=1;ctx.textAlign="center";
      }
    }
    if (darkLook) {
      const lw = lowCanvas.width, lh = lowCanvas.height;
      ctx.setTransform(1,0,0,1,0,0);
      if (!cave) {
        ctx.globalCompositeOperation = "saturation"; ctx.globalAlpha = .16; ctx.fillStyle = "#808080"; ctx.fillRect(0,0,lw,lh);
        ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 1; ctx.fillStyle = "#f4e8d6"; ctx.fillRect(0,0,lw,lh);
        ctx.globalCompositeOperation = "source-over";
        let g = ctx.createLinearGradient(0,lh * .6,0,lh); g.addColorStop(0,"rgba(120,135,150,0)"); g.addColorStop(1,"rgba(120,135,150,.075)"); ctx.fillStyle = g; ctx.fillRect(0,0,lw,lh);
        g = ctx.createRadialGradient(lw / 2,lh * .54,lh * .3,lw / 2,lh * .54,lw * .66); g.addColorStop(0,"rgba(0,0,0,0)"); g.addColorStop(1,"rgba(0,0,0,.3)"); ctx.fillStyle = g; ctx.fillRect(0,0,lw,lh);
      }
      ctx = mainCtx;
      ctx.setTransform(1,0,0,1,0,0);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(lowCanvas,0,0,lw * Math.round(pixCss * dpr),lh * Math.round(pixCss * dpr));
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    if (!effects) drawDestination(state,width,height,zoom);
    const hour=(state.minutes%1440)/60;
    const darkness = night ? Math.max(.35, .90 - .34 * Sim.moonlight(state)) : clamp((Math.abs(hour-12)-5)/7,0,.67);
    if(!menu&&!cave&&darkness>0){
      const shade=ctx.createRadialGradient(width*.5,height*.54,30,width*.5,height*.54,Math.max(width,height)*.65);
      shade.addColorStop(0,"rgba(12,20,44,"+darkness*(lit ? .15 : optics.lamp ? .36 : .68)+")");shade.addColorStop(1,"rgba(6,10,30,"+darkness+")");
      ctx.fillStyle=shade;ctx.fillRect(0,0,width,height);
    }
    // Autumn palette: a low golden sun around 7:00 and 19:00 (one flat soft-light fill, cheap).
    const golden = menu || cave ? 0 : Math.max(0, 1 - Math.abs(hour - 19) / 2, 1 - Math.abs(hour - 7) / 1.2);
    if (golden > 0) {
      ctx.save(); ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = "rgba(255,138,58," + (golden * .38).toFixed(3) + ")"; ctx.fillRect(0,0,width,height);
      ctx.restore();
    }
    if (effects) {
      if (!cave) weatherEffects(state,clock,width,height,full,currentBuilding);
      drawDestination(state,width,height,zoom);
    } else if(state.weather==="Rain") {
      ctx.strokeStyle="#a0b6c42d";ctx.lineWidth=1;
      for(let i=0;i<40;i++){
        const x=(i*97+clock*95)%width,y=(i*137+clock*240)%height;
        const isoX=(x-camera.x)/zoom,isoY=(y-camera.y)/zoom;
        const ground = unproject(isoX, isoY);
        const rainTile = World.tileAt(world, ground.x, ground.y);
        if(currentBuilding&&rainTile?.building===currentBuilding)continue;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-4,y+13);ctx.stroke();
      }
    }
    if(player.flash>0) {ctx.fillStyle="rgba(180,56,32,"+player.flash*.2+")";ctx.fillRect(0,0,width,height);}
  }

  function locate(clientX,clientY,state) {
    const rect=canvas.getBoundingClientRect();
    const sx=(clientX-rect.left-camera.x)/camera.zoom,sy=(clientY-rect.top-camera.y)/camera.zoom;
    const ground = unproject(sx, sy);
    if (state.blueprint) return ground;
    const optics = Sim.sight(state);
    const hit=(o,z,rx=19,ry=25)=>{const [x,y]=p(o.x,o.y,z);return Math.abs(sx-x)<rx&&Math.abs(sy-y)<ry;};
    const enemy=state.world.enemies.filter(z=>z.hp>0&&!z.dormant&&visible(state,z.x,z.y,optics)&&hit(z,16,16,26)).sort((a,b)=>b.x+b.y-a.x-a.y)[0];
    if(enemy)return {enemy};
    const npc=state.world.npc;
    if(!npc.ridingVehicle&&npc.hp>0&&visible(state,npc.x,npc.y,optics)&&hit(npc,17))return {npc};
    const label = state.world === labelledWorld && objectLabels.find(({x, y, width, object}) =>
      (!state.player.vehicle || object.action === "travel") && Math.abs(sx - x) < width / 2 + 6 && Math.abs(sy - y) < 15 && Sim.reachableObject(state, object));
    if (label) return {object:label.object};
    const currentBuilding=World.tileAt(state.world,state.player.x,state.player.y)?.building;
    const object=state.world.objects.filter(o=>o.active&&(o.action||Sim.isFurniture(o))&&(!o.building||o.building===currentBuilding||o.action==="door")&&visible(state,o.x,o.y,optics)&&hit(o,o.kind==="tree"?30:["locker","fridge","exit"].includes(o.kind)?25:13,o.kind==="car"?30:20,o.kind==="tree"?35:27)).sort((a,b)=>b.x+b.y-a.x-a.y)[0];
    if(object)return {object};
    return ground;
  }

  function mapFit(canvas, world) {
    const unit = Math.min((canvas.width - 18) / world.width, (canvas.height - 18) / world.height);
    return {unit, ox:(canvas.width - world.width * unit) / 2, oy:(canvas.height - world.height * unit) / 2};
  }

  function mapPoint(canvas, world, clientX, clientY) {
    const bounds = canvas.getBoundingClientRect(), {unit,ox,oy} = mapFit(canvas, world);
    return {x:((clientX - bounds.left) * canvas.width / bounds.width - ox) / unit,
      y:((clientY - bounds.top) * canvas.height / bounds.height - oy) / unit};
  }

  // The tile layer of the map is cached: it is only redrawn when exploration, the canvas size or the open doors change.
  const minimapLayers = new WeakMap();
  function minimapLayer(canvas, world, menu, unit, ox, oy, w, h) {
    let explored = 0;
    if (!menu) for (let i = 0; i < world.explored.length; i++) if (world.explored[i]) explored++;
    const doors = world.objects.reduce((n, o) => n + (o.action === "door" && o.open ? 1 : 0), 0);
    const key = [w, h, unit, ox, oy, menu, explored, doors].join("|");
    let layer = minimapLayers.get(canvas);
    if (layer && layer.world === world && layer.key === key) return layer.canvas;
    if (!layer) { layer = {canvas: document.createElement("canvas")}; minimapLayers.set(canvas, layer); }
    layer.canvas.width = w; layer.canvas.height = h;
    const c = layer.canvas.getContext("2d");
    for (const t of world.tiles) {
      if (!menu && !world.explored[t.y * world.width + t.x]) continue;
      c.fillStyle = t.kind === "wall" ? "#93a084" : t.kind === "door" ? "#b59564" : t.color;
      c.fillRect(ox + t.x * unit, oy + t.y * unit, unit + .2, unit + .2);
    }
    Object.assign(layer, {world, key});
    return layer.canvas;
  }

  function minimap(canvas,state, pending = null) {
    const c=canvas.getContext("2d"),w=canvas.width,h=canvas.height;
    const {world}=state, {unit,ox,oy}=mapFit(canvas, world);
    const menu=state.mode==="menu"&&!world.underground;
    c.fillStyle="#111c13";c.fillRect(0,0,w,h);
    c.drawImage(minimapLayer(canvas,world,menu,unit,ox,oy,w,h),0,0);
    const dot=(x,y,color,r=3.5)=>{
      c.fillStyle=color;c.strokeStyle="#17231a";c.lineWidth=2;c.beginPath();c.arc(ox+x*unit,oy+y*unit,r,0,Math.PI*2);c.fill();c.stroke();
    };
    if(world.base)dot(10,40,"#e3b873",5);
    const clinic=world.buildings.find(b=>b.type==="clinic");
    if(clinic&&!state.flags.rescued)dot(clinic.x+4,clinic.y+5,"#b7d4c3",4);
    if(state.world.npc.mode==="follow")dot(state.world.npc.x,state.world.npc.y,"#a0d6ad");
    if (!menu && w >= 350) {
      for (const o of world.objects) {
        if (Chronicle.isUnseen(state.ledger,o) && !Chronicle.entries[o.record].extra && Sim.exploredTile(state,o.x,o.y)) {
          dot(o.x,o.y,Chronicle.entries[o.record].game ? "#e7af73" : "#b7d4c3",3);
        }
      }
    }
    const destination = Sim.destination(state);
    if(destination)dot(destination.x,destination.y,"#e6a365",7);
    const order = state.ledger.dispatch, route = order && Chronicle.routes[order.route];
    if (order && order.moved > 0 && route.region === world.region) {
      const [x,y] = route.decoy;
      c.beginPath();c.strokeStyle="#ea9872";c.lineWidth=1.5;
      c.arc(ox+(x+.5)*unit,oy+(y+.5)*unit,Math.max(6,4*unit),0,Math.PI*2);c.stroke();
    }
    for (const exit of world.objects.filter(o => o.action === "travel")) {
      dot(exit.x,exit.y,"#e5d48f",4);
      if (w >= 350) {
        const dest = Regions.definitions[exit.id.slice(5)];
        const label = Object.hasOwn(Expedition.districts,exit.id.slice(5)) ? dest.tag : exit.id === "exit-cinema" ? "CINEMA" : world.region === Regions.home ? dest.direction[0] :
          world.underground ? "UP" : exit.id === "exit-" + Regions.cavern ? "DOWN" : dest?.deep ? dest.tag :
          Regions.definitions[world.region].deep ? "BACK" : "TOWN";
        const shift = exit.y > world.height/2 ? -10 : 14;
        c.font="700 10px monospace";c.fillStyle="#f0ddb1";c.textAlign="center";
        c.fillText(label,ox+exit.x*unit,oy+exit.y*unit+shift);
      }
    }
    for (const pin of state.mapPins) {
      const x = ox + pin.x * unit, y = oy + pin.y * unit;
      c.fillStyle = Data.pinKinds[pin.kind].color;
      c.strokeStyle = "#142219";
      c.lineWidth = 1.7;
      c.beginPath();
      c.moveTo(x, y - 5); c.lineTo(x + 5, y); c.lineTo(x, y + 5); c.lineTo(x - 5, y); c.closePath();
      c.fill(); c.stroke();
    }
    if (pending) dot(pending.x, pending.y, "#e4c47c", 5);
    dot(state.player.x,state.player.y,"#fff0c8",5);
    c.font="700 10px monospace";c.fillStyle="#d6d7ba";c.textAlign="center";
    if(world.base)c.fillText("SHELTER",ox+10*unit,oy+40*unit+15);
  }
  return {prepare,setFarmPreview,setItemIcons,render,renderAfterlife,trauma:() => trauma,locate,minimap,mapPoint,visible,weaponIcon,equipmentPortrait,dressing,autumn,groundCell};
})();
