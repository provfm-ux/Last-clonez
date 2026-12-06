# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (841 lines)
worldRules:240 | traitLoadout:652 | character:737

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

## game/recordings.js (61 lines)
(no named functions)

## game/soundscape.js (611 lines)
spaced:41 | voicesFor:49 | setVolumes:57 | makeBuffer:116 | makeStep:251 | decodeRecording:306 | preload:316 | recordingsFor:324 | load:329 | bankFor:343 | zombieClip:356 | playZombie:367 | play:394 | pickRecording:445 | setIndoor:455 | output:458 | impulse:500 | setRoom:515 | roomFor:528 | ambience:538 | stop:591

## game/afterlife.js (363 lines)
search:43 | pathTo:57 | start:63 | range:127 | heat:136 | jolt:140 | burst:144 | summary:150 | finish:156 | objective:169 | ready:176 | screenInput:183 | action:189 | tick:234

## game/field-stories.js (258 lines)
place:187

## game/campaign-hints.js (48 lines)
track:23 | progress:28 | next:33 | restore:40

## game/campaign.js (100 lines)
closedReason:75 | missing:89

## game/sim.js (5391 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:581 | difficultyOptions:633 | setDifficulty:642 | dangerRating:661 | recordPlaytest:669 | createRecommended:673 | campaignGoals:693 | campaignGoal:721 | campaignTarget:726 | idleIdea:760 | radioNeeds:784 | radioChecklist:794 | startOpening:804 | openingHint:813 | baseDoor:817 | openingWalker:821 | advanceOpening:833 | skipOpening:847 | assistLevel:858 | pageLead:867 | placeWords:882 | giveFirstLead:894 | askHint:906 | campaignTip:931 | pinnedGoal:982 | nearby:999 | containers:1003 | readCinemaNote:1025 | unreadClueAt:1033 | nearbyClues:1040 | readClue:1045 | isSupplyCache:1051 | nearbySupplyCache:1056 | collectSupplyCache:1062 | sources:1074 | available:1078 | consume:1082 | collect:1096 | collectAll:1129 | drop:1148 | stash:1177 | use:1187 | beltItem:1295 | setBelt:1303 | useBelt:1310 | activeLight:1319 | replaceBattery:1324 | toggleLight:1333 | recipeProblem:1353 | craft:1377 | place:1404 | vehicle:1447 | enterVehicle:1451 | exitVehicle:1473 | refuel:1501 | vehicleRepairProblem:1515 | repairVehicle:1523 | brake:1535 | updateVehicle:1546 | longHaulGoals:1635 | longHaulHint:1648 | updateLongHaul:1672 | destination:1697 | destinationFor:1702 | markDestination:1728 | markStation:1748 | restoreCampaign:1761 | placeCampaignPages:1789 | takeStatue:1809 | rafflePrizes:1854 | releaseFromToilets:1866 | updateCinemaTrap:1877 | updatePineRidge:1897 | updateCinemaBuff:1928 | placeIronworks:1939 | dismantleCage:1964 | readTerminal:1989 | placeGrottoPlate:1998 | readGrottoPlate:2005 | placeFatHill:2018 | bossDamage:2052 | removeGuard:2088 | fathillFear:2097 | fathillFinale:2107 | playViolin:2118 | spotIn:2134 | placeAmigo1:2142 | placeRandomFinds:2161 | roomSpots:2191 | placeOptional:2198 | updateOptional:2226 | updateTide:2241 | updateViolinCall:2259 | placeFortress:2291 | throwMolotov:2322 | updateFire:2341 | pipBurn:2351 | pipFinale:2358 | aiSend:2370 | useAiTerminal:2400 | seeEpilogue:2409 | vicFinale:2415 | readVicDiary:2424 | placeFieldsLedger:2438 | fieldsAlarm:2454 | readFieldsLedger:2462 | finishGrotto:2480 | placeEvaDiary:2490 | updateEva:2501 | readEvaDiary:2519 | readCampaignPage:2528 | campaignProblem:2553 | travelProblem:2562 | arrivalPosition:2574 | travel:2585 | exploredTile:2628 | saveMapPin:2633 | markPin:2655 | removePin:2663 | noise:2672 | hear:2690 | hearZombie:2712 | encounterSlots:2727 | newInfected:2733 | freeEncounterSpot:2739 | wakeNest:2745 | touchFungus:2764 | noticeCrib:2768 | inspectCrib:2778 | warnHorde:2784 | resumeEncounterWarning:2792 | waveSpots:2796 | updateHordes:2806 | waitWithWatch:2863 | armWatch:2886 | updateAtmosphere:2896 | listenAtDoor:2957 | sceneProblem:2977 | revealLedgerCache:2982 | resolveScene:2988 | dispatchProblem:3014 | sendDispatch:3023 | readDispatchReport:3030 | settleDispatch:3038 | openingOccupied:3070 | climbThrough:3085 | breachProblem:3103 | breach:3113 | door:3152 | barricade:3183 | unboard:3199 | removeBarrier:3210 | minutesToRain:3222 | watchReading:3238 | sight:3258 | canSee:3265 | drainLight:3274 | useTap:3283 | useGenerator:3304 | updateUtilities:3325 | fireBatch:3358 | startFireBatch:3365 | collectFireBatch:3381 | mushroomProblem:3424 | harvestMushroom:3431 | updateFungalAlert:3446 | readFieldNote:3462 | wildProblem:3482 | useWild:3504 | sow:3539 | waterGarden:3549 | gardenYield:3557 | harvestGarden:3563 | growGarden:3581 | updateOutdoor:3593 | catchUpArea:3604 | evaAtShelter:3641 | toggleGardenHelp:3646 | tendShelterGarden:3655 | restOnSeat:3677 | dismantleFurniture:3688 | contextual:3698 | recruit:3756 | threats:3766 | damageFactor:3770 | aimChance:3777 | inAttackRange:3782 | closestInReach:3786 | attackTarget:3797 | touchAttackTarget:3803 | weaponProblem:3818 | endPursuit:3824 | endWindup:3830 | faceTowards:3835 | carriedSupply:3841 | defeat:3853 | burstGas:3872 | updateGas:3879 | screamerTurn:3892 | attack:3907 | shove:3977 | updateGrab:4026 | pinnedBite:4040 | knockBack:4055 | splat:4065 | hitFeel:4071 | tryGrab:4079 | releaseGrab:4091 | bite:4102 | hurt:4118 | move:4166 | follow:4203 | walkTo:4229 | target:4241 | approach:4248 | updatePlayer:4264 | canTargetEva:4354 | leaveTrack:4362 | nearbyTrack:4377 | inspectTrack:4390 | updateEnemies:4403 | updateNpc:4546 | explore:4569 | updateExposure:4580 | updateNeeds:4593 | tick:4636 | updateDoorLure:4703 | breakLeg:4735 | healFracture:4743 | updateSickness:4752 | freeSpot:4777 | unstick:4790 | startSleep:4812 | beginSleep:4824 | sleepStep:4832 | sleepIntruder:4847 | wake:4864 | waitTarget:4886 | autoPauseDue:4893 | waitProblem:4898 | beginWait:4906 | waitStep:4916 | endWait:4929 | fastSleep:4936 | sleep:4941 | moodles:4948 | snapshotPlayer:4972 | snapshotZone:4976 | snapshotRun:4985 | zoneShape:5007 | migrate:5025 | restore:5031

## game/view.js (3829 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | campfireSmoke:769 | prop:789 | roof:1378 | roofArt:1400 | roofCoversPlayer:1451 | clearOfSurvivor:1462 | marker:1473 | survivorPalette:1522 | actorFrame:1535 | drawHeldWeapon:1744 | weaponIcon:1773 | drawZombieSprite:1793 | pickPlainInfected:1862 | recolouredAtlas:1884 | lookTable:1965 | lookRandom:1982 | lookJob:1988 | infectedLook:1995 | lookBase:2024 | paintLook:2050 | infectedSheet:2070 | characterFor:2093 | bossVariant:2114 | bossGuardLeft:2122 | charImage:2129 | restPoseFor:2145 | occluded:2162 | drawPropSprite:2171 | drawRestPose:2182 | charactersReady:2209 | preloadCharacters:2232 | drawCharacter:2242 | microActor:2314 | equipmentPortrait:2387 | deathFall:2403 | actor:2410 | actorBody:2419 | beamReach:2627 | flashlightBeam:2637 | warmBeamSprite:2657 | warmFlashlight:2680 | windowGlow:2706 | weatherEffects:2730 | drawDestination:2766 | chunkSignature:2793 | buildChunk:2801 | groundLayer:2829 | dimAround:2846 | afterlifePixels:2884 | afterlifePortrait:2911 | darkAtlas:2930 | afterlifeSprite:2960 | afterlifeDirection:3023 | afterlifeStride:3035 | afterlifeCover:3049 | renderAfterlife:3063 | afterlifeOverlay:3312 | render:3367 | locate:3721 | mapFit:3741 | mapPoint:3746 | minimapLayer:3754 | minimap:3773

## game/game.js (3359 lines)
applyDisplay:42 | feelHits:61 | keepJournal:73 | applyJournal:78 | read:123 | write:127 | backUp:131 | save:140 | clearStick:161 | resetInput:168 | updateDisplayMode:181 | toggleFullscreen:193 | activate:218 | setNavigation:241 | opening:248 | startPrologue:267 | updatePrologue:287 | prologueText:325 | startLesson:341 | endLesson:354 | updateLesson:370 | startAfterlife:395 | dayCheckpoint:406 | takeDayCheckpoint:410 | restartDay:416 | deathSummary:428 | skipAfterlife:443 | endAfterlife:450 | afterlifeAction:464 | confirmNewRun:471 | start:487 | traitsReady:523 | startStory:533 | startRecommended:552 | showStartDetail:569 | savedAssists:587 | assistsOn:594 | difficultyPanel:599 | applyDifficulty:620 | rememberSetup:649 | worldRulesEditor:655 | applyWorldRules:673 | importSummary:690 | continueLabel:701 | resumeSaved:709 | aiChat:728 | show:738 | close:752 | menu:766 | showNewRunChoices:778 | newRunMenu:790 | focusTitle:797 | titleScreen:802 | wakeSound:822 | uiSound:850 | updateSoundscape:856 | syncSound:902 | objectives:911 | objectiveHtml:926 | skillsHtml:930 | conditions:943 | nearbyObjects:963 | guidedBat:978 | interactionLabel:985 | canTalk:998 | setHtml:1004 | updateHud:1010 | help:1164 | landmarks:1174 | map:1184 | savePinForm:1234 | itemIcon:1253 | weaponCondition:1263 | itemDescription:1269 | matches:1299 | inventoryItems:1309 | nearbyItems:1332 | updateInventoryLists:1353 | bag:1395 | useBelt:1433 | updateBelt:1440 | beltPanel:1462 | gear:1476 | survivorFields:1532 | survivorProfile:1541 | showTraitPoints:1550 | updateSurvivorPreview:1558 | setSetupSurvivor:1566 | editSurvivor:1576 | crafting:1590 | health:1611 | dailySummary:1641 | diary:1654 | dispatchStatus:1685 | fieldLedger:1700 | ledgerEntry:1739 | ledgerReport:1745 | ledgerPanel:1754 | playtestReport:1793 | copyPlaytest:1837 | knownStory:1850 | storyText:1855 | outbreakLog:1859 | storyEntry:1868 | supplyRun:1877 | gardenStatus:1905 | gardenProject:1914 | waterProject:1934 | utilities:1955 | npcPanel:1974 | gardenPanel:1991 | stationPanel:2015 | waitButtons:2066 | objectPanel:2072 | interact:2263 | interactions:2272 | nearbyAction:2289 | strike:2326 | quickUse:2334 | pause:2342 | focusIn:2358 | settingsMenu:2366 | saveFileMenu:2379 | visualAtmosphere:2386 | atmospherePanel:2390 | applyAtmosphere:2413 | runCard:2438 | shareRun:2465 | exportSave:2481 | refreshPanel:2488 | bagChanged:2496 | changeInventory:2506 | bindTap:2906 | updateStick:2979 | shoveOrBrake:3007 | frame:3168
