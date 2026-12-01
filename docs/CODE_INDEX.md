# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (736 lines)
worldRules:237 | traitLoadout:554 | character:636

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

## game/sim.js (4961 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | add:70 | remove:83 | notify:93 | stockGardenSeeds:99 | prepareSupplies:111 | addUtilities:130 | stockFieldGear:148 | placeStartingBat:176 | stockSkillBooks:188 | stockLongHaul:205 | stockStoneMaterials:231 | stockPantry:252 | balanceExploration:272 | stockTravelRoutes:329 | closeDaily:388 | testJump:401 | fastForward:410 | restoreDaily:416 | create:429 | createControl:559 | difficultyOptions:611 | setDifficulty:620 | dangerRating:639 | recordPlaytest:647 | createRecommended:651 | campaignGoals:669 | campaignGoal:697 | campaignTarget:702 | idleIdea:735 | radioNeeds:759 | radioChecklist:769 | campaignTip:778 | pinnedGoal:823 | nearby:836 | containers:840 | readCinemaNote:859 | unreadClueAt:867 | nearbyClues:874 | readClue:879 | isSupplyCache:885 | nearbySupplyCache:890 | collectSupplyCache:896 | sources:908 | available:912 | consume:916 | collect:930 | collectAll:963 | drop:982 | stash:1011 | use:1021 | beltItem:1117 | setBelt:1125 | useBelt:1132 | activeLight:1141 | replaceBattery:1146 | toggleLight:1155 | recipeProblem:1173 | craft:1197 | place:1223 | vehicle:1266 | enterVehicle:1270 | exitVehicle:1291 | refuel:1319 | vehicleRepairProblem:1333 | repairVehicle:1341 | brake:1353 | updateVehicle:1363 | longHaulGoals:1450 | longHaulHint:1463 | updateLongHaul:1487 | destination:1512 | markDestination:1536 | markStation:1556 | restoreCampaign:1569 | placeCampaignPages:1597 | takeStatue:1617 | rafflePrizes:1662 | releaseFromToilets:1674 | updateCinemaTrap:1685 | updatePineRidge:1705 | updateCinemaBuff:1736 | placeIronworks:1747 | dismantleCage:1772 | readTerminal:1797 | placeGrottoPlate:1806 | readGrottoPlate:1813 | placeFatHill:1826 | bossDamage:1860 | removeGuard:1896 | fathillFear:1905 | fathillFinale:1915 | playViolin:1926 | spotIn:1941 | placeAmigo1:1949 | placeRandomFinds:1968 | roomSpots:1998 | placeOptional:2005 | updateOptional:2033 | updateTide:2048 | updateViolinCall:2066 | placeFortress:2098 | throwMolotov:2129 | updateFire:2147 | pipBurn:2157 | pipFinale:2164 | aiSend:2176 | useAiTerminal:2206 | seeEpilogue:2215 | vicFinale:2221 | readVicDiary:2230 | placeFieldsLedger:2244 | fieldsAlarm:2260 | readFieldsLedger:2268 | finishGrotto:2286 | placeEvaDiary:2296 | updateEva:2307 | readEvaDiary:2325 | readCampaignPage:2334 | campaignProblem:2362 | travelProblem:2371 | arrivalPosition:2383 | travel:2394 | exploredTile:2437 | saveMapPin:2442 | markPin:2461 | removePin:2469 | noise:2478 | hear:2496 | hearZombie:2519 | encounterSlots:2534 | newInfected:2540 | freeEncounterSpot:2546 | wakeNest:2552 | touchFungus:2571 | noticeCrib:2575 | inspectCrib:2585 | warnHorde:2591 | resumeEncounterWarning:2598 | waveSpots:2602 | updateHordes:2612 | waitWithWatch:2669 | armWatch:2692 | updateAtmosphere:2702 | listenAtDoor:2763 | sceneProblem:2783 | revealLedgerCache:2788 | resolveScene:2794 | dispatchProblem:2820 | sendDispatch:2829 | readDispatchReport:2836 | settleDispatch:2844 | openingOccupied:2876 | climbThrough:2891 | breachProblem:2909 | breach:2919 | door:2958 | barricade:2989 | unboard:3005 | removeBarrier:3016 | minutesToRain:3028 | sight:3057 | canSee:3064 | drainLight:3073 | useTap:3082 | useGenerator:3102 | updateUtilities:3122 | fireBatch:3155 | startFireBatch:3162 | collectFireBatch:3178 | mushroomProblem:3221 | harvestMushroom:3228 | updateFungalAlert:3243 | readFieldNote:3259 | wildProblem:3279 | useWild:3301 | sow:3336 | waterGarden:3346 | gardenYield:3354 | harvestGarden:3360 | growGarden:3378 | updateOutdoor:3390 | catchUpArea:3401 | evaAtShelter:3438 | toggleGardenHelp:3443 | tendShelterGarden:3452 | restOnSeat:3474 | dismantleFurniture:3485 | contextual:3495 | recruit:3552 | threats:3562 | damageFactor:3566 | aimChance:3573 | inAttackRange:3578 | closestInReach:3582 | attackTarget:3593 | touchAttackTarget:3599 | weaponProblem:3614 | endPursuit:3620 | endWindup:3626 | faceTowards:3631 | carriedSupply:3637 | defeat:3649 | attack:3666 | shove:3731 | updateGrab:3762 | pinnedBite:3776 | tryGrab:3789 | releaseGrab:3800 | bite:3810 | hurt:3823 | move:3869 | follow:3906 | walkTo:3932 | target:3944 | approach:3951 | updatePlayer:3967 | canTargetEva:4055 | leaveTrack:4063 | nearbyTrack:4078 | inspectTrack:4091 | updateEnemies:4104 | updateNpc:4243 | explore:4266 | updateExposure:4277 | updateNeeds:4290 | tick:4328 | updateDoorLure:4393 | breakLeg:4420 | healFracture:4428 | updateSickness:4437 | freeSpot:4460 | unstick:4473 | startSleep:4490 | fastSleep:4500 | sleep:4526 | moodles:4533 | snapshotPlayer:4557 | snapshotZone:4561 | snapshotRun:4570 | zoneShape:4592 | migrate:4610 | restore:4616

## game/view.js (3429 lines)
resize:26 | updateCamera:37 | poly:60 | line:69 | shadow:79 | box:87 | tint:95 | prepare:101 | bloodPool:166 | microDetail:171 | tileArt:222 | tendril:288 | tile:302 | glowSprite:320 | glow:337 | wall:347 | paintWall:374 | gardenTree:407 | paintFurniture:451 | drawFurniture:730 | campfireSmoke:750 | prop:770 | roof:1351 | roofArt:1373 | roofCoversPlayer:1424 | marker:1432 | survivorPalette:1478 | actorFrame:1490 | drawHeldWeapon:1699 | weaponIcon:1728 | drawZombieSprite:1748 | pickPlainInfected:1810 | recolouredAtlas:1826 | characterFor:1855 | charImage:1871 | restPoseFor:1880 | occluded:1897 | drawPropSprite:1906 | drawRestPose:1917 | charactersReady:1943 | drawCharacter:1959 | microActor:2004 | equipmentPortrait:2067 | deathFall:2083 | actor:2089 | beamReach:2266 | flashlightBeam:2276 | warmBeamSprite:2296 | warmFlashlight:2319 | windowGlow:2345 | weatherEffects:2369 | drawDestination:2405 | chunkSignature:2432 | buildChunk:2440 | groundLayer:2468 | dimAround:2485 | afterlifePixels:2523 | afterlifePortrait:2550 | darkAtlas:2569 | afterlifeSprite:2597 | afterlifeDirection:2657 | afterlifeStride:2669 | afterlifeCover:2683 | renderAfterlife:2697 | afterlifeOverlay:2947 | render:3002 | locate:3321 | mapFit:3341 | mapPoint:3346 | minimapLayer:3354 | minimap:3373

## game/game.js (2857 lines)
read:68 | write:72 | backUp:76 | save:85 | clearStick:106 | resetInput:113 | updateDisplayMode:126 | toggleFullscreen:138 | activate:163 | setNavigation:184 | opening:191 | startLesson:205 | endLesson:218 | updateLesson:232 | startAfterlife:256 | deathSummary:267 | skipAfterlife:279 | endAfterlife:286 | afterlifeAction:300 | confirmNewRun:304 | start:309 | traitsReady:338 | startStory:348 | startRecommended:357 | showStartDetail:374 | savedAssists:392 | assistsOn:399 | difficultyPanel:404 | applyDifficulty:425 | rememberSetup:446 | worldRulesEditor:452 | applyWorldRules:470 | importSummary:487 | continueLabel:498 | resumeSaved:506 | aiChat:525 | show:535 | close:549 | menu:562 | titleScreen:572 | wakeSound:591 | cue:604 | syncSound:616 | objectives:625 | objectiveHtml:640 | skillsHtml:644 | conditions:656 | nearbyObjects:676 | guidedBat:691 | interactionLabel:697 | canTalk:709 | setHtml:715 | updateHud:721 | help:863 | landmarks:873 | map:883 | savePinForm:933 | itemIcon:944 | weaponCondition:949 | itemDescription:955 | matches:985 | inventoryItems:995 | nearbyItems:1018 | updateInventoryLists:1039 | bag:1081 | useBelt:1119 | updateBelt:1126 | beltPanel:1148 | gear:1162 | survivorFields:1217 | survivorProfile:1226 | showTraitPoints:1235 | updateSurvivorPreview:1243 | setSetupSurvivor:1251 | editSurvivor:1261 | crafting:1275 | health:1296 | dailySummary:1326 | diary:1339 | dispatchStatus:1370 | fieldLedger:1385 | ledgerEntry:1424 | ledgerReport:1430 | ledgerPanel:1439 | playtestReport:1475 | copyPlaytest:1519 | knownStory:1532 | storyText:1537 | outbreakLog:1541 | storyEntry:1550 | supplyRun:1559 | gardenStatus:1587 | gardenProject:1596 | waterProject:1616 | utilities:1637 | releases:1656 | research:1663 | npcPanel:1671 | gardenPanel:1688 | stationPanel:1712 | objectPanel:1762 | interact:1947 | interactions:1956 | nearbyAction:1973 | strike:2010 | quickUse:2018 | pause:2025 | visualAtmosphere:2035 | atmospherePanel:2039 | applyAtmosphere:2051 | exportSave:2064 | refreshPanel:2071 | bagChanged:2079 | changeInventory:2089 | bindTap:2454 | updateStick:2527 | shoveOrBrake:2555 | frame:2701
