"use strict";

const Afterlife = (() => {
  const games = {
    crow:{title:"The Crow", objective:"Move away from the crow, then follow the scraping sound.", opening:"Flapping. Apparently you are on the breakfast menu.", limit:90, reach:48, end:"The crow leaves a poor review. Too much running."},
    rot:{title:"Rotting Away", objective:"Find the heartbeat and Bite before your body gives out.", opening:"Something nearby is breathing. Show-off.", limit:90, reach:37, end:"You found a pulse. Yours is still on back order."},
    horde:{title:"Find the Horde", objective:"Follow the moans and move with the horde when you reach it.", opening:"A moan carries through the dark. Finally, a networking event.", limit:90, reach:44, end:"You’ve found your people. Nobody remembered your name."},
    brains:{title:"Braaaains!", objective:"Follow the footsteps to a person. Get close and Bite.", opening:"You miss taking a packed lunch.", limit:90, reach:48, end:"Brunch. The service was just as bad as you remembered."},
    trapped:{title:"Trapped", objective:"Follow the rattle. Grab the handle, then follow the sound outside.", opening:"You remember doors. This one remembers you.", limit:90, reach:46, end:"Out at last. The building still says Push."},
    chardonnay:{title:"Echoes of Life — Chardonnay", objective:"Follow the clink of glass. Get close and Grab the bottle.", opening:"Chardonnay. The only word that survived.", limit:90, reach:44, end:"The bottle slips. Glass scatters. You stare."}
  };
  const jokes = {
    crow:{walk:["Mind the bird. It has seniority.","Nevermore, it says. It means more. Of you.","You can still hear it judging your footwork.","Hitchcock warned everyone about birds. Nobody warned the birds about you.","Something wet hits the floor. It used to be part of your face."],
      miss:"You bite the air. Somewhere above you, a bird takes notes.", late:"The crow wins on points. It disputes the score anyway."},
    rot:{walk:["A knee makes a noise knees aren’t supposed to make.","Thriller lied. Nobody here can dance. Nobody here has two knees.","The rest of you files a complaint against the knee.","You are the walking dead now. Less walking every minute.","A finger drops off. You leave it. It was never your favourite."],
      miss:"You bite nothing. Finally, something you can digest.", late:"You’ve expired again. The date on the packet was optimistic."},
    horde:{walk:["You hear a crowd. Nobody has volunteered to lead.","Night of the Living Dead was a documentary. You were just late to the premiere.","The moaning sounds rehearsed. Probably a team-building exercise.","Old instinct says the shopping centre. Romero would be proud.","World War Z had better climbing. This lot can’t manage a kerb."],
      miss:"You reach out. The group chat stays silent.", late:"You missed the horde. They said they’d wait. They didn’t."},
    brains:{walk:["You’d settle for leftovers. It’s been a long morning.","BRAAAINS. The classics never go out of style.","The footsteps get louder. The service may be picking up.","Somewhere a man with a cricket bat wants you in a shed. Keep moving.","You smell coffee, sweat and fear. Brunch has notes."],
      miss:"You bite the air. There’s a small charge for cutlery.", late:"The kitchen is closed. Apparently so are you."},
    trapped:{walk:["Freedom smells like damp carpet.","Resident: you. Evil: also you. The sequel is just this room.","The emergency exit leads to another emergency.","Twenty-eight days later and you still can’t work a door.","Your fingernails are in the frame. Some of them stayed."],
      miss:"You wave at the handle. The handle doesn’t wave back.", late:"Please leave the property as you found it. They mean the latch."},
    chardonnay:{walk:["You remember it pairs well with fish. You don’t remember what fish is.","Go to the pub, wait for all this to blow over. Good plan. Still a good plan.","The bouquet has notes of dust and a locked cellar.","You were in a wine club. Now the wine club is in you.","Red wine stains. So do you."],
      miss:"You reach for a glass. Nobody here knows what a measure is.", late:"Last orders. Nobody remembered to ring the bell."}
  };
  // The infected sprite that plays your corpse in each game (the most worn-out ones on purpose).
  const bodies = {crow:"crawler",rot:"limping",horde:"missing_left_arm",brains:"runner",trapped:"missing_right_forearm",chardonnay:"elderly_female"};
  // Rot sheds parts on a schedule; the other bodies lose one thing along the way.
  const shedding = {rot:[[8,"finger","A finger stays behind. It waves goodbye on its own."],[25,"ear","Your left ear leaves without a word. Van Gogh would understand."],
    [45,"jaw","Your jaw hangs by a thread. You can still moan. Priorities."]],
    crow:[[12,"eye","The crow took an eye. It left you the other as a tip."]],brains:[[14,"tooth","A tooth comes loose. You have spares. Most of them are in other people."]],
    horde:[[16,"hand","Your hand stays behind at a doorway. It waves to the horde for you."]],trapped:[[12,"nail","A fingernail stays in the latch. Proof you were here."]],
    chardonnay:[[15,"tooth","A tooth falls into a glass. Bouquet: iron."]]};
  const normal = ["crow","rot","horde","brains","trapped"];
  // Each game has its own twist on top of "follow the sound" (see tick): the crow comes back and punishes moving, the
  // person you hunt bolts once, the latch only gives to Grab, the rot dims the light fast. The scent trail shows a few
  // steps only (the sound leads), and the whole way once you have been lost for a while.
  const tuning = {trail:4, helpAt:45, crowBack:{at:35, span:4, cost:5, still:.25}, flee:{near:3, depth:9}, rotDim:.045};
  const steps = [[0,1],[1,0],[0,-1],[-1,0]];
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  // An infected death: carrying the virus, or killed by an infected (mauled, bitten, held down) even without a transmitted bite.
  // Mauling deaths used to need a bite that had already passed the virus on, so only ~5% of them offered a game.
  const names = () => Object.values(Data.infected).map(st => "a " + st.name.toLowerCase());
  // Bleeding out from their bites or scratches counts too (only infected leave those; a cut can come from glass).
  const byInfected = state => state.player.exposure > 0 || typeof state.deathCause === "string" &&
    (state.deathCause.startsWith("infected ") || names().some(n => state.deathCause === n || state.deathCause === n + "'s bite") ||
     state.deathCause === "blood loss" && (state.player.wounds ?? []).some(w => w.type === "bite" || w.type === "scratch"));
  const eligible = (state, roll) => byInfected(state) && roll < state.rules.afterlifeChance / 100;
  // A rare Chardonnay; otherwise one of the five, skipping the ones played most recently (game.js keeps that list).
  const choose = (roll, recent = []) => {
    if (roll < .04) return "chardonnay";
    const fresh = normal.filter(id => !recent.includes(id)), pool = fresh.length ? fresh : normal;
    return pool[Math.min(pool.length-1,Math.floor((roll-.04)/.96*pool.length))];
  };
  const centre = p => ({x:Math.floor(p.x)+.5,y:Math.floor(p.y)+.5});
  const key = (world,p) => Math.floor(p.y)*world.width+Math.floor(p.x);
  const open = (world,p) => World.clear(world,p.x,p.y,.18);

  function search(world, origin, depth) {
    const start = {...centre(origin),prev:null,depth:0};
    const cells = [start], seen = new Set([key(world,start)]);
    for (const p of cells) {
      if (p.depth >= depth) continue;
      for (const [dx,dy] of steps) {
        const next = {x:p.x+dx,y:p.y+dy,prev:p,depth:p.depth+1};
        const id = key(world,next);
        if (!seen.has(id) && open(world,next)) { cells.push(next); seen.add(id); }
      }
    }
    return cells;
  }

  function pathTo(point) {
    const path = [];
    for (let p = point; p; p = p.prev) path.unshift(p);
    return path;
  }

  function start(state, roll = Math.random(), variation = Math.random(), scenario = null, recent = []) {
    const {world} = state, id = Object.hasOwn(games,scenario) ? scenario : choose(roll, recent);
    const death = centre(state.player);
    const {reach} = games[id];
    let cells = open(world,death) ? search(world,death,reach) : [];
    // If death left the body boxed in (furniture, a small shelter), find a patch of the same map with room
    // for a long walk: the games last up to two minutes. Candidates are open outdoor tiles spread over the map.
    const enough = Math.round(reach*.7), deepest = list => list.at(-1)?.depth ?? 0;
    if (deepest(cells) < enough) {
      const start = search(world,world.start,reach);
      if (deepest(start) > deepest(cells)) cells = start;
    }
    if (deepest(cells) < enough) {
      const spare = world.tiles.filter(t => !t.building && !t.solid && steps.every(([dx,dy]) =>
        open(world,{x:t.x+.5+dx,y:t.y+.5+dy})));
      for (let i=0;i<8 && spare.length && deepest(cells) < enough;i++) {
        const t = spare[Math.floor(((variation+i*.618)%1)*spare.length)];
        const tried = search(world,{x:t.x,y:t.y},reach);
        if (deepest(tried) > deepest(cells)) cells = tried;
      }
    }
    const goal = cells.filter(p => p.depth === cells.at(-1).depth);
    let target = goal[Math.floor(variation*goal.length)];
    if (id === "chardonnay") {
      const rooms = new Set(world.buildings.filter(b => ["cinema","market","home","farm"].includes(b.type)).map(b => b.id));
      const roomFor = p => World.tileAt(world,p.x,p.y);
      const bottles = cell => {
        const tile = roomFor(cell);
        return cell.depth >= 12 && rooms.has(tile?.building) && (!world.cinema || tile.room === "Concessions");
      };
      let stock = cells.filter(bottles);
      if (!stock.length) {
        const shelves = world.tiles.filter(t => !t.solid && rooms.has(t.building) && (!world.cinema || t.room === "Concessions"));
        const shelf = shelves[Math.min(shelves.length-1,Math.floor(variation*shelves.length))];
        if (shelf) {
          const neighbours = search(world,{x:shelf.x,y:shelf.y},reach);
          const start = neighbours.at(-1);
          if (start.depth > 3) {
            cells = search(world,start,reach);
            stock = cells.filter(p => p.x === shelf.x+.5 && p.y === shelf.y+.5);
          }
        }
      }
      if (stock.length) target = stock[Math.floor(variation*stock.length)];
    }
    const route = pathTo(target);
    const fake = cells.filter(p => p.depth >= 2 && distance(p,target) >= 2);
    const decoy = variation < .55 && ["rot","horde","brains"].includes(id) ? fake[Math.floor(variation*fake.length)] : null;
    const latch = route[2] ?? route.at(-1);
    const cabin = world.objects.find(o => o.action === "door" && distance(o,route[0]) < 2.5);
    const room = World.tileAt(world,route[0].x,route[0].y)?.room;
    const trap = room?.toLowerCase().includes("bath") || cabin && variation < .35 ? "bathroom" :
      !cabin && variation < .5 ? "car" : "storage room";
    return {id,world,clock:0,player:{...route[0]},origin:route[0],target:{...target},latch,trap,route,decoy,
      opposite:variation < .5 ? -1 : 1, drift:variation < .5 ? .07 : .11, vx:0,vy:0,
      blind:false,crowGone:false,animal:id === "rot" && variation < .5,locked:id === "trapped",loose:variation < .3,attempts:0,
      fakeLabel:id === "horde" ? "An abandoned radio. Finally, a programme for the dead." : id === "rot" ? "A plastic bag. It has better circulation than you." :
        ["A mannequin. At least someone has a proper outfit.","A cabbage. You weren’t this healthy when you were alive.","A plastic head. The lights are on in there, too."][Math.floor(variation*6)%3],
      message:id === "trapped" ? "A " + trap + ". You remember doors. This one remembers you." : games[id].opening,
      messageUntil:4,nextCue:0,nextGuide:0,ambientAt:1.1,cues:[],pathHint:null,walked:0,jokeIndex:0,nextMiss:0,
      span:Math.max(1,distance(route[0],target)),warned:false,shakeUntil:0,shake:0,bursts:[],lunge:null,
      body:bodies[id],variation,trail:[],drops:[],shed:0,dripAt:0};
  }

  function range(session) {
    const base = session.blind ? 1.5 : session.id === "rot" ? Math.max(1.9,5.3-session.clock*tuning.rotDim) : 5;   // rot: the light shrinks fast
    // A failed run closes the dark in on the body instead of cutting straight to the summary.
    if (session.result === "failure") return Math.max(.7,base*(1-(session.clock-session.endedAt)/2.6));
    return base;
  }

  // Seconds left before the body gives out, and how near the goal is (0 far, 1 on top of it).
  const remaining = s => Math.max(0,games[s.id].limit-(s.result ? s.endedAt : s.clock));
  function heat(s) {
    const goal = s.locked ? s.latch : s.target;
    return Math.max(0,Math.min(1,1-(distance(s.player,goal)-1)/Math.max(2,s.span)));
  }
  function jolt(s, power, time = .25) {
    s.shake = Math.max(s.clock < s.shakeUntil ? s.shake : 0,power);
    s.shakeUntil = s.clock+time;
  }
  function burst(s, at, kind, count) {
    for (let i=0;i<count;i++) {
      const a = i/count*Math.PI*2+(i%3)*.4, v = .9+i%4*.35;
      s.bursts.push({x:at.x,y:at.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,lift:1.2+i%5*.3,at:s.clock,kind});
    }
  }
  function summary(s) {
    if (!s?.result) return "";
    const time = Math.round(s.endedAt) + " s";
    return games[s.id].title + (s.result === "success" ? ": finished in " + time + "." : ": the body gave out after " + time + ".");
  }

  function finish(session, success, message) {
    session.result = success ? "success" : "failure";
    session.message = message ?? (success ? games[session.id].end : "The last sound fades.");
    session.messageUntil = Infinity;
    session.finishAt = Math.min(games[session.id].limit+4,Math.max(30,session.clock+4));
    session.endedAt = session.clock;
    const feast = session.id === "brains" || session.id === "rot";
    if (success) {
      burst(session,session.target,feast ? "blood" : session.id === "chardonnay" ? "glass" : "dust",feast ? 14 : 10);
      jolt(session,feast ? 5 : 3,.35);
    } else jolt(session,2,.5);
  }

  function objective(s) {
    if (s.id === "crow" && s.crowReturn && !s.crowReturn.done) return "Stand still until the crow leaves.";
    if (s.id === "crow" && s.crowGone) return "Follow the scraping sound.";
    if (s.id === "trapped" && !s.locked) return "Follow the sound outside.";
    if (s.id === "horde" && s.joined) return "Follow the horde as it moves.";
    if (s.id === "brains" && s.fled) return "They ran. Follow the footsteps and Bite.";
    return games[s.id].objective;
  }

  function ready(s) {
    if (s.result) return "";
    if (s.locked) return distance(s.player,s.latch) < 1.2 ? "grab" : "";
    if (distance(s.player,s.target) >= 1.25) return "";
    return {rot:"bite",brains:"bite",chardonnay:"grab"}[s.id] ?? "";
  }

  function screenInput({x,y}) {
    const wx = x+2*y, wy = 2*y-x;
    const scale = Math.min(1,Math.hypot(x,y))/(Math.hypot(wx,wy)||1);
    return {x:wx*scale,y:wy*scale};
  }

  function action(s, kind) {
    if (s.result) return;
    s.gesture = {kind,until:s.clock+.45};
    const {id,player,target} = s;
    // Your own voice comes from the real infected recordings (a different take each time): groan, bite snap, grab grunt.
    s.cues.push({...player,kind:"zombie.common."+({groan:["idle","notice","chase"],bite:["attack"],grab:["attack","hit"]}[kind] ?? ["idle"])[Math.floor(Math.random()*({groan:3,grab:2}[kind] ?? 1))],entity:"afterlife-self"});
    const close = distance(player,target) < 1.25;
    if (kind === "bite") {
      // The body throws itself forward a little: a bite reads as an attack, not a button press.
      const aim = close || !s.pathHint ? target : s.pathHint, d = distance(player,aim) || 1;
      s.lunge = {dx:(aim.x-player.x)/d,dy:(aim.y-player.y)/d,until:s.clock+.3};
    }
    if (s.locked && distance(player,s.latch) < 1.2 && kind !== "groan") {
      s.attempts++;
      if (kind === "grab") {
        s.locked = false;
        s.message = s.loose ? "It was never locked. In your defence, you are dead." : "The latch gives. A devastating blow to the lock industry.";
        s.messageUntil = s.clock+3;
        burst(s,s.latch,"dust",8);
        jolt(s,4);
      } else {
        s.message = s.attempts > 1 ? "Still teeth. Still a handle. Grab (F)." : "Teeth slide off the handle. The handbook did say Grab.";
        s.messageUntil = s.clock+3;
        jolt(s,2);
      }
    } else if (close && ((id === "brains" || id === "rot") && kind === "bite" || id === "chardonnay" && kind !== "groan")) {
      finish(s,true);
    } else if (s.decoy && distance(player,s.decoy) < 1.3 && kind !== "groan") {
      s.message = s.fakeLabel;
      s.messageUntil = s.clock+3;
      burst(s,s.decoy,"dust",6);
      jolt(s,2);
      s.decoy = null;
    } else if (kind === "groan") {
      s.nextCue = 0;
    } else {
      if (kind === "bite") jolt(s,1.5,.15);
      if (s.clock >= s.nextMiss) {
        s.message = ready(s) === "bite" ? "Bite now." : jokes[id].miss;
        s.messageUntil = s.clock+2.5;
        s.nextMiss = s.clock+5;
      }
    }
  }

  function tick(s, dt, input) {
    s.clock += dt;
    if (s.bursts.length && s.clock-s.bursts[0].at > 1.6) s.bursts = s.bursts.filter(b => s.clock-b.at <= 1.6);
    if (s.result) return s.clock >= s.finishAt;
    const {id,player,world,origin} = s;
    if (s.clock >= games[id].limit) { finish(s,false,jokes[id].late); return false; }
    if (!s.warned && games[id].limit-s.clock <= 10) {
      s.warned = true;
      s.message = id === "rot" ? "Something important just fell off. Ten seconds." : "The body is giving out. Ten seconds.";
      s.messageUntil = s.clock+3;
      s.cues.push({...player,kind:"heartbeat",muffled:true});
    }
    const length = Math.hypot(input.x,input.y);
    const slow = id === "rot" ? Math.max(.55,1-s.clock*.0035) : 1;
    const speed = (1.12 + .22*Math.sin(s.clock*8))*slow;
    const ease = Math.min(1,dt*6);
    // A consistent drag and turn bias makes the body awkward without dropping inputs.
    const x = length ? (input.x-input.y*s.drift*s.opposite)*speed / Math.max(1,length) : 0;
    const y = length ? (input.y+input.x*s.drift*s.opposite)*speed / Math.max(1,length) : 0;
    s.vx += (x-s.vx)*ease;
    s.vy += (y-s.vy)*ease;
    const previous = {x:player.x,y:player.y};
    const lunge = s.lunge && s.clock < s.lunge.until ? 2.6 : 0;
    const next = {x:player.x+(s.vx+(lunge && s.lunge.dx*lunge))*dt,y:player.y+(s.vy+(lunge && s.lunge.dy*lunge))*dt};
    // The body is a little slimmer than the route checks (.13 vs .18), so it squeezes past furniture corners.
    const clear = p => (!s.locked || distance(p,origin) <= 2.12) && World.clear(world,p.x,p.y,.13);
    if (clear({x:next.x,y:player.y})) player.x = next.x;
    if (clear({x:player.x,y:next.y})) player.y = next.y;
    const step = Math.hypot(next.x-previous.x,next.y-previous.y), went = distance(player,previous);
    if (length && step > 1e-4 && went < step*.6 && s.pathHint) {
      // Blocked by scenery: slide round it along the guide path instead of grinding against it,
      // as long as the push is not pointing away from the path.
      const gx = s.pathHint.x-player.x, gy = s.pathHint.y-player.y, g = Math.hypot(gx,gy) || 1;
      if (((next.x-previous.x)*gx+(next.y-previous.y)*gy)/(step*g) > -.25) {
        const left = step-went, slide = {x:player.x+gx/g*left,y:player.y+gy/g*left};
        if (clear({x:slide.x,y:player.y})) player.x = slide.x;
        if (clear({x:player.x,y:slide.y})) player.y = slide.y;
      }
    }

    if (id === "crow" && !s.crowGone) {
      if (distance(player,origin) >= 1.6) {
        s.crowGone = true;
        s.message = "The crow moves on to a less difficult customer.";
        s.messageUntil = s.clock+3;
      } else if (s.clock >= 8) {
        s.blind = s.crowGone = true;
        s.message = "The crow took the lights. Nobody warned you about blackout service.";
        s.messageUntil = s.clock+4;
      }
    }
    if (id === "crow") {                                   // the crow comes back once: stand still until it loses interest
      const back = tuning.crowBack;
      if (!s.crowReturn && s.clock >= back.at) {
        s.crowReturn = {until:s.clock+back.span, pecked:false};
        s.message = "Wings again. The crow is back. Stand still.";
        s.messageUntil = s.clock+back.span;
        s.cues.push({x:player.x+.8,y:player.y-.5,kind:"wings"});
        jolt(s,2);
      } else if (s.crowReturn && s.clock < s.crowReturn.until && !s.crowReturn.pecked && Math.hypot(s.vx,s.vy) > back.still) {
        s.crowReturn.pecked = true;
        s.clock += back.cost;                              // the peck costs seconds off the body
        s.message = "Peck. You moved. That cost you " + back.cost + " seconds.";
        s.messageUntil = s.clock+2.5;
        burst(s,player,"blood",6);
        jolt(s,4);
      } else if (s.crowReturn && !s.crowReturn.done && s.clock >= s.crowReturn.until) {
        s.crowReturn.done = true;
        if (!s.crowReturn.pecked) { s.message = "It loses interest. Stillness: your one remaining talent."; s.messageUntil = s.clock+3; }
      }
    }
    if (id === "brains" && !s.fled && distance(player,s.target) < tuning.flee.near) {   // they see you coming and run, once
      const away = search(world,s.target,tuning.flee.depth+4).filter(p => p.depth >= tuning.flee.depth && distance(p,player) > tuning.flee.near+2);
      const spot = away[Math.floor(s.variation*away.length)];
      if (spot) {
        s.fled = true;
        s.target = {x:spot.x,y:spot.y};
        s.span = Math.max(1,distance(player,s.target));
        s.message = "They saw you. They ran. Rude.";
        s.messageUntil = s.clock+3;
        s.cues.push({...s.target,kind:"footsteps"});
        s.nextGuide = s.nextCue = 0;
        jolt(s,1.5);
      }
    }
    if ((id === "rot" || id === "brains") && s.pathHint && distance(player,s.target) > 1.5) {
      const phase = Math.sin(s.clock*1.6)*.28;
      const p = {x:s.target.x+phase*dt,y:s.target.y-phase*dt};
      if (open(world,p)) Object.assign(s.target,p);
    }
    if (distance(player,s.target) < 1.15 && ["crow","horde","trapped"].includes(id)) {
      if (id === "horde") {
        if (!s.joined) {
          s.joined = 1;
          s.target = {...s.route.at(Math.max(-s.route.length,-3))};
          s.message = "The group changes direction without a meeting. A first.";
          s.messageUntil = s.clock+3;
          s.nextCue = 0;
        } else if (s.joined++ === 1) {
          s.target = {...s.route.at(Math.max(-s.route.length,-5))};
          s.nextCue = 0;
        } else finish(s,true);
      } else finish(s,true);
    }

    s.walked += distance(player,previous);
    if (s.walked >= s.dripAt) {
      // The body leaks as it walks: a short blood trail the view draws on the floor.
      s.trail.push({x:player.x,y:player.y,at:s.clock});
      if (s.trail.length > 48) s.trail.shift();
      s.dripAt = s.walked+(id === "rot" ? .3 : .55);
    }
    const parts = shedding[id] ?? [];
    if (s.shed < parts.length && s.clock >= parts[s.shed][0]) {
      const [,part,line] = parts[s.shed++];
      s.drops.push({x:player.x+.2,y:player.y+.15,part,at:s.clock});
      s.message = line;
      s.messageUntil = s.clock+3.5;
      burst(s,player,"blood",6);
    }
    if (!s.result && s.jokeIndex < jokes[id].walk.length && s.walked >= 4+7*s.jokeIndex &&
        s.clock >= s.messageUntil && !ready(s) && !s.locked) {
      s.message = jokes[id].walk[s.jokeIndex++];
      s.messageUntil = s.clock+3;
    }

    if (s.clock >= s.nextGuide) {
      const from = s.locked ? s.latch : s.target;
      const destination = from;
      const local = search(world,player,80);
      const reachable = local.find(p => key(world,p) === key(world,destination));
      const path = reachable ? pathTo(reachable) : [];
      s.pathHint = path[1] ?? destination;
      // the way ahead round the scenery, drawn as a scent trail of dots: a few steps, the whole way once you've been lost a while
      s.guidePath = path.slice(1,1+(s.clock >= tuning.helpAt ? 13 : tuning.trail)).map(p => ({x:p.x,y:p.y}));
      s.nextGuide = s.clock+.55;
    }
    if (s.clock >= s.nextCue || !s.soundLabel) {
      const kind = s.id === "crow" && !s.crowGone ? "wings" :
        {crow:"twig",rot:"heartbeat",horde:"distant",brains:"footsteps",trapped:"tin",chardonnay:"glass"}[id];
      const label = {wings:"Wings",twig:"Scraping",heartbeat:"Heartbeat",distant:"Moaning",
        footsteps:"Footsteps",tin:"Rattling",glass:"Glass clinking"}[kind];
      const point = kind === "wings" ? {x:player.x+.8,y:player.y-.5} : s.pathHint;
      const horizontal = point.x-player.x-(point.y-player.y);
      const vertical = point.x-player.x+point.y-player.y;
      const direction = Math.abs(horizontal) > Math.abs(vertical)*.55 ? horizontal < 0 ? "left" : "right" :
        vertical < 0 ? "above" : "below";
      const near = heat(s), strength = near > .75 ? " · very close" : near > .45 ? " · closer" : " · faint";
      s.soundLabel = kind === "wings" ? "Wings overhead" : ready(s) ? label+" nearby" : label+" "+direction+strength;
      s.cues.push({...point,kind});
      s.pulseAt = s.clock;
      s.nextCue = s.clock+(s.blind ? 1.1 : 1.85);
    }
    if (s.clock >= s.ambientAt) {
      const turn = Math.floor(s.clock/3)%2 ? 1 : -1;
      s.cues.push(s.decoy && distance(player,s.decoy)<7 ? {...s.decoy,kind:"tin",muffled:true} :
        {x:player.x+2.5*turn,y:player.y-1.6*turn,kind:"twig",muffled:true});
      s.ambientAt = s.clock+4.1;
    }
    return false;
  }

  return {games,bodies,tuning,byInfected,eligible,choose,start,range,remaining,heat,summary,objective,ready,screenInput,action,tick};
})();
