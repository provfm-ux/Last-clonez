# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (840 lines)
worldRules:240 | traitLoadout:651 | character:736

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

## game/sim.js (5388 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:581 | difficultyOptions:633 | setDifficulty:642 | dangerRating:661 | recordPlaytest:669 | createRecommended:673 | campaignGoals:693 | campaignGoal:721 | campaignTarget:726 | idleIdea:760 | radioNeeds:784 | radioChecklist:794 | startOpening:804 | openingHint:813 | baseDoor:817 | openingWalker:821 | advanceOpening:833 | skipOpening:847 | assistLevel:858 | pageLead:867 | placeWords:882 | giveFirstLead:894 | askHint:906 | campaignTip:931 | pinnedGoal:982 | nearby:999 | containers:1003 | readCinemaNote:1025 | unreadClueAt:1033 | nearbyClues:1040 | readClue:1045 | isSupplyCache:1051 | nearbySupplyCache:1056 | collectSupplyCache:1062 | sources:1074 | available:1078 | consume:1082 | collect:1096 | collectAll:1129 | drop:1148 | stash:1177 | use:1187 | beltItem:1295 | setBelt:1303 | useBelt:1310 | activeLight:1319 | replaceBattery:1324 | toggleLight:1333 | recipeProblem:1353 | craft:1377 | place:1404 | vehicle:1447 | enterVehicle:1451 | exitVehicle:1473 | refuel:1501 | vehicleRepairProblem:1515 | repairVehicle:1523 | brake:1535 | updateVehicle:1546 | longHaulGoals:1635 | longHaulHint:1648 | updateLongHaul:1672 | destination:1697 | destinationFor:1702 | markDestination:1728 | markStation:1748 | restoreCampaign:1761 | placeCampaignPages:1789 | takeStatue:1809 | rafflePrizes:1854 | releaseFromToilets:1866 | updateCinemaTrap:1877 | updatePineRidge:1897 | updateCinemaBuff:1928 | placeIronworks:1939 | dismantleCage:1964 | readTerminal:1989 | placeGrottoPlate:1998 | readGrottoPlate:2005 | placeFatHill:2018 | bossDamage:2052 | removeGuard:2088 | fathillFear:2097 | fathillFinale:2107 | playViolin:2118 | spotIn:2134 | placeAmigo1:2142 | placeRandomFinds:2161 | roomSpots:2191 | placeOptional:2198 | updateOptional:2226 | updateTide:2241 | updateViolinCall:2259 | placeFortress:2291 | throwMolotov:2322 | updateFire:2341 | pipBurn:2351 | pipFinale:2358 | aiSend:2370 | useAiTerminal:2400 | seeEpilogue:2409 | vicFinale:2415 | readVicDiary:2424 | placeFieldsLedger:2438 | fieldsAlarm:2454 | readFieldsLedger:2462 | finishGrotto:2480 | placeEvaDiary:2490 | updateEva:2501 | readEvaDiary:2519 | readCampaignPage:2528 | campaignProblem:2553 | travelProblem:2562 | arrivalPosition:2574 | travel:2585 | exploredTile:2628 | saveMapPin:2633 | markPin:2652 | removePin:2660 | noise:2669 | hear:2687 | hearZombie:2709 | encounterSlots:2724 | newInfected:2730 | freeEncounterSpot:2736 | wakeNest:2742 | touchFungus:2761 | noticeCrib:2765 | inspectCrib:2775 | warnHorde:2781 | resumeEncounterWarning:2789 | waveSpots:2793 | updateHordes:2803 | waitWithWatch:2860 | armWatch:2883 | updateAtmosphere:2893 | listenAtDoor:2954 | sceneProblem:2974 | revealLedgerCache:2979 | resolveScene:2985 | dispatchProblem:3011 | sendDispatch:3020 | readDispatchReport:3027 | settleDispatch:3035 | openingOccupied:3067 | climbThrough:3082 | breachProblem:3100 | breach:3110 | door:3149 | barricade:3180 | unboard:3196 | removeBarrier:3207 | minutesToRain:3219 | watchReading:3235 | sight:3255 | canSee:3262 | drainLight:3271 | useTap:3280 | useGenerator:3301 | updateUtilities:3322 | fireBatch:3355 | startFireBatch:3362 | collectFireBatch:3378 | mushroomProblem:3421 | harvestMushroom:3428 | updateFungalAlert:3443 | readFieldNote:3459 | wildProblem:3479 | useWild:3501 | sow:3536 | waterGarden:3546 | gardenYield:3554 | harvestGarden:3560 | growGarden:3578 | updateOutdoor:3590 | catchUpArea:3601 | evaAtShelter:3638 | toggleGardenHelp:3643 | tendShelterGarden:3652 | restOnSeat:3674 | dismantleFurniture:3685 | contextual:3695 | recruit:3753 | threats:3763 | damageFactor:3767 | aimChance:3774 | inAttackRange:3779 | closestInReach:3783 | attackTarget:3794 | touchAttackTarget:3800 | weaponProblem:3815 | endPursuit:3821 | endWindup:3827 | faceTowards:3832 | carriedSupply:3838 | defeat:3850 | burstGas:3869 | updateGas:3876 | screamerTurn:3889 | attack:3904 | shove:3974 | updateGrab:4023 | pinnedBite:4037 | knockBack:4052 | splat:4062 | hitFeel:4068 | tryGrab:4076 | releaseGrab:4088 | bite:4099 | hurt:4115 | move:4163 | follow:4200 | walkTo:4226 | target:4238 | approach:4245 | updatePlayer:4261 | canTargetEva:4351 | leaveTrack:4359 | nearbyTrack:4374 | inspectTrack:4387 | updateEnemies:4400 | updateNpc:4543 | explore:4566 | updateExposure:4577 | updateNeeds:4590 | tick:4633 | updateDoorLure:4700 | breakLeg:4732 | healFracture:4740 | updateSickness:4749 | freeSpot:4774 | unstick:4787 | startSleep:4809 | beginSleep:4821 | sleepStep:4829 | sleepIntruder:4844 | wake:4861 | waitTarget:4883 | autoPauseDue:4890 | waitProblem:4895 | beginWait:4903 | waitStep:4913 | endWait:4926 | fastSleep:4933 | sleep:4938 | moodles:4945 | snapshotPlayer:4969 | snapshotZone:4973 | snapshotRun:4982 | zoneShape:5004 | migrate:5022 | restore:5028

## game/view.js (3829 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | campfireSmoke:769 | prop:789 | roof:1378 | roofArt:1400 | roofCoversPlayer:1451 | clearOfSurvivor:1462 | marker:1473 | survivorPalette:1522 | actorFrame:1535 | drawHeldWeapon:1744 | weaponIcon:1773 | drawZombieSprite:1793 | pickPlainInfected:1862 | recolouredAtlas:1884 | lookTable:1965 | lookRandom:1982 | lookJob:1988 | infectedLook:1995 | lookBase:2024 | paintLook:2050 | infectedSheet:2070 | characterFor:2093 | bossVariant:2114 | bossGuardLeft:2122 | charImage:2129 | restPoseFor:2145 | occluded:2162 | drawPropSprite:2171 | drawRestPose:2182 | charactersReady:2209 | preloadCharacters:2232 | drawCharacter:2242 | microActor:2314 | equipmentPortrait:2387 | deathFall:2403 | actor:2410 | actorBody:2419 | beamReach:2627 | flashlightBeam:2637 | warmBeamSprite:2657 | warmFlashlight:2680 | windowGlow:2706 | weatherEffects:2730 | drawDestination:2766 | chunkSignature:2793 | buildChunk:2801 | groundLayer:2829 | dimAround:2846 | afterlifePixels:2884 | afterlifePortrait:2911 | darkAtlas:2930 | afterlifeSprite:2960 | afterlifeDirection:3023 | afterlifeStride:3035 | afterlifeCover:3049 | renderAfterlife:3063 | afterlifeOverlay:3312 | render:3367 | locate:3721 | mapFit:3741 | mapPoint:3746 | minimapLayer:3754 | minimap:3773

## game/game.js (3329 lines)
applyDisplay:42 | feelHits:60 | keepJournal:72 | applyJournal:77 | read:122 | write:126 | backUp:130 | save:139 | clearStick:160 | resetInput:167 | updateDisplayMode:180 | toggleFullscreen:192 | activate:217 | setNavigation:240 | opening:247 | startPrologue:266 | updatePrologue:286 | prologueText:324 | startLesson:340 | endLesson:353 | updateLesson:369 | startAfterlife:394 | dayCheckpoint:405 | takeDayCheckpoint:409 | restartDay:415 | deathSummary:427 | skipAfterlife:442 | endAfterlife:449 | afterlifeAction:463 | confirmNewRun:470 | start:486 | traitsReady:522 | startStory:532 | startRecommended:551 | showStartDetail:568 | savedAssists:586 | assistsOn:593 | difficultyPanel:598 | applyDifficulty:619 | rememberSetup:648 | worldRulesEditor:654 | applyWorldRules:672 | importSummary:689 | continueLabel:700 | resumeSaved:708 | aiChat:727 | show:737 | close:751 | menu:765 | showNewRunChoices:777 | newRunMenu:789 | focusTitle:796 | titleScreen:801 | wakeSound:821 | uiSound:849 | updateSoundscape:855 | syncSound:901 | objectives:910 | objectiveHtml:925 | skillsHtml:929 | conditions:942 | nearbyObjects:962 | guidedBat:977 | interactionLabel:984 | canTalk:997 | setHtml:1003 | updateHud:1009 | help:1163 | landmarks:1173 | map:1183 | savePinForm:1233 | itemIcon:1250 | weaponCondition:1260 | itemDescription:1266 | matches:1296 | inventoryItems:1306 | nearbyItems:1329 | updateInventoryLists:1350 | bag:1392 | useBelt:1430 | updateBelt:1437 | beltPanel:1459 | gear:1473 | survivorFields:1529 | survivorProfile:1538 | showTraitPoints:1547 | updateSurvivorPreview:1555 | setSetupSurvivor:1563 | editSurvivor:1573 | crafting:1587 | health:1608 | dailySummary:1638 | diary:1651 | dispatchStatus:1682 | fieldLedger:1697 | ledgerEntry:1736 | ledgerReport:1742 | ledgerPanel:1751 | playtestReport:1790 | copyPlaytest:1834 | knownStory:1847 | storyText:1852 | outbreakLog:1856 | storyEntry:1865 | supplyRun:1874 | gardenStatus:1902 | gardenProject:1911 | waterProject:1931 | utilities:1952 | npcPanel:1971 | gardenPanel:1988 | stationPanel:2012 | waitButtons:2063 | objectPanel:2069 | interact:2260 | interactions:2269 | nearbyAction:2286 | strike:2323 | quickUse:2331 | pause:2339 | visualAtmosphere:2362 | atmospherePanel:2366 | applyAtmosphere:2385 | runCard:2411 | shareRun:2438 | exportSave:2454 | refreshPanel:2461 | bagChanged:2469 | changeInventory:2479 | bindTap:2876 | updateStick:2949 | shoveOrBrake:2977 | frame:3138
