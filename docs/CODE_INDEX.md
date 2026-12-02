# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (747 lines)
worldRules:237 | traitLoadout:565 | character:647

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

## game/sim.js (5003 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | add:70 | remove:83 | notify:93 | stockGardenSeeds:99 | prepareSupplies:111 | addUtilities:130 | stockFieldGear:148 | placeStartingBat:176 | stockSkillBooks:188 | stockLongHaul:205 | stockStoneMaterials:231 | stockPantry:252 | balanceExploration:272 | stockTravelRoutes:329 | closeDaily:388 | testJump:401 | fastForward:410 | restoreDaily:416 | create:429 | createControl:559 | difficultyOptions:611 | setDifficulty:620 | dangerRating:639 | recordPlaytest:647 | createRecommended:651 | campaignGoals:669 | campaignGoal:697 | campaignTarget:702 | idleIdea:735 | radioNeeds:759 | radioChecklist:769 | campaignTip:778 | pinnedGoal:823 | nearby:836 | containers:840 | readCinemaNote:859 | unreadClueAt:867 | nearbyClues:874 | readClue:879 | isSupplyCache:885 | nearbySupplyCache:890 | collectSupplyCache:896 | sources:908 | available:912 | consume:916 | collect:930 | collectAll:963 | drop:982 | stash:1011 | use:1021 | beltItem:1119 | setBelt:1127 | useBelt:1134 | activeLight:1143 | replaceBattery:1148 | toggleLight:1157 | recipeProblem:1177 | craft:1201 | place:1228 | vehicle:1271 | enterVehicle:1275 | exitVehicle:1297 | refuel:1325 | vehicleRepairProblem:1339 | repairVehicle:1347 | brake:1359 | updateVehicle:1370 | longHaulGoals:1459 | longHaulHint:1472 | updateLongHaul:1496 | destination:1521 | markDestination:1545 | markStation:1565 | restoreCampaign:1578 | placeCampaignPages:1606 | takeStatue:1626 | rafflePrizes:1671 | releaseFromToilets:1683 | updateCinemaTrap:1694 | updatePineRidge:1714 | updateCinemaBuff:1745 | placeIronworks:1756 | dismantleCage:1781 | readTerminal:1806 | placeGrottoPlate:1815 | readGrottoPlate:1822 | placeFatHill:1835 | bossDamage:1869 | removeGuard:1905 | fathillFear:1914 | fathillFinale:1924 | playViolin:1935 | spotIn:1951 | placeAmigo1:1959 | placeRandomFinds:1978 | roomSpots:2008 | placeOptional:2015 | updateOptional:2043 | updateTide:2058 | updateViolinCall:2076 | placeFortress:2108 | throwMolotov:2139 | updateFire:2158 | pipBurn:2168 | pipFinale:2175 | aiSend:2187 | useAiTerminal:2217 | seeEpilogue:2226 | vicFinale:2232 | readVicDiary:2241 | placeFieldsLedger:2255 | fieldsAlarm:2271 | readFieldsLedger:2279 | finishGrotto:2297 | placeEvaDiary:2307 | updateEva:2318 | readEvaDiary:2336 | readCampaignPage:2345 | campaignProblem:2373 | travelProblem:2382 | arrivalPosition:2394 | travel:2405 | exploredTile:2448 | saveMapPin:2453 | markPin:2472 | removePin:2480 | noise:2489 | hear:2507 | hearZombie:2530 | encounterSlots:2545 | newInfected:2551 | freeEncounterSpot:2557 | wakeNest:2563 | touchFungus:2582 | noticeCrib:2586 | inspectCrib:2596 | warnHorde:2602 | resumeEncounterWarning:2610 | waveSpots:2614 | updateHordes:2624 | waitWithWatch:2681 | armWatch:2704 | updateAtmosphere:2714 | listenAtDoor:2775 | sceneProblem:2795 | revealLedgerCache:2800 | resolveScene:2806 | dispatchProblem:2832 | sendDispatch:2841 | readDispatchReport:2848 | settleDispatch:2856 | openingOccupied:2888 | climbThrough:2903 | breachProblem:2921 | breach:2931 | door:2970 | barricade:3001 | unboard:3017 | removeBarrier:3028 | minutesToRain:3040 | sight:3069 | canSee:3076 | drainLight:3085 | useTap:3094 | useGenerator:3115 | updateUtilities:3136 | fireBatch:3169 | startFireBatch:3176 | collectFireBatch:3192 | mushroomProblem:3235 | harvestMushroom:3242 | updateFungalAlert:3257 | readFieldNote:3273 | wildProblem:3293 | useWild:3315 | sow:3350 | waterGarden:3360 | gardenYield:3368 | harvestGarden:3374 | growGarden:3392 | updateOutdoor:3404 | catchUpArea:3415 | evaAtShelter:3452 | toggleGardenHelp:3457 | tendShelterGarden:3466 | restOnSeat:3488 | dismantleFurniture:3499 | contextual:3509 | recruit:3566 | threats:3576 | damageFactor:3580 | aimChance:3587 | inAttackRange:3592 | closestInReach:3596 | attackTarget:3607 | touchAttackTarget:3613 | weaponProblem:3628 | endPursuit:3634 | endWindup:3640 | faceTowards:3645 | carriedSupply:3651 | defeat:3663 | attack:3680 | shove:3748 | updateGrab:3780 | pinnedBite:3794 | knockBack:3809 | hitFeel:3817 | tryGrab:3824 | releaseGrab:3836 | bite:3846 | hurt:3860 | move:3907 | follow:3944 | walkTo:3970 | target:3982 | approach:3989 | updatePlayer:4005 | canTargetEva:4095 | leaveTrack:4103 | nearbyTrack:4118 | inspectTrack:4131 | updateEnemies:4144 | updateNpc:4283 | explore:4306 | updateExposure:4317 | updateNeeds:4330 | tick:4368 | updateDoorLure:4433 | breakLeg:4460 | healFracture:4468 | updateSickness:4477 | freeSpot:4502 | unstick:4515 | startSleep:4532 | fastSleep:4542 | sleep:4568 | moodles:4575 | snapshotPlayer:4599 | snapshotZone:4603 | snapshotRun:4612 | zoneShape:4634 | migrate:4652 | restore:4658

## game/view.js (3449 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1368 | roofArt:1390 | roofCoversPlayer:1441 | marker:1449 | survivorPalette:1495 | actorFrame:1507 | drawHeldWeapon:1716 | weaponIcon:1745 | drawZombieSprite:1765 | pickPlainInfected:1827 | recolouredAtlas:1843 | characterFor:1872 | charImage:1888 | restPoseFor:1897 | occluded:1914 | drawPropSprite:1923 | drawRestPose:1934 | charactersReady:1960 | drawCharacter:1976 | microActor:2021 | equipmentPortrait:2084 | deathFall:2100 | actor:2106 | beamReach:2283 | flashlightBeam:2293 | warmBeamSprite:2313 | warmFlashlight:2336 | windowGlow:2362 | weatherEffects:2386 | drawDestination:2422 | chunkSignature:2449 | buildChunk:2457 | groundLayer:2485 | dimAround:2502 | afterlifePixels:2540 | afterlifePortrait:2567 | darkAtlas:2586 | afterlifeSprite:2616 | afterlifeDirection:2676 | afterlifeStride:2688 | afterlifeCover:2702 | renderAfterlife:2716 | afterlifeOverlay:2966 | render:3021 | locate:3341 | mapFit:3361 | mapPoint:3366 | minimapLayer:3374 | minimap:3393

## game/game.js (2969 lines)
feelHits:34 | read:81 | write:85 | backUp:89 | save:98 | clearStick:119 | resetInput:126 | updateDisplayMode:139 | toggleFullscreen:151 | activate:176 | setNavigation:197 | opening:204 | startLesson:218 | endLesson:231 | updateLesson:245 | startAfterlife:269 | deathSummary:280 | skipAfterlife:292 | endAfterlife:299 | afterlifeAction:313 | confirmNewRun:320 | start:336 | traitsReady:365 | startStory:375 | startRecommended:384 | showStartDetail:401 | savedAssists:419 | assistsOn:426 | difficultyPanel:431 | applyDifficulty:452 | rememberSetup:481 | worldRulesEditor:487 | applyWorldRules:505 | importSummary:522 | continueLabel:533 | resumeSaved:541 | aiChat:560 | show:570 | close:584 | menu:598 | titleScreen:608 | wakeSound:627 | cue:640 | uiSound:662 | updateSoundscape:663 | syncSound:714 | objectives:723 | objectiveHtml:738 | skillsHtml:742 | conditions:754 | nearbyObjects:774 | guidedBat:789 | interactionLabel:795 | canTalk:807 | setHtml:813 | updateHud:819 | help:961 | landmarks:971 | map:981 | savePinForm:1031 | itemIcon:1042 | weaponCondition:1047 | itemDescription:1053 | matches:1083 | inventoryItems:1093 | nearbyItems:1116 | updateInventoryLists:1137 | bag:1179 | useBelt:1217 | updateBelt:1224 | beltPanel:1246 | gear:1260 | survivorFields:1315 | survivorProfile:1324 | showTraitPoints:1333 | updateSurvivorPreview:1341 | setSetupSurvivor:1349 | editSurvivor:1359 | crafting:1373 | health:1394 | dailySummary:1424 | diary:1437 | dispatchStatus:1468 | fieldLedger:1483 | ledgerEntry:1522 | ledgerReport:1528 | ledgerPanel:1537 | playtestReport:1576 | copyPlaytest:1620 | knownStory:1633 | storyText:1638 | outbreakLog:1642 | storyEntry:1651 | supplyRun:1660 | gardenStatus:1688 | gardenProject:1697 | waterProject:1717 | utilities:1738 | releases:1757 | research:1764 | npcPanel:1772 | gardenPanel:1789 | stationPanel:1813 | objectPanel:1863 | interact:2048 | interactions:2057 | nearbyAction:2074 | strike:2111 | quickUse:2119 | pause:2126 | visualAtmosphere:2136 | atmospherePanel:2140 | applyAtmosphere:2153 | exportSave:2168 | refreshPanel:2175 | bagChanged:2183 | changeInventory:2193 | bindTap:2564 | updateStick:2637 | shoveOrBrake:2665 | frame:2811
