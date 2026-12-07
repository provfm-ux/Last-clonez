# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (916 lines)
worldRules:255 | traitLoadout:727 | character:812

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
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:582 | difficultyOptions:634 | setDifficulty:643 | dangerRating:662 | recordPlaytest:670 | createRecommended:674 | campaignGoals:694 | campaignGoal:722 | campaignTarget:727 | idleIdea:761 | radioNeeds:785 | radioChecklist:795 | startOpening:805 | openingHint:814 | baseDoor:818 | openingWalker:822 | advanceOpening:834 | skipOpening:848 | assistLevel:859 | pageLead:868 | placeWords:883 | giveFirstLead:895 | askHint:907 | campaignTip:932 | pinnedGoal:983 | nearby:1000 | containers:1004 | readCinemaNote:1026 | unreadClueAt:1034 | nearbyClues:1041 | readClue:1046 | isSupplyCache:1052 | nearbySupplyCache:1057 | collectSupplyCache:1063 | sources:1075 | available:1079 | consume:1083 | collect:1097 | collectAll:1130 | drop:1149 | stash:1178 | use:1188 | beltItem:1296 | setBelt:1304 | useBelt:1311 | activeLight:1320 | replaceBattery:1325 | toggleLight:1334 | recipeProblem:1354 | craft:1378 | place:1405 | vehicle:1448 | enterVehicle:1452 | exitVehicle:1474 | refuel:1502 | vehicleRepairProblem:1516 | repairVehicle:1524 | brake:1536 | updateVehicle:1547 | longHaulGoals:1636 | longHaulHint:1649 | updateLongHaul:1673 | destination:1698 | destinationFor:1703 | markDestination:1729 | markStation:1749 | restoreCampaign:1762 | placeCampaignPages:1790 | takeStatue:1810 | rafflePrizes:1855 | releaseFromToilets:1867 | updateCinemaTrap:1878 | updatePineRidge:1898 | updateCinemaBuff:1929 | placeIronworks:1940 | dismantleCage:1965 | readTerminal:1990 | placeGrottoPlate:1999 | readGrottoPlate:2006 | placeFatHill:2019 | bossDamage:2053 | removeGuard:2089 | fathillFear:2098 | fathillFinale:2108 | playViolin:2119 | spotIn:2135 | placeAmigo1:2143 | placeRandomFinds:2162 | placeSetPieces:2192 | roomSpots:2250 | placeOptional:2257 | updateOptional:2286 | updateTide:2301 | updateViolinCall:2319 | placeFortress:2351 | throwMolotov:2382 | updateFire:2401 | pipBurn:2411 | pipFinale:2418 | aiSend:2430 | useAiTerminal:2460 | seeEpilogue:2469 | vicFinale:2475 | readVicDiary:2484 | placeFieldsLedger:2498 | fieldsAlarm:2514 | readFieldsLedger:2522 | finishGrotto:2540 | placeEvaDiary:2550 | updateEva:2561 | readEvaDiary:2579 | readCampaignPage:2588 | campaignProblem:2613 | travelProblem:2622 | arrivalPosition:2634 | travel:2645 | exploredTile:2688 | saveMapPin:2693 | markPin:2715 | removePin:2723 | noise:2732 | hear:2750 | hearZombie:2772 | encounterSlots:2787 | newInfected:2793 | freeEncounterSpot:2799 | wakeNest:2805 | touchFungus:2824 | noticeCrib:2828 | inspectCrib:2838 | warnHorde:2844 | resumeEncounterWarning:2852 | waveSpots:2856 | updateHordes:2866 | waitWithWatch:2923 | armWatch:2946 | updateAtmosphere:2956 | listenAtDoor:3017 | sceneProblem:3037 | revealLedgerCache:3042 | resolveScene:3048 | dispatchProblem:3074 | sendDispatch:3083 | readDispatchReport:3090 | settleDispatch:3098 | openingOccupied:3130 | climbThrough:3145 | breachProblem:3163 | breach:3173 | door:3212 | barricade:3243 | unboard:3259 | removeBarrier:3270 | minutesToRain:3282 | watchReading:3298 | sight:3318 | canSee:3325 | drainLight:3334 | useTap:3343 | useGenerator:3364 | updateUtilities:3385 | fireBatch:3418 | startFireBatch:3425 | collectFireBatch:3441 | mushroomProblem:3484 | harvestMushroom:3491 | updateFungalAlert:3506 | readFieldNote:3522 | wildProblem:3542 | useWild:3564 | sow:3599 | waterGarden:3609 | gardenYield:3617 | harvestGarden:3623 | growGarden:3641 | updateOutdoor:3653 | catchUpArea:3664 | evaAtShelter:3701 | toggleGardenHelp:3706 | tendShelterGarden:3715 | restOnSeat:3737 | dismantleFurniture:3748 | contextual:3758 | inspectLandmark:3818 | landmarkText:3826 | landmarkUse:3832 | forecastText:3857 | recruit:3873 | threats:3883 | damageFactor:3887 | aimChance:3894 | inAttackRange:3899 | closestInReach:3903 | attackTarget:3914 | touchAttackTarget:3920 | weaponProblem:3935 | endPursuit:3941 | endWindup:3947 | faceTowards:3952 | carriedSupply:3958 | defeat:3970 | burstGas:3989 | updateGas:3996 | screamerTurn:4009 | attack:4024 | shove:4094 | updateGrab:4143 | pinnedBite:4157 | knockBack:4172 | splat:4182 | hitFeel:4188 | tryGrab:4196 | releaseGrab:4208 | bite:4219 | hurt:4235 | move:4283 | follow:4320 | walkTo:4346 | target:4358 | approach:4365 | updatePlayer:4381 | canTargetEva:4471 | leaveTrack:4479 | nearbyTrack:4494 | inspectTrack:4507 | updateEnemies:4520 | updateNpc:4672 | explore:4695 | updateExposure:4706 | updateNeeds:4719 | tick:4762 | updateDoorLure:4829 | breakLeg:4861 | healFracture:4869 | updateSickness:4878 | freeSpot:4903 | unstick:4916 | startSleep:4938 | beginSleep:4950 | sleepStep:4958 | sleepIntruder:4973 | wake:4990 | waitTarget:5012 | autoPauseDue:5019 | waitProblem:5024 | beginWait:5032 | waitStep:5042 | endWait:5055 | fastSleep:5062 | sleep:5067 | moodles:5074 | snapshotPlayer:5098 | snapshotZone:5102 | snapshotRun:5111 | zoneShape:5133 | migrate:5151 | restore:5157

## game/view.js (4039 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | paintShelter:772 | drawPiece:934 | campfireSmoke:953 | prop:973 | roof:1568 | roofArt:1590 | roofCoversPlayer:1641 | clearOfSurvivor:1652 | marker:1663 | survivorPalette:1712 | actorFrame:1725 | drawHeldWeapon:1934 | weaponIcon:1963 | drawZombieSprite:1983 | pickPlainInfected:2052 | recolouredAtlas:2074 | lookTable:2155 | lookRandom:2172 | lookJob:2178 | infectedLook:2185 | lookBase:2214 | paintLook:2240 | infectedSheet:2260 | characterFor:2283 | bossVariant:2304 | bossGuardLeft:2312 | charImage:2319 | restPoseFor:2335 | occluded:2352 | drawPropSprite:2361 | drawRestPose:2372 | charactersReady:2399 | preloadCharacters:2422 | drawCharacter:2432 | microActor:2504 | headwear:2584 | equipmentPortrait:2596 | deathFall:2612 | actor:2619 | actorBody:2628 | beamReach:2836 | flashlightBeam:2846 | warmBeamSprite:2866 | warmFlashlight:2889 | windowGlow:2915 | weatherEffects:2939 | drawDestination:2975 | chunkSignature:3002 | buildChunk:3010 | groundLayer:3038 | dimAround:3055 | afterlifePixels:3093 | afterlifePortrait:3120 | darkAtlas:3139 | afterlifeSprite:3169 | afterlifeDirection:3232 | afterlifeStride:3244 | afterlifeCover:3258 | renderAfterlife:3272 | afterlifeOverlay:3521 | render:3576 | locate:3931 | mapFit:3951 | mapPoint:3956 | minimapLayer:3964 | minimap:3983

## game/game.js (3441 lines)
applyDisplay:43 | feelHits:65 | keepJournal:77 | applyJournal:82 | read:127 | write:131 | backUp:135 | save:144 | clearStick:165 | resetInput:172 | updateDisplayMode:185 | toggleFullscreen:197 | activate:222 | setNavigation:245 | opening:252 | startPrologue:271 | updatePrologue:291 | prologueText:329 | startLesson:345 | endLesson:358 | updateLesson:374 | startAfterlife:399 | dayCheckpoint:410 | takeDayCheckpoint:414 | restartDay:420 | deathSummary:432 | skipAfterlife:447 | endAfterlife:454 | afterlifeAction:468 | confirmNewRun:476 | start:492 | traitsReady:529 | startStory:539 | startRecommended:558 | showStartDetail:576 | levelIcon:604 | chooseLevel:622 | pickLevel:635 | savedAssists:644 | assistsOn:651 | difficultyPanel:656 | applyDifficulty:677 | rememberSetup:706 | worldRulesEditor:712 | applyWorldRules:730 | importSummary:747 | continueLabel:758 | resumeSaved:766 | aiChat:785 | show:795 | close:809 | menu:823 | showNewRunChoices:835 | newRunMenu:847 | focusTitle:854 | titleScreen:859 | wakeSound:879 | uiSound:907 | updateSoundscape:913 | syncSound:959 | objectives:968 | objectiveHtml:983 | skillsHtml:987 | conditions:1000 | nearbyObjects:1020 | guidedBat:1035 | interactionLabel:1042 | canTalk:1055 | setHtml:1061 | hudGoal:1068 | updateHud:1075 | help:1230 | landmarks:1240 | map:1250 | savePinForm:1300 | itemIcon:1319 | weaponCondition:1329 | itemDescription:1335 | matches:1365 | inventoryItems:1375 | nearbyItems:1398 | updateInventoryLists:1419 | bag:1461 | useBelt:1499 | updateBelt:1506 | beltPanel:1528 | gear:1542 | survivorFields:1598 | survivorProfile:1607 | showTraitPoints:1616 | updateSurvivorPreview:1624 | setSetupSurvivor:1632 | editSurvivor:1642 | crafting:1656 | health:1677 | dailySummary:1707 | diary:1720 | dispatchStatus:1751 | fieldLedger:1766 | ledgerEntry:1805 | ledgerReport:1811 | ledgerPanel:1820 | playtestReport:1859 | copyPlaytest:1903 | knownStory:1916 | storyText:1921 | outbreakLog:1925 | storyEntry:1934 | supplyRun:1943 | gardenStatus:1971 | gardenProject:1980 | waterProject:2000 | utilities:2021 | npcPanel:2040 | gardenPanel:2057 | stationPanel:2081 | waitButtons:2132 | objectPanel:2138 | interact:2337 | interactions:2346 | nearbyAction:2363 | strike:2400 | quickUse:2408 | pause:2416 | focusIn:2432 | settingsMenu:2440 | saveFileMenu:2453 | visualAtmosphere:2460 | atmospherePanel:2464 | applyAtmosphere:2487 | runCard:2512 | shareRun:2539 | exportSave:2555 | refreshPanel:2562 | bagChanged:2570 | changeInventory:2580 | bindTap:2988 | updateStick:3061 | shoveOrBrake:3089 | frame:3250
