# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (860 lines)
worldRules:259 | traitLoadout:671 | character:756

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

## game/sim.js (5396 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:581 | difficultyOptions:635 | setDifficulty:644 | dangerRating:663 | recordPlaytest:671 | createRecommended:675 | campaignGoals:695 | campaignGoal:723 | campaignTarget:728 | idleIdea:762 | radioNeeds:786 | radioChecklist:796 | startOpening:806 | openingHint:815 | baseDoor:819 | openingWalker:823 | advanceOpening:835 | skipOpening:849 | assistLevel:860 | pageLead:869 | placeWords:884 | giveFirstLead:896 | askHint:908 | campaignTip:933 | pinnedGoal:984 | nearby:1001 | containers:1005 | readCinemaNote:1027 | unreadClueAt:1035 | nearbyClues:1042 | readClue:1047 | isSupplyCache:1053 | nearbySupplyCache:1058 | collectSupplyCache:1064 | sources:1076 | available:1080 | consume:1084 | collect:1098 | collectAll:1131 | drop:1150 | stash:1179 | use:1189 | beltItem:1297 | setBelt:1305 | useBelt:1312 | activeLight:1321 | replaceBattery:1326 | toggleLight:1335 | recipeProblem:1355 | craft:1379 | place:1406 | vehicle:1449 | enterVehicle:1453 | exitVehicle:1475 | refuel:1503 | vehicleRepairProblem:1517 | repairVehicle:1525 | brake:1537 | updateVehicle:1548 | longHaulGoals:1637 | longHaulHint:1650 | updateLongHaul:1674 | destination:1699 | destinationFor:1704 | markDestination:1730 | markStation:1750 | restoreCampaign:1763 | placeCampaignPages:1791 | takeStatue:1811 | rafflePrizes:1856 | releaseFromToilets:1868 | updateCinemaTrap:1879 | updatePineRidge:1899 | updateCinemaBuff:1930 | placeIronworks:1941 | dismantleCage:1966 | readTerminal:1991 | placeGrottoPlate:2000 | readGrottoPlate:2007 | placeFatHill:2020 | bossDamage:2054 | removeGuard:2090 | fathillFear:2099 | fathillFinale:2109 | playViolin:2120 | spotIn:2136 | placeAmigo1:2144 | placeRandomFinds:2163 | roomSpots:2193 | placeOptional:2200 | updateOptional:2229 | updateTide:2244 | updateViolinCall:2262 | placeFortress:2294 | throwMolotov:2325 | updateFire:2344 | pipBurn:2354 | pipFinale:2361 | aiSend:2373 | useAiTerminal:2403 | seeEpilogue:2412 | vicFinale:2418 | readVicDiary:2427 | placeFieldsLedger:2441 | fieldsAlarm:2457 | readFieldsLedger:2465 | finishGrotto:2483 | placeEvaDiary:2493 | updateEva:2504 | readEvaDiary:2522 | readCampaignPage:2531 | campaignProblem:2556 | travelProblem:2565 | arrivalPosition:2577 | travel:2588 | exploredTile:2631 | saveMapPin:2636 | markPin:2658 | removePin:2666 | noise:2675 | hear:2693 | hearZombie:2715 | encounterSlots:2730 | newInfected:2736 | freeEncounterSpot:2742 | wakeNest:2748 | touchFungus:2767 | noticeCrib:2771 | inspectCrib:2781 | warnHorde:2787 | resumeEncounterWarning:2795 | waveSpots:2799 | updateHordes:2809 | waitWithWatch:2866 | armWatch:2889 | updateAtmosphere:2899 | listenAtDoor:2960 | sceneProblem:2980 | revealLedgerCache:2985 | resolveScene:2991 | dispatchProblem:3017 | sendDispatch:3026 | readDispatchReport:3033 | settleDispatch:3041 | openingOccupied:3073 | climbThrough:3088 | breachProblem:3106 | breach:3116 | door:3155 | barricade:3186 | unboard:3202 | removeBarrier:3213 | minutesToRain:3225 | watchReading:3241 | sight:3261 | canSee:3268 | drainLight:3277 | useTap:3286 | useGenerator:3307 | updateUtilities:3328 | fireBatch:3361 | startFireBatch:3368 | collectFireBatch:3384 | mushroomProblem:3427 | harvestMushroom:3434 | updateFungalAlert:3449 | readFieldNote:3465 | wildProblem:3485 | useWild:3507 | sow:3542 | waterGarden:3552 | gardenYield:3560 | harvestGarden:3566 | growGarden:3584 | updateOutdoor:3596 | catchUpArea:3607 | evaAtShelter:3644 | toggleGardenHelp:3649 | tendShelterGarden:3658 | restOnSeat:3680 | dismantleFurniture:3691 | contextual:3701 | recruit:3759 | threats:3769 | damageFactor:3773 | aimChance:3780 | inAttackRange:3785 | closestInReach:3789 | attackTarget:3800 | touchAttackTarget:3806 | weaponProblem:3821 | endPursuit:3827 | endWindup:3833 | faceTowards:3838 | carriedSupply:3844 | defeat:3856 | burstGas:3875 | updateGas:3882 | screamerTurn:3895 | attack:3910 | shove:3980 | updateGrab:4029 | pinnedBite:4043 | knockBack:4058 | splat:4068 | hitFeel:4074 | tryGrab:4082 | releaseGrab:4094 | bite:4105 | hurt:4121 | move:4169 | follow:4206 | walkTo:4232 | target:4244 | approach:4251 | updatePlayer:4267 | canTargetEva:4357 | leaveTrack:4365 | nearbyTrack:4380 | inspectTrack:4393 | updateEnemies:4406 | updateNpc:4549 | explore:4572 | updateExposure:4583 | updateNeeds:4596 | tick:4641 | updateDoorLure:4708 | breakLeg:4740 | healFracture:4748 | updateSickness:4757 | freeSpot:4782 | unstick:4795 | startSleep:4817 | beginSleep:4829 | sleepStep:4837 | sleepIntruder:4852 | wake:4869 | waitTarget:4891 | autoPauseDue:4898 | waitProblem:4903 | beginWait:4911 | waitStep:4921 | endWait:4934 | fastSleep:4941 | sleep:4946 | moodles:4953 | snapshotPlayer:4977 | snapshotZone:4981 | snapshotRun:4990 | zoneShape:5012 | migrate:5030 | restore:5036

## game/view.js (3829 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | campfireSmoke:769 | prop:789 | roof:1378 | roofArt:1400 | roofCoversPlayer:1451 | clearOfSurvivor:1462 | marker:1473 | survivorPalette:1522 | actorFrame:1535 | drawHeldWeapon:1744 | weaponIcon:1773 | drawZombieSprite:1793 | pickPlainInfected:1862 | recolouredAtlas:1884 | lookTable:1965 | lookRandom:1982 | lookJob:1988 | infectedLook:1995 | lookBase:2024 | paintLook:2050 | infectedSheet:2070 | characterFor:2093 | bossVariant:2114 | bossGuardLeft:2122 | charImage:2129 | restPoseFor:2145 | occluded:2162 | drawPropSprite:2171 | drawRestPose:2182 | charactersReady:2209 | preloadCharacters:2232 | drawCharacter:2242 | microActor:2314 | equipmentPortrait:2387 | deathFall:2403 | actor:2410 | actorBody:2419 | beamReach:2627 | flashlightBeam:2637 | warmBeamSprite:2657 | warmFlashlight:2680 | windowGlow:2706 | weatherEffects:2730 | drawDestination:2766 | chunkSignature:2793 | buildChunk:2801 | groundLayer:2829 | dimAround:2846 | afterlifePixels:2884 | afterlifePortrait:2911 | darkAtlas:2930 | afterlifeSprite:2960 | afterlifeDirection:3023 | afterlifeStride:3035 | afterlifeCover:3049 | renderAfterlife:3063 | afterlifeOverlay:3312 | render:3367 | locate:3721 | mapFit:3741 | mapPoint:3746 | minimapLayer:3754 | minimap:3773

## game/game.js (3427 lines)
applyDisplay:43 | feelHits:65 | keepJournal:77 | applyJournal:82 | read:127 | write:131 | backUp:135 | save:144 | clearStick:165 | resetInput:172 | updateDisplayMode:185 | toggleFullscreen:197 | activate:222 | setNavigation:245 | opening:252 | startPrologue:271 | updatePrologue:291 | prologueText:329 | startLesson:345 | endLesson:358 | updateLesson:374 | startAfterlife:399 | dayCheckpoint:410 | takeDayCheckpoint:414 | restartDay:420 | deathSummary:432 | skipAfterlife:447 | endAfterlife:454 | afterlifeAction:468 | confirmNewRun:476 | start:492 | traitsReady:529 | startStory:539 | startRecommended:558 | showStartDetail:576 | levelIcon:604 | chooseLevel:622 | pickLevel:635 | savedAssists:644 | assistsOn:651 | difficultyPanel:656 | applyDifficulty:677 | rememberSetup:706 | worldRulesEditor:712 | applyWorldRules:730 | importSummary:747 | continueLabel:758 | resumeSaved:766 | aiChat:785 | show:795 | close:809 | menu:823 | showNewRunChoices:835 | newRunMenu:847 | focusTitle:854 | titleScreen:859 | wakeSound:879 | uiSound:907 | updateSoundscape:913 | syncSound:959 | objectives:968 | objectiveHtml:983 | skillsHtml:987 | conditions:1000 | nearbyObjects:1020 | guidedBat:1035 | interactionLabel:1042 | canTalk:1055 | setHtml:1061 | hudGoal:1068 | updateHud:1075 | help:1230 | landmarks:1240 | map:1250 | savePinForm:1300 | itemIcon:1319 | weaponCondition:1329 | itemDescription:1335 | matches:1365 | inventoryItems:1375 | nearbyItems:1398 | updateInventoryLists:1419 | bag:1461 | useBelt:1499 | updateBelt:1506 | beltPanel:1528 | gear:1542 | survivorFields:1598 | survivorProfile:1607 | showTraitPoints:1616 | updateSurvivorPreview:1624 | setSetupSurvivor:1632 | editSurvivor:1642 | crafting:1656 | health:1677 | dailySummary:1707 | diary:1720 | dispatchStatus:1751 | fieldLedger:1766 | ledgerEntry:1805 | ledgerReport:1811 | ledgerPanel:1820 | playtestReport:1859 | copyPlaytest:1903 | knownStory:1916 | storyText:1921 | outbreakLog:1925 | storyEntry:1934 | supplyRun:1943 | gardenStatus:1971 | gardenProject:1980 | waterProject:2000 | utilities:2021 | npcPanel:2040 | gardenPanel:2057 | stationPanel:2081 | waitButtons:2132 | objectPanel:2138 | interact:2329 | interactions:2338 | nearbyAction:2355 | strike:2392 | quickUse:2400 | pause:2408 | focusIn:2424 | settingsMenu:2432 | saveFileMenu:2445 | visualAtmosphere:2452 | atmospherePanel:2456 | applyAtmosphere:2479 | runCard:2504 | shareRun:2531 | exportSave:2547 | refreshPanel:2554 | bagChanged:2562 | changeInventory:2572 | bindTap:2974 | updateStick:3047 | shoveOrBrake:3075 | frame:3236
