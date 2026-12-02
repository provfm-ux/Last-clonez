# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (785 lines)
worldRules:237 | traitLoadout:599 | character:681

## game/research.js (334 lines)
(no named functions)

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

## game/recordings.js (57 lines)
(no named functions)

## game/soundscape.js (582 lines)
spaced:40 | voicesFor:48 | setVolumes:56 | makeBuffer:110 | makeStep:232 | decodeRecording:286 | preload:296 | recordingsFor:304 | load:309 | bankFor:323 | zombieClip:336 | playZombie:347 | play:374 | pickRecording:421 | output:429 | impulse:471 | setRoom:486 | roomFor:499 | ambience:509 | stop:562

## game/afterlife.js (362 lines)
search:43 | pathTo:57 | start:63 | range:127 | heat:136 | jolt:140 | burst:144 | summary:150 | finish:156 | objective:169 | ready:176 | screenInput:183 | action:189 | tick:233

## game/field-stories.js (253 lines)
place:184

## game/campaign-hints.js (48 lines)
track:23 | progress:28 | next:33 | restore:40

## game/campaign.js (100 lines)
closedReason:75 | missing:89

## game/sim.js (5156 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:447 | createControl:577 | difficultyOptions:629 | setDifficulty:638 | dangerRating:657 | recordPlaytest:665 | createRecommended:669 | campaignGoals:687 | campaignGoal:715 | campaignTarget:720 | idleIdea:753 | radioNeeds:777 | radioChecklist:787 | startOpening:797 | openingHint:806 | baseDoor:810 | openingWalker:814 | advanceOpening:826 | campaignTip:838 | pinnedGoal:883 | nearby:897 | containers:901 | readCinemaNote:920 | unreadClueAt:928 | nearbyClues:935 | readClue:940 | isSupplyCache:946 | nearbySupplyCache:951 | collectSupplyCache:957 | sources:969 | available:973 | consume:977 | collect:991 | collectAll:1024 | drop:1043 | stash:1072 | use:1082 | beltItem:1180 | setBelt:1188 | useBelt:1195 | activeLight:1204 | replaceBattery:1209 | toggleLight:1218 | recipeProblem:1238 | craft:1262 | place:1289 | vehicle:1332 | enterVehicle:1336 | exitVehicle:1358 | refuel:1386 | vehicleRepairProblem:1400 | repairVehicle:1408 | brake:1420 | updateVehicle:1431 | longHaulGoals:1520 | longHaulHint:1533 | updateLongHaul:1557 | destination:1582 | markDestination:1606 | markStation:1626 | restoreCampaign:1639 | placeCampaignPages:1667 | takeStatue:1687 | rafflePrizes:1732 | releaseFromToilets:1744 | updateCinemaTrap:1755 | updatePineRidge:1775 | updateCinemaBuff:1806 | placeIronworks:1817 | dismantleCage:1842 | readTerminal:1867 | placeGrottoPlate:1876 | readGrottoPlate:1883 | placeFatHill:1896 | bossDamage:1930 | removeGuard:1966 | fathillFear:1975 | fathillFinale:1985 | playViolin:1996 | spotIn:2012 | placeAmigo1:2020 | placeRandomFinds:2039 | roomSpots:2069 | placeOptional:2076 | updateOptional:2104 | updateTide:2119 | updateViolinCall:2137 | placeFortress:2169 | throwMolotov:2200 | updateFire:2219 | pipBurn:2229 | pipFinale:2236 | aiSend:2248 | useAiTerminal:2278 | seeEpilogue:2287 | vicFinale:2293 | readVicDiary:2302 | placeFieldsLedger:2316 | fieldsAlarm:2332 | readFieldsLedger:2340 | finishGrotto:2358 | placeEvaDiary:2368 | updateEva:2379 | readEvaDiary:2397 | readCampaignPage:2406 | campaignProblem:2434 | travelProblem:2443 | arrivalPosition:2455 | travel:2466 | exploredTile:2509 | saveMapPin:2514 | markPin:2533 | removePin:2541 | noise:2550 | hear:2568 | hearZombie:2591 | encounterSlots:2606 | newInfected:2612 | freeEncounterSpot:2618 | wakeNest:2624 | touchFungus:2643 | noticeCrib:2647 | inspectCrib:2657 | warnHorde:2663 | resumeEncounterWarning:2671 | waveSpots:2675 | updateHordes:2685 | waitWithWatch:2742 | armWatch:2765 | updateAtmosphere:2775 | listenAtDoor:2836 | sceneProblem:2856 | revealLedgerCache:2861 | resolveScene:2867 | dispatchProblem:2893 | sendDispatch:2902 | readDispatchReport:2909 | settleDispatch:2917 | openingOccupied:2949 | climbThrough:2964 | breachProblem:2982 | breach:2992 | door:3031 | barricade:3062 | unboard:3078 | removeBarrier:3089 | minutesToRain:3101 | watchReading:3117 | sight:3137 | canSee:3144 | drainLight:3153 | useTap:3162 | useGenerator:3183 | updateUtilities:3204 | fireBatch:3237 | startFireBatch:3244 | collectFireBatch:3260 | mushroomProblem:3303 | harvestMushroom:3310 | updateFungalAlert:3325 | readFieldNote:3341 | wildProblem:3361 | useWild:3383 | sow:3418 | waterGarden:3428 | gardenYield:3436 | harvestGarden:3442 | growGarden:3460 | updateOutdoor:3472 | catchUpArea:3483 | evaAtShelter:3520 | toggleGardenHelp:3525 | tendShelterGarden:3534 | restOnSeat:3556 | dismantleFurniture:3567 | contextual:3577 | recruit:3634 | threats:3644 | damageFactor:3648 | aimChance:3655 | inAttackRange:3660 | closestInReach:3664 | attackTarget:3675 | touchAttackTarget:3681 | weaponProblem:3696 | endPursuit:3702 | endWindup:3708 | faceTowards:3713 | carriedSupply:3719 | defeat:3731 | burstGas:3750 | updateGas:3757 | screamerTurn:3770 | attack:3785 | shove:3854 | updateGrab:3903 | pinnedBite:3917 | knockBack:3932 | splat:3942 | hitFeel:3948 | tryGrab:3956 | releaseGrab:3968 | bite:3979 | hurt:3995 | move:4043 | follow:4080 | walkTo:4106 | target:4118 | approach:4125 | updatePlayer:4141 | canTargetEva:4231 | leaveTrack:4239 | nearbyTrack:4254 | inspectTrack:4267 | updateEnemies:4280 | updateNpc:4423 | explore:4446 | updateExposure:4457 | updateNeeds:4470 | tick:4508 | updateDoorLure:4575 | breakLeg:4607 | healFracture:4615 | updateSickness:4624 | freeSpot:4649 | unstick:4662 | startSleep:4679 | fastSleep:4689 | sleep:4715 | moodles:4722 | snapshotPlayer:4746 | snapshotZone:4750 | snapshotRun:4759 | zoneShape:4781 | migrate:4799 | restore:4805

## game/view.js (3707 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1368 | roofArt:1390 | roofCoversPlayer:1441 | marker:1449 | survivorPalette:1498 | actorFrame:1510 | drawHeldWeapon:1719 | weaponIcon:1748 | drawZombieSprite:1768 | pickPlainInfected:1831 | recolouredAtlas:1849 | lookTable:1928 | lookRandom:1945 | lookJob:1951 | infectedLook:1958 | lookBase:1987 | paintLook:2013 | infectedSheet:2033 | characterFor:2056 | charImage:2075 | restPoseFor:2084 | occluded:2101 | drawPropSprite:2110 | drawRestPose:2121 | charactersReady:2148 | drawCharacter:2166 | microActor:2233 | equipmentPortrait:2302 | deathFall:2318 | actor:2325 | actorBody:2334 | beamReach:2513 | flashlightBeam:2523 | warmBeamSprite:2543 | warmFlashlight:2566 | windowGlow:2592 | weatherEffects:2616 | drawDestination:2652 | chunkSignature:2679 | buildChunk:2687 | groundLayer:2715 | dimAround:2732 | afterlifePixels:2770 | afterlifePortrait:2797 | darkAtlas:2816 | afterlifeSprite:2846 | afterlifeDirection:2906 | afterlifeStride:2918 | afterlifeCover:2932 | renderAfterlife:2946 | afterlifeOverlay:3196 | render:3251 | locate:3599 | mapFit:3619 | mapPoint:3624 | minimapLayer:3632 | minimap:3651

## game/game.js (3051 lines)
feelHits:34 | keepJournal:46 | applyJournal:51 | read:94 | write:98 | backUp:102 | save:111 | clearStick:132 | resetInput:139 | updateDisplayMode:152 | toggleFullscreen:164 | activate:189 | setNavigation:210 | opening:217 | startLesson:231 | endLesson:244 | updateLesson:258 | startAfterlife:282 | deathSummary:293 | skipAfterlife:306 | endAfterlife:313 | afterlifeAction:327 | confirmNewRun:334 | start:350 | traitsReady:380 | startStory:390 | startRecommended:401 | showStartDetail:419 | savedAssists:437 | assistsOn:444 | difficultyPanel:449 | applyDifficulty:470 | rememberSetup:499 | worldRulesEditor:505 | applyWorldRules:523 | importSummary:540 | continueLabel:551 | resumeSaved:559 | aiChat:578 | show:588 | close:602 | menu:616 | titleScreen:626 | wakeSound:645 | cue:658 | uiSound:680 | updateSoundscape:681 | syncSound:732 | objectives:741 | objectiveHtml:756 | skillsHtml:760 | conditions:773 | nearbyObjects:793 | guidedBat:808 | interactionLabel:814 | canTalk:827 | setHtml:833 | updateHud:839 | help:984 | landmarks:994 | map:1004 | savePinForm:1054 | itemIcon:1071 | weaponCondition:1081 | itemDescription:1087 | matches:1117 | inventoryItems:1127 | nearbyItems:1150 | updateInventoryLists:1171 | bag:1213 | useBelt:1251 | updateBelt:1258 | beltPanel:1280 | gear:1294 | survivorFields:1350 | survivorProfile:1359 | showTraitPoints:1368 | updateSurvivorPreview:1376 | setSetupSurvivor:1384 | editSurvivor:1394 | crafting:1408 | health:1429 | dailySummary:1459 | diary:1472 | dispatchStatus:1503 | fieldLedger:1518 | ledgerEntry:1557 | ledgerReport:1563 | ledgerPanel:1572 | playtestReport:1611 | copyPlaytest:1655 | knownStory:1668 | storyText:1673 | outbreakLog:1677 | storyEntry:1686 | supplyRun:1695 | gardenStatus:1723 | gardenProject:1732 | waterProject:1752 | utilities:1773 | releases:1792 | research:1799 | npcPanel:1807 | gardenPanel:1824 | stationPanel:1848 | objectPanel:1898 | interact:2083 | interactions:2092 | nearbyAction:2109 | strike:2146 | quickUse:2154 | pause:2161 | visualAtmosphere:2171 | atmospherePanel:2175 | applyAtmosphere:2188 | runCard:2206 | shareRun:2233 | exportSave:2249 | refreshPanel:2256 | bagChanged:2264 | changeInventory:2274 | bindTap:2646 | updateStick:2719 | shoveOrBrake:2747 | frame:2893
