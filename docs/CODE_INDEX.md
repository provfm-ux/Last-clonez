# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (923 lines)
worldRules:259 | traitLoadout:734 | character:819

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

## game/sim.js (5494 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:582 | difficultyOptions:636 | setDifficulty:645 | dangerRating:664 | recordPlaytest:672 | createRecommended:676 | campaignGoals:696 | campaignGoal:724 | campaignTarget:729 | idleIdea:763 | radioNeeds:787 | radioChecklist:797 | startOpening:807 | openingHint:816 | baseDoor:820 | openingWalker:824 | advanceOpening:836 | skipOpening:850 | assistLevel:861 | pageLead:870 | placeWords:885 | giveFirstLead:897 | askHint:909 | campaignTip:934 | pinnedGoal:985 | nearby:1002 | containers:1006 | readCinemaNote:1028 | unreadClueAt:1036 | nearbyClues:1043 | readClue:1048 | isSupplyCache:1054 | nearbySupplyCache:1059 | collectSupplyCache:1065 | sources:1077 | available:1081 | consume:1085 | collect:1099 | collectAll:1132 | drop:1151 | stash:1180 | use:1190 | beltItem:1298 | setBelt:1306 | useBelt:1313 | activeLight:1322 | replaceBattery:1327 | toggleLight:1336 | recipeProblem:1356 | craft:1380 | place:1407 | vehicle:1450 | enterVehicle:1454 | exitVehicle:1476 | refuel:1504 | vehicleRepairProblem:1518 | repairVehicle:1526 | brake:1538 | updateVehicle:1549 | longHaulGoals:1638 | longHaulHint:1651 | updateLongHaul:1675 | destination:1700 | destinationFor:1705 | markDestination:1731 | markStation:1751 | restoreCampaign:1764 | placeCampaignPages:1792 | takeStatue:1812 | rafflePrizes:1857 | releaseFromToilets:1869 | updateCinemaTrap:1880 | updatePineRidge:1900 | updateCinemaBuff:1931 | placeIronworks:1942 | dismantleCage:1967 | readTerminal:1992 | placeGrottoPlate:2001 | readGrottoPlate:2008 | placeFatHill:2021 | bossDamage:2055 | removeGuard:2091 | fathillFear:2100 | fathillFinale:2110 | playViolin:2121 | spotIn:2137 | placeAmigo1:2145 | placeRandomFinds:2164 | placeSetPieces:2194 | roomSpots:2248 | placeOptional:2255 | updateOptional:2284 | updateTide:2299 | updateViolinCall:2317 | placeFortress:2349 | throwMolotov:2380 | updateFire:2399 | pipBurn:2409 | pipFinale:2416 | aiSend:2428 | useAiTerminal:2458 | seeEpilogue:2467 | vicFinale:2473 | readVicDiary:2482 | placeFieldsLedger:2496 | fieldsAlarm:2512 | readFieldsLedger:2520 | finishGrotto:2538 | placeEvaDiary:2548 | updateEva:2559 | readEvaDiary:2577 | readCampaignPage:2586 | campaignProblem:2611 | travelProblem:2620 | arrivalPosition:2632 | travel:2643 | exploredTile:2686 | saveMapPin:2691 | markPin:2713 | removePin:2721 | noise:2730 | hear:2748 | hearZombie:2770 | encounterSlots:2785 | newInfected:2791 | freeEncounterSpot:2797 | wakeNest:2803 | touchFungus:2822 | noticeCrib:2826 | inspectCrib:2836 | warnHorde:2842 | resumeEncounterWarning:2850 | waveSpots:2854 | updateHordes:2864 | waitWithWatch:2921 | armWatch:2944 | updateAtmosphere:2954 | listenAtDoor:3015 | sceneProblem:3035 | revealLedgerCache:3040 | resolveScene:3046 | dispatchProblem:3072 | sendDispatch:3081 | readDispatchReport:3088 | settleDispatch:3096 | openingOccupied:3128 | climbThrough:3143 | breachProblem:3161 | breach:3171 | door:3210 | barricade:3241 | unboard:3257 | removeBarrier:3268 | minutesToRain:3280 | watchReading:3296 | sight:3316 | canSee:3323 | drainLight:3332 | useTap:3341 | useGenerator:3362 | updateUtilities:3383 | fireBatch:3416 | startFireBatch:3423 | collectFireBatch:3439 | mushroomProblem:3482 | harvestMushroom:3489 | updateFungalAlert:3504 | readFieldNote:3520 | wildProblem:3540 | useWild:3562 | sow:3597 | waterGarden:3607 | gardenYield:3615 | harvestGarden:3621 | growGarden:3639 | updateOutdoor:3651 | catchUpArea:3662 | evaAtShelter:3699 | toggleGardenHelp:3704 | tendShelterGarden:3713 | restOnSeat:3735 | dismantleFurniture:3746 | contextual:3756 | inspectLandmark:3816 | pieceProp:3824 | usePiece:3829 | recruit:3848 | threats:3858 | damageFactor:3862 | aimChance:3869 | inAttackRange:3874 | closestInReach:3878 | attackTarget:3889 | touchAttackTarget:3895 | weaponProblem:3910 | endPursuit:3916 | endWindup:3922 | faceTowards:3927 | carriedSupply:3933 | defeat:3945 | burstGas:3964 | updateGas:3971 | screamerTurn:3984 | attack:3999 | shove:4069 | updateGrab:4118 | pinnedBite:4132 | knockBack:4147 | splat:4157 | hitFeel:4163 | tryGrab:4171 | releaseGrab:4183 | bite:4194 | hurt:4210 | move:4258 | follow:4295 | walkTo:4321 | target:4333 | approach:4340 | updatePlayer:4356 | canTargetEva:4446 | leaveTrack:4454 | nearbyTrack:4469 | inspectTrack:4482 | updateEnemies:4495 | updateNpc:4647 | explore:4670 | updateExposure:4681 | updateNeeds:4694 | tick:4739 | updateDoorLure:4806 | breakLeg:4838 | healFracture:4846 | updateSickness:4855 | freeSpot:4880 | unstick:4893 | startSleep:4915 | beginSleep:4927 | sleepStep:4935 | sleepIntruder:4950 | wake:4967 | waitTarget:4989 | autoPauseDue:4996 | waitProblem:5001 | beginWait:5009 | waitStep:5019 | endWait:5032 | fastSleep:5039 | sleep:5044 | moodles:5051 | snapshotPlayer:5075 | snapshotZone:5079 | snapshotRun:5088 | zoneShape:5110 | migrate:5128 | restore:5134

## game/view.js (4047 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | octoShelter:873 | vhsVan:913 | weatherStation:930 | drawPiece:946 | campfireSmoke:965 | prop:985 | roof:1576 | roofArt:1598 | roofCoversPlayer:1649 | clearOfSurvivor:1660 | marker:1671 | survivorPalette:1720 | actorFrame:1733 | drawHeldWeapon:1942 | weaponIcon:1971 | drawZombieSprite:1991 | pickPlainInfected:2060 | recolouredAtlas:2082 | lookTable:2163 | lookRandom:2180 | lookJob:2186 | infectedLook:2193 | lookBase:2222 | paintLook:2248 | infectedSheet:2268 | characterFor:2291 | bossVariant:2312 | bossGuardLeft:2320 | charImage:2327 | restPoseFor:2343 | occluded:2360 | drawPropSprite:2369 | drawRestPose:2380 | charactersReady:2407 | preloadCharacters:2430 | drawCharacter:2440 | microActor:2512 | headwear:2592 | equipmentPortrait:2604 | deathFall:2620 | actor:2627 | actorBody:2636 | beamReach:2844 | flashlightBeam:2854 | warmBeamSprite:2874 | warmFlashlight:2897 | windowGlow:2923 | weatherEffects:2947 | drawDestination:2983 | chunkSignature:3010 | buildChunk:3018 | groundLayer:3046 | dimAround:3063 | afterlifePixels:3101 | afterlifePortrait:3128 | darkAtlas:3147 | afterlifeSprite:3177 | afterlifeDirection:3240 | afterlifeStride:3252 | afterlifeCover:3266 | renderAfterlife:3280 | afterlifeOverlay:3529 | render:3584 | locate:3939 | mapFit:3959 | mapPoint:3964 | minimapLayer:3972 | minimap:3991

## game/game.js (3443 lines)
applyDisplay:43 | feelHits:65 | keepJournal:77 | applyJournal:82 | read:127 | write:131 | backUp:135 | save:144 | clearStick:165 | resetInput:172 | updateDisplayMode:185 | toggleFullscreen:197 | activate:222 | setNavigation:245 | opening:252 | startPrologue:271 | updatePrologue:291 | prologueText:329 | startLesson:345 | endLesson:358 | updateLesson:374 | startAfterlife:399 | dayCheckpoint:410 | takeDayCheckpoint:414 | restartDay:420 | deathSummary:432 | skipAfterlife:447 | endAfterlife:454 | afterlifeAction:468 | confirmNewRun:476 | start:492 | traitsReady:529 | startStory:539 | startRecommended:558 | showStartDetail:576 | levelIcon:604 | chooseLevel:622 | pickLevel:635 | savedAssists:644 | assistsOn:651 | difficultyPanel:656 | applyDifficulty:677 | rememberSetup:706 | worldRulesEditor:712 | applyWorldRules:730 | importSummary:747 | continueLabel:758 | resumeSaved:766 | aiChat:785 | show:795 | close:809 | menu:823 | showNewRunChoices:835 | newRunMenu:847 | focusTitle:854 | titleScreen:859 | wakeSound:879 | uiSound:907 | updateSoundscape:913 | syncSound:959 | objectives:968 | objectiveHtml:983 | skillsHtml:987 | conditions:1000 | nearbyObjects:1020 | guidedBat:1035 | interactionLabel:1042 | canTalk:1055 | setHtml:1061 | hudGoal:1068 | updateHud:1075 | help:1230 | landmarks:1240 | map:1250 | savePinForm:1300 | itemIcon:1319 | weaponCondition:1329 | itemDescription:1335 | matches:1365 | inventoryItems:1375 | nearbyItems:1398 | updateInventoryLists:1419 | bag:1461 | useBelt:1499 | updateBelt:1506 | beltPanel:1528 | gear:1542 | survivorFields:1598 | survivorProfile:1607 | showTraitPoints:1616 | updateSurvivorPreview:1624 | setSetupSurvivor:1632 | editSurvivor:1642 | crafting:1656 | health:1677 | dailySummary:1707 | diary:1720 | dispatchStatus:1751 | fieldLedger:1766 | ledgerEntry:1805 | ledgerReport:1811 | ledgerPanel:1820 | playtestReport:1859 | copyPlaytest:1903 | knownStory:1916 | storyText:1921 | outbreakLog:1925 | storyEntry:1934 | supplyRun:1943 | gardenStatus:1971 | gardenProject:1980 | waterProject:2000 | utilities:2021 | npcPanel:2040 | gardenPanel:2057 | stationPanel:2081 | waitButtons:2132 | objectPanel:2138 | interact:2337 | interactions:2346 | nearbyAction:2363 | strike:2400 | quickUse:2408 | pause:2416 | focusIn:2432 | settingsMenu:2440 | saveFileMenu:2453 | visualAtmosphere:2460 | atmospherePanel:2464 | applyAtmosphere:2487 | runCard:2512 | shareRun:2539 | exportSave:2555 | refreshPanel:2562 | bagChanged:2570 | changeInventory:2580 | bindTap:2990 | updateStick:3063 | shoveOrBrake:3091 | frame:3252
