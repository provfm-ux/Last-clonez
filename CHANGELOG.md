# Last CloneZ — registo de alterações (cumulativo)

## Em desenvolvimento
- Unlikely encounters: three new scenes in the districts. In Lowtide Marsh a giant inflatable octopus sits on a bus shelter miles from the sea (turn the valve and it sighs flat). In Slagline Junction a video rental van still stamps LATE on returned tapes: find the overdue tape nearby and post it, the side locker opens with a bandage and a tin, but the clack can be heard across the yard. In Highmoor a roadside weather station gives the real time of the next rain when you turn its crank. The note in the Westfields sedan is rewritten in our own words. Old saves get the scenes on load.
- Set pieces: one-off scenes that nod to zombie and pop culture under playful names. A sperm whale lies half a mountain up Pine Ridge with infected kneeling at it (they keep eating until you come close, hit one or make noise; sneaking gets you closer) and a smashed pot of petunias beside it. In Cold Vale an infected sits chained in front of a garden shed with headphones on, still playing (he never attacks). In Westfields an old sedan waits by the cemetery gate with a note on the dash. Look at a scene to hear its story. The odd walker wears a traffic cone, and some finds hold a survivor's rulebook. Old saves get the scenes on load.
- Fix: the grabbing arms showed only some of the time. In the death games your body now raises its arms on Grab or Bite while walking too (it did only standing still), and the grab sheet is fetched on the first frame instead of on the first grab. In the main game an infected winding up or holding you turns to you before it reaches, instead of keeping the way it last stepped (after a shove or when you circle it, it reached with its back to you and the arms hid behind the body).
- Bosses: the story bosses now show their fight. David loses his life vest, the woman on the pier her long coat and Pip his firefighter's coat (the burnt mutation shows under it) once their guard breaks, and Vic's chest screen turns red while his helmet is locked. Bosses stand a little taller than the infected and carry a wider health bar with a steel guard bar above it that empties as the coat or vest gives way (pixelforge `bosses`, rules in `bosses.json`).
- Infected and bosses: the grabbing pose (wind-up, swing, grab) now lifts each arm off the body whole, hand included, and turns it towards the victim, so Vic, Pip and 15 other characters no longer show a hand cut off at the hip or a notch in the body (pixelforge `reach`, arm geometry in `reach.json`; the brute, runner, old woman and the violin woman keep their idle arms, which already point forward).
- Fix: characters no longer vanish after an update until the page is reloaded. The sprite index is revalidated and its fingerprint goes on every sprite sheet, so a new index never meets old cached sheets; a failed index or sheet download (connection drop, update in progress) is retried after a few seconds instead of leaving the game without sprites.
- Sound: every menu, title-screen and HUD button now makes the same short, low mouse click (main buttons a touch deeper), replacing the sharper cursor tones; the bag no longer opens with a zipper, starting a run no longer plays a tone, and one tap never clicks twice. Attack, use, shove, run and sneak keep their own action sounds; a bell rings only for achievements.
- Sound: menus, alerts, doors and footsteps now use real sound packs instead of synthesised tones. Buttons and menus (including the actions menu of a door or object) make a short, dark click from Interface SFX Pack 1 (CC0), never a tone; the horde warning and the cinema trap are a distant growl; doors creak; steps on roads and indoor floors are recorded. The synthetic scream and the generated night music are gone.
- Sound: tapping items and buttons now makes a soft, tactile click (and a slightly deeper click for main actions) instead of a ringing tone or two-note chime. A bell now rings only for achievements: a skill level up and a story goal done.
- Pause menu: Start a new run saves the current run (Continue keeps it) and opens the title screen at Start a new game.
- Title screen: with a saved run it shows Continue and Start a new run; the new-game choices open from that button (after a death they stay open).
- HUD: without a wristwatch the clock shows only the part of the day (Morning, Afternoon, Evening, Night); carry a watch for the exact time and the hours to dark or dawn. The save button just says SAVED (it showed a game time that never moved).
- Waiting: sit on a chair or sofa, or lie on a bed, and pick Wait 1 h, Wait 3 h or Wait until dusk/dawn: time runs fast like sleep, without needing to be tired. Danger, pain, moving, hunger or thirst stop it. A bed you are not tired enough to sleep in now offers rest or wait.
- Fix: sleeping now really fast-forwards. Time runs at about 100 game minutes per real second on any clock and device (a night in about 5-8 s; phones ran at ~15). A night in bed lasts until morning, and at night a bed offers Sleep from tiredness 20.
- Balance: tiredness weighs more in a fight (hits at 70 % from 75 tiredness, 55 % from 90). The clock menu says that clocks 3 and 4 slow needs per day.
- Balance (compared with The Long Dark, Project Zomboid and Don't Starve): at zero, thirst now kills in about 17 game hours and hunger in about 33, so water stays the tighter clock. Easy · 30 Days needs go from 25 % to 50 %: a can lasts about 2.5 days instead of 5, so scavenging food still matters.
- Balance: tiredness now follows the day. About 16 hours awake leave you ready for a night's sleep (Drowsy after ~20 h), sleep clears fatigue 2.5x faster than resting awake (resting was 3.5x faster than sleep), and sleeping heals more than sitting.
- Balance: healing, wound infection, starving and the virus run on game time at clocks up to 2, so an hour of sleep or waiting heals or harms the same at Realistic, Campaign and Standard pace (Realistic used to heal 5x faster and turn a bitten survivor in 15 game hours).
- Fix: the survivor and the infected no longer blink to the old placeholder figure (or vanish) the first time they run, sneak, strike or get hurt, mostly on slow connections: every sprite sheet of the size in use loads up front, a sheet waiting for its colour mask shows the walk or idle pose meanwhile, and the sprite sheets are revalidated after an update.
- Bosses and infected: the Pontão woman, David, Friend 1, Pip, the police, limping and obese infected now walk with drawn cycles in every direction.
- Tools: sprite viewer (tools/sprite-viewer) shows every character and animation on the game floor, turning every 2 s; build.py makes a one-file copy to share.
- Infected: the common walker now shambles (uneven steps, a dragged foot, loose arms) and the runner charges in a frantic lurch, both drawn in every direction.
- Survivor style: Beard option (by appearance, beard, clean-shaven); the beard follows the hair colour.
- Survivor animations: drawn walk, run and sneak cycles in every direction for the man and the woman (arms swing with the stride, the run pumps, sneaking crouches with the arms in front) replace the stiff puppet poses.
- Sound: every melee blow now whooshes and lands on flesh (a wet chop for blades and axes, a meaty thud with a bone crack for bats, pipes and mauls) instead of a metal clang. Chopping a tree plays three axe chops and the split; boarding a door rings a hammer on a nail.
- Sound: under a roof the world plays at 70 % (rain on the roof is much softer than the rain outside); refused actions click instead of bleeping.
- Sound: the out-of-breath gasp comes out different each time (higher or lower, and every other time it trails away).
- Death games: groans, bites and grabs use the real infected recordings, picked at random.
- Death games: the guide is now a scent trail of scattered dots drifting along the way to the prey (redder as you close in), instead of footprints and an arrow.
- PC: Run is now a button next to Sneak in the action row (toggle it, or keep holding Shift); both buttons explain themselves on hover.
- Areas that are not open yet now say why in plain terms (a burning lorry on the cinema road, flood water on the FatHill road, a gas alarm at the clinic...) before the day they open.
- Cure for the virus: Antiviral serum. One dose waits in the village clinic cache, or brew it (2 bitterfold, 1 disinfectant, 1 painkiller). It clears an infection below 75 %; later it only knocks the virus back by 40 %. The bite warning now says where to look.
- Store items in any searched crate, shelf, locker, sideboard, cupboard or wardrobe, not only your shelter crates, fridges and car boots (Inventory, Carried, Store in).
- Sleep plays out on screen: the survivor lies in bed while time runs fast (about 7 s for a night), hunger and thirst keep dropping, and moving or tapping wakes you. Each hour asleep, a door to the outside that is open (30 %) or closed but not boarded (4 %) can let an infected force its way in and wake you; boarded doors keep you safe. Old saves keep their notes where they were.
- Notes found by buildings now stand on a signpost beside the entrance instead of lying on the doorstep, where they caught taps meant for the door.
- At night your eyes adjust: without a light you now see about 3 tiles around you (up to 5.5 under a full moon) instead of less than one.
- Every infected now limps (an alerted runner excepted): the bad leg drags and the body dips on it. The crawler is drawn flat to the ground and hauls itself forward in jerks.
- Wristwatch: with one in the bag the top bar shows the time and how long until dark (or until first light), and Gear spells it out.
- Fix: an infected that grabbed and bit you now lets go, staggers back chewing and cannot grab you again for 12 s; before, the same infected could grab you again and again so it felt like it never let go.
- Fix: lying on a bed now follows the bed (head on the pillow) instead of lying across it.
- Seats (sofa, armchair, chair) show "Sit" on their label and action button, so resting on them is easy to find.
- Object labels keep one size on screen when you zoom in and fade to half when they cover the survivor or an infected.
- Fix: an open interior door (the shelter's bedroom door starts open) no longer calls the street's infected into the building. Standing still on day 1 used to kill 15 of 20 new games within two minutes; only doors that open to the outside lure infected now.
- Fix: shoving a crawler that grabs your leg now frees you (it still cannot be pushed or staggered) and opens the counter window; before, it showed TOO LOW and held on until the bite. The first opening hint names the button you see (Take bat).
- Survivor's journal: when you die, half of each skill's XP carries over to your next new game (story or survival), marked Inherited in Skills. Dying again never stacks past half the last run.
- Blood stays on the ground where blows land and where you get hurt, for as long as you stay in the region (up to 80 splats; not saved).
- Share your run: the death summary makes a 1200×630 card (the last frame, days, kills, cause, link) for the phone's share sheet, or downloads it. The game link now shows a picture and a current description when shared, and the game can be installed on a phone's home screen.
- Readability: combat labels draw over roofs and actors, object labels step aside with an infected in reach, Story campaign is the one primary button on the title screen, phone dialogs fit sideways and upright, dim labels reach WCAG AA contrast, "2 Radio components".
- Fix: rain heard from inside a house was louder than standing in it outside; the indoor rain and its drip now sit well below the outdoor rain (heavy rain still a little more present than light).
- Four new infected, a share of the walkers in new worlds and hordes, each with its own answer: the crawler (low and slow, faint in the debris until you are close, grabs your legs, too low to shove: stamp on it), the screamer (keeps its distance and screams, calling every infected nearby: kill it first or from range), the bloater (bursts into a gas cloud that hurts, sickens and tires you: kill it from range or step back) and the riot infected (armour shrugs off light hits: shove it over and hit it while it is down, or use a heavy weapon). The first time you see each one, a message says how to deal with it; the target marker names them.
- They borrow existing bodies with their own colours: pale and grey-haired screamers, sickly green bloaters, slate riot gear on the armoured. Saved games keep the infected they had; world layouts and loot are unchanged.
- Story opening: the first Story campaign (beginner hints on) starts with a short guided fight. Take the bat, equip it, and one lone walker comes in through the shelter door (it cannot grab); kill it and close the door, then the torn pages begin. No other infected are drawn by the open door meanwhile, and the first-night protection applies. Each step has its own hint with the touch button and the key; it runs once per browser.
- Phones held sideways: the world now fills the whole screen. The title bar, frame and bottom panel are gone; status, goal, menu buttons, vitals and quick buttons float on the world in small translucent pieces between the stick and the action buttons (the playable view goes from under half the screen to all of it).
- Combat feel: a landed blow now knocks the infected back a little (not bosses), freezes the action for a few hundredths of a second (longer for heavy weapons and kills), shakes the screen and throws a spray of dark specks away from the hit. Taking a hit shakes the screen too.
- Phones vibrate briefly on hits, kills and when you get hurt. Turn it off in Pause → Atmosphere → Vibrate on hits.
- Logbook tests (till, cellar knock and the others) have a "Review clue" button that opens the record which unlocked them; "Back" returns to the test without losing the inputs already accepted.
- Fix: in the death games your body could stay invisible for the whole run when its sprite sheet was still downloading; the darkened copy is now made only once the sheet has fully loaded.
- Fix: the seated (and lying) survivor is drawn after the furniture, so a sofa or bed sorted in front no longer hides them; object labels hide while resting.
- Mushroom patches look like mushrooms: pale stems and domed caps with a rim and spots (bitterfold yellow, pantrycap brown).
- Axes, hatchets and the Foundry maul chop overhead: the axe starts above the head, comes forward at the shoulder and ends low (a longer 0.26 s swing).
- Infected stretch their arms out while they wind up an attack, swing and hold you (every infected and boss sprite, 8 directions; facing straight on they turn to the diagonal towards you). Baked by `tools/pixelforge` `reach` from the existing sprites.
- Combat: groups are the danger, as in the films. While one infected holds you, the others bite (no grace frames, x1.3 damage, bite wound likely) and wind up 40% faster; every other infected pressing in makes struggling free slower; grace frames after a hit drop to 0.3 s when two or more surround you; with company, infected push through after the second quick hit. Walkers have 60 hp (three bat hits instead of two). A one-time warning the first time a group comes for you says to run, sneak or split them up.
- Combat: grabs are their own attack now. An infected that lands an attack may grab instead of hitting (walkers 32%, runners 15%, brutes 40%, bosses never): no damage yet, but it bites after 1.9 s (heavier damage, likelier bite wound). Break free by shoving, by attacking (each swing struggles 0.6 s off the hold) or by pulling away; a freed infected is staggered and open to a counter (x1.5 damage) for 1.6 s. On screen: "Break free!" countdown, "Counter!" over the infected, object labels hidden while held. The "Shorter grabs" assist still shortens the hold below the bite.
- Combat: no stun-lock. From the third quick hit in a row an infected may push through (45%) and finish its attack.
- Random finds: 3 to 5 seeded containers per region (backpacks, holdalls, cool boxes, courier satchels, trolleys, hiker stashes, school bags) with common, uncommon or rare loot (machete, crowbar, pistol, winter coat, sleeping bag, backpack) and a one-line story told when first opened. Labelled "· Find".
- Shelter radio (external QA): the panel lists what the repair needs, why, how many you carry and how many are in the shelter, and where to look. "Pin checklist" keeps what is still missing on the HUD until the radio works.
- Readability (external QA): when a wall or tall furniture stands in front of the survivor, a faint copy is drawn on top (with the infected holding them, if any).
- Fortress: the two controlled entrances are real plank gates now (west and east, open at first). Close them to choose when the infected come in; they can break them.
- Campaign: two bandages in the Cold Vale workshop on the first route; when you bleed with no bandage, the tip says to tear cloth into bandages or take that kit.
- Performance: optional caches are checked once per game minute instead of every tick; the 30-day tip test reuses one game (smoke test a few seconds faster).
- Fix (external QA): an imported save opens paused with a summary (region, day, time, health, open wounds, infected close by, current goal); nothing moves until Resume.
- Fix (external QA): Continue says "View summary" when the saved survivor is dead, and "Continue" when alive; the new-game buttons stay below.
- Story objects show "· Story" in their label (torn pages, diaries, plate, ledger, terminal), world notes keep "· Note". Reading a torn page names the next house and its direction.
- Open windows offer "Climb through". Pressing Use with nothing in reach but something a step away says "Move closer to …" instead of opening an empty Nearby list.
- Rest poses you can see: the survivor sits on sofas, armchairs and chairs, lies on the bed while resting, and shows in the sleeping bag (or in front of the tent) for a moment after waking. The placed camp tent has its own sprite. Sprites come from one Pixel Lab sheet (`tools/pixelforge` `poses`), recoloured to the survivor's skin, hair and jacket.
- Camping: a sleeping bag (sew it from 4 cloth and 2 tape, or find one in the Pine Ridge ranger station) lets you sleep anywhere, at 65% of a bed's rest, with a stiff back in the morning, wear on the bag and no cover from rain. A camp tent (2 wood, 4 cloth, 1 tape, outdoors) keeps the rain off and rests at 85%. New book: Camping and Bushcraft (workshop).
- Campaign tips suggest the sleeping bag or tent when you are tired far from a bed, and suggest an unread skill book with where to find it and what it teaches. Pine Ridge no longer asks for a bedroll that did not exist.
- Sit and rest on sofas, armchairs and chairs (rest without sleeping; moving or danger ends it). Sleep still needs a bed.
- Campaign: when the next step is days away or the place is closed, the tip suggests one concrete thing to do, from the player's own needs first (bandage, drink, eat, sleep, sit and rest), then preparing fire for the fortress, then a rotating list (garden, fishing, barricades, searching houses, repairs, skill books, water).
- Fix (playtest): Use now picks the campaign story object first (assistant terminal, diaries, plate, ledger) instead of a nearby world note.
- Fix (playtest): after the 18:00 tide the FatHill pier stays cut off: walking back pushes the player to the shore road again (no extra damage); the rowboat protects for the rest of that night. The tip says when the next low tide is.
- Fix (playtest): the tip no longer sends the player to an optional area whose region is closed that day (the marina on day 21, the Ironworks station at weekends).
- Fix (playtest): after the ending the tip talks about the fortress instead of a next story step.
- Fix (playtest): the minimap title shows the current region instead of always Cold Vale; the assistant chat input is styled.
- Tests: `npm run test:campaign` plays days 7 to 40 end to end in the sim with save and load after every crossing; the browser playtest has a scenario for every new challenge.
- Campaign: Amigo 1 now follows the story order. Fight Vic first (only the Foundry maul hurts him); at half health his helmet locks and the valve tower terminal wakes; winning the chat ends the fight. Vic no longer gives an extra coordinate.
- Campaign: an epilogue after Pip falls closes the story (the friends were the preppers, the rumour was theirs, Eva's dream) and leaves the player in the fortress.
- Campaign: the woman on the pier now controls the infected with her violin. While her coat is on and she sees you, she calls a group of up to 4 every 45 seconds (at most 8 alive); killing them in her sight is what frightens her. Called infected carry no supplies.
- Campaign: added the eight optional areas (petrol station, clinic, market, farm, marina, school, train station, harvest). Each has one supply cache that appears on its calendar day (market: weekdays 08:00 to 18:00), some with infected around it. No clues. The tip names today's area. The school is now a real Primary school with a locked door (pry it or break a window); emptying it makes noise and calls a horde.
- Campaign: the FatHill tide. The road is open from 06:00 to 18:00 on low-tide days; a warning comes at 16:00, and at 18:00 the tide drags the player back to the shore road, soaked and hurt, unless they carry the single-use rowboat from the marina.
- Added the harpoon (fortress keep armoury): very long reach, very slow swing; it finishes Pip once he is below 100 hp.
- Added the torch and the Molotov cocktail recipes (always available). The torch sets infected alight on a hit; a thrown Molotov leaves flames on the ground for 12 seconds. Both, and campfires, hurt Pip twice as much and make him burn.
- Campaign: added the fortress (day 25, all five coordinates) beyond Pine Ridge and the last boss. Pip's firefighter coat comes off under heavy damage; fire (stone rings, built campfires) hurts the mutation twice as much and keeps burning. The fortress keeps a keep, larder, gardens and water as the endgame refuge.
- Campaign: added Amigo 1 (days 14 to 20) and Patient zero (days 15 to 18) at Greywater Reservoir. Carry the Foundry maul; talk to the valve tower terminal (five prompts, a five minute pause when its tokens run out and a horde arrives), bring Vic down for the fortress map, and read his diary in the locked keeper's cottage.
- Campaign: a permanent tip under the pinned goal always says the next concrete step (where to go, what to do, progress such as pages read or the woman's fear), including while waiting for the next day.
- Campaign: added the FatHill challenge (day 8): the woman on the pier (her coat falls when you kill infected in her sight) and David (wear his guard down, shove the vest off, lure him with the violin from the net shed). First boss framework: guarded bosses, fear, a lure.
- Campaign: added the Westfields challenge (day 10). Reach the farmer's ledger in the Orchard farmhouse for the fourth coordinate; loud noise calls a horde and infected that have noticed you block the reading.
- Campaign: added the Cinder Grotto challenge (day 12). Read the surveyor's plate in the survey room by flashlight, then climb back out to Pine Ridge for the fifth coordinate.
- Added 13 occupations with Cold Vale backstories, starting skills and equipment (from #17).
- Added 30 point-budgeted traits chosen at setup; drawbacks pay for advantages.
- Added Sandbox controls for infected speed, sight, hearing and sound memory, food lifetime and bite chance.
- Expanded the firewatch, substation and Night Reel clues.
- Added Tracking. Moving infected leave fading outdoor tracks that reveal direction, age and type as the skill improves.
- Spread existing infected across quiet landmarks and stocked long travel routes with small caches and patrols on new maps.
- Renamed the Field Ledger to Logbook and added saved daily summaries of combat and survival activities.
- Added nine campfire recipes and six pantry ingredients stocked across five regions.
- Increased blackberry and apple yields and moved cookable batches to the top of the campfire list.
- Added flint knapping at workbenches, with skill-based blade condition.
- Added outdoor stone walls, skill-based strength, and material stores in the quarry and Highmoor.
- Added seed-based field notes, linked survivor accounts, and optional scavenging rewards.
- Added mushroom identification, safe cooking, and readable patch warnings that can draw nearby infected.
- Added skill categories, weapon-family practice, movement skills, equipment care, electrical work, and carving.
- Added finite, recovering fishing spots and kept older saves compatible.
- Added clothing damage, DIY-scaled repairs, and ten one-time skill books.
- Added explicit weapon unequip and kept hands empty when dropping or storing a weapon.
- Added a character Equipment view and direct repairs for damaged and broken weapons.
- Added weapon matchups, brute resistance and clearer equipment descriptions.
- Added a Recommended start with optional in-run hints and first-night protection from wandering hordes.
- Moved presets, seed and other setup choices under Advanced and pinned the current story objective in the HUD.
- Added opt-in local playtest milestones to the run report.
- Added preset ratings, regional danger labels, and independent assists with saved mid-run pressure changes.
- Added adaptive hordes to new Survival and Relaxed runs, first-night damage relief in Recommended, and a seeded balance CSV tool.
- Added warm flashlight falloff, powered window glow, firelight, rain sheen and coastal mist.
- Added Full, Reduced and Off atmosphere effects and a saved Reduce flicker option.

## 0.34 — Dark Pixel
- Redrew survivor sprites and seven animated infected variants with eight-direction views.
- Added survivor customization with a live portrait, plus Marksmanship and Mechanics progression.
- Detailed interiors, streets and props, with moving foliage, rain ripples and campfire smoke.
- Added alternate horde entrances, moon-dependent visibility and timed waiting with a wristwatch.
- Made inventory search collapsible and added a confirmation before dismantling furniture.

## 0.33 — The Outer Districts
- Expanded Cold Vale and its surrounding regions with five connected districts and 50 explorable sites.
- Added local witness stories, 300 hidden curios, and a five-district follow-up to The Second All-Clear.
- New runs use generation 7. Existing saves retain their original layouts.

## 0.32 — Oxford Night Reel
- Added an optional, replayable beginner introduction using the survival controls.
- Infected deaths can open one of six short afterlife games with reduced visibility and directional sound.
- Added seed-dependent film Easter eggs and a fictional Oxford cinema with six independent clues.
- The El Gordo raffle can leave a rare infected winner, a collectible trophy or a quiet screening room.

## 0.31 — The Second All-Clear
- Extended the evacuation story into a playable finale in Cinder Grotto.
- Added six field challenges and marked discovered story sites on the map.
- Hid three new records in the outlying regions with a linked ending and cache.

## 0.30 — visual "Dark pixel"
Testes: `smoke-test.js` **140** a passar; `render-test.js` tudo OK (inclui o novo visual). **Não visto num browser real** — por isso o menu *Graphics* permite voltar a *Fast*/*Classic*.

- **Pipeline (`view.js`):** com `state.look === "dark"` o mundo é desenhado num buffer `lowCanvas` de `largura/pixCss` (pixCss = round(largura/640), mínimo 1) e ampliado com `imageSmoothingEnabled = false`. Antes da ampliação aplica-se o tom (`saturation` 42 % + `multiply` #aab3c4), nevoeiro baixo e vinheta. Os blocos de chão em cache são construídos à escala do buffer (menos pixels, mais leve). Texto, marcadores e HUD ficam à resolução normal. `ctx` é reposto no início de cada `render` (`mainCtx`).
- **Detalhe e sangue (`microDetail`, `bloodPool`):** dentro do chão em cache (custo zero por frame): tufos de erva, manchas secas, pedras, fissuras e gravilha no asfalto, pontos no chão de interior/areia, manchas de sangue (≈1 em 8 tiles; mais no asfalto e nos interiores), poças (1 em 47) e rastos (1 em 61). Paleta de sangue coagulado com toques de vermelho fresco. Poça por baixo dos cadáveres.
- **Menu Graphics (`game.js`):** `look` = `dark` | `fast` | `classic` (`localStorage["clonez-gfx"]`).
- **Por fazer:** personagens e objetos ainda usam as formas atuais (só ficam pixelizados e escurecidos); sprites micro pixel próprios (o mockup) e manchas de sangue dinâmicas quando se mata ou se é ferido.

## 0.29 — desempenho do renderer (relatório: "o jogo está lento no PC")
Testes: `node smoke-test.js . <antiga>` → **140 verificações a passar**; novo `render-test.js` (renderer com canvas simulado) → tudo OK. **Não foi medido num browser real** (sem GPU nem perfil de frame): os números são de operações de canvas por frame.

- **Diagnóstico:** em 1280×720 cada frame fazia ~7.900 chamadas de canvas (≈1.070 polígonos), das quais o código JS custava só 1,3 ms — o tempo ia para o browser a rasterizar. Culpados: (1) cada tile do chão redesenhado por frame; (2) um segundo polígono por tile só para escurecer com a distância; (3) o minimapa a percorrer ~12.000 tiles várias vezes por segundo.
- **Cache do chão (`view.js`: `groundLayer`, `buildChunk`):** blocos de 8×8 tiles em canvases fora do ecrã, à escala `zoom × dpr`. Reconstrói quando o número de tiles explorados do bloco muda, quando o zoom/DPR muda ou ao mudar de mundo; LRU com limite dinâmico. `tile()` foi dividida em `tileArt` (estático), `tendril` (dinâmico, por frame) e o resto (sombra). Grutas mantêm o caminho antigo.
- **Escurecimento:** `dimAround` — um gradiente radial elíptico (claro até 3,2 tiles, 47 % às 12,6) substitui um polígono por tile. **Muda o visual:** já não existe o +10 % de escurecimento fora da zona do jogador.
- **Minimapa (`minimapLayer`):** camada de tiles em cache por canvas; chave = tamanho, unidade, offsets, tiles explorados e portas abertas.
- **Medido (mock):** polígonos por frame 1.066 → 237; operações 7.900 → 2.007; frame estável não reconstrói blocos; explorar 7×7 tiles refaz 2 blocos; minimapa repetido 2.247 → 1 `fillRect`.
- **Botão *Graphics: Fast/Classic*** (menu de pausa, `localStorage["clonez-gfx"]`, `state.fastGround`): permite voltar ao desenho antigo se o novo tiver artefactos (por exemplo linhas finas nas junções dos blocos).
- **O que ainda custa:** ~230 polígonos por frame de objetos, paredes e telhados (não estão em cache), mais efeitos. Próximos passos: cache de telhados/paredes por edifício; reduzir `dpr` máximo em ecrãs grandes; modo "Low" que desliga sombras.

## 0.28 — três regiões novas (geração 5) e botão Attack à direita
Testes: `node smoke-test.js . <pasta-antiga>` → **140 verificações a passar**. Verificado: gravações da v0.20 e da v0.27 abrem; ida e volta entre as regiões; gravar e restaurar dentro do Greywater Reservoir; renderer sem erros nas três (canvas simulado). CSS/`game.js` **não testados num browser real**.

- **Regiões novas (pedido: mapa maior):** `quarry`, `reservoir`, `lighthouse` em `Regions.definitions` com `deep:true`, `host`, `arrival`, `exitBack`, `hostExit`, `hostArrival`, `tag`. 64×64, geradas pelo mesmo `create()` (helpers `building`, `stash`, `road`, `resource`, `vehicle`) com `regionSurface`, densidade e blocos próprios. Ligadas às anfitriãs como a gruta (saídas em Ironworks [106,60], Westfields [60,106] e Bracken Coast [100,100]); `connection()` e `addExits()` tratam o par anfitriã↔profunda. `Regions.annexes` exclui-as, por isso o resto do jogo (rng das regiões, locais extra, casas) não mudou.
- **Chaves nas regiões novas:** `lockDoor`/`keyItem` — o paiol (pedreira), a casa do guarda (represa) e o farol ficam trancados; as chaves estão no escritório do capataz, na casa das bombas e na casa do guarda.
- **Geração 5:** jogos novos usam `generator = 5`; `restore` aceita 1–5. Só mundos da geração ≥ 5 têm as saídas para as regiões novas, por isso **gravações antigas não mudam**.
- **Pontos de integração que tiveram de ser tratados** (úteis para futuras regiões): `Atmosphere.arrivals`, `nestBuildings`, `outpost` (sem eles a viagem falhava com *"outpost is not iterable"* ou *"reading 'door'"*), `World.areaDensity`, `Homes.place` (`plots[region] ?? []`), rótulos de saída em `view.js` e lista de rotas em `game.js`, e `Regions.expand` (ignora regiões profundas).
- **Botão Attack (pedido):** à direita, canto inferior; 98 px (86 em paisagem baixa), vermelho, borda clara, área de toque alargada (+10 px), pulsa quando está pronto. `.touch-controls` passa a uma fila de 3 botões mais pequenos por cima, a 20 px de distância. A mensagem de aviso (`.toast`) sobe para não ficar por baixo.
- **Por fazer nas regiões:** pistas de história (`chronicle.js`) e eventos próprios nas regiões novas; mais pontos de interesse; neve/nevoeiro.

## 0.27 — mundo com mais locais de exploração (geração 4), aviso de arma
Testes: `node smoke-test.js .` → **119 verificações a passar**. Verificado também: gravações da v0.20 abrem; viajar e gravar em Pine Ridge funciona.

- **Geração 4 (pedido: mapa maior):** novo valor `generator = 4` (jogos novos via `createControl`); `restore` aceita 1–4 e os testes `generator === 3` passam a `>= 3` (em `world.js` e `sim.js`). `Regions.addWilds(world)` acrescenta **7 contentores por região exterior** (`wild-<região>-<n>`), em relva/campo/areia, a ≥ 12 tiles da chegada, sem tiles sólidos ou objetos vizinhos, com um gerador aleatório próprio (`seed ^ constante`) — por isso **não altera** a geração das versões 1–3. Medido: 7/7 alcançáveis a pé em cada região, itens de saque todos válidos, a geração 3 continua sem esses locais.
- **Honestidade sobre o âmbito:** isto aumenta a exploração, mas **não aumenta o tamanho do mapa** (74×74 em Cold Vale, 111×111 nas outras). Aumentar o mapa a sério (novas regiões encadeadas a partir das existentes, como a gruta) exige: entradas em `definitions`, função de superfície, edifícios, ligações em `addExits`/`connection` (hoje hub-and-spoke) e conteúdo em `chronicle.js`. Plano na secção 9 do roadmap.
- **Aviso de arma gasta (comunidade/mods):** notifica quando a condição desce de ≥ 20 para < 20.

## 0.26 — chaves, nomes de casas, portas abertas
Testes: `node smoke-test.js .` → **99 verificações a passar** (a opção `node smoke-test.js <nova> <antiga>` testa também que gravações da versão antiga abrem). `game.js` só validado sintaticamente.

- **Chaves com dono (pedido do utilizador):** `housekey` (`individual:true`, nunca empilha) leva `lock` (id do edifício), `label` (nome da casa) e `uid`. Em `homes.js`, cada segunda porta fechada fica `locked` com `lockId`; a chave é metida no armário (`-cupboard`) ou despensa (`-pantry`) de outra casa, nunca na própria. `canUnlock` aceita a chave com `lock === o.lockId` (a `policekey` continua a abrir só a esquadra). Mensagens com o nome da casa; `itemState` preserva `lock/label/uid` ao mover itens; o inventário mostra "Tag: …".
- **Nomes (pedido do utilizador):** todas as casas ganham nome alusivo a filmes de zombies (`plots` e `cottageNames` em `homes.js`). As pistas de `chronicle.js` que apontavam para casas pelo nome foram atualizadas. Os nomes não afetam gravações.
- **Portas abertas (pedido do utilizador):** `updateDoorLure` (a cada 1,5 s): infetados sem alerta a ≤ 8 tiles de uma porta aberta entram com 10 % de hipótese; se o jogador está dentro dessa casa, os que estão a ≤ 13 tiles vêm com 30 %. Aviso "The open door is drawing infected toward you." Medido: porta aberta → o infetado chega ao jogador; porta fechada → não.
- **Compatibilidade de gravações (correção importante):** a 0.25 tinha introduzido um consumo extra do gerador aleatório (`rng()`) no saque das casas, o que fazia **gravações antigas falharem com "Invalid world data"**. Agora as novidades de geração (roupa, trancas, chaves) não consomem o `rng()` partilhado. Verificado: gravações da v0.20 abrem na 0.26. **Regra para o futuro:** nunca acrescentar chamadas a `rng()` na geração do mundo sem subir `Regions.mapRevision` e tratar a migração.
- **Mapa maior: por fazer.** Cada região usa coordenadas fixas (entradas, estradas, edifícios) e acrescentar regiões novas exige conteúdo novo em `regions.js`. Proposta na secção 9 do roadmap.

## 0.25 — roupa por camadas, cantos, botão Attack
Testes: `node smoke-test.js .` → **86 verificações a passar**. CSS/HTML/`game.js` só validados sintaticamente.

- **Roupa (roadmap I1, E4):** `p.gear` passa a 7 ranhuras (`head, hands, wrist, arms, body, legs, feet`). Itens novos em `data.js`: beanie, gloves, wintercoat, jeans, boots; `armguards` e `raincoat` passam a usar `guard`/`warmth` por dados. `clothingWarmth(s)` soma `warmth` à temperatura alvo ao ar livre (casaco+gorro: +1,15 °C medido no inverno). Em `hurt()`, `guard` por parte (braço: arms+hands+body; perna: legs+feet; máx. 0,7) reduz o dano e dá `guard×0,9` de hipótese de **absorver o golpe** (sem ferida nem infeção). Começa com jeans e botas; a roupa aparece nos armários das casas (35 %). **Correção:** `restore` já não deixa roupa "fantasma" em gravações antigas.
- **Cantos (bug "paredes bloqueiam"):** `move()` ganhou *corner assist*: se o movimento ficar bloqueado frontalmente e houver passagem até 0,4 tiles para o lado, desliza para ela (vale também para infetados e carros). Teste: atravessa uma abertura de 1 tile partindo 0,42 desalinhado.
- **Botão Attack:** fora da grelha; redondo, canto esquerdo, acima do joystick; escondido a pé quando não há ação e no carro.
- Teste do sono tornado robusto (o infetado era colocado dentro de uma parede quando o mapa mudava).

## 0.24 — estações, fraturas, anéis de ruído
Testes: `node smoke-test.js .` → **78 verificações a passar**. Renderer verificado com canvas simulado (anéis de ruído sem erros); `game.js`/CSS não testados num browser real.

- **Estações (roadmap E1, parcial):** `Data.seasons` (7 dias cada) e `Sim.season(s)`. Ajusta a temperatura alvo ao ar livre (`chill`: verão −0,35, outono +0,3, inverno +0,9) e a velocidade de crescimento das culturas (`grow`: 1,1 / 1,25 / 0,9 / 0,45). Medido: ao ar livre, inverno 35,71 °C vs primavera 36,60 °C. Etiqueta curta junto ao dia (`DAY 08 · SUM`). *Falta:* duração do dia por estação, clima de neve/nevoeiro, opção de começar noutra estação, roupa de inverno que compense o frio.
- **Fraturas (B3, parcial):** `p.fracture` (minutos de jogo até curar, validado 0–10080) e `p.splinted`. Causas: Brute (8 % por golpe) e choque de carro com dano ≥ 25 (25 %). Efeitos: 40 % da velocidade (75 % com tala) e sem correr. Cura em 4320 min com tala; sem tala 25 % dessa velocidade; descansar ×1,6; First aid +10 %/nível. Novo item **Splint** + receita (1 madeira, 1 pano). Moodles "Broken leg" / "Splinted leg". Gravações antigas abrem com `fracture: 0`. *Falta:* fraturas noutras partes do corpo, talas de loot nas clínicas, dor associada.
- **Anéis de ruído (C10):** `noise()` regista os últimos eventos em `s.noiseRings` (não gravados, 1,2 s de vida, máx. 16); `view.js` desenha-os como anéis que se expandem quando `state.showNoise`; tecla **N** e botão no menu de pausa.
- Correção de contagem: o registo da 0.23 dizia 67 testes, eram 65.

## 0.23 — correções reportadas em jogo
Testes: `node smoke-test.js .` → **65 verificações a passar**. CSS e `game.js` só validados sintaticamente (não testados num browser real).

- **Ficar preso (a pé):** `freeSpot()` + `Sim.unstick(s)`. Se a posição do jogador deixar de ser livre (`World.clear`), é empurrado automaticamente para o chão livre mais próximo; se tentar andar >4 s sem se mexer, aparece um aviso. Botão **"Stuck? Free me"** no menu de pausa (também dentro do carro, onde sai à força). Em terreno livre, afasta ≥ 1,2 tiles.
- **Carro (ficar preso e saída):** `exitVehicle` procura agora um ponto livre até 3,5 tiles (8 se forçado) quando os 6 vizinhos estão bloqueados. Se o carro não se mexer durante 2,5 s a tentar andar, é recolocado no ponto de estrada livre mais próximo ou o jogador sai.
- **Carro indestrutível:** choques contra obstáculos causam `velocidade × 5` de dano (uma vez por impacto, não enquanto se encosta), atropelar custa `10 + velocidade × 1,5`, os infetados fazem `dano × 1,1` (antes × 0,65). Abaixo de 45 de vida o carro fica 30 % mais lento e avisa ("The engine is smoking"). Medido: ~4 choques fortes destroem o carro.
- **Agarrar e abrandar:** ao acertar o jogador, o infetado pode agarrá-lo (walker 30 %, runner 20 %, brute 50 %): 40 % da velocidade e sem correr até 2,2 s; **Shove** liberta de imediato; andar encurta o tempo; depois 4 s sem novo agarrão. Estado "Grabbed" nos moodles. Campos `grabbed`/`grabCool` são transitórios (não gravados; gravações antigas abrem a 0).
- **Interface no telemóvel:** barra "Search items" do inventário mais baixa (34 px, fonte 16 px para o iOS não fazer zoom); botões de ação do ecrã (Run/Use/Shove/Attack) de 52→60 px com texto e ícones maiores; botões dos menus e separadores com mínimo de 42 px em ecrãs de toque.

> Nota sobre o pedido: "Walls can block" foi interpretado como *o jogador fica preso/bloqueado por paredes*; "Zombies can grab and slow me" como *mecânica de agarrar à Zomboid, mas com saída justa*. Se a intenção era outra, ajustar `unstick`/`hurt` em `sim.js`.

## 0.22 — cadáveres, doenças, skills de sobrevivência, armas
Testes: `node smoke-test.js .` → **54 verificações a passar**. Renderer verificado com canvas simulado (sem erros com cadáveres); **não testado num browser real**.

- **Cadáveres (roadmap C3, parcial):** `defeat()` deixa sempre um objeto `drop` com `corpse:true` e `died` (minutos de jogo), mesmo sem item; o `view.js` desenha um corpo caído. Desaparecem ao fim de 2 dias (5 dias se ainda tiverem saque) e há um máximo de 60 (os mais antigos saem primeiro). Gravam e restauram (id `built…`, sem mudar `saveVersion`). *Falta:* queimar/enterrar, moscas, cheiro visível.
- **Doença (B6, parcial):** novo `p.sick` (0–100, validado na gravação). Sobe perto de 2+ cadáveres (4 tiles) e com frio+molhado; desce com o tempo, mais depressa a descansar ou a dormir. ≥40 aumenta a fadiga; >70 tira vida lentamente (causa de morte "illness"). Estado "Queasy / Sick / Very sick" nos moodles. *Falta:* intoxicação alimentar, gripe/constipação com sintomas próprios, medicamentos específicos.
- **Skills (A6, parcial):** Cooking (−3 % de tempo de cozedura por nível, +3 XP por tacho), Foraging (+1 de colheita a cada 3 níveis), Fishing (−4 % de espera por nível). *Falta:* Trapping, Tracking.
- **Armas (C6, parcial):** machete, garden shovel, golf club (dados + loot em Ironworks, Westfields e armários das casas). Reutilizam o ícone `bat`. *Falta:* ícones próprios, armas de lâmina longa com mecânica própria.


Base: v0.20 "Neighbourhoods". Testes: `node smoke-test.js .` → **44 verificações a passar**. Não testado num browser real (alterações em `game.js` só verificadas com `node --check`).

## O que mudou

### 1. Skills até ao nível 10 (roadmap A1, A2, A3)
- Nova tabela `Data.skills` em `data.js` (7 skills) com `Data.skillMax = 10` e `Data.skillXp(n) = 12·n²` (mesma curva de antes; as gravações antigas mantêm o XP).
- Skills novas: **Strength**, **Fitness**, **Sneaking** (além de Combat, Building, First aid, Gardening).
- Função central `addXp(s, skill, amount)` em `sim.js`: acrescenta XP e avisa "X reached level N." ao subir. Todos os antigos `skills.X += n` passam por ela.
- Efeitos:
  - **Fitness** (XP ao correr): stamina gasta −5 % por nível e recupera +5 % por nível.
  - **Strength** (XP ao bater em melee): dano corpo a corpo +3 % por nível e +1 kg de capacidade a cada 2 níveis (`Sim.capacity`).
  - **Sneaking** (XP a andar furtivamente): ruído dos passos −4 % por nível (acumula com o papel Scout).
  - **Combat**: o bónus de dano passa a escalar até ao nível 10.
- Compatibilidade: gravações antigas sem as skills novas abrem com 0; a validação aceita qualquer skill de `Data.skills` e rejeita valores negativos ou não numéricos. **`saveVersion` não mudou.**
- UI: painel **Health → Skills** com nível e % para o seguinte (`skillsHtml` em `game.js`).

### 2. Estados graduados / "moodles" (roadmap B1)
- `Sim.moodles(s)` devolve uma lista ordenada por gravidade com `{id, level, label}`: Hurt, Bleeding, Wound infected, Hungry, Thirsty, Tired, Winded, Pain, Panic, Cold, Wet, Load.
- Exemplo: fome <50/30/15/5 → Peckish / Hungry / Very hungry / Starving.
- `statusText()` em `game.js` mostra os 4 mais graves nas etiquetas do ecrã (mais "VIRAL INFECTION", horda, descanso e modo construção como antes).

### 3. Sono real (roadmap B5)
- Na cama, com fadiga ≥ 35, o botão passa de **Rest** a **Sleep**. Com menos cansaço mantém o descanso rápido de antes.
- `Sim.sleep(s)` (e a cama através de `sleepPending`, que corre no fim do `tick` para evitar recursão) avança a simulação normal em passos de 0,25 s até: fadiga ≤ 4, 10 horas de jogo, perigo (`threats`/descanso interrompido) ou dano.
- Durante o sono: fadiga −0,45/s, fome e sede a metade, regeneração de vida a metade do descanso, feridas curam como em descanso.
- Recusa dormir com infetados à vista, com fome ou sede < 12, ou com fadiga < 20.
- Medido: um sono demora cerca de 0,1 s de CPU; em 12 testes com um infetado a aproximar-se, o jogador acordou sempre antes de levar dano.

### 4. Outros
- Versão 0.21 em `data.js`, `index.html` (`?v=`) e README. README ganhou a secção "Skills, estados e sono".
- Texto da mochila: "Adds 10 kg of capacity" (a capacidade total agora depende da Strength).

## Ficheiros tocados
`data.js` (skills, versão) · `sim.js` (level/addXp, capacity, create, XP sites, strength/fitness/sneaking, moodles, sleep, validação) · `game.js` (statusText, skillsHtml, rótulo da cama, texto da mochila) · `index.html` (só `?v=`) · `README.md`.

## Ideias para a próxima sessão (por ordem)
1. **C10** raio de ruído visível (opcional) e **B1** com ícones em vez de texto.
2. **D3/D4** tabelas de saque por divisão + tempo de pesquisa.
3. **C3** cadáveres (ficam no chão, revistáveis, causam doença).
4. **E1** estações do ano e **E4** isolamento da roupa por peça.
5. **F1/F2** crafting escalável com estações.
6. Equilíbrio das skills com jogadores reais (XP por ação, efeitos por nível).
