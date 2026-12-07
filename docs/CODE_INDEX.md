# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (913 lines)
worldRules:264 | traitLoadout:724 | character:809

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

## game/sim.js (5542 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:584 | difficultyOptions:638 | setDifficulty:647 | dangerRating:666 | recordPlaytest:674 | createRecommended:678 | campaignGoals:698 | campaignGoal:726 | campaignTarget:731 | idleIdea:765 | radioNeeds:789 | radioChecklist:799 | startOpening:809 | openingHint:818 | baseDoor:822 | openingWalker:826 | advanceOpening:838 | skipOpening:852 | assistLevel:863 | pageLead:872 | placeWords:887 | giveFirstLead:899 | askHint:911 | campaignTip:936 | pinnedGoal:987 | nearby:1004 | containers:1008 | readCinemaNote:1030 | unreadClueAt:1038 | nearbyClues:1045 | readClue:1050 | isSupplyCache:1056 | nearbySupplyCache:1061 | collectSupplyCache:1067 | sources:1079 | available:1083 | consume:1087 | collect:1101 | collectAll:1134 | drop:1153 | stash:1182 | use:1192 | beltItem:1301 | setBelt:1309 | useBelt:1316 | activeLight:1325 | replaceBattery:1330 | toggleLight:1339 | recipeProblem:1359 | craft:1383 | place:1410 | vehicle:1453 | enterVehicle:1457 | exitVehicle:1479 | refuel:1507 | vehicleRepairProblem:1521 | repairVehicle:1529 | brake:1541 | updateVehicle:1552 | longHaulGoals:1641 | longHaulHint:1654 | updateLongHaul:1678 | destination:1703 | destinationFor:1708 | markDestination:1734 | markStation:1754 | restoreCampaign:1767 | placeCampaignPages:1795 | takeStatue:1815 | rafflePrizes:1860 | releaseFromToilets:1872 | updateCinemaTrap:1883 | updatePineRidge:1903 | updateCinemaBuff:1934 | placeIronworks:1945 | dismantleCage:1970 | readTerminal:1995 | placeGrottoPlate:2004 | readGrottoPlate:2011 | placeFatHill:2024 | bossDamage:2058 | removeGuard:2094 | fathillFear:2103 | fathillFinale:2113 | playViolin:2124 | spotIn:2140 | placeAmigo1:2148 | placeRandomFinds:2167 | placeSetPieces:2197 | placePub:2251 | placeLateRounds:2279 | updateLateRounds:2295 | roomSpots:2302 | placeOptional:2309 | updateOptional:2338 | updateTide:2353 | updateViolinCall:2371 | placeFortress:2403 | throwMolotov:2434 | throwRecord:2453 | updateFire:2469 | pipBurn:2479 | pipFinale:2486 | aiSend:2498 | useAiTerminal:2528 | seeEpilogue:2537 | vicFinale:2543 | readVicDiary:2552 | placeFieldsLedger:2566 | fieldsAlarm:2582 | readFieldsLedger:2590 | finishGrotto:2608 | placeEvaDiary:2618 | updateEva:2629 | readEvaDiary:2647 | readCampaignPage:2656 | campaignProblem:2681 | travelProblem:2690 | arrivalPosition:2702 | travel:2713 | exploredTile:2756 | saveMapPin:2761 | markPin:2783 | removePin:2791 | noise:2800 | hear:2818 | hearZombie:2840 | encounterSlots:2855 | newInfected:2861 | freeEncounterSpot:2867 | wakeNest:2873 | touchFungus:2892 | noticeCrib:2896 | inspectCrib:2906 | warnHorde:2912 | resumeEncounterWarning:2920 | waveSpots:2924 | updateHordes:2934 | waitWithWatch:2991 | armWatch:3014 | updateAtmosphere:3024 | listenAtDoor:3085 | sceneProblem:3105 | revealLedgerCache:3110 | resolveScene:3116 | dispatchProblem:3142 | sendDispatch:3151 | readDispatchReport:3158 | settleDispatch:3166 | openingOccupied:3198 | climbThrough:3213 | breachProblem:3231 | breach:3241 | door:3280 | barricade:3311 | unboard:3327 | removeBarrier:3338 | minutesToRain:3350 | watchReading:3366 | sight:3386 | canSee:3393 | drainLight:3402 | useTap:3411 | useGenerator:3432 | updateUtilities:3453 | fireBatch:3486 | startFireBatch:3493 | collectFireBatch:3509 | mushroomProblem:3552 | harvestMushroom:3559 | updateFungalAlert:3574 | readFieldNote:3590 | wildProblem:3610 | useWild:3632 | sow:3667 | waterGarden:3677 | gardenYield:3685 | harvestGarden:3691 | growGarden:3709 | updateOutdoor:3721 | catchUpArea:3732 | evaAtShelter:3769 | toggleGardenHelp:3774 | tendShelterGarden:3783 | restOnSeat:3805 | dismantleFurniture:3816 | contextual:3826 | inspectLandmark:3886 | recruit:3893 | threats:3903 | damageFactor:3907 | aimChance:3914 | inAttackRange:3919 | closestInReach:3923 | attackTarget:3934 | touchAttackTarget:3940 | weaponProblem:3957 | endPursuit:3963 | endWindup:3969 | faceTowards:3974 | carriedSupply:3980 | defeat:3992 | burstGas:4011 | updateGas:4018 | screamerTurn:4031 | attack:4046 | shove:4116 | updateGrab:4165 | pinnedBite:4179 | knockBack:4194 | splat:4204 | hitFeel:4210 | tryGrab:4218 | releaseGrab:4230 | bite:4241 | hurt:4257 | move:4305 | follow:4342 | walkTo:4368 | target:4380 | approach:4387 | updatePlayer:4403 | canTargetEva:4493 | leaveTrack:4501 | nearbyTrack:4516 | inspectTrack:4529 | updateEnemies:4542 | updateNpc:4694 | explore:4717 | updateExposure:4728 | updateNeeds:4741 | tick:4786 | updateDoorLure:4854 | breakLeg:4886 | healFracture:4894 | updateSickness:4903 | freeSpot:4928 | unstick:4941 | startSleep:4963 | beginSleep:4975 | sleepStep:4983 | sleepIntruder:4998 | wake:5015 | waitTarget:5037 | autoPauseDue:5044 | waitProblem:5049 | beginWait:5057 | waitStep:5067 | endWait:5080 | fastSleep:5087 | sleep:5092 | moodles:5099 | snapshotPlayer:5123 | snapshotZone:5127 | snapshotRun:5136 | zoneShape:5158 | migrate:5176 | restore:5182

## game/view.js (4152 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | pubRifle:963 | dressing:998 | drawPiece:1046 | campfireSmoke:1065 | prop:1085 | roof:1677 | roofArt:1699 | roofCoversPlayer:1750 | clearOfSurvivor:1761 | marker:1772 | survivorPalette:1821 | actorFrame:1834 | drawHeldWeapon:2045 | weaponIcon:2075 | drawZombieSprite:2095 | pickPlainInfected:2164 | recolouredAtlas:2186 | lookTable:2267 | lookRandom:2284 | lookJob:2290 | infectedLook:2297 | lookBase:2326 | paintLook:2352 | infectedSheet:2372 | characterFor:2395 | bossVariant:2416 | bossGuardLeft:2424 | charImage:2431 | restPoseFor:2447 | occluded:2464 | drawPropSprite:2473 | drawRestPose:2484 | charactersReady:2511 | preloadCharacters:2534 | drawCharacter:2544 | microActor:2616 | headwear:2696 | equipmentPortrait:2708 | deathFall:2724 | actor:2731 | actorBody:2740 | beamReach:2948 | flashlightBeam:2958 | warmBeamSprite:2978 | warmFlashlight:3001 | windowGlow:3027 | weatherEffects:3051 | drawDestination:3087 | chunkSignature:3114 | buildChunk:3122 | groundLayer:3150 | dimAround:3167 | afterlifePixels:3205 | afterlifePortrait:3232 | darkAtlas:3251 | afterlifeSprite:3281 | afterlifeDirection:3344 | afterlifeStride:3356 | afterlifeCover:3370 | renderAfterlife:3384 | afterlifeOverlay:3633 | render:3688 | locate:4044 | mapFit:4064 | mapPoint:4069 | minimapLayer:4077 | minimap:4096

## game/game.js (3433 lines)
applyDisplay:43 | feelHits:65 | keepJournal:77 | applyJournal:82 | read:127 | write:131 | backUp:135 | save:144 | clearStick:165 | resetInput:172 | updateDisplayMode:185 | toggleFullscreen:197 | activate:222 | setNavigation:245 | opening:252 | startPrologue:271 | updatePrologue:291 | prologueText:329 | startLesson:345 | endLesson:358 | updateLesson:374 | startAfterlife:399 | dayCheckpoint:410 | takeDayCheckpoint:414 | restartDay:420 | deathSummary:432 | skipAfterlife:447 | endAfterlife:454 | afterlifeAction:468 | confirmNewRun:476 | start:492 | traitsReady:529 | startStory:539 | startRecommended:558 | showStartDetail:576 | levelIcon:604 | chooseLevel:622 | pickLevel:635 | savedAssists:644 | assistsOn:651 | difficultyPanel:656 | applyDifficulty:677 | rememberSetup:706 | worldRulesEditor:712 | applyWorldRules:730 | importSummary:747 | continueLabel:758 | resumeSaved:766 | aiChat:785 | show:795 | close:809 | menu:823 | showNewRunChoices:835 | newRunMenu:847 | focusTitle:854 | titleScreen:859 | wakeSound:879 | uiSound:907 | updateSoundscape:913 | syncSound:959 | objectives:968 | objectiveHtml:983 | skillsHtml:987 | conditions:1000 | nearbyObjects:1020 | guidedBat:1035 | interactionLabel:1042 | canTalk:1055 | setHtml:1061 | hudGoal:1068 | updateHud:1075 | help:1230 | landmarks:1240 | map:1250 | savePinForm:1300 | itemIcon:1319 | weaponCondition:1329 | itemDescription:1335 | matches:1365 | inventoryItems:1375 | nearbyItems:1398 | updateInventoryLists:1419 | bag:1461 | useBelt:1499 | updateBelt:1506 | beltPanel:1528 | gear:1542 | survivorFields:1598 | survivorProfile:1607 | showTraitPoints:1616 | updateSurvivorPreview:1624 | setSetupSurvivor:1632 | editSurvivor:1642 | crafting:1656 | health:1677 | dailySummary:1707 | diary:1720 | dispatchStatus:1751 | fieldLedger:1766 | ledgerEntry:1805 | ledgerReport:1811 | ledgerPanel:1820 | playtestReport:1859 | copyPlaytest:1903 | knownStory:1916 | storyText:1921 | outbreakLog:1925 | storyEntry:1934 | supplyRun:1943 | gardenStatus:1971 | gardenProject:1980 | waterProject:2000 | utilities:2021 | npcPanel:2040 | gardenPanel:2057 | stationPanel:2081 | waitButtons:2132 | objectPanel:2138 | interact:2335 | interactions:2344 | nearbyAction:2361 | strike:2398 | quickUse:2406 | pause:2414 | focusIn:2430 | settingsMenu:2438 | saveFileMenu:2451 | visualAtmosphere:2458 | atmospherePanel:2462 | applyAtmosphere:2485 | runCard:2510 | shareRun:2537 | exportSave:2553 | refreshPanel:2560 | bagChanged:2568 | changeInventory:2578 | bindTap:2980 | updateStick:3053 | shoveOrBrake:3081 | frame:3242
