# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (725 lines)
worldRules:226 | traitLoadout:543 | character:625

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

## game/recordings.js (8 lines)
(no named functions)

## game/soundscape.js (388 lines)
setVolumes:40 | makeBuffer:67 | makeStep:189 | decodeRecording:243 | preload:253 | bankFor:266 | zombieClip:279 | playZombie:290 | play:317 | output:348 | stop:375

## game/afterlife.js (362 lines)
search:43 | pathTo:57 | start:63 | range:127 | heat:136 | jolt:140 | burst:144 | summary:150 | finish:156 | objective:169 | ready:176 | screenInput:183 | action:189 | tick:233

## game/field-stories.js (253 lines)
place:184

## game/campaign-hints.js (48 lines)
track:23 | progress:28 | next:33 | restore:40

## game/campaign.js (100 lines)
closedReason:75 | missing:89

## game/sim.js (4928 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | add:70 | remove:83 | notify:93 | stockGardenSeeds:99 | prepareSupplies:111 | addUtilities:130 | stockFieldGear:148 | placeStartingBat:176 | stockSkillBooks:188 | stockLongHaul:205 | stockStoneMaterials:231 | stockPantry:252 | balanceExploration:272 | stockTravelRoutes:329 | closeDaily:388 | testJump:401 | fastForward:410 | restoreDaily:416 | create:429 | createControl:557 | difficultyOptions:609 | setDifficulty:618 | dangerRating:637 | recordPlaytest:645 | createRecommended:649 | campaignGoals:667 | campaignGoal:695 | campaignTarget:700 | idleIdea:733 | radioNeeds:757 | radioChecklist:767 | campaignTip:776 | pinnedGoal:821 | nearby:834 | containers:838 | readCinemaNote:857 | unreadClueAt:865 | nearbyClues:872 | readClue:877 | isSupplyCache:883 | nearbySupplyCache:888 | collectSupplyCache:894 | sources:906 | available:910 | consume:914 | collect:928 | collectAll:961 | drop:980 | stash:1009 | use:1019 | beltItem:1115 | setBelt:1123 | useBelt:1130 | activeLight:1139 | replaceBattery:1144 | toggleLight:1153 | recipeProblem:1171 | craft:1195 | place:1221 | vehicle:1264 | enterVehicle:1268 | exitVehicle:1289 | refuel:1317 | vehicleRepairProblem:1331 | repairVehicle:1339 | brake:1351 | updateVehicle:1361 | longHaulGoals:1448 | longHaulHint:1461 | updateLongHaul:1485 | destination:1510 | markDestination:1534 | markStation:1554 | restoreCampaign:1567 | placeCampaignPages:1595 | takeStatue:1615 | updateCinemaTrap:1655 | updatePineRidge:1673 | updateCinemaBuff:1704 | placeIronworks:1715 | dismantleCage:1740 | readTerminal:1765 | placeGrottoPlate:1774 | readGrottoPlate:1781 | placeFatHill:1794 | bossDamage:1828 | removeGuard:1864 | fathillFear:1873 | fathillFinale:1883 | playViolin:1894 | spotIn:1909 | placeAmigo1:1917 | placeRandomFinds:1936 | roomSpots:1966 | placeOptional:1973 | updateOptional:2001 | updateTide:2016 | updateViolinCall:2034 | placeFortress:2066 | throwMolotov:2097 | updateFire:2115 | pipBurn:2125 | pipFinale:2132 | aiSend:2144 | useAiTerminal:2174 | seeEpilogue:2183 | vicFinale:2189 | readVicDiary:2198 | placeFieldsLedger:2212 | fieldsAlarm:2228 | readFieldsLedger:2236 | finishGrotto:2254 | placeEvaDiary:2264 | updateEva:2275 | readEvaDiary:2293 | readCampaignPage:2302 | campaignProblem:2330 | travelProblem:2339 | arrivalPosition:2351 | travel:2362 | exploredTile:2405 | saveMapPin:2410 | markPin:2429 | removePin:2437 | noise:2446 | hear:2464 | hearZombie:2487 | encounterSlots:2502 | newInfected:2508 | freeEncounterSpot:2514 | wakeNest:2520 | touchFungus:2539 | noticeCrib:2543 | inspectCrib:2553 | warnHorde:2559 | resumeEncounterWarning:2566 | waveSpots:2570 | updateHordes:2580 | waitWithWatch:2637 | armWatch:2660 | updateAtmosphere:2670 | listenAtDoor:2731 | sceneProblem:2751 | revealLedgerCache:2756 | resolveScene:2762 | dispatchProblem:2788 | sendDispatch:2797 | readDispatchReport:2804 | settleDispatch:2812 | openingOccupied:2844 | climbThrough:2859 | breachProblem:2877 | breach:2887 | door:2926 | barricade:2957 | unboard:2973 | removeBarrier:2984 | minutesToRain:2996 | sight:3025 | canSee:3032 | drainLight:3041 | useTap:3050 | useGenerator:3070 | updateUtilities:3090 | fireBatch:3123 | startFireBatch:3130 | collectFireBatch:3146 | mushroomProblem:3189 | harvestMushroom:3196 | updateFungalAlert:3211 | readFieldNote:3227 | wildProblem:3247 | useWild:3269 | sow:3304 | waterGarden:3314 | gardenYield:3322 | harvestGarden:3328 | growGarden:3346 | updateOutdoor:3358 | catchUpArea:3369 | evaAtShelter:3406 | toggleGardenHelp:3411 | tendShelterGarden:3420 | restOnSeat:3442 | dismantleFurniture:3453 | contextual:3463 | recruit:3520 | threats:3530 | damageFactor:3534 | aimChance:3541 | inAttackRange:3546 | closestInReach:3550 | attackTarget:3561 | touchAttackTarget:3567 | weaponProblem:3582 | endPursuit:3588 | endWindup:3594 | faceTowards:3599 | carriedSupply:3605 | defeat:3617 | attack:3634 | shove:3699 | updateGrab:3730 | pinnedBite:3744 | tryGrab:3757 | releaseGrab:3768 | bite:3778 | hurt:3791 | move:3837 | follow:3874 | walkTo:3900 | target:3912 | approach:3919 | updatePlayer:3935 | canTargetEva:4023 | leaveTrack:4031 | nearbyTrack:4046 | inspectTrack:4059 | updateEnemies:4072 | updateNpc:4211 | explore:4234 | updateExposure:4245 | updateNeeds:4258 | tick:4296 | updateDoorLure:4361 | breakLeg:4388 | healFracture:4396 | updateSickness:4405 | freeSpot:4428 | unstick:4441 | startSleep:4458 | fastSleep:4468 | sleep:4494 | moodles:4501 | snapshotPlayer:4525 | snapshotZone:4529 | snapshotRun:4538 | zoneShape:4560 | migrate:4578 | restore:4584

## game/view.js (3429 lines)
resize:26 | updateCamera:37 | poly:60 | line:69 | shadow:79 | box:87 | tint:95 | prepare:101 | bloodPool:166 | microDetail:171 | tileArt:222 | tendril:288 | tile:302 | glowSprite:320 | glow:337 | wall:347 | paintWall:374 | gardenTree:407 | paintFurniture:451 | drawFurniture:730 | campfireSmoke:750 | prop:770 | roof:1351 | roofArt:1373 | roofCoversPlayer:1424 | marker:1432 | survivorPalette:1478 | actorFrame:1490 | drawHeldWeapon:1699 | weaponIcon:1728 | drawZombieSprite:1748 | pickPlainInfected:1810 | recolouredAtlas:1826 | characterFor:1855 | charImage:1871 | restPoseFor:1880 | occluded:1897 | drawPropSprite:1906 | drawRestPose:1917 | charactersReady:1943 | drawCharacter:1959 | microActor:2004 | equipmentPortrait:2067 | deathFall:2083 | actor:2089 | beamReach:2266 | flashlightBeam:2276 | warmBeamSprite:2296 | warmFlashlight:2319 | windowGlow:2345 | weatherEffects:2369 | drawDestination:2405 | chunkSignature:2432 | buildChunk:2440 | groundLayer:2468 | dimAround:2485 | afterlifePixels:2523 | afterlifePortrait:2550 | darkAtlas:2569 | afterlifeSprite:2597 | afterlifeDirection:2657 | afterlifeStride:2669 | afterlifeCover:2683 | renderAfterlife:2697 | afterlifeOverlay:2947 | render:3002 | locate:3321 | mapFit:3341 | mapPoint:3346 | minimapLayer:3354 | minimap:3373

## game/game.js (2857 lines)
read:68 | write:72 | backUp:76 | save:85 | clearStick:106 | resetInput:113 | updateDisplayMode:126 | toggleFullscreen:138 | activate:163 | setNavigation:184 | opening:191 | startLesson:205 | endLesson:218 | updateLesson:232 | startAfterlife:256 | deathSummary:267 | skipAfterlife:279 | endAfterlife:286 | afterlifeAction:300 | confirmNewRun:304 | start:309 | traitsReady:338 | startStory:348 | startRecommended:357 | showStartDetail:374 | savedAssists:392 | assistsOn:399 | difficultyPanel:404 | applyDifficulty:425 | rememberSetup:446 | worldRulesEditor:452 | applyWorldRules:470 | importSummary:487 | continueLabel:498 | resumeSaved:506 | aiChat:525 | show:535 | close:549 | menu:562 | titleScreen:572 | wakeSound:591 | cue:604 | syncSound:616 | objectives:625 | objectiveHtml:640 | skillsHtml:644 | conditions:656 | nearbyObjects:676 | guidedBat:691 | interactionLabel:697 | canTalk:709 | setHtml:715 | updateHud:721 | help:863 | landmarks:873 | map:883 | savePinForm:933 | itemIcon:944 | weaponCondition:949 | itemDescription:955 | matches:985 | inventoryItems:995 | nearbyItems:1018 | updateInventoryLists:1039 | bag:1081 | useBelt:1119 | updateBelt:1126 | beltPanel:1148 | gear:1162 | survivorFields:1217 | survivorProfile:1226 | showTraitPoints:1235 | updateSurvivorPreview:1243 | setSetupSurvivor:1251 | editSurvivor:1261 | crafting:1275 | health:1296 | dailySummary:1326 | diary:1339 | dispatchStatus:1370 | fieldLedger:1385 | ledgerEntry:1424 | ledgerReport:1430 | ledgerPanel:1439 | playtestReport:1475 | copyPlaytest:1519 | knownStory:1532 | storyText:1537 | outbreakLog:1541 | storyEntry:1550 | supplyRun:1559 | gardenStatus:1587 | gardenProject:1596 | waterProject:1616 | utilities:1637 | releases:1656 | research:1663 | npcPanel:1671 | gardenPanel:1688 | stationPanel:1712 | objectPanel:1762 | interact:1947 | interactions:1956 | nearbyAction:1973 | strike:2010 | quickUse:2018 | pause:2025 | visualAtmosphere:2035 | atmospherePanel:2039 | applyAtmosphere:2051 | exportSave:2064 | refreshPanel:2071 | bagChanged:2079 | changeInventory:2089 | bindTap:2454 | updateStick:2527 | shoveOrBrake:2555 | frame:2701
