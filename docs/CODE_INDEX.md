# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (749 lines)
worldRules:237 | traitLoadout:567 | character:649

## game/research.js (334 lines)
(no named functions)

## game/legacy-level.js (107 lines)
seeded:11 | create:17 | loot:56

## game/level.js (102 lines)
create:6 | add:14 | partition:25 | door:31

## game/expedition.js (197 lines)
record:147

## game/regions.js (629 lines)
cinemaOutcome:48 | addExits:54 | add:55 | connection:90 | oldExit:110 | expand:114 | createGrotto:161 | create:191 | zone:202 | paint:268 | road:272 | add:292 | loot:300 | building:305 | addWilds:608

## game/homes.js (220 lines)
place:47 | pave:65 | put:72 | drawHome:81 | reserved:134 | pathCell:163 | residents:212

## game/chronicle.js (336 lines)
available:230 | place:258 | fixture:260 | cache:273 | incidentProblem:292 | tideForecast:302 | ready:308 | restore:312

## game/world.js (188 lines)
tileAt:7 | sync:13 | infectedOutfit:35 | infected:47 | build:57 | clear:116 | drivable:123 | sees:127 | route:137

## game/atmosphere.js (151 lines)
place:58 | clearCell:61 | add:65 | nextWave:121 | create:125 | restore:131

## game/recordings.js (57 lines)
(no named functions)

## game/soundscape.js (582 lines)
spaced:40 | voicesFor:48 | setVolumes:56 | makeBuffer:110 | makeStep:232 | decodeRecording:286 | preload:296 | recordingsFor:304 | load:309 | bankFor:323 | zombieClip:336 | playZombie:347 | play:374 | pickRecording:421 | output:429 | impulse:471 | setRoom:486 | roomFor:499 | ambience:509 | stop:562

## game/afterlife.js (362 lines)
search:43 | pathTo:57 | start:63 | range:127 | heat:136 | jolt:140 | burst:144 | summary:150 | finish:156 | objective:169 | ready:176 | screenInput:183 | action:189 | tick:233

## game/field-stories.js (253 lines)
place:184

## game/campaign-hints.js (48 lines)
track:23 | progress:28 | next:33 | restore:40

## game/campaign.js (100 lines)
closedReason:75 | missing:89

## game/sim.js (5033 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | add:70 | remove:83 | notify:93 | stockGardenSeeds:99 | prepareSupplies:111 | addUtilities:130 | stockFieldGear:148 | placeStartingBat:176 | stockSkillBooks:188 | stockLongHaul:205 | stockStoneMaterials:231 | stockPantry:252 | balanceExploration:272 | stockTravelRoutes:329 | closeDaily:388 | testJump:401 | fastForward:410 | restoreDaily:416 | create:429 | createControl:559 | difficultyOptions:611 | setDifficulty:620 | dangerRating:639 | recordPlaytest:647 | createRecommended:651 | campaignGoals:669 | campaignGoal:697 | campaignTarget:702 | idleIdea:735 | radioNeeds:759 | radioChecklist:769 | startOpening:779 | openingHint:788 | baseDoor:792 | openingWalker:796 | advanceOpening:808 | campaignTip:820 | pinnedGoal:865 | nearby:879 | containers:883 | readCinemaNote:902 | unreadClueAt:910 | nearbyClues:917 | readClue:922 | isSupplyCache:928 | nearbySupplyCache:933 | collectSupplyCache:939 | sources:951 | available:955 | consume:959 | collect:973 | collectAll:1006 | drop:1025 | stash:1054 | use:1064 | beltItem:1162 | setBelt:1170 | useBelt:1177 | activeLight:1186 | replaceBattery:1191 | toggleLight:1200 | recipeProblem:1220 | craft:1244 | place:1271 | vehicle:1314 | enterVehicle:1318 | exitVehicle:1340 | refuel:1368 | vehicleRepairProblem:1382 | repairVehicle:1390 | brake:1402 | updateVehicle:1413 | longHaulGoals:1502 | longHaulHint:1515 | updateLongHaul:1539 | destination:1564 | markDestination:1588 | markStation:1608 | restoreCampaign:1621 | placeCampaignPages:1649 | takeStatue:1669 | rafflePrizes:1714 | releaseFromToilets:1726 | updateCinemaTrap:1737 | updatePineRidge:1757 | updateCinemaBuff:1788 | placeIronworks:1799 | dismantleCage:1824 | readTerminal:1849 | placeGrottoPlate:1858 | readGrottoPlate:1865 | placeFatHill:1878 | bossDamage:1912 | removeGuard:1948 | fathillFear:1957 | fathillFinale:1967 | playViolin:1978 | spotIn:1994 | placeAmigo1:2002 | placeRandomFinds:2021 | roomSpots:2051 | placeOptional:2058 | updateOptional:2086 | updateTide:2101 | updateViolinCall:2119 | placeFortress:2151 | throwMolotov:2182 | updateFire:2201 | pipBurn:2211 | pipFinale:2218 | aiSend:2230 | useAiTerminal:2260 | seeEpilogue:2269 | vicFinale:2275 | readVicDiary:2284 | placeFieldsLedger:2298 | fieldsAlarm:2314 | readFieldsLedger:2322 | finishGrotto:2340 | placeEvaDiary:2350 | updateEva:2361 | readEvaDiary:2379 | readCampaignPage:2388 | campaignProblem:2416 | travelProblem:2425 | arrivalPosition:2437 | travel:2448 | exploredTile:2491 | saveMapPin:2496 | markPin:2515 | removePin:2523 | noise:2532 | hear:2550 | hearZombie:2573 | encounterSlots:2588 | newInfected:2594 | freeEncounterSpot:2600 | wakeNest:2606 | touchFungus:2625 | noticeCrib:2629 | inspectCrib:2639 | warnHorde:2645 | resumeEncounterWarning:2653 | waveSpots:2657 | updateHordes:2667 | waitWithWatch:2724 | armWatch:2747 | updateAtmosphere:2757 | listenAtDoor:2818 | sceneProblem:2838 | revealLedgerCache:2843 | resolveScene:2849 | dispatchProblem:2875 | sendDispatch:2884 | readDispatchReport:2891 | settleDispatch:2899 | openingOccupied:2931 | climbThrough:2946 | breachProblem:2964 | breach:2974 | door:3013 | barricade:3044 | unboard:3060 | removeBarrier:3071 | minutesToRain:3083 | sight:3112 | canSee:3119 | drainLight:3128 | useTap:3137 | useGenerator:3158 | updateUtilities:3179 | fireBatch:3212 | startFireBatch:3219 | collectFireBatch:3235 | mushroomProblem:3278 | harvestMushroom:3285 | updateFungalAlert:3300 | readFieldNote:3316 | wildProblem:3336 | useWild:3358 | sow:3393 | waterGarden:3403 | gardenYield:3411 | harvestGarden:3417 | growGarden:3435 | updateOutdoor:3447 | catchUpArea:3458 | evaAtShelter:3495 | toggleGardenHelp:3500 | tendShelterGarden:3509 | restOnSeat:3531 | dismantleFurniture:3542 | contextual:3552 | recruit:3609 | threats:3619 | damageFactor:3623 | aimChance:3630 | inAttackRange:3635 | closestInReach:3639 | attackTarget:3650 | touchAttackTarget:3656 | weaponProblem:3671 | endPursuit:3677 | endWindup:3683 | faceTowards:3688 | carriedSupply:3694 | defeat:3706 | attack:3723 | shove:3789 | updateGrab:3821 | pinnedBite:3835 | tryGrab:3848 | releaseGrab:3860 | bite:3870 | hurt:3884 | move:3931 | follow:3968 | walkTo:3994 | target:4006 | approach:4013 | updatePlayer:4029 | canTargetEva:4119 | leaveTrack:4127 | nearbyTrack:4142 | inspectTrack:4155 | updateEnemies:4168 | updateNpc:4307 | explore:4330 | updateExposure:4341 | updateNeeds:4354 | tick:4392 | updateDoorLure:4458 | breakLeg:4485 | healFracture:4493 | updateSickness:4502 | freeSpot:4527 | unstick:4540 | startSleep:4557 | fastSleep:4567 | sleep:4593 | moodles:4600 | snapshotPlayer:4624 | snapshotZone:4628 | snapshotRun:4637 | zoneShape:4659 | migrate:4677 | restore:4683

## game/view.js (3431 lines)
resize:26 | updateCamera:37 | poly:60 | line:69 | shadow:79 | box:87 | tint:95 | prepare:101 | bloodPool:166 | microDetail:171 | tileArt:222 | tendril:288 | tile:302 | glowSprite:320 | glow:337 | wall:347 | paintWall:374 | gardenTree:407 | paintFurniture:451 | drawFurniture:730 | campfireSmoke:750 | prop:770 | roof:1351 | roofArt:1373 | roofCoversPlayer:1424 | marker:1432 | survivorPalette:1478 | actorFrame:1490 | drawHeldWeapon:1699 | weaponIcon:1728 | drawZombieSprite:1748 | pickPlainInfected:1810 | recolouredAtlas:1826 | characterFor:1855 | charImage:1871 | restPoseFor:1880 | occluded:1897 | drawPropSprite:1906 | drawRestPose:1917 | charactersReady:1943 | drawCharacter:1959 | microActor:2004 | equipmentPortrait:2067 | deathFall:2083 | actor:2089 | beamReach:2266 | flashlightBeam:2276 | warmBeamSprite:2296 | warmFlashlight:2319 | windowGlow:2345 | weatherEffects:2369 | drawDestination:2405 | chunkSignature:2432 | buildChunk:2440 | groundLayer:2468 | dimAround:2485 | afterlifePixels:2523 | afterlifePortrait:2550 | darkAtlas:2569 | afterlifeSprite:2599 | afterlifeDirection:2659 | afterlifeStride:2671 | afterlifeCover:2685 | renderAfterlife:2699 | afterlifeOverlay:2949 | render:3004 | locate:3323 | mapFit:3343 | mapPoint:3348 | minimapLayer:3356 | minimap:3375

## game/game.js (2956 lines)
read:69 | write:73 | backUp:77 | save:86 | clearStick:107 | resetInput:114 | updateDisplayMode:127 | toggleFullscreen:139 | activate:164 | setNavigation:185 | opening:192 | startLesson:206 | endLesson:219 | updateLesson:233 | startAfterlife:257 | deathSummary:268 | skipAfterlife:280 | endAfterlife:287 | afterlifeAction:301 | confirmNewRun:308 | start:324 | traitsReady:353 | startStory:363 | startRecommended:374 | showStartDetail:391 | savedAssists:409 | assistsOn:416 | difficultyPanel:421 | applyDifficulty:442 | rememberSetup:471 | worldRulesEditor:477 | applyWorldRules:495 | importSummary:512 | continueLabel:523 | resumeSaved:531 | aiChat:550 | show:560 | close:574 | menu:588 | titleScreen:598 | wakeSound:617 | cue:630 | uiSound:652 | updateSoundscape:653 | syncSound:704 | objectives:713 | objectiveHtml:728 | skillsHtml:732 | conditions:744 | nearbyObjects:764 | guidedBat:779 | interactionLabel:785 | canTalk:797 | setHtml:803 | updateHud:809 | help:952 | landmarks:962 | map:972 | savePinForm:1022 | itemIcon:1033 | weaponCondition:1038 | itemDescription:1044 | matches:1074 | inventoryItems:1084 | nearbyItems:1107 | updateInventoryLists:1128 | bag:1170 | useBelt:1208 | updateBelt:1215 | beltPanel:1237 | gear:1251 | survivorFields:1306 | survivorProfile:1315 | showTraitPoints:1324 | updateSurvivorPreview:1332 | setSetupSurvivor:1340 | editSurvivor:1350 | crafting:1364 | health:1385 | dailySummary:1415 | diary:1428 | dispatchStatus:1459 | fieldLedger:1474 | ledgerEntry:1513 | ledgerReport:1519 | ledgerPanel:1528 | playtestReport:1567 | copyPlaytest:1611 | knownStory:1624 | storyText:1629 | outbreakLog:1633 | storyEntry:1642 | supplyRun:1651 | gardenStatus:1679 | gardenProject:1688 | waterProject:1708 | utilities:1729 | releases:1748 | research:1755 | npcPanel:1763 | gardenPanel:1780 | stationPanel:1804 | objectPanel:1854 | interact:2039 | interactions:2048 | nearbyAction:2065 | strike:2102 | quickUse:2110 | pause:2117 | visualAtmosphere:2127 | atmospherePanel:2131 | applyAtmosphere:2143 | exportSave:2156 | refreshPanel:2163 | bagChanged:2171 | changeInventory:2181 | bindTap:2552 | updateStick:2625 | shoveOrBrake:2653 | frame:2799
