# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (783 lines)
worldRules:237 | traitLoadout:597 | character:679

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

## game/sim.js (5146 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:447 | createControl:577 | difficultyOptions:629 | setDifficulty:638 | dangerRating:657 | recordPlaytest:665 | createRecommended:669 | campaignGoals:687 | campaignGoal:715 | campaignTarget:720 | idleIdea:753 | radioNeeds:777 | radioChecklist:787 | startOpening:797 | openingHint:806 | baseDoor:810 | openingWalker:814 | advanceOpening:826 | campaignTip:838 | pinnedGoal:883 | nearby:897 | containers:901 | readCinemaNote:920 | unreadClueAt:928 | nearbyClues:935 | readClue:940 | isSupplyCache:946 | nearbySupplyCache:951 | collectSupplyCache:957 | sources:969 | available:973 | consume:977 | collect:991 | collectAll:1024 | drop:1043 | stash:1072 | use:1082 | beltItem:1180 | setBelt:1188 | useBelt:1195 | activeLight:1204 | replaceBattery:1209 | toggleLight:1218 | recipeProblem:1238 | craft:1262 | place:1289 | vehicle:1332 | enterVehicle:1336 | exitVehicle:1358 | refuel:1386 | vehicleRepairProblem:1400 | repairVehicle:1408 | brake:1420 | updateVehicle:1431 | longHaulGoals:1520 | longHaulHint:1533 | updateLongHaul:1557 | destination:1582 | markDestination:1606 | markStation:1626 | restoreCampaign:1639 | placeCampaignPages:1667 | takeStatue:1687 | rafflePrizes:1732 | releaseFromToilets:1744 | updateCinemaTrap:1755 | updatePineRidge:1775 | updateCinemaBuff:1806 | placeIronworks:1817 | dismantleCage:1842 | readTerminal:1867 | placeGrottoPlate:1876 | readGrottoPlate:1883 | placeFatHill:1896 | bossDamage:1930 | removeGuard:1966 | fathillFear:1975 | fathillFinale:1985 | playViolin:1996 | spotIn:2012 | placeAmigo1:2020 | placeRandomFinds:2039 | roomSpots:2069 | placeOptional:2076 | updateOptional:2104 | updateTide:2119 | updateViolinCall:2137 | placeFortress:2169 | throwMolotov:2200 | updateFire:2219 | pipBurn:2229 | pipFinale:2236 | aiSend:2248 | useAiTerminal:2278 | seeEpilogue:2287 | vicFinale:2293 | readVicDiary:2302 | placeFieldsLedger:2316 | fieldsAlarm:2332 | readFieldsLedger:2340 | finishGrotto:2358 | placeEvaDiary:2368 | updateEva:2379 | readEvaDiary:2397 | readCampaignPage:2406 | campaignProblem:2434 | travelProblem:2443 | arrivalPosition:2455 | travel:2466 | exploredTile:2509 | saveMapPin:2514 | markPin:2533 | removePin:2541 | noise:2550 | hear:2568 | hearZombie:2591 | encounterSlots:2606 | newInfected:2612 | freeEncounterSpot:2618 | wakeNest:2624 | touchFungus:2643 | noticeCrib:2647 | inspectCrib:2657 | warnHorde:2663 | resumeEncounterWarning:2671 | waveSpots:2675 | updateHordes:2685 | waitWithWatch:2742 | armWatch:2765 | updateAtmosphere:2775 | listenAtDoor:2836 | sceneProblem:2856 | revealLedgerCache:2861 | resolveScene:2867 | dispatchProblem:2893 | sendDispatch:2902 | readDispatchReport:2909 | settleDispatch:2917 | openingOccupied:2949 | climbThrough:2964 | breachProblem:2982 | breach:2992 | door:3031 | barricade:3062 | unboard:3078 | removeBarrier:3089 | minutesToRain:3101 | sight:3130 | canSee:3137 | drainLight:3146 | useTap:3155 | useGenerator:3176 | updateUtilities:3197 | fireBatch:3230 | startFireBatch:3237 | collectFireBatch:3253 | mushroomProblem:3296 | harvestMushroom:3303 | updateFungalAlert:3318 | readFieldNote:3334 | wildProblem:3354 | useWild:3376 | sow:3411 | waterGarden:3421 | gardenYield:3429 | harvestGarden:3435 | growGarden:3453 | updateOutdoor:3465 | catchUpArea:3476 | evaAtShelter:3513 | toggleGardenHelp:3518 | tendShelterGarden:3527 | restOnSeat:3549 | dismantleFurniture:3560 | contextual:3570 | recruit:3627 | threats:3637 | damageFactor:3641 | aimChance:3648 | inAttackRange:3653 | closestInReach:3657 | attackTarget:3668 | touchAttackTarget:3674 | weaponProblem:3689 | endPursuit:3695 | endWindup:3701 | faceTowards:3706 | carriedSupply:3712 | defeat:3724 | burstGas:3743 | updateGas:3750 | screamerTurn:3763 | attack:3778 | shove:3847 | updateGrab:3896 | pinnedBite:3910 | knockBack:3925 | splat:3935 | hitFeel:3941 | tryGrab:3949 | releaseGrab:3961 | bite:3971 | hurt:3985 | move:4033 | follow:4070 | walkTo:4096 | target:4108 | approach:4115 | updatePlayer:4131 | canTargetEva:4221 | leaveTrack:4229 | nearbyTrack:4244 | inspectTrack:4257 | updateEnemies:4270 | updateNpc:4413 | explore:4436 | updateExposure:4447 | updateNeeds:4460 | tick:4498 | updateDoorLure:4565 | breakLeg:4597 | healFracture:4605 | updateSickness:4614 | freeSpot:4639 | unstick:4652 | startSleep:4669 | fastSleep:4679 | sleep:4705 | moodles:4712 | snapshotPlayer:4736 | snapshotZone:4740 | snapshotRun:4749 | zoneShape:4771 | migrate:4789 | restore:4795

## game/view.js (3680 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1368 | roofArt:1390 | roofCoversPlayer:1441 | marker:1449 | survivorPalette:1495 | actorFrame:1507 | drawHeldWeapon:1716 | weaponIcon:1745 | drawZombieSprite:1765 | pickPlainInfected:1828 | recolouredAtlas:1846 | lookTable:1925 | lookRandom:1942 | lookJob:1948 | infectedLook:1955 | lookBase:1984 | paintLook:2010 | infectedSheet:2030 | characterFor:2053 | charImage:2072 | restPoseFor:2081 | occluded:2098 | drawPropSprite:2107 | drawRestPose:2118 | charactersReady:2144 | drawCharacter:2162 | microActor:2211 | equipmentPortrait:2280 | deathFall:2296 | actor:2303 | actorBody:2312 | beamReach:2491 | flashlightBeam:2501 | warmBeamSprite:2521 | warmFlashlight:2544 | windowGlow:2570 | weatherEffects:2594 | drawDestination:2630 | chunkSignature:2657 | buildChunk:2665 | groundLayer:2693 | dimAround:2710 | afterlifePixels:2748 | afterlifePortrait:2775 | darkAtlas:2794 | afterlifeSprite:2824 | afterlifeDirection:2884 | afterlifeStride:2896 | afterlifeCover:2910 | renderAfterlife:2924 | afterlifeOverlay:3174 | render:3229 | locate:3572 | mapFit:3592 | mapPoint:3597 | minimapLayer:3605 | minimap:3624

## game/game.js (3047 lines)
feelHits:34 | keepJournal:46 | applyJournal:51 | read:94 | write:98 | backUp:102 | save:111 | clearStick:132 | resetInput:139 | updateDisplayMode:152 | toggleFullscreen:164 | activate:189 | setNavigation:210 | opening:217 | startLesson:231 | endLesson:244 | updateLesson:258 | startAfterlife:282 | deathSummary:293 | skipAfterlife:306 | endAfterlife:313 | afterlifeAction:327 | confirmNewRun:334 | start:350 | traitsReady:380 | startStory:390 | startRecommended:401 | showStartDetail:419 | savedAssists:437 | assistsOn:444 | difficultyPanel:449 | applyDifficulty:470 | rememberSetup:499 | worldRulesEditor:505 | applyWorldRules:523 | importSummary:540 | continueLabel:551 | resumeSaved:559 | aiChat:578 | show:588 | close:602 | menu:616 | titleScreen:626 | wakeSound:645 | cue:658 | uiSound:680 | updateSoundscape:681 | syncSound:732 | objectives:741 | objectiveHtml:756 | skillsHtml:760 | conditions:773 | nearbyObjects:793 | guidedBat:808 | interactionLabel:814 | canTalk:826 | setHtml:832 | updateHud:838 | help:981 | landmarks:991 | map:1001 | savePinForm:1051 | itemIcon:1068 | weaponCondition:1078 | itemDescription:1084 | matches:1114 | inventoryItems:1124 | nearbyItems:1147 | updateInventoryLists:1168 | bag:1210 | useBelt:1248 | updateBelt:1255 | beltPanel:1277 | gear:1291 | survivorFields:1346 | survivorProfile:1355 | showTraitPoints:1364 | updateSurvivorPreview:1372 | setSetupSurvivor:1380 | editSurvivor:1390 | crafting:1404 | health:1425 | dailySummary:1455 | diary:1468 | dispatchStatus:1499 | fieldLedger:1514 | ledgerEntry:1553 | ledgerReport:1559 | ledgerPanel:1568 | playtestReport:1607 | copyPlaytest:1651 | knownStory:1664 | storyText:1669 | outbreakLog:1673 | storyEntry:1682 | supplyRun:1691 | gardenStatus:1719 | gardenProject:1728 | waterProject:1748 | utilities:1769 | releases:1788 | research:1795 | npcPanel:1803 | gardenPanel:1820 | stationPanel:1844 | objectPanel:1894 | interact:2079 | interactions:2088 | nearbyAction:2105 | strike:2142 | quickUse:2150 | pause:2157 | visualAtmosphere:2167 | atmospherePanel:2171 | applyAtmosphere:2184 | runCard:2202 | shareRun:2229 | exportSave:2245 | refreshPanel:2252 | bagChanged:2260 | changeInventory:2270 | bindTap:2642 | updateStick:2715 | shoveOrBrake:2743 | frame:2889
