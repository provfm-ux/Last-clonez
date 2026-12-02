# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (787 lines)
worldRules:237 | traitLoadout:601 | character:683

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

## game/world.js (202 lines)
tileAt:7 | sync:13 | infectedOutfit:35 | specialKind:49 | infected:59 | build:71 | clear:130 | drivable:137 | sees:141 | route:151

## game/atmosphere.js (151 lines)
place:58 | clearCell:61 | add:65 | nextWave:121 | create:125 | restore:131

## game/recordings.js (57 lines)
(no named functions)

## game/soundscape.js (582 lines)
spaced:40 | voicesFor:48 | setVolumes:56 | makeBuffer:110 | makeStep:232 | decodeRecording:286 | preload:296 | recordingsFor:304 | load:309 | bankFor:323 | zombieClip:336 | playZombie:347 | play:374 | pickRecording:421 | output:429 | impulse:471 | setRoom:486 | roomFor:499 | ambience:509 | stop:562

## game/afterlife.js (362 lines)
search:43 | pathTo:57 | start:63 | range:127 | heat:136 | jolt:140 | burst:144 | summary:150 | finish:156 | objective:169 | ready:176 | screenInput:183 | action:189 | tick:233

## game/field-stories.js (258 lines)
place:187

## game/campaign-hints.js (48 lines)
track:23 | progress:28 | next:33 | restore:40

## game/campaign.js (100 lines)
closedReason:75 | missing:89

## game/sim.js (5202 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:581 | difficultyOptions:633 | setDifficulty:642 | dangerRating:661 | recordPlaytest:669 | createRecommended:673 | campaignGoals:691 | campaignGoal:719 | campaignTarget:724 | idleIdea:757 | radioNeeds:781 | radioChecklist:791 | startOpening:801 | openingHint:810 | baseDoor:814 | openingWalker:818 | advanceOpening:830 | campaignTip:842 | pinnedGoal:887 | nearby:901 | containers:905 | readCinemaNote:924 | unreadClueAt:932 | nearbyClues:939 | readClue:944 | isSupplyCache:950 | nearbySupplyCache:955 | collectSupplyCache:961 | sources:973 | available:977 | consume:981 | collect:995 | collectAll:1028 | drop:1047 | stash:1076 | use:1086 | beltItem:1184 | setBelt:1192 | useBelt:1199 | activeLight:1208 | replaceBattery:1213 | toggleLight:1222 | recipeProblem:1242 | craft:1266 | place:1293 | vehicle:1336 | enterVehicle:1340 | exitVehicle:1362 | refuel:1390 | vehicleRepairProblem:1404 | repairVehicle:1412 | brake:1424 | updateVehicle:1435 | longHaulGoals:1524 | longHaulHint:1537 | updateLongHaul:1561 | destination:1586 | markDestination:1610 | markStation:1630 | restoreCampaign:1643 | placeCampaignPages:1671 | takeStatue:1691 | rafflePrizes:1736 | releaseFromToilets:1748 | updateCinemaTrap:1759 | updatePineRidge:1779 | updateCinemaBuff:1810 | placeIronworks:1821 | dismantleCage:1846 | readTerminal:1871 | placeGrottoPlate:1880 | readGrottoPlate:1887 | placeFatHill:1900 | bossDamage:1934 | removeGuard:1970 | fathillFear:1979 | fathillFinale:1989 | playViolin:2000 | spotIn:2016 | placeAmigo1:2024 | placeRandomFinds:2043 | roomSpots:2073 | placeOptional:2080 | updateOptional:2108 | updateTide:2123 | updateViolinCall:2141 | placeFortress:2173 | throwMolotov:2204 | updateFire:2223 | pipBurn:2233 | pipFinale:2240 | aiSend:2252 | useAiTerminal:2282 | seeEpilogue:2291 | vicFinale:2297 | readVicDiary:2306 | placeFieldsLedger:2320 | fieldsAlarm:2336 | readFieldsLedger:2344 | finishGrotto:2362 | placeEvaDiary:2372 | updateEva:2383 | readEvaDiary:2401 | readCampaignPage:2410 | campaignProblem:2438 | travelProblem:2447 | arrivalPosition:2459 | travel:2470 | exploredTile:2513 | saveMapPin:2518 | markPin:2537 | removePin:2545 | noise:2554 | hear:2572 | hearZombie:2595 | encounterSlots:2610 | newInfected:2616 | freeEncounterSpot:2622 | wakeNest:2628 | touchFungus:2647 | noticeCrib:2651 | inspectCrib:2661 | warnHorde:2667 | resumeEncounterWarning:2675 | waveSpots:2679 | updateHordes:2689 | waitWithWatch:2746 | armWatch:2769 | updateAtmosphere:2779 | listenAtDoor:2840 | sceneProblem:2860 | revealLedgerCache:2865 | resolveScene:2871 | dispatchProblem:2897 | sendDispatch:2906 | readDispatchReport:2913 | settleDispatch:2921 | openingOccupied:2953 | climbThrough:2968 | breachProblem:2986 | breach:2996 | door:3035 | barricade:3066 | unboard:3082 | removeBarrier:3093 | minutesToRain:3105 | watchReading:3121 | sight:3141 | canSee:3148 | drainLight:3157 | useTap:3166 | useGenerator:3187 | updateUtilities:3208 | fireBatch:3241 | startFireBatch:3248 | collectFireBatch:3264 | mushroomProblem:3307 | harvestMushroom:3314 | updateFungalAlert:3329 | readFieldNote:3345 | wildProblem:3365 | useWild:3387 | sow:3422 | waterGarden:3432 | gardenYield:3440 | harvestGarden:3446 | growGarden:3464 | updateOutdoor:3476 | catchUpArea:3487 | evaAtShelter:3524 | toggleGardenHelp:3529 | tendShelterGarden:3538 | restOnSeat:3560 | dismantleFurniture:3571 | contextual:3581 | recruit:3638 | threats:3648 | damageFactor:3652 | aimChance:3659 | inAttackRange:3664 | closestInReach:3668 | attackTarget:3679 | touchAttackTarget:3685 | weaponProblem:3700 | endPursuit:3706 | endWindup:3712 | faceTowards:3717 | carriedSupply:3723 | defeat:3735 | burstGas:3754 | updateGas:3761 | screamerTurn:3774 | attack:3789 | shove:3858 | updateGrab:3907 | pinnedBite:3921 | knockBack:3936 | splat:3946 | hitFeel:3952 | tryGrab:3960 | releaseGrab:3972 | bite:3983 | hurt:3999 | move:4047 | follow:4084 | walkTo:4110 | target:4122 | approach:4129 | updatePlayer:4145 | canTargetEva:4235 | leaveTrack:4243 | nearbyTrack:4258 | inspectTrack:4271 | updateEnemies:4284 | updateNpc:4427 | explore:4450 | updateExposure:4461 | updateNeeds:4474 | tick:4512 | updateDoorLure:4579 | breakLeg:4611 | healFracture:4619 | updateSickness:4628 | freeSpot:4653 | unstick:4666 | startSleep:4683 | beginSleep:4694 | sleepStep:4700 | sleepIntruder:4715 | wake:4732 | fastSleep:4751 | sleep:4756 | moodles:4763 | snapshotPlayer:4787 | snapshotZone:4791 | snapshotRun:4800 | zoneShape:4822 | migrate:4840 | restore:4846

## game/view.js (3716 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1376 | roofArt:1398 | roofCoversPlayer:1449 | marker:1457 | survivorPalette:1506 | actorFrame:1518 | drawHeldWeapon:1727 | weaponIcon:1756 | drawZombieSprite:1776 | pickPlainInfected:1839 | recolouredAtlas:1857 | lookTable:1936 | lookRandom:1953 | lookJob:1959 | infectedLook:1966 | lookBase:1995 | paintLook:2021 | infectedSheet:2041 | characterFor:2064 | charImage:2083 | restPoseFor:2092 | occluded:2109 | drawPropSprite:2118 | drawRestPose:2129 | charactersReady:2156 | drawCharacter:2174 | microActor:2241 | equipmentPortrait:2310 | deathFall:2326 | actor:2333 | actorBody:2342 | beamReach:2521 | flashlightBeam:2531 | warmBeamSprite:2551 | warmFlashlight:2574 | windowGlow:2600 | weatherEffects:2624 | drawDestination:2660 | chunkSignature:2687 | buildChunk:2695 | groundLayer:2723 | dimAround:2740 | afterlifePixels:2778 | afterlifePortrait:2805 | darkAtlas:2824 | afterlifeSprite:2854 | afterlifeDirection:2914 | afterlifeStride:2926 | afterlifeCover:2940 | renderAfterlife:2954 | afterlifeOverlay:3204 | render:3259 | locate:3608 | mapFit:3628 | mapPoint:3633 | minimapLayer:3641 | minimap:3660

## game/game.js (3060 lines)
feelHits:34 | keepJournal:46 | applyJournal:51 | read:94 | write:98 | backUp:102 | save:111 | clearStick:132 | resetInput:139 | updateDisplayMode:152 | toggleFullscreen:164 | activate:189 | setNavigation:210 | opening:217 | startLesson:231 | endLesson:244 | updateLesson:258 | startAfterlife:282 | deathSummary:293 | skipAfterlife:306 | endAfterlife:313 | afterlifeAction:327 | confirmNewRun:334 | start:350 | traitsReady:380 | startStory:390 | startRecommended:401 | showStartDetail:419 | savedAssists:437 | assistsOn:444 | difficultyPanel:449 | applyDifficulty:470 | rememberSetup:499 | worldRulesEditor:505 | applyWorldRules:523 | importSummary:540 | continueLabel:551 | resumeSaved:559 | aiChat:578 | show:588 | close:602 | menu:616 | titleScreen:626 | wakeSound:645 | cue:658 | uiSound:680 | updateSoundscape:681 | syncSound:732 | objectives:741 | objectiveHtml:756 | skillsHtml:760 | conditions:773 | nearbyObjects:793 | guidedBat:808 | interactionLabel:814 | canTalk:827 | setHtml:833 | updateHud:839 | help:984 | landmarks:994 | map:1004 | savePinForm:1054 | itemIcon:1071 | weaponCondition:1081 | itemDescription:1087 | matches:1117 | inventoryItems:1127 | nearbyItems:1150 | updateInventoryLists:1171 | bag:1213 | useBelt:1251 | updateBelt:1258 | beltPanel:1280 | gear:1294 | survivorFields:1350 | survivorProfile:1359 | showTraitPoints:1368 | updateSurvivorPreview:1376 | setSetupSurvivor:1384 | editSurvivor:1394 | crafting:1408 | health:1429 | dailySummary:1459 | diary:1472 | dispatchStatus:1503 | fieldLedger:1518 | ledgerEntry:1557 | ledgerReport:1563 | ledgerPanel:1572 | playtestReport:1611 | copyPlaytest:1655 | knownStory:1668 | storyText:1673 | outbreakLog:1677 | storyEntry:1686 | supplyRun:1695 | gardenStatus:1723 | gardenProject:1732 | waterProject:1752 | utilities:1773 | releases:1792 | research:1799 | npcPanel:1807 | gardenPanel:1824 | stationPanel:1848 | objectPanel:1898 | interact:2083 | interactions:2092 | nearbyAction:2109 | strike:2146 | quickUse:2154 | pause:2161 | visualAtmosphere:2171 | atmospherePanel:2175 | applyAtmosphere:2188 | runCard:2206 | shareRun:2233 | exportSave:2249 | refreshPanel:2256 | bagChanged:2264 | changeInventory:2274 | bindTap:2646 | updateStick:2719 | shoveOrBrake:2747 | frame:2896
