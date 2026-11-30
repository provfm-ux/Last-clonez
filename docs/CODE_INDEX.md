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

## game/soundscape.js (328 lines)
setVolumes:39 | makeBuffer:66 | decodeRecording:184 | preload:194 | bankFor:207 | zombieClip:220 | playZombie:231 | play:258 | output:288 | stop:315

## game/afterlife.js (362 lines)
search:43 | pathTo:57 | start:63 | range:127 | heat:136 | jolt:140 | burst:144 | summary:150 | finish:156 | objective:169 | ready:176 | screenInput:183 | action:189 | tick:233

## game/field-stories.js (253 lines)
place:184

## game/campaign-hints.js (48 lines)
track:23 | progress:28 | next:33 | restore:40

## game/campaign.js (100 lines)
closedReason:75 | missing:89

## game/sim.js (4919 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | add:70 | remove:83 | notify:93 | stockGardenSeeds:99 | prepareSupplies:111 | addUtilities:130 | stockFieldGear:148 | placeStartingBat:176 | stockSkillBooks:188 | stockLongHaul:205 | stockStoneMaterials:231 | stockPantry:252 | balanceExploration:272 | stockTravelRoutes:329 | closeDaily:388 | testJump:401 | fastForward:410 | restoreDaily:416 | create:429 | createControl:557 | difficultyOptions:609 | setDifficulty:618 | dangerRating:637 | recordPlaytest:645 | createRecommended:649 | campaignGoals:667 | campaignGoal:695 | campaignTarget:700 | idleIdea:733 | radioNeeds:757 | radioChecklist:767 | campaignTip:776 | pinnedGoal:821 | nearby:834 | containers:838 | readCinemaNote:857 | unreadClueAt:865 | nearbyClues:872 | readClue:877 | isSupplyCache:883 | nearbySupplyCache:888 | collectSupplyCache:894 | sources:906 | available:910 | consume:914 | collect:928 | collectAll:961 | drop:980 | stash:1009 | use:1019 | beltItem:1115 | setBelt:1123 | useBelt:1130 | activeLight:1139 | replaceBattery:1144 | toggleLight:1153 | recipeProblem:1171 | craft:1195 | place:1221 | vehicle:1264 | enterVehicle:1268 | exitVehicle:1289 | refuel:1317 | vehicleRepairProblem:1331 | repairVehicle:1339 | brake:1351 | updateVehicle:1361 | longHaulGoals:1448 | longHaulHint:1461 | updateLongHaul:1485 | destination:1510 | markDestination:1534 | markStation:1554 | restoreCampaign:1567 | placeCampaignPages:1595 | takeStatue:1615 | updateCinemaTrap:1655 | updatePineRidge:1673 | updateCinemaBuff:1704 | placeIronworks:1715 | dismantleCage:1740 | readTerminal:1765 | placeGrottoPlate:1774 | readGrottoPlate:1781 | placeFatHill:1794 | bossDamage:1828 | removeGuard:1864 | fathillFear:1873 | fathillFinale:1883 | playViolin:1894 | spotIn:1909 | placeAmigo1:1917 | placeRandomFinds:1936 | roomSpots:1966 | placeOptional:1973 | updateOptional:2001 | updateTide:2016 | updateViolinCall:2034 | placeFortress:2066 | throwMolotov:2097 | updateFire:2115 | pipBurn:2125 | pipFinale:2132 | aiSend:2144 | useAiTerminal:2174 | seeEpilogue:2183 | vicFinale:2189 | readVicDiary:2198 | placeFieldsLedger:2212 | fieldsAlarm:2228 | readFieldsLedger:2236 | finishGrotto:2254 | placeEvaDiary:2264 | updateEva:2275 | readEvaDiary:2293 | readCampaignPage:2302 | campaignProblem:2330 | travelProblem:2339 | arrivalPosition:2351 | travel:2362 | exploredTile:2405 | saveMapPin:2410 | markPin:2429 | removePin:2437 | noise:2446 | hear:2464 | hearZombie:2479 | encounterSlots:2494 | newInfected:2500 | freeEncounterSpot:2506 | wakeNest:2512 | touchFungus:2531 | noticeCrib:2535 | inspectCrib:2545 | warnHorde:2551 | resumeEncounterWarning:2558 | waveSpots:2562 | updateHordes:2572 | waitWithWatch:2629 | armWatch:2652 | updateAtmosphere:2662 | listenAtDoor:2723 | sceneProblem:2743 | revealLedgerCache:2748 | resolveScene:2754 | dispatchProblem:2780 | sendDispatch:2789 | readDispatchReport:2796 | settleDispatch:2804 | openingOccupied:2836 | climbThrough:2851 | breachProblem:2869 | breach:2879 | door:2918 | barricade:2949 | unboard:2965 | removeBarrier:2976 | minutesToRain:2988 | sight:3017 | canSee:3024 | drainLight:3033 | useTap:3042 | useGenerator:3062 | updateUtilities:3082 | fireBatch:3115 | startFireBatch:3122 | collectFireBatch:3138 | mushroomProblem:3181 | harvestMushroom:3188 | updateFungalAlert:3203 | readFieldNote:3219 | wildProblem:3239 | useWild:3261 | sow:3296 | waterGarden:3306 | gardenYield:3314 | harvestGarden:3320 | growGarden:3338 | updateOutdoor:3350 | catchUpArea:3361 | evaAtShelter:3398 | toggleGardenHelp:3403 | tendShelterGarden:3412 | restOnSeat:3434 | dismantleFurniture:3445 | contextual:3455 | recruit:3512 | threats:3522 | damageFactor:3526 | aimChance:3533 | inAttackRange:3538 | closestInReach:3542 | attackTarget:3553 | touchAttackTarget:3559 | weaponProblem:3574 | endPursuit:3580 | endWindup:3586 | faceTowards:3591 | carriedSupply:3597 | defeat:3609 | attack:3626 | shove:3691 | updateGrab:3722 | pinnedBite:3736 | tryGrab:3749 | releaseGrab:3760 | bite:3770 | hurt:3783 | move:3829 | follow:3866 | walkTo:3892 | target:3904 | approach:3911 | updatePlayer:3927 | canTargetEva:4014 | leaveTrack:4022 | nearbyTrack:4037 | inspectTrack:4050 | updateEnemies:4063 | updateNpc:4202 | explore:4225 | updateExposure:4236 | updateNeeds:4249 | tick:4287 | updateDoorLure:4352 | breakLeg:4379 | healFracture:4387 | updateSickness:4396 | freeSpot:4419 | unstick:4432 | startSleep:4449 | fastSleep:4459 | sleep:4485 | moodles:4492 | snapshotPlayer:4516 | snapshotZone:4520 | snapshotRun:4529 | zoneShape:4551 | migrate:4569 | restore:4575

## game/view.js (3429 lines)
resize:26 | updateCamera:37 | poly:60 | line:69 | shadow:79 | box:87 | tint:95 | prepare:101 | bloodPool:166 | microDetail:171 | tileArt:222 | tendril:288 | tile:302 | glowSprite:320 | glow:337 | wall:347 | paintWall:374 | gardenTree:407 | paintFurniture:451 | drawFurniture:730 | campfireSmoke:750 | prop:770 | roof:1351 | roofArt:1373 | roofCoversPlayer:1424 | marker:1432 | survivorPalette:1478 | actorFrame:1490 | drawHeldWeapon:1699 | weaponIcon:1728 | drawZombieSprite:1748 | pickPlainInfected:1810 | recolouredAtlas:1826 | characterFor:1855 | charImage:1871 | restPoseFor:1880 | occluded:1897 | drawPropSprite:1906 | drawRestPose:1917 | charactersReady:1943 | drawCharacter:1959 | microActor:2004 | equipmentPortrait:2067 | deathFall:2083 | actor:2089 | beamReach:2266 | flashlightBeam:2276 | warmBeamSprite:2296 | warmFlashlight:2319 | windowGlow:2345 | weatherEffects:2369 | drawDestination:2405 | chunkSignature:2432 | buildChunk:2440 | groundLayer:2468 | dimAround:2485 | afterlifePixels:2523 | afterlifePortrait:2550 | darkAtlas:2569 | afterlifeSprite:2597 | afterlifeDirection:2657 | afterlifeStride:2669 | afterlifeCover:2683 | renderAfterlife:2697 | afterlifeOverlay:2947 | render:3002 | locate:3321 | mapFit:3341 | mapPoint:3346 | minimapLayer:3354 | minimap:3373

## game/game.js (2853 lines)
read:67 | write:71 | backUp:75 | save:84 | clearStick:105 | resetInput:112 | updateDisplayMode:125 | toggleFullscreen:137 | activate:162 | setNavigation:183 | opening:190 | startLesson:204 | endLesson:217 | updateLesson:231 | startAfterlife:255 | deathSummary:266 | skipAfterlife:278 | endAfterlife:285 | afterlifeAction:299 | confirmNewRun:303 | start:308 | traitsReady:337 | startStory:347 | startRecommended:356 | showStartDetail:373 | savedAssists:391 | assistsOn:398 | difficultyPanel:403 | applyDifficulty:424 | rememberSetup:445 | worldRulesEditor:451 | applyWorldRules:469 | importSummary:486 | continueLabel:497 | resumeSaved:505 | aiChat:524 | show:534 | close:548 | menu:561 | titleScreen:571 | wakeSound:590 | cue:603 | syncSound:615 | objectives:624 | objectiveHtml:639 | skillsHtml:643 | conditions:655 | nearbyObjects:675 | guidedBat:690 | interactionLabel:696 | canTalk:708 | setHtml:714 | updateHud:720 | help:862 | landmarks:872 | map:882 | savePinForm:932 | itemIcon:943 | weaponCondition:948 | itemDescription:954 | matches:984 | inventoryItems:994 | nearbyItems:1017 | updateInventoryLists:1038 | bag:1080 | useBelt:1118 | updateBelt:1125 | beltPanel:1147 | gear:1161 | survivorFields:1216 | survivorProfile:1225 | showTraitPoints:1234 | updateSurvivorPreview:1242 | setSetupSurvivor:1250 | editSurvivor:1260 | crafting:1274 | health:1295 | dailySummary:1325 | diary:1338 | dispatchStatus:1369 | fieldLedger:1384 | ledgerEntry:1423 | ledgerReport:1429 | ledgerPanel:1438 | playtestReport:1474 | copyPlaytest:1518 | knownStory:1531 | storyText:1536 | outbreakLog:1540 | storyEntry:1549 | supplyRun:1558 | gardenStatus:1586 | gardenProject:1595 | waterProject:1615 | utilities:1636 | releases:1655 | research:1662 | npcPanel:1670 | gardenPanel:1687 | stationPanel:1711 | objectPanel:1761 | interact:1946 | interactions:1955 | nearbyAction:1972 | strike:2009 | quickUse:2017 | pause:2024 | visualAtmosphere:2034 | atmospherePanel:2038 | applyAtmosphere:2050 | exportSave:2063 | refreshPanel:2070 | bagChanged:2078 | changeInventory:2088 | bindTap:2453 | updateStick:2526 | shoveOrBrake:2554 | frame:2700
