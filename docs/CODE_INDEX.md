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

## game/sim.js (5392 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:581 | difficultyOptions:633 | setDifficulty:642 | dangerRating:661 | recordPlaytest:669 | createRecommended:673 | campaignGoals:693 | campaignGoal:721 | campaignTarget:726 | idleIdea:760 | radioNeeds:784 | radioChecklist:794 | startOpening:804 | openingHint:813 | baseDoor:817 | openingWalker:821 | advanceOpening:833 | skipOpening:847 | assistLevel:858 | pageLead:867 | placeWords:882 | giveFirstLead:894 | askHint:906 | campaignTip:931 | pinnedGoal:982 | nearby:999 | containers:1003 | readCinemaNote:1025 | unreadClueAt:1033 | nearbyClues:1040 | readClue:1045 | isSupplyCache:1051 | nearbySupplyCache:1056 | collectSupplyCache:1062 | sources:1074 | available:1078 | consume:1082 | collect:1096 | collectAll:1129 | drop:1148 | stash:1177 | use:1187 | beltItem:1295 | setBelt:1303 | useBelt:1310 | activeLight:1319 | replaceBattery:1324 | toggleLight:1333 | recipeProblem:1353 | craft:1377 | place:1404 | vehicle:1447 | enterVehicle:1451 | exitVehicle:1473 | refuel:1501 | vehicleRepairProblem:1515 | repairVehicle:1523 | brake:1535 | updateVehicle:1546 | longHaulGoals:1635 | longHaulHint:1648 | updateLongHaul:1672 | destination:1697 | destinationFor:1702 | markDestination:1728 | markStation:1748 | restoreCampaign:1761 | placeCampaignPages:1789 | takeStatue:1809 | rafflePrizes:1854 | releaseFromToilets:1866 | updateCinemaTrap:1877 | updatePineRidge:1897 | updateCinemaBuff:1928 | placeIronworks:1939 | dismantleCage:1964 | readTerminal:1989 | placeGrottoPlate:1998 | readGrottoPlate:2005 | placeFatHill:2018 | bossDamage:2052 | removeGuard:2088 | fathillFear:2097 | fathillFinale:2107 | playViolin:2118 | spotIn:2134 | placeAmigo1:2142 | placeRandomFinds:2161 | roomSpots:2191 | placeOptional:2198 | updateOptional:2227 | updateTide:2242 | updateViolinCall:2260 | placeFortress:2292 | throwMolotov:2323 | updateFire:2342 | pipBurn:2352 | pipFinale:2359 | aiSend:2371 | useAiTerminal:2401 | seeEpilogue:2410 | vicFinale:2416 | readVicDiary:2425 | placeFieldsLedger:2439 | fieldsAlarm:2455 | readFieldsLedger:2463 | finishGrotto:2481 | placeEvaDiary:2491 | updateEva:2502 | readEvaDiary:2520 | readCampaignPage:2529 | campaignProblem:2554 | travelProblem:2563 | arrivalPosition:2575 | travel:2586 | exploredTile:2629 | saveMapPin:2634 | markPin:2656 | removePin:2664 | noise:2673 | hear:2691 | hearZombie:2713 | encounterSlots:2728 | newInfected:2734 | freeEncounterSpot:2740 | wakeNest:2746 | touchFungus:2765 | noticeCrib:2769 | inspectCrib:2779 | warnHorde:2785 | resumeEncounterWarning:2793 | waveSpots:2797 | updateHordes:2807 | waitWithWatch:2864 | armWatch:2887 | updateAtmosphere:2897 | listenAtDoor:2958 | sceneProblem:2978 | revealLedgerCache:2983 | resolveScene:2989 | dispatchProblem:3015 | sendDispatch:3024 | readDispatchReport:3031 | settleDispatch:3039 | openingOccupied:3071 | climbThrough:3086 | breachProblem:3104 | breach:3114 | door:3153 | barricade:3184 | unboard:3200 | removeBarrier:3211 | minutesToRain:3223 | watchReading:3239 | sight:3259 | canSee:3266 | drainLight:3275 | useTap:3284 | useGenerator:3305 | updateUtilities:3326 | fireBatch:3359 | startFireBatch:3366 | collectFireBatch:3382 | mushroomProblem:3425 | harvestMushroom:3432 | updateFungalAlert:3447 | readFieldNote:3463 | wildProblem:3483 | useWild:3505 | sow:3540 | waterGarden:3550 | gardenYield:3558 | harvestGarden:3564 | growGarden:3582 | updateOutdoor:3594 | catchUpArea:3605 | evaAtShelter:3642 | toggleGardenHelp:3647 | tendShelterGarden:3656 | restOnSeat:3678 | dismantleFurniture:3689 | contextual:3699 | recruit:3757 | threats:3767 | damageFactor:3771 | aimChance:3778 | inAttackRange:3783 | closestInReach:3787 | attackTarget:3798 | touchAttackTarget:3804 | weaponProblem:3819 | endPursuit:3825 | endWindup:3831 | faceTowards:3836 | carriedSupply:3842 | defeat:3854 | burstGas:3873 | updateGas:3880 | screamerTurn:3893 | attack:3908 | shove:3978 | updateGrab:4027 | pinnedBite:4041 | knockBack:4056 | splat:4066 | hitFeel:4072 | tryGrab:4080 | releaseGrab:4092 | bite:4103 | hurt:4119 | move:4167 | follow:4204 | walkTo:4230 | target:4242 | approach:4249 | updatePlayer:4265 | canTargetEva:4355 | leaveTrack:4363 | nearbyTrack:4378 | inspectTrack:4391 | updateEnemies:4404 | updateNpc:4547 | explore:4570 | updateExposure:4581 | updateNeeds:4594 | tick:4637 | updateDoorLure:4704 | breakLeg:4736 | healFracture:4744 | updateSickness:4753 | freeSpot:4778 | unstick:4791 | startSleep:4813 | beginSleep:4825 | sleepStep:4833 | sleepIntruder:4848 | wake:4865 | waitTarget:4887 | autoPauseDue:4894 | waitProblem:4899 | beginWait:4907 | waitStep:4917 | endWait:4930 | fastSleep:4937 | sleep:4942 | moodles:4949 | snapshotPlayer:4973 | snapshotZone:4977 | snapshotRun:4986 | zoneShape:5008 | migrate:5026 | restore:5032

## game/view.js (3829 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | campfireSmoke:769 | prop:789 | roof:1378 | roofArt:1400 | roofCoversPlayer:1451 | clearOfSurvivor:1462 | marker:1473 | survivorPalette:1522 | actorFrame:1535 | drawHeldWeapon:1744 | weaponIcon:1773 | drawZombieSprite:1793 | pickPlainInfected:1862 | recolouredAtlas:1884 | lookTable:1965 | lookRandom:1982 | lookJob:1988 | infectedLook:1995 | lookBase:2024 | paintLook:2050 | infectedSheet:2070 | characterFor:2093 | bossVariant:2114 | bossGuardLeft:2122 | charImage:2129 | restPoseFor:2145 | occluded:2162 | drawPropSprite:2171 | drawRestPose:2182 | charactersReady:2209 | preloadCharacters:2232 | drawCharacter:2242 | microActor:2314 | equipmentPortrait:2387 | deathFall:2403 | actor:2410 | actorBody:2419 | beamReach:2627 | flashlightBeam:2637 | warmBeamSprite:2657 | warmFlashlight:2680 | windowGlow:2706 | weatherEffects:2730 | drawDestination:2766 | chunkSignature:2793 | buildChunk:2801 | groundLayer:2829 | dimAround:2846 | afterlifePixels:2884 | afterlifePortrait:2911 | darkAtlas:2930 | afterlifeSprite:2960 | afterlifeDirection:3023 | afterlifeStride:3035 | afterlifeCover:3049 | renderAfterlife:3063 | afterlifeOverlay:3312 | render:3367 | locate:3721 | mapFit:3741 | mapPoint:3746 | minimapLayer:3754 | minimap:3773

## game/game.js (3372 lines)
applyDisplay:42 | feelHits:64 | keepJournal:76 | applyJournal:81 | read:126 | write:130 | backUp:134 | save:143 | clearStick:164 | resetInput:171 | updateDisplayMode:184 | toggleFullscreen:196 | activate:221 | setNavigation:244 | opening:251 | startPrologue:270 | updatePrologue:290 | prologueText:328 | startLesson:344 | endLesson:357 | updateLesson:373 | startAfterlife:398 | dayCheckpoint:409 | takeDayCheckpoint:413 | restartDay:419 | deathSummary:431 | skipAfterlife:446 | endAfterlife:453 | afterlifeAction:467 | confirmNewRun:474 | start:490 | traitsReady:526 | startStory:536 | startRecommended:555 | showStartDetail:572 | savedAssists:590 | assistsOn:597 | difficultyPanel:602 | applyDifficulty:623 | rememberSetup:652 | worldRulesEditor:658 | applyWorldRules:676 | importSummary:693 | continueLabel:704 | resumeSaved:712 | aiChat:731 | show:741 | close:755 | menu:769 | showNewRunChoices:781 | newRunMenu:793 | focusTitle:800 | titleScreen:805 | wakeSound:825 | uiSound:853 | updateSoundscape:859 | syncSound:905 | objectives:914 | objectiveHtml:929 | skillsHtml:933 | conditions:946 | nearbyObjects:966 | guidedBat:981 | interactionLabel:988 | canTalk:1001 | setHtml:1007 | hudGoal:1014 | updateHud:1021 | help:1176 | landmarks:1186 | map:1196 | savePinForm:1246 | itemIcon:1265 | weaponCondition:1275 | itemDescription:1281 | matches:1311 | inventoryItems:1321 | nearbyItems:1344 | updateInventoryLists:1365 | bag:1407 | useBelt:1445 | updateBelt:1452 | beltPanel:1474 | gear:1488 | survivorFields:1544 | survivorProfile:1553 | showTraitPoints:1562 | updateSurvivorPreview:1570 | setSetupSurvivor:1578 | editSurvivor:1588 | crafting:1602 | health:1623 | dailySummary:1653 | diary:1666 | dispatchStatus:1697 | fieldLedger:1712 | ledgerEntry:1751 | ledgerReport:1757 | ledgerPanel:1766 | playtestReport:1805 | copyPlaytest:1849 | knownStory:1862 | storyText:1867 | outbreakLog:1871 | storyEntry:1880 | supplyRun:1889 | gardenStatus:1917 | gardenProject:1926 | waterProject:1946 | utilities:1967 | npcPanel:1986 | gardenPanel:2003 | stationPanel:2027 | waitButtons:2078 | objectPanel:2084 | interact:2275 | interactions:2284 | nearbyAction:2301 | strike:2338 | quickUse:2346 | pause:2354 | focusIn:2370 | settingsMenu:2378 | saveFileMenu:2391 | visualAtmosphere:2398 | atmospherePanel:2402 | applyAtmosphere:2425 | runCard:2450 | shareRun:2477 | exportSave:2493 | refreshPanel:2500 | bagChanged:2508 | changeInventory:2518 | bindTap:2919 | updateStick:2992 | shoveOrBrake:3020 | frame:3181
