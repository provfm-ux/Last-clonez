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

## game/sim.js (5205 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:581 | difficultyOptions:633 | setDifficulty:642 | dangerRating:661 | recordPlaytest:669 | createRecommended:673 | campaignGoals:691 | campaignGoal:719 | campaignTarget:724 | idleIdea:757 | radioNeeds:781 | radioChecklist:791 | startOpening:801 | openingHint:810 | baseDoor:814 | openingWalker:818 | advanceOpening:830 | campaignTip:842 | pinnedGoal:887 | nearby:901 | containers:905 | readCinemaNote:927 | unreadClueAt:935 | nearbyClues:942 | readClue:947 | isSupplyCache:953 | nearbySupplyCache:958 | collectSupplyCache:964 | sources:976 | available:980 | consume:984 | collect:998 | collectAll:1031 | drop:1050 | stash:1079 | use:1089 | beltItem:1187 | setBelt:1195 | useBelt:1202 | activeLight:1211 | replaceBattery:1216 | toggleLight:1225 | recipeProblem:1245 | craft:1269 | place:1296 | vehicle:1339 | enterVehicle:1343 | exitVehicle:1365 | refuel:1393 | vehicleRepairProblem:1407 | repairVehicle:1415 | brake:1427 | updateVehicle:1438 | longHaulGoals:1527 | longHaulHint:1540 | updateLongHaul:1564 | destination:1589 | markDestination:1613 | markStation:1633 | restoreCampaign:1646 | placeCampaignPages:1674 | takeStatue:1694 | rafflePrizes:1739 | releaseFromToilets:1751 | updateCinemaTrap:1762 | updatePineRidge:1782 | updateCinemaBuff:1813 | placeIronworks:1824 | dismantleCage:1849 | readTerminal:1874 | placeGrottoPlate:1883 | readGrottoPlate:1890 | placeFatHill:1903 | bossDamage:1937 | removeGuard:1973 | fathillFear:1982 | fathillFinale:1992 | playViolin:2003 | spotIn:2019 | placeAmigo1:2027 | placeRandomFinds:2046 | roomSpots:2076 | placeOptional:2083 | updateOptional:2111 | updateTide:2126 | updateViolinCall:2144 | placeFortress:2176 | throwMolotov:2207 | updateFire:2226 | pipBurn:2236 | pipFinale:2243 | aiSend:2255 | useAiTerminal:2285 | seeEpilogue:2294 | vicFinale:2300 | readVicDiary:2309 | placeFieldsLedger:2323 | fieldsAlarm:2339 | readFieldsLedger:2347 | finishGrotto:2365 | placeEvaDiary:2375 | updateEva:2386 | readEvaDiary:2404 | readCampaignPage:2413 | campaignProblem:2441 | travelProblem:2450 | arrivalPosition:2462 | travel:2473 | exploredTile:2516 | saveMapPin:2521 | markPin:2540 | removePin:2548 | noise:2557 | hear:2575 | hearZombie:2598 | encounterSlots:2613 | newInfected:2619 | freeEncounterSpot:2625 | wakeNest:2631 | touchFungus:2650 | noticeCrib:2654 | inspectCrib:2664 | warnHorde:2670 | resumeEncounterWarning:2678 | waveSpots:2682 | updateHordes:2692 | waitWithWatch:2749 | armWatch:2772 | updateAtmosphere:2782 | listenAtDoor:2843 | sceneProblem:2863 | revealLedgerCache:2868 | resolveScene:2874 | dispatchProblem:2900 | sendDispatch:2909 | readDispatchReport:2916 | settleDispatch:2924 | openingOccupied:2956 | climbThrough:2971 | breachProblem:2989 | breach:2999 | door:3038 | barricade:3069 | unboard:3085 | removeBarrier:3096 | minutesToRain:3108 | watchReading:3124 | sight:3144 | canSee:3151 | drainLight:3160 | useTap:3169 | useGenerator:3190 | updateUtilities:3211 | fireBatch:3244 | startFireBatch:3251 | collectFireBatch:3267 | mushroomProblem:3310 | harvestMushroom:3317 | updateFungalAlert:3332 | readFieldNote:3348 | wildProblem:3368 | useWild:3390 | sow:3425 | waterGarden:3435 | gardenYield:3443 | harvestGarden:3449 | growGarden:3467 | updateOutdoor:3479 | catchUpArea:3490 | evaAtShelter:3527 | toggleGardenHelp:3532 | tendShelterGarden:3541 | restOnSeat:3563 | dismantleFurniture:3574 | contextual:3584 | recruit:3641 | threats:3651 | damageFactor:3655 | aimChance:3662 | inAttackRange:3667 | closestInReach:3671 | attackTarget:3682 | touchAttackTarget:3688 | weaponProblem:3703 | endPursuit:3709 | endWindup:3715 | faceTowards:3720 | carriedSupply:3726 | defeat:3738 | burstGas:3757 | updateGas:3764 | screamerTurn:3777 | attack:3792 | shove:3861 | updateGrab:3910 | pinnedBite:3924 | knockBack:3939 | splat:3949 | hitFeel:3955 | tryGrab:3963 | releaseGrab:3975 | bite:3986 | hurt:4002 | move:4050 | follow:4087 | walkTo:4113 | target:4125 | approach:4132 | updatePlayer:4148 | canTargetEva:4238 | leaveTrack:4246 | nearbyTrack:4261 | inspectTrack:4274 | updateEnemies:4287 | updateNpc:4430 | explore:4453 | updateExposure:4464 | updateNeeds:4477 | tick:4515 | updateDoorLure:4582 | breakLeg:4614 | healFracture:4622 | updateSickness:4631 | freeSpot:4656 | unstick:4669 | startSleep:4686 | beginSleep:4697 | sleepStep:4703 | sleepIntruder:4718 | wake:4735 | fastSleep:4754 | sleep:4759 | moodles:4766 | snapshotPlayer:4790 | snapshotZone:4794 | snapshotRun:4803 | zoneShape:4825 | migrate:4843 | restore:4849

## game/view.js (3716 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1376 | roofArt:1398 | roofCoversPlayer:1449 | marker:1457 | survivorPalette:1506 | actorFrame:1518 | drawHeldWeapon:1727 | weaponIcon:1756 | drawZombieSprite:1776 | pickPlainInfected:1839 | recolouredAtlas:1857 | lookTable:1936 | lookRandom:1953 | lookJob:1959 | infectedLook:1966 | lookBase:1995 | paintLook:2021 | infectedSheet:2041 | characterFor:2064 | charImage:2083 | restPoseFor:2092 | occluded:2109 | drawPropSprite:2118 | drawRestPose:2129 | charactersReady:2156 | drawCharacter:2174 | microActor:2241 | equipmentPortrait:2310 | deathFall:2326 | actor:2333 | actorBody:2342 | beamReach:2521 | flashlightBeam:2531 | warmBeamSprite:2551 | warmFlashlight:2574 | windowGlow:2600 | weatherEffects:2624 | drawDestination:2660 | chunkSignature:2687 | buildChunk:2695 | groundLayer:2723 | dimAround:2740 | afterlifePixels:2778 | afterlifePortrait:2805 | darkAtlas:2824 | afterlifeSprite:2854 | afterlifeDirection:2914 | afterlifeStride:2926 | afterlifeCover:2940 | renderAfterlife:2954 | afterlifeOverlay:3204 | render:3259 | locate:3608 | mapFit:3628 | mapPoint:3633 | minimapLayer:3641 | minimap:3660

## game/game.js (3060 lines)
feelHits:34 | keepJournal:46 | applyJournal:51 | read:94 | write:98 | backUp:102 | save:111 | clearStick:132 | resetInput:139 | updateDisplayMode:152 | toggleFullscreen:164 | activate:189 | setNavigation:210 | opening:217 | startLesson:231 | endLesson:244 | updateLesson:258 | startAfterlife:282 | deathSummary:293 | skipAfterlife:306 | endAfterlife:313 | afterlifeAction:327 | confirmNewRun:334 | start:350 | traitsReady:380 | startStory:390 | startRecommended:401 | showStartDetail:419 | savedAssists:437 | assistsOn:444 | difficultyPanel:449 | applyDifficulty:470 | rememberSetup:499 | worldRulesEditor:505 | applyWorldRules:523 | importSummary:540 | continueLabel:551 | resumeSaved:559 | aiChat:578 | show:588 | close:602 | menu:616 | titleScreen:626 | wakeSound:645 | cue:658 | uiSound:680 | updateSoundscape:681 | syncSound:732 | objectives:741 | objectiveHtml:756 | skillsHtml:760 | conditions:773 | nearbyObjects:793 | guidedBat:808 | interactionLabel:814 | canTalk:827 | setHtml:833 | updateHud:839 | help:984 | landmarks:994 | map:1004 | savePinForm:1054 | itemIcon:1071 | weaponCondition:1081 | itemDescription:1087 | matches:1117 | inventoryItems:1127 | nearbyItems:1150 | updateInventoryLists:1171 | bag:1213 | useBelt:1251 | updateBelt:1258 | beltPanel:1280 | gear:1294 | survivorFields:1350 | survivorProfile:1359 | showTraitPoints:1368 | updateSurvivorPreview:1376 | setSetupSurvivor:1384 | editSurvivor:1394 | crafting:1408 | health:1429 | dailySummary:1459 | diary:1472 | dispatchStatus:1503 | fieldLedger:1518 | ledgerEntry:1557 | ledgerReport:1563 | ledgerPanel:1572 | playtestReport:1611 | copyPlaytest:1655 | knownStory:1668 | storyText:1673 | outbreakLog:1677 | storyEntry:1686 | supplyRun:1695 | gardenStatus:1723 | gardenProject:1732 | waterProject:1752 | utilities:1773 | releases:1792 | research:1799 | npcPanel:1807 | gardenPanel:1824 | stationPanel:1848 | objectPanel:1898 | interact:2083 | interactions:2092 | nearbyAction:2109 | strike:2146 | quickUse:2154 | pause:2161 | visualAtmosphere:2171 | atmospherePanel:2175 | applyAtmosphere:2188 | runCard:2206 | shareRun:2233 | exportSave:2249 | refreshPanel:2256 | bagChanged:2264 | changeInventory:2274 | bindTap:2646 | updateStick:2719 | shoveOrBrake:2747 | frame:2896
