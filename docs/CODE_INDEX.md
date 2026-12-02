# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (792 lines)
worldRules:240 | traitLoadout:606 | character:688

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

## game/sim.js (5215 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:581 | difficultyOptions:633 | setDifficulty:642 | dangerRating:661 | recordPlaytest:669 | createRecommended:673 | campaignGoals:691 | campaignGoal:719 | campaignTarget:724 | idleIdea:757 | radioNeeds:781 | radioChecklist:791 | startOpening:801 | openingHint:810 | baseDoor:814 | openingWalker:818 | advanceOpening:830 | campaignTip:842 | pinnedGoal:887 | nearby:901 | containers:905 | readCinemaNote:927 | unreadClueAt:935 | nearbyClues:942 | readClue:947 | isSupplyCache:953 | nearbySupplyCache:958 | collectSupplyCache:964 | sources:976 | available:980 | consume:984 | collect:998 | collectAll:1031 | drop:1050 | stash:1079 | use:1089 | beltItem:1197 | setBelt:1205 | useBelt:1212 | activeLight:1221 | replaceBattery:1226 | toggleLight:1235 | recipeProblem:1255 | craft:1279 | place:1306 | vehicle:1349 | enterVehicle:1353 | exitVehicle:1375 | refuel:1403 | vehicleRepairProblem:1417 | repairVehicle:1425 | brake:1437 | updateVehicle:1448 | longHaulGoals:1537 | longHaulHint:1550 | updateLongHaul:1574 | destination:1599 | markDestination:1623 | markStation:1643 | restoreCampaign:1656 | placeCampaignPages:1684 | takeStatue:1704 | rafflePrizes:1749 | releaseFromToilets:1761 | updateCinemaTrap:1772 | updatePineRidge:1792 | updateCinemaBuff:1823 | placeIronworks:1834 | dismantleCage:1859 | readTerminal:1884 | placeGrottoPlate:1893 | readGrottoPlate:1900 | placeFatHill:1913 | bossDamage:1947 | removeGuard:1983 | fathillFear:1992 | fathillFinale:2002 | playViolin:2013 | spotIn:2029 | placeAmigo1:2037 | placeRandomFinds:2056 | roomSpots:2086 | placeOptional:2093 | updateOptional:2121 | updateTide:2136 | updateViolinCall:2154 | placeFortress:2186 | throwMolotov:2217 | updateFire:2236 | pipBurn:2246 | pipFinale:2253 | aiSend:2265 | useAiTerminal:2295 | seeEpilogue:2304 | vicFinale:2310 | readVicDiary:2319 | placeFieldsLedger:2333 | fieldsAlarm:2349 | readFieldsLedger:2357 | finishGrotto:2375 | placeEvaDiary:2385 | updateEva:2396 | readEvaDiary:2414 | readCampaignPage:2423 | campaignProblem:2451 | travelProblem:2460 | arrivalPosition:2472 | travel:2483 | exploredTile:2526 | saveMapPin:2531 | markPin:2550 | removePin:2558 | noise:2567 | hear:2585 | hearZombie:2608 | encounterSlots:2623 | newInfected:2629 | freeEncounterSpot:2635 | wakeNest:2641 | touchFungus:2660 | noticeCrib:2664 | inspectCrib:2674 | warnHorde:2680 | resumeEncounterWarning:2688 | waveSpots:2692 | updateHordes:2702 | waitWithWatch:2759 | armWatch:2782 | updateAtmosphere:2792 | listenAtDoor:2853 | sceneProblem:2873 | revealLedgerCache:2878 | resolveScene:2884 | dispatchProblem:2910 | sendDispatch:2919 | readDispatchReport:2926 | settleDispatch:2934 | openingOccupied:2966 | climbThrough:2981 | breachProblem:2999 | breach:3009 | door:3048 | barricade:3079 | unboard:3095 | removeBarrier:3106 | minutesToRain:3118 | watchReading:3134 | sight:3154 | canSee:3161 | drainLight:3170 | useTap:3179 | useGenerator:3200 | updateUtilities:3221 | fireBatch:3254 | startFireBatch:3261 | collectFireBatch:3277 | mushroomProblem:3320 | harvestMushroom:3327 | updateFungalAlert:3342 | readFieldNote:3358 | wildProblem:3378 | useWild:3400 | sow:3435 | waterGarden:3445 | gardenYield:3453 | harvestGarden:3459 | growGarden:3477 | updateOutdoor:3489 | catchUpArea:3500 | evaAtShelter:3537 | toggleGardenHelp:3542 | tendShelterGarden:3551 | restOnSeat:3573 | dismantleFurniture:3584 | contextual:3594 | recruit:3651 | threats:3661 | damageFactor:3665 | aimChance:3672 | inAttackRange:3677 | closestInReach:3681 | attackTarget:3692 | touchAttackTarget:3698 | weaponProblem:3713 | endPursuit:3719 | endWindup:3725 | faceTowards:3730 | carriedSupply:3736 | defeat:3748 | burstGas:3767 | updateGas:3774 | screamerTurn:3787 | attack:3802 | shove:3871 | updateGrab:3920 | pinnedBite:3934 | knockBack:3949 | splat:3959 | hitFeel:3965 | tryGrab:3973 | releaseGrab:3985 | bite:3996 | hurt:4012 | move:4060 | follow:4097 | walkTo:4123 | target:4135 | approach:4142 | updatePlayer:4158 | canTargetEva:4248 | leaveTrack:4256 | nearbyTrack:4271 | inspectTrack:4284 | updateEnemies:4297 | updateNpc:4440 | explore:4463 | updateExposure:4474 | updateNeeds:4487 | tick:4525 | updateDoorLure:4592 | breakLeg:4624 | healFracture:4632 | updateSickness:4641 | freeSpot:4666 | unstick:4679 | startSleep:4696 | beginSleep:4707 | sleepStep:4713 | sleepIntruder:4728 | wake:4745 | fastSleep:4764 | sleep:4769 | moodles:4776 | snapshotPlayer:4800 | snapshotZone:4804 | snapshotRun:4813 | zoneShape:4835 | migrate:4853 | restore:4859

## game/view.js (3715 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1376 | roofArt:1398 | roofCoversPlayer:1449 | marker:1457 | survivorPalette:1506 | actorFrame:1518 | drawHeldWeapon:1727 | weaponIcon:1756 | drawZombieSprite:1776 | pickPlainInfected:1839 | recolouredAtlas:1857 | lookTable:1936 | lookRandom:1953 | lookJob:1959 | infectedLook:1966 | lookBase:1995 | paintLook:2021 | infectedSheet:2041 | characterFor:2064 | charImage:2083 | restPoseFor:2092 | occluded:2109 | drawPropSprite:2118 | drawRestPose:2129 | charactersReady:2156 | drawCharacter:2174 | microActor:2241 | equipmentPortrait:2310 | deathFall:2326 | actor:2333 | actorBody:2342 | beamReach:2521 | flashlightBeam:2531 | warmBeamSprite:2551 | warmFlashlight:2574 | windowGlow:2600 | weatherEffects:2624 | drawDestination:2660 | chunkSignature:2687 | buildChunk:2695 | groundLayer:2723 | dimAround:2740 | afterlifePixels:2778 | afterlifePortrait:2805 | darkAtlas:2824 | afterlifeSprite:2854 | afterlifeDirection:2914 | afterlifeStride:2926 | afterlifeCover:2940 | renderAfterlife:2954 | afterlifeOverlay:3203 | render:3258 | locate:3607 | mapFit:3627 | mapPoint:3632 | minimapLayer:3640 | minimap:3659

## game/game.js (3063 lines)
feelHits:34 | keepJournal:46 | applyJournal:51 | read:94 | write:98 | backUp:102 | save:111 | clearStick:132 | resetInput:139 | updateDisplayMode:152 | toggleFullscreen:164 | activate:189 | setNavigation:210 | opening:217 | startLesson:231 | endLesson:244 | updateLesson:258 | startAfterlife:282 | deathSummary:293 | skipAfterlife:306 | endAfterlife:313 | afterlifeAction:327 | confirmNewRun:334 | start:350 | traitsReady:380 | startStory:390 | startRecommended:401 | showStartDetail:419 | savedAssists:437 | assistsOn:444 | difficultyPanel:449 | applyDifficulty:470 | rememberSetup:499 | worldRulesEditor:505 | applyWorldRules:523 | importSummary:540 | continueLabel:551 | resumeSaved:559 | aiChat:578 | show:588 | close:602 | menu:616 | titleScreen:626 | wakeSound:645 | cue:658 | uiSound:680 | updateSoundscape:681 | syncSound:732 | objectives:741 | objectiveHtml:756 | skillsHtml:760 | conditions:773 | nearbyObjects:793 | guidedBat:808 | interactionLabel:814 | canTalk:827 | setHtml:833 | updateHud:839 | help:986 | landmarks:996 | map:1006 | savePinForm:1056 | itemIcon:1073 | weaponCondition:1083 | itemDescription:1089 | matches:1119 | inventoryItems:1129 | nearbyItems:1152 | updateInventoryLists:1173 | bag:1215 | useBelt:1253 | updateBelt:1260 | beltPanel:1282 | gear:1296 | survivorFields:1352 | survivorProfile:1361 | showTraitPoints:1370 | updateSurvivorPreview:1378 | setSetupSurvivor:1386 | editSurvivor:1396 | crafting:1410 | health:1431 | dailySummary:1461 | diary:1474 | dispatchStatus:1505 | fieldLedger:1520 | ledgerEntry:1559 | ledgerReport:1565 | ledgerPanel:1574 | playtestReport:1613 | copyPlaytest:1657 | knownStory:1670 | storyText:1675 | outbreakLog:1679 | storyEntry:1688 | supplyRun:1697 | gardenStatus:1725 | gardenProject:1734 | waterProject:1754 | utilities:1775 | releases:1794 | research:1801 | npcPanel:1809 | gardenPanel:1826 | stationPanel:1850 | objectPanel:1900 | interact:2085 | interactions:2094 | nearbyAction:2111 | strike:2148 | quickUse:2156 | pause:2163 | visualAtmosphere:2173 | atmospherePanel:2177 | applyAtmosphere:2190 | runCard:2208 | shareRun:2235 | exportSave:2251 | refreshPanel:2258 | bagChanged:2266 | changeInventory:2276 | bindTap:2648 | updateStick:2721 | shoveOrBrake:2749 | frame:2899
