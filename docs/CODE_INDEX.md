# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (769 lines)
worldRules:237 | traitLoadout:583 | character:665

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

## game/field-stories.js (253 lines)
place:184

## game/campaign-hints.js (48 lines)
track:23 | progress:28 | next:33 | restore:40

## game/campaign.js (100 lines)
closedReason:75 | missing:89

## game/sim.js (5059 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | add:70 | remove:83 | notify:93 | stockGardenSeeds:99 | prepareSupplies:111 | addUtilities:130 | stockFieldGear:148 | placeStartingBat:176 | stockSkillBooks:188 | stockLongHaul:205 | stockStoneMaterials:231 | stockPantry:252 | balanceExploration:272 | stockTravelRoutes:329 | closeDaily:388 | testJump:401 | fastForward:410 | restoreDaily:416 | create:429 | createControl:559 | difficultyOptions:611 | setDifficulty:620 | dangerRating:639 | recordPlaytest:647 | createRecommended:651 | campaignGoals:669 | campaignGoal:697 | campaignTarget:702 | idleIdea:735 | radioNeeds:759 | radioChecklist:769 | campaignTip:778 | pinnedGoal:823 | nearby:836 | containers:840 | readCinemaNote:859 | unreadClueAt:867 | nearbyClues:874 | readClue:879 | isSupplyCache:885 | nearbySupplyCache:890 | collectSupplyCache:896 | sources:908 | available:912 | consume:916 | collect:930 | collectAll:963 | drop:982 | stash:1011 | use:1021 | beltItem:1119 | setBelt:1127 | useBelt:1134 | activeLight:1143 | replaceBattery:1148 | toggleLight:1157 | recipeProblem:1177 | craft:1201 | place:1228 | vehicle:1271 | enterVehicle:1275 | exitVehicle:1297 | refuel:1325 | vehicleRepairProblem:1339 | repairVehicle:1347 | brake:1359 | updateVehicle:1370 | longHaulGoals:1459 | longHaulHint:1472 | updateLongHaul:1496 | destination:1521 | markDestination:1545 | markStation:1565 | restoreCampaign:1578 | placeCampaignPages:1606 | takeStatue:1626 | rafflePrizes:1671 | releaseFromToilets:1683 | updateCinemaTrap:1694 | updatePineRidge:1714 | updateCinemaBuff:1745 | placeIronworks:1756 | dismantleCage:1781 | readTerminal:1806 | placeGrottoPlate:1815 | readGrottoPlate:1822 | placeFatHill:1835 | bossDamage:1869 | removeGuard:1905 | fathillFear:1914 | fathillFinale:1924 | playViolin:1935 | spotIn:1951 | placeAmigo1:1959 | placeRandomFinds:1978 | roomSpots:2008 | placeOptional:2015 | updateOptional:2043 | updateTide:2058 | updateViolinCall:2076 | placeFortress:2108 | throwMolotov:2139 | updateFire:2158 | pipBurn:2168 | pipFinale:2175 | aiSend:2187 | useAiTerminal:2217 | seeEpilogue:2226 | vicFinale:2232 | readVicDiary:2241 | placeFieldsLedger:2255 | fieldsAlarm:2271 | readFieldsLedger:2279 | finishGrotto:2297 | placeEvaDiary:2307 | updateEva:2318 | readEvaDiary:2336 | readCampaignPage:2345 | campaignProblem:2373 | travelProblem:2382 | arrivalPosition:2394 | travel:2405 | exploredTile:2448 | saveMapPin:2453 | markPin:2472 | removePin:2480 | noise:2489 | hear:2507 | hearZombie:2530 | encounterSlots:2545 | newInfected:2551 | freeEncounterSpot:2557 | wakeNest:2563 | touchFungus:2582 | noticeCrib:2586 | inspectCrib:2596 | warnHorde:2602 | resumeEncounterWarning:2610 | waveSpots:2614 | updateHordes:2624 | waitWithWatch:2681 | armWatch:2704 | updateAtmosphere:2714 | listenAtDoor:2775 | sceneProblem:2795 | revealLedgerCache:2800 | resolveScene:2806 | dispatchProblem:2832 | sendDispatch:2841 | readDispatchReport:2848 | settleDispatch:2856 | openingOccupied:2888 | climbThrough:2903 | breachProblem:2921 | breach:2931 | door:2970 | barricade:3001 | unboard:3017 | removeBarrier:3028 | minutesToRain:3040 | sight:3069 | canSee:3076 | drainLight:3085 | useTap:3094 | useGenerator:3115 | updateUtilities:3136 | fireBatch:3169 | startFireBatch:3176 | collectFireBatch:3192 | mushroomProblem:3235 | harvestMushroom:3242 | updateFungalAlert:3257 | readFieldNote:3273 | wildProblem:3293 | useWild:3315 | sow:3350 | waterGarden:3360 | gardenYield:3368 | harvestGarden:3374 | growGarden:3392 | updateOutdoor:3404 | catchUpArea:3415 | evaAtShelter:3452 | toggleGardenHelp:3457 | tendShelterGarden:3466 | restOnSeat:3488 | dismantleFurniture:3499 | contextual:3509 | recruit:3566 | threats:3576 | damageFactor:3580 | aimChance:3587 | inAttackRange:3592 | closestInReach:3596 | attackTarget:3607 | touchAttackTarget:3613 | weaponProblem:3628 | endPursuit:3634 | endWindup:3640 | faceTowards:3645 | carriedSupply:3651 | defeat:3663 | burstGas:3682 | updateGas:3689 | screamerTurn:3702 | attack:3717 | shove:3786 | updateGrab:3831 | pinnedBite:3845 | knockBack:3860 | hitFeel:3868 | tryGrab:3875 | releaseGrab:3887 | bite:3897 | hurt:3911 | move:3958 | follow:3995 | walkTo:4021 | target:4033 | approach:4040 | updatePlayer:4056 | canTargetEva:4146 | leaveTrack:4154 | nearbyTrack:4169 | inspectTrack:4182 | updateEnemies:4195 | updateNpc:4338 | explore:4361 | updateExposure:4372 | updateNeeds:4385 | tick:4423 | updateDoorLure:4489 | breakLeg:4516 | healFracture:4524 | updateSickness:4533 | freeSpot:4558 | unstick:4571 | startSleep:4588 | fastSleep:4598 | sleep:4624 | moodles:4631 | snapshotPlayer:4655 | snapshotZone:4659 | snapshotRun:4668 | zoneShape:4690 | migrate:4708 | restore:4714

## game/view.js (3668 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1368 | roofArt:1390 | roofCoversPlayer:1441 | marker:1449 | survivorPalette:1495 | actorFrame:1507 | drawHeldWeapon:1716 | weaponIcon:1745 | drawZombieSprite:1765 | pickPlainInfected:1828 | recolouredAtlas:1846 | lookTable:1925 | lookRandom:1942 | lookJob:1948 | infectedLook:1955 | lookBase:1984 | paintLook:2010 | infectedSheet:2030 | characterFor:2053 | charImage:2072 | restPoseFor:2081 | occluded:2098 | drawPropSprite:2107 | drawRestPose:2118 | charactersReady:2144 | drawCharacter:2162 | microActor:2211 | equipmentPortrait:2280 | deathFall:2296 | actor:2303 | actorBody:2312 | beamReach:2491 | flashlightBeam:2501 | warmBeamSprite:2521 | warmFlashlight:2544 | windowGlow:2570 | weatherEffects:2594 | drawDestination:2630 | chunkSignature:2657 | buildChunk:2665 | groundLayer:2693 | dimAround:2710 | afterlifePixels:2748 | afterlifePortrait:2775 | darkAtlas:2794 | afterlifeSprite:2824 | afterlifeDirection:2884 | afterlifeStride:2896 | afterlifeCover:2910 | renderAfterlife:2924 | afterlifeOverlay:3174 | render:3229 | locate:3560 | mapFit:3580 | mapPoint:3585 | minimapLayer:3593 | minimap:3612

## game/game.js (2981 lines)
feelHits:34 | read:82 | write:86 | backUp:90 | save:99 | clearStick:120 | resetInput:127 | updateDisplayMode:140 | toggleFullscreen:152 | activate:177 | setNavigation:198 | opening:205 | startLesson:219 | endLesson:232 | updateLesson:246 | startAfterlife:270 | deathSummary:281 | skipAfterlife:293 | endAfterlife:300 | afterlifeAction:314 | confirmNewRun:321 | start:337 | traitsReady:366 | startStory:376 | startRecommended:385 | showStartDetail:402 | savedAssists:420 | assistsOn:427 | difficultyPanel:432 | applyDifficulty:453 | rememberSetup:482 | worldRulesEditor:488 | applyWorldRules:506 | importSummary:523 | continueLabel:534 | resumeSaved:542 | aiChat:561 | show:571 | close:585 | menu:599 | titleScreen:609 | wakeSound:628 | cue:641 | uiSound:663 | updateSoundscape:664 | syncSound:715 | objectives:724 | objectiveHtml:739 | skillsHtml:743 | conditions:755 | nearbyObjects:775 | guidedBat:790 | interactionLabel:796 | canTalk:808 | setHtml:814 | updateHud:820 | help:962 | landmarks:972 | map:982 | savePinForm:1032 | itemIcon:1049 | weaponCondition:1059 | itemDescription:1065 | matches:1095 | inventoryItems:1105 | nearbyItems:1128 | updateInventoryLists:1149 | bag:1191 | useBelt:1229 | updateBelt:1236 | beltPanel:1258 | gear:1272 | survivorFields:1327 | survivorProfile:1336 | showTraitPoints:1345 | updateSurvivorPreview:1353 | setSetupSurvivor:1361 | editSurvivor:1371 | crafting:1385 | health:1406 | dailySummary:1436 | diary:1449 | dispatchStatus:1480 | fieldLedger:1495 | ledgerEntry:1534 | ledgerReport:1540 | ledgerPanel:1549 | playtestReport:1588 | copyPlaytest:1632 | knownStory:1645 | storyText:1650 | outbreakLog:1654 | storyEntry:1663 | supplyRun:1672 | gardenStatus:1700 | gardenProject:1709 | waterProject:1729 | utilities:1750 | releases:1769 | research:1776 | npcPanel:1784 | gardenPanel:1801 | stationPanel:1825 | objectPanel:1875 | interact:2060 | interactions:2069 | nearbyAction:2086 | strike:2123 | quickUse:2131 | pause:2138 | visualAtmosphere:2148 | atmospherePanel:2152 | applyAtmosphere:2165 | exportSave:2180 | refreshPanel:2187 | bagChanged:2195 | changeInventory:2205 | bindTap:2576 | updateStick:2649 | shoveOrBrake:2677 | frame:2823
