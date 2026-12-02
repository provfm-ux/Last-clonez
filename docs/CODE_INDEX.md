# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (782 lines)
worldRules:237 | traitLoadout:596 | character:678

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

## game/sim.js (5117 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | add:70 | remove:83 | notify:93 | stockGardenSeeds:99 | prepareSupplies:111 | addUtilities:130 | stockFieldGear:148 | placeStartingBat:176 | stockSkillBooks:188 | stockLongHaul:205 | stockStoneMaterials:231 | stockPantry:252 | balanceExploration:272 | stockTravelRoutes:329 | closeDaily:388 | testJump:401 | fastForward:410 | restoreDaily:416 | create:429 | createControl:559 | difficultyOptions:611 | setDifficulty:620 | dangerRating:639 | recordPlaytest:647 | createRecommended:651 | campaignGoals:669 | campaignGoal:697 | campaignTarget:702 | idleIdea:735 | radioNeeds:759 | radioChecklist:769 | startOpening:779 | openingHint:788 | baseDoor:792 | openingWalker:796 | advanceOpening:808 | campaignTip:820 | pinnedGoal:865 | nearby:879 | containers:883 | readCinemaNote:902 | unreadClueAt:910 | nearbyClues:917 | readClue:922 | isSupplyCache:928 | nearbySupplyCache:933 | collectSupplyCache:939 | sources:951 | available:955 | consume:959 | collect:973 | collectAll:1006 | drop:1025 | stash:1054 | use:1064 | beltItem:1162 | setBelt:1170 | useBelt:1177 | activeLight:1186 | replaceBattery:1191 | toggleLight:1200 | recipeProblem:1220 | craft:1244 | place:1271 | vehicle:1314 | enterVehicle:1318 | exitVehicle:1340 | refuel:1368 | vehicleRepairProblem:1382 | repairVehicle:1390 | brake:1402 | updateVehicle:1413 | longHaulGoals:1502 | longHaulHint:1515 | updateLongHaul:1539 | destination:1564 | markDestination:1588 | markStation:1608 | restoreCampaign:1621 | placeCampaignPages:1649 | takeStatue:1669 | rafflePrizes:1714 | releaseFromToilets:1726 | updateCinemaTrap:1737 | updatePineRidge:1757 | updateCinemaBuff:1788 | placeIronworks:1799 | dismantleCage:1824 | readTerminal:1849 | placeGrottoPlate:1858 | readGrottoPlate:1865 | placeFatHill:1878 | bossDamage:1912 | removeGuard:1948 | fathillFear:1957 | fathillFinale:1967 | playViolin:1978 | spotIn:1994 | placeAmigo1:2002 | placeRandomFinds:2021 | roomSpots:2051 | placeOptional:2058 | updateOptional:2086 | updateTide:2101 | updateViolinCall:2119 | placeFortress:2151 | throwMolotov:2182 | updateFire:2201 | pipBurn:2211 | pipFinale:2218 | aiSend:2230 | useAiTerminal:2260 | seeEpilogue:2269 | vicFinale:2275 | readVicDiary:2284 | placeFieldsLedger:2298 | fieldsAlarm:2314 | readFieldsLedger:2322 | finishGrotto:2340 | placeEvaDiary:2350 | updateEva:2361 | readEvaDiary:2379 | readCampaignPage:2388 | campaignProblem:2416 | travelProblem:2425 | arrivalPosition:2437 | travel:2448 | exploredTile:2491 | saveMapPin:2496 | markPin:2515 | removePin:2523 | noise:2532 | hear:2550 | hearZombie:2573 | encounterSlots:2588 | newInfected:2594 | freeEncounterSpot:2600 | wakeNest:2606 | touchFungus:2625 | noticeCrib:2629 | inspectCrib:2639 | warnHorde:2645 | resumeEncounterWarning:2653 | waveSpots:2657 | updateHordes:2667 | waitWithWatch:2724 | armWatch:2747 | updateAtmosphere:2757 | listenAtDoor:2818 | sceneProblem:2838 | revealLedgerCache:2843 | resolveScene:2849 | dispatchProblem:2875 | sendDispatch:2884 | readDispatchReport:2891 | settleDispatch:2899 | openingOccupied:2931 | climbThrough:2946 | breachProblem:2964 | breach:2974 | door:3013 | barricade:3044 | unboard:3060 | removeBarrier:3071 | minutesToRain:3083 | sight:3112 | canSee:3119 | drainLight:3128 | useTap:3137 | useGenerator:3158 | updateUtilities:3179 | fireBatch:3212 | startFireBatch:3219 | collectFireBatch:3235 | mushroomProblem:3278 | harvestMushroom:3285 | updateFungalAlert:3300 | readFieldNote:3316 | wildProblem:3336 | useWild:3358 | sow:3393 | waterGarden:3403 | gardenYield:3411 | harvestGarden:3417 | growGarden:3435 | updateOutdoor:3447 | catchUpArea:3458 | evaAtShelter:3495 | toggleGardenHelp:3500 | tendShelterGarden:3509 | restOnSeat:3531 | dismantleFurniture:3542 | contextual:3552 | recruit:3609 | threats:3619 | damageFactor:3623 | aimChance:3630 | inAttackRange:3635 | closestInReach:3639 | attackTarget:3650 | touchAttackTarget:3656 | weaponProblem:3671 | endPursuit:3677 | endWindup:3683 | faceTowards:3688 | carriedSupply:3694 | defeat:3706 | burstGas:3725 | updateGas:3732 | screamerTurn:3745 | attack:3760 | shove:3829 | updateGrab:3878 | pinnedBite:3892 | knockBack:3907 | hitFeel:3915 | tryGrab:3922 | releaseGrab:3934 | bite:3944 | hurt:3958 | move:4005 | follow:4042 | walkTo:4068 | target:4080 | approach:4087 | updatePlayer:4103 | canTargetEva:4193 | leaveTrack:4201 | nearbyTrack:4216 | inspectTrack:4229 | updateEnemies:4242 | updateNpc:4385 | explore:4408 | updateExposure:4419 | updateNeeds:4432 | tick:4470 | updateDoorLure:4537 | breakLeg:4569 | healFracture:4577 | updateSickness:4586 | freeSpot:4611 | unstick:4624 | startSleep:4641 | fastSleep:4651 | sleep:4677 | moodles:4684 | snapshotPlayer:4708 | snapshotZone:4712 | snapshotRun:4721 | zoneShape:4743 | migrate:4761 | restore:4767

## game/view.js (3670 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1368 | roofArt:1390 | roofCoversPlayer:1441 | marker:1449 | survivorPalette:1495 | actorFrame:1507 | drawHeldWeapon:1716 | weaponIcon:1745 | drawZombieSprite:1765 | pickPlainInfected:1828 | recolouredAtlas:1846 | lookTable:1925 | lookRandom:1942 | lookJob:1948 | infectedLook:1955 | lookBase:1984 | paintLook:2010 | infectedSheet:2030 | characterFor:2053 | charImage:2072 | restPoseFor:2081 | occluded:2098 | drawPropSprite:2107 | drawRestPose:2118 | charactersReady:2144 | drawCharacter:2162 | microActor:2211 | equipmentPortrait:2280 | deathFall:2296 | actor:2303 | actorBody:2312 | beamReach:2491 | flashlightBeam:2501 | warmBeamSprite:2521 | warmFlashlight:2544 | windowGlow:2570 | weatherEffects:2594 | drawDestination:2630 | chunkSignature:2657 | buildChunk:2665 | groundLayer:2693 | dimAround:2710 | afterlifePixels:2748 | afterlifePortrait:2775 | darkAtlas:2794 | afterlifeSprite:2824 | afterlifeDirection:2884 | afterlifeStride:2896 | afterlifeCover:2910 | renderAfterlife:2924 | afterlifeOverlay:3174 | render:3229 | locate:3562 | mapFit:3582 | mapPoint:3587 | minimapLayer:3595 | minimap:3614

## game/game.js (3032 lines)
feelHits:34 | read:83 | write:87 | backUp:91 | save:100 | clearStick:121 | resetInput:128 | updateDisplayMode:141 | toggleFullscreen:153 | activate:178 | setNavigation:199 | opening:206 | startLesson:220 | endLesson:233 | updateLesson:247 | startAfterlife:271 | deathSummary:282 | skipAfterlife:294 | endAfterlife:301 | afterlifeAction:315 | confirmNewRun:322 | start:338 | traitsReady:367 | startStory:377 | startRecommended:388 | showStartDetail:405 | savedAssists:423 | assistsOn:430 | difficultyPanel:435 | applyDifficulty:456 | rememberSetup:485 | worldRulesEditor:491 | applyWorldRules:509 | importSummary:526 | continueLabel:537 | resumeSaved:545 | aiChat:564 | show:574 | close:588 | menu:602 | titleScreen:612 | wakeSound:631 | cue:644 | uiSound:666 | updateSoundscape:667 | syncSound:718 | objectives:727 | objectiveHtml:742 | skillsHtml:746 | conditions:758 | nearbyObjects:778 | guidedBat:793 | interactionLabel:799 | canTalk:811 | setHtml:817 | updateHud:823 | help:966 | landmarks:976 | map:986 | savePinForm:1036 | itemIcon:1053 | weaponCondition:1063 | itemDescription:1069 | matches:1099 | inventoryItems:1109 | nearbyItems:1132 | updateInventoryLists:1153 | bag:1195 | useBelt:1233 | updateBelt:1240 | beltPanel:1262 | gear:1276 | survivorFields:1331 | survivorProfile:1340 | showTraitPoints:1349 | updateSurvivorPreview:1357 | setSetupSurvivor:1365 | editSurvivor:1375 | crafting:1389 | health:1410 | dailySummary:1440 | diary:1453 | dispatchStatus:1484 | fieldLedger:1499 | ledgerEntry:1538 | ledgerReport:1544 | ledgerPanel:1553 | playtestReport:1592 | copyPlaytest:1636 | knownStory:1649 | storyText:1654 | outbreakLog:1658 | storyEntry:1667 | supplyRun:1676 | gardenStatus:1704 | gardenProject:1713 | waterProject:1733 | utilities:1754 | releases:1773 | research:1780 | npcPanel:1788 | gardenPanel:1805 | stationPanel:1829 | objectPanel:1879 | interact:2064 | interactions:2073 | nearbyAction:2090 | strike:2127 | quickUse:2135 | pause:2142 | visualAtmosphere:2152 | atmospherePanel:2156 | applyAtmosphere:2169 | runCard:2187 | shareRun:2214 | exportSave:2230 | refreshPanel:2237 | bagChanged:2245 | changeInventory:2255 | bindTap:2627 | updateStick:2700 | shoveOrBrake:2728 | frame:2874
