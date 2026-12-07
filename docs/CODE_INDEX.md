# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (921 lines)
worldRules:260 | traitLoadout:732 | character:817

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

## game/sim.js (5521 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:582 | difficultyOptions:636 | setDifficulty:645 | dangerRating:664 | recordPlaytest:672 | createRecommended:676 | campaignGoals:696 | campaignGoal:724 | campaignTarget:729 | idleIdea:763 | radioNeeds:787 | radioChecklist:797 | startOpening:807 | openingHint:816 | baseDoor:820 | openingWalker:824 | advanceOpening:836 | skipOpening:850 | assistLevel:861 | pageLead:870 | placeWords:885 | giveFirstLead:897 | askHint:909 | campaignTip:934 | pinnedGoal:985 | nearby:1002 | containers:1006 | readCinemaNote:1028 | unreadClueAt:1036 | nearbyClues:1043 | readClue:1048 | isSupplyCache:1054 | nearbySupplyCache:1059 | collectSupplyCache:1065 | sources:1077 | available:1081 | consume:1085 | collect:1099 | collectAll:1132 | drop:1151 | stash:1180 | use:1190 | beltItem:1298 | setBelt:1306 | useBelt:1313 | activeLight:1322 | replaceBattery:1327 | toggleLight:1336 | recipeProblem:1356 | craft:1380 | place:1407 | vehicle:1450 | enterVehicle:1454 | exitVehicle:1476 | refuel:1504 | vehicleRepairProblem:1518 | repairVehicle:1526 | brake:1538 | updateVehicle:1549 | longHaulGoals:1638 | longHaulHint:1651 | updateLongHaul:1675 | destination:1700 | destinationFor:1705 | markDestination:1731 | markStation:1751 | restoreCampaign:1764 | placeCampaignPages:1792 | takeStatue:1812 | rafflePrizes:1857 | releaseFromToilets:1869 | updateCinemaTrap:1880 | updatePineRidge:1900 | updateCinemaBuff:1931 | placeIronworks:1942 | dismantleCage:1967 | readTerminal:1992 | placeGrottoPlate:2001 | readGrottoPlate:2008 | placeFatHill:2021 | bossDamage:2055 | removeGuard:2091 | fathillFear:2100 | fathillFinale:2110 | playViolin:2121 | spotIn:2137 | placeAmigo1:2145 | placeRandomFinds:2164 | placeSetPieces:2194 | roomSpots:2252 | placeOptional:2259 | updateOptional:2288 | updateTide:2303 | updateViolinCall:2321 | placeFortress:2353 | throwMolotov:2384 | updateFire:2403 | pipBurn:2413 | pipFinale:2420 | aiSend:2432 | useAiTerminal:2462 | seeEpilogue:2471 | vicFinale:2477 | readVicDiary:2486 | placeFieldsLedger:2500 | fieldsAlarm:2516 | readFieldsLedger:2524 | finishGrotto:2542 | placeEvaDiary:2552 | updateEva:2563 | readEvaDiary:2581 | readCampaignPage:2590 | campaignProblem:2615 | travelProblem:2624 | arrivalPosition:2636 | travel:2647 | exploredTile:2690 | saveMapPin:2695 | markPin:2717 | removePin:2725 | noise:2734 | hear:2752 | hearZombie:2774 | encounterSlots:2789 | newInfected:2795 | freeEncounterSpot:2801 | wakeNest:2807 | touchFungus:2826 | noticeCrib:2830 | inspectCrib:2840 | warnHorde:2846 | resumeEncounterWarning:2854 | waveSpots:2858 | updateHordes:2868 | waitWithWatch:2925 | armWatch:2948 | updateAtmosphere:2958 | listenAtDoor:3019 | sceneProblem:3039 | revealLedgerCache:3044 | resolveScene:3050 | dispatchProblem:3076 | sendDispatch:3085 | readDispatchReport:3092 | settleDispatch:3100 | openingOccupied:3132 | climbThrough:3147 | breachProblem:3165 | breach:3175 | door:3214 | barricade:3245 | unboard:3261 | removeBarrier:3272 | minutesToRain:3284 | watchReading:3300 | sight:3320 | canSee:3327 | drainLight:3336 | useTap:3345 | useGenerator:3366 | updateUtilities:3387 | fireBatch:3420 | startFireBatch:3427 | collectFireBatch:3443 | mushroomProblem:3486 | harvestMushroom:3493 | updateFungalAlert:3508 | readFieldNote:3524 | wildProblem:3544 | useWild:3566 | sow:3601 | waterGarden:3611 | gardenYield:3619 | harvestGarden:3625 | growGarden:3643 | updateOutdoor:3655 | catchUpArea:3666 | evaAtShelter:3703 | toggleGardenHelp:3708 | tendShelterGarden:3717 | restOnSeat:3739 | dismantleFurniture:3750 | contextual:3760 | inspectLandmark:3820 | landmarkText:3828 | landmarkUse:3834 | forecastText:3859 | recruit:3875 | threats:3885 | damageFactor:3889 | aimChance:3896 | inAttackRange:3901 | closestInReach:3905 | attackTarget:3916 | touchAttackTarget:3922 | weaponProblem:3937 | endPursuit:3943 | endWindup:3949 | faceTowards:3954 | carriedSupply:3960 | defeat:3972 | burstGas:3991 | updateGas:3998 | screamerTurn:4011 | attack:4026 | shove:4096 | updateGrab:4145 | pinnedBite:4159 | knockBack:4174 | splat:4184 | hitFeel:4190 | tryGrab:4198 | releaseGrab:4210 | bite:4221 | hurt:4237 | move:4285 | follow:4322 | walkTo:4348 | target:4360 | approach:4367 | updatePlayer:4383 | canTargetEva:4473 | leaveTrack:4481 | nearbyTrack:4496 | inspectTrack:4509 | updateEnemies:4522 | updateNpc:4674 | explore:4697 | updateExposure:4708 | updateNeeds:4721 | tick:4766 | updateDoorLure:4833 | breakLeg:4865 | healFracture:4873 | updateSickness:4882 | freeSpot:4907 | unstick:4920 | startSleep:4942 | beginSleep:4954 | sleepStep:4962 | sleepIntruder:4977 | wake:4994 | waitTarget:5016 | autoPauseDue:5023 | waitProblem:5028 | beginWait:5036 | waitStep:5046 | endWait:5059 | fastSleep:5066 | sleep:5071 | moodles:5078 | snapshotPlayer:5102 | snapshotZone:5106 | snapshotRun:5115 | zoneShape:5137 | migrate:5155 | restore:5161

## game/view.js (4039 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | paintShelter:772 | drawPiece:934 | campfireSmoke:953 | prop:973 | roof:1568 | roofArt:1590 | roofCoversPlayer:1641 | clearOfSurvivor:1652 | marker:1663 | survivorPalette:1712 | actorFrame:1725 | drawHeldWeapon:1934 | weaponIcon:1963 | drawZombieSprite:1983 | pickPlainInfected:2052 | recolouredAtlas:2074 | lookTable:2155 | lookRandom:2172 | lookJob:2178 | infectedLook:2185 | lookBase:2214 | paintLook:2240 | infectedSheet:2260 | characterFor:2283 | bossVariant:2304 | bossGuardLeft:2312 | charImage:2319 | restPoseFor:2335 | occluded:2352 | drawPropSprite:2361 | drawRestPose:2372 | charactersReady:2399 | preloadCharacters:2422 | drawCharacter:2432 | microActor:2504 | headwear:2584 | equipmentPortrait:2596 | deathFall:2612 | actor:2619 | actorBody:2628 | beamReach:2836 | flashlightBeam:2846 | warmBeamSprite:2866 | warmFlashlight:2889 | windowGlow:2915 | weatherEffects:2939 | drawDestination:2975 | chunkSignature:3002 | buildChunk:3010 | groundLayer:3038 | dimAround:3055 | afterlifePixels:3093 | afterlifePortrait:3120 | darkAtlas:3139 | afterlifeSprite:3169 | afterlifeDirection:3232 | afterlifeStride:3244 | afterlifeCover:3258 | renderAfterlife:3272 | afterlifeOverlay:3521 | render:3576 | locate:3931 | mapFit:3951 | mapPoint:3956 | minimapLayer:3964 | minimap:3983

## game/game.js (3441 lines)
applyDisplay:43 | feelHits:65 | keepJournal:77 | applyJournal:82 | read:127 | write:131 | backUp:135 | save:144 | clearStick:165 | resetInput:172 | updateDisplayMode:185 | toggleFullscreen:197 | activate:222 | setNavigation:245 | opening:252 | startPrologue:271 | updatePrologue:291 | prologueText:329 | startLesson:345 | endLesson:358 | updateLesson:374 | startAfterlife:399 | dayCheckpoint:410 | takeDayCheckpoint:414 | restartDay:420 | deathSummary:432 | skipAfterlife:447 | endAfterlife:454 | afterlifeAction:468 | confirmNewRun:476 | start:492 | traitsReady:529 | startStory:539 | startRecommended:558 | showStartDetail:576 | levelIcon:604 | chooseLevel:622 | pickLevel:635 | savedAssists:644 | assistsOn:651 | difficultyPanel:656 | applyDifficulty:677 | rememberSetup:706 | worldRulesEditor:712 | applyWorldRules:730 | importSummary:747 | continueLabel:758 | resumeSaved:766 | aiChat:785 | show:795 | close:809 | menu:823 | showNewRunChoices:835 | newRunMenu:847 | focusTitle:854 | titleScreen:859 | wakeSound:879 | uiSound:907 | updateSoundscape:913 | syncSound:959 | objectives:968 | objectiveHtml:983 | skillsHtml:987 | conditions:1000 | nearbyObjects:1020 | guidedBat:1035 | interactionLabel:1042 | canTalk:1055 | setHtml:1061 | hudGoal:1068 | updateHud:1075 | help:1230 | landmarks:1240 | map:1250 | savePinForm:1300 | itemIcon:1319 | weaponCondition:1329 | itemDescription:1335 | matches:1365 | inventoryItems:1375 | nearbyItems:1398 | updateInventoryLists:1419 | bag:1461 | useBelt:1499 | updateBelt:1506 | beltPanel:1528 | gear:1542 | survivorFields:1598 | survivorProfile:1607 | showTraitPoints:1616 | updateSurvivorPreview:1624 | setSetupSurvivor:1632 | editSurvivor:1642 | crafting:1656 | health:1677 | dailySummary:1707 | diary:1720 | dispatchStatus:1751 | fieldLedger:1766 | ledgerEntry:1805 | ledgerReport:1811 | ledgerPanel:1820 | playtestReport:1859 | copyPlaytest:1903 | knownStory:1916 | storyText:1921 | outbreakLog:1925 | storyEntry:1934 | supplyRun:1943 | gardenStatus:1971 | gardenProject:1980 | waterProject:2000 | utilities:2021 | npcPanel:2040 | gardenPanel:2057 | stationPanel:2081 | waitButtons:2132 | objectPanel:2138 | interact:2337 | interactions:2346 | nearbyAction:2363 | strike:2400 | quickUse:2408 | pause:2416 | focusIn:2432 | settingsMenu:2440 | saveFileMenu:2453 | visualAtmosphere:2460 | atmospherePanel:2464 | applyAtmosphere:2487 | runCard:2512 | shareRun:2539 | exportSave:2555 | refreshPanel:2562 | bagChanged:2570 | changeInventory:2580 | bindTap:2988 | updateStick:3061 | shoveOrBrake:3089 | frame:3250
