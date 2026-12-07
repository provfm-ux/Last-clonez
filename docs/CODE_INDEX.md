# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (901 lines)
worldRules:257 | traitLoadout:712 | character:797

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

## game/sim.js (5517 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:584 | difficultyOptions:636 | setDifficulty:645 | dangerRating:664 | recordPlaytest:672 | createRecommended:676 | campaignGoals:696 | campaignGoal:724 | campaignTarget:729 | idleIdea:763 | radioNeeds:787 | radioChecklist:797 | startOpening:807 | openingHint:816 | baseDoor:820 | openingWalker:824 | advanceOpening:836 | skipOpening:850 | assistLevel:861 | pageLead:870 | placeWords:885 | giveFirstLead:897 | askHint:909 | campaignTip:934 | pinnedGoal:985 | nearby:1002 | containers:1006 | readCinemaNote:1028 | unreadClueAt:1036 | nearbyClues:1043 | readClue:1048 | isSupplyCache:1054 | nearbySupplyCache:1059 | collectSupplyCache:1065 | sources:1077 | available:1081 | consume:1085 | collect:1099 | collectAll:1132 | drop:1151 | stash:1180 | use:1190 | beltItem:1298 | setBelt:1306 | useBelt:1313 | activeLight:1322 | replaceBattery:1327 | toggleLight:1336 | recipeProblem:1356 | craft:1380 | place:1407 | vehicle:1450 | enterVehicle:1454 | exitVehicle:1476 | refuel:1504 | vehicleRepairProblem:1518 | repairVehicle:1526 | brake:1538 | updateVehicle:1549 | longHaulGoals:1638 | longHaulHint:1651 | updateLongHaul:1675 | destination:1700 | destinationFor:1705 | markDestination:1731 | markStation:1751 | restoreCampaign:1764 | placeCampaignPages:1792 | takeStatue:1812 | rafflePrizes:1857 | releaseFromToilets:1869 | updateCinemaTrap:1880 | updatePineRidge:1900 | updateCinemaBuff:1931 | placeIronworks:1942 | dismantleCage:1967 | readTerminal:1992 | placeGrottoPlate:2001 | readGrottoPlate:2008 | placeFatHill:2021 | bossDamage:2055 | removeGuard:2091 | fathillFear:2100 | fathillFinale:2110 | playViolin:2121 | spotIn:2137 | placeAmigo1:2145 | placeRandomFinds:2164 | placeSetPieces:2194 | placePub:2248 | placeLateRounds:2272 | updateLateRounds:2288 | roomSpots:2295 | placeOptional:2302 | updateOptional:2331 | updateTide:2346 | updateViolinCall:2364 | placeFortress:2396 | throwMolotov:2427 | updateFire:2446 | pipBurn:2456 | pipFinale:2463 | aiSend:2475 | useAiTerminal:2505 | seeEpilogue:2514 | vicFinale:2520 | readVicDiary:2529 | placeFieldsLedger:2543 | fieldsAlarm:2559 | readFieldsLedger:2567 | finishGrotto:2585 | placeEvaDiary:2595 | updateEva:2606 | readEvaDiary:2624 | readCampaignPage:2633 | campaignProblem:2658 | travelProblem:2667 | arrivalPosition:2679 | travel:2690 | exploredTile:2733 | saveMapPin:2738 | markPin:2760 | removePin:2768 | noise:2777 | hear:2795 | hearZombie:2817 | encounterSlots:2832 | newInfected:2838 | freeEncounterSpot:2844 | wakeNest:2850 | touchFungus:2869 | noticeCrib:2873 | inspectCrib:2883 | warnHorde:2889 | resumeEncounterWarning:2897 | waveSpots:2901 | updateHordes:2911 | waitWithWatch:2968 | armWatch:2991 | updateAtmosphere:3001 | listenAtDoor:3062 | sceneProblem:3082 | revealLedgerCache:3087 | resolveScene:3093 | dispatchProblem:3119 | sendDispatch:3128 | readDispatchReport:3135 | settleDispatch:3143 | openingOccupied:3175 | climbThrough:3190 | breachProblem:3208 | breach:3218 | door:3257 | barricade:3288 | unboard:3304 | removeBarrier:3315 | minutesToRain:3327 | watchReading:3343 | sight:3363 | canSee:3370 | drainLight:3379 | useTap:3388 | useGenerator:3409 | updateUtilities:3430 | fireBatch:3463 | startFireBatch:3470 | collectFireBatch:3486 | mushroomProblem:3529 | harvestMushroom:3536 | updateFungalAlert:3551 | readFieldNote:3567 | wildProblem:3587 | useWild:3609 | sow:3644 | waterGarden:3654 | gardenYield:3662 | harvestGarden:3668 | growGarden:3686 | updateOutdoor:3698 | catchUpArea:3709 | evaAtShelter:3746 | toggleGardenHelp:3751 | tendShelterGarden:3760 | restOnSeat:3782 | dismantleFurniture:3793 | contextual:3803 | inspectLandmark:3863 | recruit:3870 | threats:3880 | damageFactor:3884 | aimChance:3891 | inAttackRange:3896 | closestInReach:3900 | attackTarget:3911 | touchAttackTarget:3917 | weaponProblem:3934 | endPursuit:3940 | endWindup:3946 | faceTowards:3951 | carriedSupply:3957 | defeat:3969 | burstGas:3988 | updateGas:3995 | screamerTurn:4008 | attack:4023 | shove:4093 | updateGrab:4142 | pinnedBite:4156 | knockBack:4171 | splat:4181 | hitFeel:4187 | tryGrab:4195 | releaseGrab:4207 | bite:4218 | hurt:4234 | move:4282 | follow:4319 | walkTo:4345 | target:4357 | approach:4364 | updatePlayer:4380 | canTargetEva:4470 | leaveTrack:4478 | nearbyTrack:4493 | inspectTrack:4506 | updateEnemies:4519 | updateNpc:4671 | explore:4694 | updateExposure:4705 | updateNeeds:4718 | tick:4761 | updateDoorLure:4829 | breakLeg:4861 | healFracture:4869 | updateSickness:4878 | freeSpot:4903 | unstick:4916 | startSleep:4938 | beginSleep:4950 | sleepStep:4958 | sleepIntruder:4973 | wake:4990 | waitTarget:5012 | autoPauseDue:5019 | waitProblem:5024 | beginWait:5032 | waitStep:5042 | endWait:5055 | fastSleep:5062 | sleep:5067 | moodles:5074 | snapshotPlayer:5098 | snapshotZone:5102 | snapshotRun:5111 | zoneShape:5133 | migrate:5151 | restore:5157

## game/view.js (4152 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | pubRifle:963 | dressing:998 | drawPiece:1046 | campfireSmoke:1065 | prop:1085 | roof:1677 | roofArt:1699 | roofCoversPlayer:1750 | clearOfSurvivor:1761 | marker:1772 | survivorPalette:1821 | actorFrame:1834 | drawHeldWeapon:2045 | weaponIcon:2075 | drawZombieSprite:2095 | pickPlainInfected:2164 | recolouredAtlas:2186 | lookTable:2267 | lookRandom:2284 | lookJob:2290 | infectedLook:2297 | lookBase:2326 | paintLook:2352 | infectedSheet:2372 | characterFor:2395 | bossVariant:2416 | bossGuardLeft:2424 | charImage:2431 | restPoseFor:2447 | occluded:2464 | drawPropSprite:2473 | drawRestPose:2484 | charactersReady:2511 | preloadCharacters:2534 | drawCharacter:2544 | microActor:2616 | headwear:2696 | equipmentPortrait:2708 | deathFall:2724 | actor:2731 | actorBody:2740 | beamReach:2948 | flashlightBeam:2958 | warmBeamSprite:2978 | warmFlashlight:3001 | windowGlow:3027 | weatherEffects:3051 | drawDestination:3087 | chunkSignature:3114 | buildChunk:3122 | groundLayer:3150 | dimAround:3167 | afterlifePixels:3205 | afterlifePortrait:3232 | darkAtlas:3251 | afterlifeSprite:3281 | afterlifeDirection:3344 | afterlifeStride:3356 | afterlifeCover:3370 | renderAfterlife:3384 | afterlifeOverlay:3633 | render:3688 | locate:4044 | mapFit:4064 | mapPoint:4069 | minimapLayer:4077 | minimap:4096

## game/game.js (3433 lines)
applyDisplay:43 | feelHits:65 | keepJournal:77 | applyJournal:82 | read:127 | write:131 | backUp:135 | save:144 | clearStick:165 | resetInput:172 | updateDisplayMode:185 | toggleFullscreen:197 | activate:222 | setNavigation:245 | opening:252 | startPrologue:271 | updatePrologue:291 | prologueText:329 | startLesson:345 | endLesson:358 | updateLesson:374 | startAfterlife:399 | dayCheckpoint:410 | takeDayCheckpoint:414 | restartDay:420 | deathSummary:432 | skipAfterlife:447 | endAfterlife:454 | afterlifeAction:468 | confirmNewRun:476 | start:492 | traitsReady:529 | startStory:539 | startRecommended:558 | showStartDetail:576 | levelIcon:604 | chooseLevel:622 | pickLevel:635 | savedAssists:644 | assistsOn:651 | difficultyPanel:656 | applyDifficulty:677 | rememberSetup:706 | worldRulesEditor:712 | applyWorldRules:730 | importSummary:747 | continueLabel:758 | resumeSaved:766 | aiChat:785 | show:795 | close:809 | menu:823 | showNewRunChoices:835 | newRunMenu:847 | focusTitle:854 | titleScreen:859 | wakeSound:879 | uiSound:907 | updateSoundscape:913 | syncSound:959 | objectives:968 | objectiveHtml:983 | skillsHtml:987 | conditions:1000 | nearbyObjects:1020 | guidedBat:1035 | interactionLabel:1042 | canTalk:1055 | setHtml:1061 | hudGoal:1068 | updateHud:1075 | help:1230 | landmarks:1240 | map:1250 | savePinForm:1300 | itemIcon:1319 | weaponCondition:1329 | itemDescription:1335 | matches:1365 | inventoryItems:1375 | nearbyItems:1398 | updateInventoryLists:1419 | bag:1461 | useBelt:1499 | updateBelt:1506 | beltPanel:1528 | gear:1542 | survivorFields:1598 | survivorProfile:1607 | showTraitPoints:1616 | updateSurvivorPreview:1624 | setSetupSurvivor:1632 | editSurvivor:1642 | crafting:1656 | health:1677 | dailySummary:1707 | diary:1720 | dispatchStatus:1751 | fieldLedger:1766 | ledgerEntry:1805 | ledgerReport:1811 | ledgerPanel:1820 | playtestReport:1859 | copyPlaytest:1903 | knownStory:1916 | storyText:1921 | outbreakLog:1925 | storyEntry:1934 | supplyRun:1943 | gardenStatus:1971 | gardenProject:1980 | waterProject:2000 | utilities:2021 | npcPanel:2040 | gardenPanel:2057 | stationPanel:2081 | waitButtons:2132 | objectPanel:2138 | interact:2335 | interactions:2344 | nearbyAction:2361 | strike:2398 | quickUse:2406 | pause:2414 | focusIn:2430 | settingsMenu:2438 | saveFileMenu:2451 | visualAtmosphere:2458 | atmospherePanel:2462 | applyAtmosphere:2485 | runCard:2510 | shareRun:2537 | exportSave:2553 | refreshPanel:2560 | bagChanged:2568 | changeInventory:2578 | bindTap:2980 | updateStick:3053 | shoveOrBrake:3081 | frame:3242
