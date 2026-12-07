# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (889 lines)
worldRules:254 | traitLoadout:700 | character:785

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

## game/sim.js (5465 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:582 | difficultyOptions:634 | setDifficulty:643 | dangerRating:662 | recordPlaytest:670 | createRecommended:674 | campaignGoals:694 | campaignGoal:722 | campaignTarget:727 | idleIdea:761 | radioNeeds:785 | radioChecklist:795 | startOpening:805 | openingHint:814 | baseDoor:818 | openingWalker:822 | advanceOpening:834 | skipOpening:848 | assistLevel:859 | pageLead:868 | placeWords:883 | giveFirstLead:895 | askHint:907 | campaignTip:932 | pinnedGoal:983 | nearby:1000 | containers:1004 | readCinemaNote:1026 | unreadClueAt:1034 | nearbyClues:1041 | readClue:1046 | isSupplyCache:1052 | nearbySupplyCache:1057 | collectSupplyCache:1063 | sources:1075 | available:1079 | consume:1083 | collect:1097 | collectAll:1130 | drop:1149 | stash:1178 | use:1188 | beltItem:1296 | setBelt:1304 | useBelt:1311 | activeLight:1320 | replaceBattery:1325 | toggleLight:1334 | recipeProblem:1354 | craft:1378 | place:1405 | vehicle:1448 | enterVehicle:1452 | exitVehicle:1474 | refuel:1502 | vehicleRepairProblem:1516 | repairVehicle:1524 | brake:1536 | updateVehicle:1547 | longHaulGoals:1636 | longHaulHint:1649 | updateLongHaul:1673 | destination:1698 | destinationFor:1703 | markDestination:1729 | markStation:1749 | restoreCampaign:1762 | placeCampaignPages:1790 | takeStatue:1810 | rafflePrizes:1855 | releaseFromToilets:1867 | updateCinemaTrap:1878 | updatePineRidge:1898 | updateCinemaBuff:1929 | placeIronworks:1940 | dismantleCage:1965 | readTerminal:1990 | placeGrottoPlate:1999 | readGrottoPlate:2006 | placeFatHill:2019 | bossDamage:2053 | removeGuard:2089 | fathillFear:2098 | fathillFinale:2108 | playViolin:2119 | spotIn:2135 | placeAmigo1:2143 | placeRandomFinds:2162 | placeSetPieces:2192 | roomSpots:2246 | placeOptional:2253 | updateOptional:2282 | updateTide:2297 | updateViolinCall:2315 | placeFortress:2347 | throwMolotov:2378 | updateFire:2397 | pipBurn:2407 | pipFinale:2414 | aiSend:2426 | useAiTerminal:2456 | seeEpilogue:2465 | vicFinale:2471 | readVicDiary:2480 | placeFieldsLedger:2494 | fieldsAlarm:2510 | readFieldsLedger:2518 | finishGrotto:2536 | placeEvaDiary:2546 | updateEva:2557 | readEvaDiary:2575 | readCampaignPage:2584 | campaignProblem:2609 | travelProblem:2618 | arrivalPosition:2630 | travel:2641 | exploredTile:2684 | saveMapPin:2689 | markPin:2711 | removePin:2719 | noise:2728 | hear:2746 | hearZombie:2768 | encounterSlots:2783 | newInfected:2789 | freeEncounterSpot:2795 | wakeNest:2801 | touchFungus:2820 | noticeCrib:2824 | inspectCrib:2834 | warnHorde:2840 | resumeEncounterWarning:2848 | waveSpots:2852 | updateHordes:2862 | waitWithWatch:2919 | armWatch:2942 | updateAtmosphere:2952 | listenAtDoor:3013 | sceneProblem:3033 | revealLedgerCache:3038 | resolveScene:3044 | dispatchProblem:3070 | sendDispatch:3079 | readDispatchReport:3086 | settleDispatch:3094 | openingOccupied:3126 | climbThrough:3141 | breachProblem:3159 | breach:3169 | door:3208 | barricade:3239 | unboard:3255 | removeBarrier:3266 | minutesToRain:3278 | watchReading:3294 | sight:3314 | canSee:3321 | drainLight:3330 | useTap:3339 | useGenerator:3360 | updateUtilities:3381 | fireBatch:3414 | startFireBatch:3421 | collectFireBatch:3437 | mushroomProblem:3480 | harvestMushroom:3487 | updateFungalAlert:3502 | readFieldNote:3518 | wildProblem:3538 | useWild:3560 | sow:3595 | waterGarden:3605 | gardenYield:3613 | harvestGarden:3619 | growGarden:3637 | updateOutdoor:3649 | catchUpArea:3660 | evaAtShelter:3697 | toggleGardenHelp:3702 | tendShelterGarden:3711 | restOnSeat:3733 | dismantleFurniture:3744 | contextual:3754 | inspectLandmark:3814 | recruit:3821 | threats:3831 | damageFactor:3835 | aimChance:3842 | inAttackRange:3847 | closestInReach:3851 | attackTarget:3862 | touchAttackTarget:3868 | weaponProblem:3883 | endPursuit:3889 | endWindup:3895 | faceTowards:3900 | carriedSupply:3906 | defeat:3918 | burstGas:3937 | updateGas:3944 | screamerTurn:3957 | attack:3972 | shove:4042 | updateGrab:4091 | pinnedBite:4105 | knockBack:4120 | splat:4130 | hitFeel:4136 | tryGrab:4144 | releaseGrab:4156 | bite:4167 | hurt:4183 | move:4231 | follow:4268 | walkTo:4294 | target:4306 | approach:4313 | updatePlayer:4329 | canTargetEva:4419 | leaveTrack:4427 | nearbyTrack:4442 | inspectTrack:4455 | updateEnemies:4468 | updateNpc:4620 | explore:4643 | updateExposure:4654 | updateNeeds:4667 | tick:4710 | updateDoorLure:4777 | breakLeg:4809 | healFracture:4817 | updateSickness:4826 | freeSpot:4851 | unstick:4864 | startSleep:4886 | beginSleep:4898 | sleepStep:4906 | sleepIntruder:4921 | wake:4938 | waitTarget:4960 | autoPauseDue:4967 | waitProblem:4972 | beginWait:4980 | waitStep:4990 | endWait:5003 | fastSleep:5010 | sleep:5015 | moodles:5022 | snapshotPlayer:5046 | snapshotZone:5050 | snapshotRun:5059 | zoneShape:5081 | migrate:5099 | restore:5105

## game/view.js (3959 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | drawPiece:858 | campfireSmoke:877 | prop:897 | roof:1488 | roofArt:1510 | roofCoversPlayer:1561 | clearOfSurvivor:1572 | marker:1583 | survivorPalette:1632 | actorFrame:1645 | drawHeldWeapon:1854 | weaponIcon:1883 | drawZombieSprite:1903 | pickPlainInfected:1972 | recolouredAtlas:1994 | lookTable:2075 | lookRandom:2092 | lookJob:2098 | infectedLook:2105 | lookBase:2134 | paintLook:2160 | infectedSheet:2180 | characterFor:2203 | bossVariant:2224 | bossGuardLeft:2232 | charImage:2239 | restPoseFor:2255 | occluded:2272 | drawPropSprite:2281 | drawRestPose:2292 | charactersReady:2319 | preloadCharacters:2342 | drawCharacter:2352 | microActor:2424 | headwear:2504 | equipmentPortrait:2516 | deathFall:2532 | actor:2539 | actorBody:2548 | beamReach:2756 | flashlightBeam:2766 | warmBeamSprite:2786 | warmFlashlight:2809 | windowGlow:2835 | weatherEffects:2859 | drawDestination:2895 | chunkSignature:2922 | buildChunk:2930 | groundLayer:2958 | dimAround:2975 | afterlifePixels:3013 | afterlifePortrait:3040 | darkAtlas:3059 | afterlifeSprite:3089 | afterlifeDirection:3152 | afterlifeStride:3164 | afterlifeCover:3178 | renderAfterlife:3192 | afterlifeOverlay:3441 | render:3496 | locate:3851 | mapFit:3871 | mapPoint:3876 | minimapLayer:3884 | minimap:3903

## game/game.js (3433 lines)
applyDisplay:43 | feelHits:65 | keepJournal:77 | applyJournal:82 | read:127 | write:131 | backUp:135 | save:144 | clearStick:165 | resetInput:172 | updateDisplayMode:185 | toggleFullscreen:197 | activate:222 | setNavigation:245 | opening:252 | startPrologue:271 | updatePrologue:291 | prologueText:329 | startLesson:345 | endLesson:358 | updateLesson:374 | startAfterlife:399 | dayCheckpoint:410 | takeDayCheckpoint:414 | restartDay:420 | deathSummary:432 | skipAfterlife:447 | endAfterlife:454 | afterlifeAction:468 | confirmNewRun:476 | start:492 | traitsReady:529 | startStory:539 | startRecommended:558 | showStartDetail:576 | levelIcon:604 | chooseLevel:622 | pickLevel:635 | savedAssists:644 | assistsOn:651 | difficultyPanel:656 | applyDifficulty:677 | rememberSetup:706 | worldRulesEditor:712 | applyWorldRules:730 | importSummary:747 | continueLabel:758 | resumeSaved:766 | aiChat:785 | show:795 | close:809 | menu:823 | showNewRunChoices:835 | newRunMenu:847 | focusTitle:854 | titleScreen:859 | wakeSound:879 | uiSound:907 | updateSoundscape:913 | syncSound:959 | objectives:968 | objectiveHtml:983 | skillsHtml:987 | conditions:1000 | nearbyObjects:1020 | guidedBat:1035 | interactionLabel:1042 | canTalk:1055 | setHtml:1061 | hudGoal:1068 | updateHud:1075 | help:1230 | landmarks:1240 | map:1250 | savePinForm:1300 | itemIcon:1319 | weaponCondition:1329 | itemDescription:1335 | matches:1365 | inventoryItems:1375 | nearbyItems:1398 | updateInventoryLists:1419 | bag:1461 | useBelt:1499 | updateBelt:1506 | beltPanel:1528 | gear:1542 | survivorFields:1598 | survivorProfile:1607 | showTraitPoints:1616 | updateSurvivorPreview:1624 | setSetupSurvivor:1632 | editSurvivor:1642 | crafting:1656 | health:1677 | dailySummary:1707 | diary:1720 | dispatchStatus:1751 | fieldLedger:1766 | ledgerEntry:1805 | ledgerReport:1811 | ledgerPanel:1820 | playtestReport:1859 | copyPlaytest:1903 | knownStory:1916 | storyText:1921 | outbreakLog:1925 | storyEntry:1934 | supplyRun:1943 | gardenStatus:1971 | gardenProject:1980 | waterProject:2000 | utilities:2021 | npcPanel:2040 | gardenPanel:2057 | stationPanel:2081 | waitButtons:2132 | objectPanel:2138 | interact:2335 | interactions:2344 | nearbyAction:2361 | strike:2398 | quickUse:2406 | pause:2414 | focusIn:2430 | settingsMenu:2438 | saveFileMenu:2451 | visualAtmosphere:2458 | atmospherePanel:2462 | applyAtmosphere:2485 | runCard:2510 | shareRun:2537 | exportSave:2553 | refreshPanel:2560 | bagChanged:2568 | changeInventory:2578 | bindTap:2980 | updateStick:3053 | shoveOrBrake:3081 | frame:3242
