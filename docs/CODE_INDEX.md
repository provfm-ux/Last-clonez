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

## game/sim.js (4984 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | add:70 | remove:83 | notify:93 | stockGardenSeeds:99 | prepareSupplies:111 | addUtilities:130 | stockFieldGear:148 | placeStartingBat:176 | stockSkillBooks:188 | stockLongHaul:205 | stockStoneMaterials:231 | stockPantry:252 | balanceExploration:272 | stockTravelRoutes:329 | closeDaily:388 | testJump:401 | fastForward:410 | restoreDaily:416 | create:429 | createControl:559 | difficultyOptions:611 | setDifficulty:620 | dangerRating:639 | recordPlaytest:647 | createRecommended:651 | campaignGoals:669 | campaignGoal:697 | campaignTarget:702 | idleIdea:735 | radioNeeds:759 | radioChecklist:769 | campaignTip:778 | pinnedGoal:823 | nearby:836 | containers:840 | readCinemaNote:859 | unreadClueAt:867 | nearbyClues:874 | readClue:879 | isSupplyCache:885 | nearbySupplyCache:890 | collectSupplyCache:896 | sources:908 | available:912 | consume:916 | collect:930 | collectAll:963 | drop:982 | stash:1011 | use:1021 | beltItem:1119 | setBelt:1127 | useBelt:1134 | activeLight:1143 | replaceBattery:1148 | toggleLight:1157 | recipeProblem:1177 | craft:1201 | place:1228 | vehicle:1271 | enterVehicle:1275 | exitVehicle:1297 | refuel:1325 | vehicleRepairProblem:1339 | repairVehicle:1347 | brake:1359 | updateVehicle:1370 | longHaulGoals:1459 | longHaulHint:1472 | updateLongHaul:1496 | destination:1521 | markDestination:1545 | markStation:1565 | restoreCampaign:1578 | placeCampaignPages:1606 | takeStatue:1626 | rafflePrizes:1671 | releaseFromToilets:1683 | updateCinemaTrap:1694 | updatePineRidge:1714 | updateCinemaBuff:1745 | placeIronworks:1756 | dismantleCage:1781 | readTerminal:1806 | placeGrottoPlate:1815 | readGrottoPlate:1822 | placeFatHill:1835 | bossDamage:1869 | removeGuard:1905 | fathillFear:1914 | fathillFinale:1924 | playViolin:1935 | spotIn:1951 | placeAmigo1:1959 | placeRandomFinds:1978 | roomSpots:2008 | placeOptional:2015 | updateOptional:2043 | updateTide:2058 | updateViolinCall:2076 | placeFortress:2108 | throwMolotov:2139 | updateFire:2158 | pipBurn:2168 | pipFinale:2175 | aiSend:2187 | useAiTerminal:2217 | seeEpilogue:2226 | vicFinale:2232 | readVicDiary:2241 | placeFieldsLedger:2255 | fieldsAlarm:2271 | readFieldsLedger:2279 | finishGrotto:2297 | placeEvaDiary:2307 | updateEva:2318 | readEvaDiary:2336 | readCampaignPage:2345 | campaignProblem:2373 | travelProblem:2382 | arrivalPosition:2394 | travel:2405 | exploredTile:2448 | saveMapPin:2453 | markPin:2472 | removePin:2480 | noise:2489 | hear:2507 | hearZombie:2530 | encounterSlots:2545 | newInfected:2551 | freeEncounterSpot:2557 | wakeNest:2563 | touchFungus:2582 | noticeCrib:2586 | inspectCrib:2596 | warnHorde:2602 | resumeEncounterWarning:2610 | waveSpots:2614 | updateHordes:2624 | waitWithWatch:2681 | armWatch:2704 | updateAtmosphere:2714 | listenAtDoor:2775 | sceneProblem:2795 | revealLedgerCache:2800 | resolveScene:2806 | dispatchProblem:2832 | sendDispatch:2841 | readDispatchReport:2848 | settleDispatch:2856 | openingOccupied:2888 | climbThrough:2903 | breachProblem:2921 | breach:2931 | door:2970 | barricade:3001 | unboard:3017 | removeBarrier:3028 | minutesToRain:3040 | sight:3069 | canSee:3076 | drainLight:3085 | useTap:3094 | useGenerator:3115 | updateUtilities:3136 | fireBatch:3169 | startFireBatch:3176 | collectFireBatch:3192 | mushroomProblem:3235 | harvestMushroom:3242 | updateFungalAlert:3257 | readFieldNote:3273 | wildProblem:3293 | useWild:3315 | sow:3350 | waterGarden:3360 | gardenYield:3368 | harvestGarden:3374 | growGarden:3392 | updateOutdoor:3404 | catchUpArea:3415 | evaAtShelter:3452 | toggleGardenHelp:3457 | tendShelterGarden:3466 | restOnSeat:3488 | dismantleFurniture:3499 | contextual:3509 | recruit:3566 | threats:3576 | damageFactor:3580 | aimChance:3587 | inAttackRange:3592 | closestInReach:3596 | attackTarget:3607 | touchAttackTarget:3613 | weaponProblem:3628 | endPursuit:3634 | endWindup:3640 | faceTowards:3645 | carriedSupply:3651 | defeat:3663 | attack:3680 | shove:3746 | updateGrab:3778 | pinnedBite:3792 | tryGrab:3805 | releaseGrab:3817 | bite:3827 | hurt:3841 | move:3888 | follow:3925 | walkTo:3951 | target:3963 | approach:3970 | updatePlayer:3986 | canTargetEva:4076 | leaveTrack:4084 | nearbyTrack:4099 | inspectTrack:4112 | updateEnemies:4125 | updateNpc:4264 | explore:4287 | updateExposure:4298 | updateNeeds:4311 | tick:4349 | updateDoorLure:4414 | breakLeg:4441 | healFracture:4449 | updateSickness:4458 | freeSpot:4483 | unstick:4496 | startSleep:4513 | fastSleep:4523 | sleep:4549 | moodles:4556 | snapshotPlayer:4580 | snapshotZone:4584 | snapshotRun:4593 | zoneShape:4615 | migrate:4633 | restore:4639

## game/view.js (3623 lines)
resize:26 | updateCamera:37 | poly:60 | line:69 | shadow:79 | box:87 | tint:95 | prepare:101 | bloodPool:166 | microDetail:171 | tileArt:222 | tendril:288 | tile:302 | glowSprite:320 | glow:337 | wall:347 | paintWall:374 | gardenTree:407 | paintFurniture:451 | drawFurniture:730 | campfireSmoke:750 | prop:770 | roof:1351 | roofArt:1373 | roofCoversPlayer:1424 | marker:1432 | survivorPalette:1478 | actorFrame:1490 | drawHeldWeapon:1699 | weaponIcon:1728 | drawZombieSprite:1748 | pickPlainInfected:1811 | recolouredAtlas:1827 | lookTable:1906 | lookRandom:1923 | lookJob:1929 | infectedLook:1936 | lookBase:1965 | paintLook:1991 | infectedSheet:2011 | characterFor:2034 | charImage:2050 | restPoseFor:2059 | occluded:2076 | drawPropSprite:2085 | drawRestPose:2096 | charactersReady:2122 | drawCharacter:2140 | microActor:2189 | equipmentPortrait:2258 | deathFall:2274 | actor:2280 | beamReach:2457 | flashlightBeam:2467 | warmBeamSprite:2487 | warmFlashlight:2510 | windowGlow:2536 | weatherEffects:2560 | drawDestination:2596 | chunkSignature:2623 | buildChunk:2631 | groundLayer:2659 | dimAround:2676 | afterlifePixels:2714 | afterlifePortrait:2741 | darkAtlas:2760 | afterlifeSprite:2790 | afterlifeDirection:2850 | afterlifeStride:2862 | afterlifeCover:2876 | renderAfterlife:2890 | afterlifeOverlay:3140 | render:3195 | locate:3515 | mapFit:3535 | mapPoint:3540 | minimapLayer:3548 | minimap:3567

## game/game.js (2952 lines)
read:68 | write:72 | backUp:76 | save:85 | clearStick:106 | resetInput:113 | updateDisplayMode:126 | toggleFullscreen:138 | activate:163 | setNavigation:184 | opening:191 | startLesson:205 | endLesson:218 | updateLesson:232 | startAfterlife:256 | deathSummary:267 | skipAfterlife:279 | endAfterlife:286 | afterlifeAction:300 | confirmNewRun:307 | start:323 | traitsReady:352 | startStory:362 | startRecommended:371 | showStartDetail:388 | savedAssists:406 | assistsOn:413 | difficultyPanel:418 | applyDifficulty:439 | rememberSetup:468 | worldRulesEditor:474 | applyWorldRules:492 | importSummary:509 | continueLabel:520 | resumeSaved:528 | aiChat:547 | show:557 | close:571 | menu:585 | titleScreen:595 | wakeSound:614 | cue:627 | uiSound:649 | updateSoundscape:650 | syncSound:701 | objectives:710 | objectiveHtml:725 | skillsHtml:729 | conditions:741 | nearbyObjects:761 | guidedBat:776 | interactionLabel:782 | canTalk:794 | setHtml:800 | updateHud:806 | help:948 | landmarks:958 | map:968 | savePinForm:1018 | itemIcon:1029 | weaponCondition:1034 | itemDescription:1040 | matches:1070 | inventoryItems:1080 | nearbyItems:1103 | updateInventoryLists:1124 | bag:1166 | useBelt:1204 | updateBelt:1211 | beltPanel:1233 | gear:1247 | survivorFields:1302 | survivorProfile:1311 | showTraitPoints:1320 | updateSurvivorPreview:1328 | setSetupSurvivor:1336 | editSurvivor:1346 | crafting:1360 | health:1381 | dailySummary:1411 | diary:1424 | dispatchStatus:1455 | fieldLedger:1470 | ledgerEntry:1509 | ledgerReport:1515 | ledgerPanel:1524 | playtestReport:1563 | copyPlaytest:1607 | knownStory:1620 | storyText:1625 | outbreakLog:1629 | storyEntry:1638 | supplyRun:1647 | gardenStatus:1675 | gardenProject:1684 | waterProject:1704 | utilities:1725 | releases:1744 | research:1751 | npcPanel:1759 | gardenPanel:1776 | stationPanel:1800 | objectPanel:1850 | interact:2035 | interactions:2044 | nearbyAction:2061 | strike:2098 | quickUse:2106 | pause:2113 | visualAtmosphere:2123 | atmospherePanel:2127 | applyAtmosphere:2139 | exportSave:2152 | refreshPanel:2159 | bagChanged:2167 | changeInventory:2177 | bindTap:2548 | updateStick:2621 | shoveOrBrake:2649 | frame:2795
