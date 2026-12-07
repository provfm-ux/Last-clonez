# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (902 lines)
worldRules:259 | traitLoadout:713 | character:798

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

## game/sim.js (5545 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:582 | difficultyOptions:636 | setDifficulty:645 | dangerRating:664 | recordPlaytest:672 | createRecommended:676 | campaignGoals:696 | campaignGoal:724 | campaignTarget:729 | idleIdea:763 | radioNeeds:787 | radioChecklist:797 | startOpening:807 | openingHint:816 | baseDoor:820 | openingWalker:824 | advanceOpening:836 | skipOpening:850 | assistLevel:861 | pageLead:870 | placeWords:885 | giveFirstLead:897 | askHint:909 | campaignTip:934 | pinnedGoal:985 | nearby:1002 | containers:1006 | readCinemaNote:1028 | unreadClueAt:1036 | nearbyClues:1043 | readClue:1048 | isSupplyCache:1054 | nearbySupplyCache:1059 | collectSupplyCache:1065 | sources:1077 | available:1081 | consume:1085 | collect:1099 | collectAll:1132 | drop:1151 | stash:1180 | use:1190 | beltItem:1298 | setBelt:1306 | useBelt:1313 | activeLight:1322 | replaceBattery:1327 | toggleLight:1336 | recipeProblem:1356 | craft:1380 | place:1407 | vehicle:1450 | enterVehicle:1454 | exitVehicle:1476 | refuel:1504 | vehicleRepairProblem:1518 | repairVehicle:1526 | brake:1538 | updateVehicle:1549 | longHaulGoals:1638 | longHaulHint:1651 | updateLongHaul:1675 | destination:1700 | destinationFor:1705 | markDestination:1731 | markStation:1751 | restoreCampaign:1764 | placeCampaignPages:1792 | takeStatue:1812 | rafflePrizes:1857 | releaseFromToilets:1869 | updateCinemaTrap:1880 | updatePineRidge:1900 | updateCinemaBuff:1931 | placeIronworks:1942 | dismantleCage:1967 | readTerminal:1992 | placeGrottoPlate:2001 | readGrottoPlate:2008 | placeFatHill:2021 | bossDamage:2055 | removeGuard:2091 | fathillFear:2100 | fathillFinale:2110 | playViolin:2121 | spotIn:2137 | placeAmigo1:2145 | placeRandomFinds:2164 | placeSetPieces:2194 | roomSpots:2248 | placeOptional:2255 | updateOptional:2284 | updateTide:2299 | updateViolinCall:2317 | placeFortress:2349 | throwMolotov:2380 | updateFire:2399 | pipBurn:2409 | pipFinale:2416 | aiSend:2428 | useAiTerminal:2458 | seeEpilogue:2467 | vicFinale:2473 | readVicDiary:2482 | placeFieldsLedger:2496 | fieldsAlarm:2512 | readFieldsLedger:2520 | finishGrotto:2538 | placeEvaDiary:2548 | updateEva:2559 | readEvaDiary:2577 | readCampaignPage:2586 | campaignProblem:2611 | travelProblem:2620 | arrivalPosition:2632 | canPursue:2644 | locksOn:2650 | pursuers:2659 | updateIncoming:2672 | travel:2697 | exploredTile:2746 | saveMapPin:2751 | markPin:2773 | removePin:2781 | noise:2790 | hear:2808 | hearZombie:2830 | encounterSlots:2845 | newInfected:2851 | freeEncounterSpot:2857 | wakeNest:2863 | touchFungus:2882 | noticeCrib:2886 | inspectCrib:2896 | warnHorde:2902 | resumeEncounterWarning:2910 | waveSpots:2914 | updateHordes:2924 | waitWithWatch:2981 | armWatch:3004 | updateAtmosphere:3014 | listenAtDoor:3075 | sceneProblem:3095 | revealLedgerCache:3100 | resolveScene:3106 | dispatchProblem:3132 | sendDispatch:3141 | readDispatchReport:3148 | settleDispatch:3156 | openingOccupied:3188 | climbThrough:3203 | breachProblem:3221 | breach:3231 | door:3270 | barricade:3301 | unboard:3317 | removeBarrier:3328 | minutesToRain:3340 | watchReading:3356 | sight:3376 | canSee:3383 | drainLight:3392 | useTap:3401 | useGenerator:3422 | updateUtilities:3443 | fireBatch:3476 | startFireBatch:3483 | collectFireBatch:3499 | mushroomProblem:3542 | harvestMushroom:3549 | updateFungalAlert:3564 | readFieldNote:3580 | wildProblem:3600 | useWild:3622 | sow:3657 | waterGarden:3667 | gardenYield:3675 | harvestGarden:3681 | growGarden:3699 | updateOutdoor:3711 | catchUpArea:3722 | evaAtShelter:3759 | toggleGardenHelp:3764 | tendShelterGarden:3773 | restOnSeat:3795 | dismantleFurniture:3806 | contextual:3816 | inspectLandmark:3876 | recruit:3883 | threats:3893 | damageFactor:3897 | aimChance:3904 | inAttackRange:3909 | closestInReach:3913 | attackTarget:3924 | touchAttackTarget:3930 | weaponProblem:3945 | endPursuit:3951 | endWindup:3957 | faceTowards:3962 | carriedSupply:3968 | defeat:3980 | burstGas:3999 | updateGas:4006 | screamerTurn:4019 | attack:4034 | shove:4104 | updateGrab:4153 | pinnedBite:4167 | knockBack:4182 | splat:4192 | hitFeel:4198 | tryGrab:4206 | releaseGrab:4218 | bite:4229 | hurt:4245 | move:4293 | follow:4330 | walkTo:4356 | target:4368 | approach:4375 | updatePlayer:4391 | canTargetEva:4481 | leaveTrack:4489 | nearbyTrack:4504 | inspectTrack:4517 | updateEnemies:4530 | updateNpc:4691 | explore:4714 | updateExposure:4725 | updateNeeds:4738 | tick:4783 | updateDoorLure:4851 | breakLeg:4883 | healFracture:4891 | updateSickness:4900 | freeSpot:4925 | unstick:4938 | startSleep:4960 | beginSleep:4972 | sleepStep:4980 | sleepIntruder:4995 | wake:5012 | waitTarget:5034 | autoPauseDue:5041 | waitProblem:5046 | beginWait:5054 | waitStep:5064 | endWait:5077 | fastSleep:5084 | sleep:5089 | moodles:5096 | snapshotPlayer:5120 | snapshotZone:5124 | snapshotRun:5134 | zoneShape:5156 | migrate:5174 | restore:5180

## game/view.js (3959 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | drawPiece:858 | campfireSmoke:877 | prop:897 | roof:1488 | roofArt:1510 | roofCoversPlayer:1561 | clearOfSurvivor:1572 | marker:1583 | survivorPalette:1632 | actorFrame:1645 | drawHeldWeapon:1854 | weaponIcon:1883 | drawZombieSprite:1903 | pickPlainInfected:1972 | recolouredAtlas:1994 | lookTable:2075 | lookRandom:2092 | lookJob:2098 | infectedLook:2105 | lookBase:2134 | paintLook:2160 | infectedSheet:2180 | characterFor:2203 | bossVariant:2224 | bossGuardLeft:2232 | charImage:2239 | restPoseFor:2255 | occluded:2272 | drawPropSprite:2281 | drawRestPose:2292 | charactersReady:2319 | preloadCharacters:2342 | drawCharacter:2352 | microActor:2424 | headwear:2504 | equipmentPortrait:2516 | deathFall:2532 | actor:2539 | actorBody:2548 | beamReach:2756 | flashlightBeam:2766 | warmBeamSprite:2786 | warmFlashlight:2809 | windowGlow:2835 | weatherEffects:2859 | drawDestination:2895 | chunkSignature:2922 | buildChunk:2930 | groundLayer:2958 | dimAround:2975 | afterlifePixels:3013 | afterlifePortrait:3040 | darkAtlas:3059 | afterlifeSprite:3089 | afterlifeDirection:3152 | afterlifeStride:3164 | afterlifeCover:3178 | renderAfterlife:3192 | afterlifeOverlay:3441 | render:3496 | locate:3851 | mapFit:3871 | mapPoint:3876 | minimapLayer:3884 | minimap:3903

## game/game.js (3436 lines)
applyDisplay:43 | feelHits:65 | keepJournal:77 | applyJournal:82 | read:127 | write:131 | backUp:135 | save:144 | clearStick:165 | resetInput:172 | updateDisplayMode:185 | toggleFullscreen:197 | activate:222 | setNavigation:245 | opening:252 | startPrologue:271 | updatePrologue:291 | prologueText:329 | startLesson:345 | endLesson:358 | updateLesson:374 | startAfterlife:399 | dayCheckpoint:410 | takeDayCheckpoint:414 | restartDay:420 | deathSummary:432 | skipAfterlife:447 | endAfterlife:454 | afterlifeAction:468 | confirmNewRun:476 | start:492 | traitsReady:529 | startStory:539 | startRecommended:558 | showStartDetail:576 | levelIcon:604 | chooseLevel:622 | pickLevel:635 | savedAssists:644 | assistsOn:651 | difficultyPanel:656 | applyDifficulty:677 | rememberSetup:706 | worldRulesEditor:712 | applyWorldRules:730 | importSummary:747 | continueLabel:758 | resumeSaved:766 | aiChat:785 | show:795 | close:809 | menu:823 | showNewRunChoices:835 | newRunMenu:847 | focusTitle:854 | titleScreen:859 | wakeSound:879 | uiSound:907 | updateSoundscape:913 | syncSound:959 | objectives:968 | objectiveHtml:983 | skillsHtml:987 | conditions:1000 | nearbyObjects:1020 | guidedBat:1035 | interactionLabel:1042 | canTalk:1055 | setHtml:1061 | hudGoal:1068 | updateHud:1076 | help:1233 | landmarks:1243 | map:1253 | savePinForm:1303 | itemIcon:1322 | weaponCondition:1332 | itemDescription:1338 | matches:1368 | inventoryItems:1378 | nearbyItems:1401 | updateInventoryLists:1422 | bag:1464 | useBelt:1502 | updateBelt:1509 | beltPanel:1531 | gear:1545 | survivorFields:1601 | survivorProfile:1610 | showTraitPoints:1619 | updateSurvivorPreview:1627 | setSetupSurvivor:1635 | editSurvivor:1645 | crafting:1659 | health:1680 | dailySummary:1710 | diary:1723 | dispatchStatus:1754 | fieldLedger:1769 | ledgerEntry:1808 | ledgerReport:1814 | ledgerPanel:1823 | playtestReport:1862 | copyPlaytest:1906 | knownStory:1919 | storyText:1924 | outbreakLog:1928 | storyEntry:1937 | supplyRun:1946 | gardenStatus:1974 | gardenProject:1983 | waterProject:2003 | utilities:2024 | npcPanel:2043 | gardenPanel:2060 | stationPanel:2084 | waitButtons:2135 | objectPanel:2141 | interact:2338 | interactions:2347 | nearbyAction:2364 | strike:2401 | quickUse:2409 | pause:2417 | focusIn:2433 | settingsMenu:2441 | saveFileMenu:2454 | visualAtmosphere:2461 | atmospherePanel:2465 | applyAtmosphere:2488 | runCard:2513 | shareRun:2540 | exportSave:2556 | refreshPanel:2563 | bagChanged:2571 | changeInventory:2581 | bindTap:2983 | updateStick:3056 | shoveOrBrake:3084 | frame:3245
