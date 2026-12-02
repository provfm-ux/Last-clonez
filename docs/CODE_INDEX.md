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

## game/sim.js (5149 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:447 | createControl:577 | difficultyOptions:629 | setDifficulty:638 | dangerRating:657 | recordPlaytest:665 | createRecommended:669 | campaignGoals:687 | campaignGoal:715 | campaignTarget:720 | idleIdea:753 | radioNeeds:777 | radioChecklist:787 | startOpening:797 | openingHint:806 | baseDoor:810 | openingWalker:814 | advanceOpening:826 | campaignTip:838 | pinnedGoal:883 | nearby:897 | containers:901 | readCinemaNote:920 | unreadClueAt:928 | nearbyClues:935 | readClue:940 | isSupplyCache:946 | nearbySupplyCache:951 | collectSupplyCache:957 | sources:969 | available:973 | consume:977 | collect:991 | collectAll:1024 | drop:1043 | stash:1072 | use:1082 | beltItem:1180 | setBelt:1188 | useBelt:1195 | activeLight:1204 | replaceBattery:1209 | toggleLight:1218 | recipeProblem:1238 | craft:1262 | place:1289 | vehicle:1332 | enterVehicle:1336 | exitVehicle:1358 | refuel:1386 | vehicleRepairProblem:1400 | repairVehicle:1408 | brake:1420 | updateVehicle:1431 | longHaulGoals:1520 | longHaulHint:1533 | updateLongHaul:1557 | destination:1582 | markDestination:1606 | markStation:1626 | restoreCampaign:1639 | placeCampaignPages:1667 | takeStatue:1687 | rafflePrizes:1732 | releaseFromToilets:1744 | updateCinemaTrap:1755 | updatePineRidge:1775 | updateCinemaBuff:1806 | placeIronworks:1817 | dismantleCage:1842 | readTerminal:1867 | placeGrottoPlate:1876 | readGrottoPlate:1883 | placeFatHill:1896 | bossDamage:1930 | removeGuard:1966 | fathillFear:1975 | fathillFinale:1985 | playViolin:1996 | spotIn:2012 | placeAmigo1:2020 | placeRandomFinds:2039 | roomSpots:2069 | placeOptional:2076 | updateOptional:2104 | updateTide:2119 | updateViolinCall:2137 | placeFortress:2169 | throwMolotov:2200 | updateFire:2219 | pipBurn:2229 | pipFinale:2236 | aiSend:2248 | useAiTerminal:2278 | seeEpilogue:2287 | vicFinale:2293 | readVicDiary:2302 | placeFieldsLedger:2316 | fieldsAlarm:2332 | readFieldsLedger:2340 | finishGrotto:2358 | placeEvaDiary:2368 | updateEva:2379 | readEvaDiary:2397 | readCampaignPage:2406 | campaignProblem:2434 | travelProblem:2443 | arrivalPosition:2455 | travel:2466 | exploredTile:2509 | saveMapPin:2514 | markPin:2533 | removePin:2541 | noise:2550 | hear:2568 | hearZombie:2591 | encounterSlots:2606 | newInfected:2612 | freeEncounterSpot:2618 | wakeNest:2624 | touchFungus:2643 | noticeCrib:2647 | inspectCrib:2657 | warnHorde:2663 | resumeEncounterWarning:2671 | waveSpots:2675 | updateHordes:2685 | waitWithWatch:2742 | armWatch:2765 | updateAtmosphere:2775 | listenAtDoor:2836 | sceneProblem:2856 | revealLedgerCache:2861 | resolveScene:2867 | dispatchProblem:2893 | sendDispatch:2902 | readDispatchReport:2909 | settleDispatch:2917 | openingOccupied:2949 | climbThrough:2964 | breachProblem:2982 | breach:2992 | door:3031 | barricade:3062 | unboard:3078 | removeBarrier:3089 | minutesToRain:3101 | sight:3130 | canSee:3137 | drainLight:3146 | useTap:3155 | useGenerator:3176 | updateUtilities:3197 | fireBatch:3230 | startFireBatch:3237 | collectFireBatch:3253 | mushroomProblem:3296 | harvestMushroom:3303 | updateFungalAlert:3318 | readFieldNote:3334 | wildProblem:3354 | useWild:3376 | sow:3411 | waterGarden:3421 | gardenYield:3429 | harvestGarden:3435 | growGarden:3453 | updateOutdoor:3465 | catchUpArea:3476 | evaAtShelter:3513 | toggleGardenHelp:3518 | tendShelterGarden:3527 | restOnSeat:3549 | dismantleFurniture:3560 | contextual:3570 | recruit:3627 | threats:3637 | damageFactor:3641 | aimChance:3648 | inAttackRange:3653 | closestInReach:3657 | attackTarget:3668 | touchAttackTarget:3674 | weaponProblem:3689 | endPursuit:3695 | endWindup:3701 | faceTowards:3706 | carriedSupply:3712 | defeat:3724 | burstGas:3743 | updateGas:3750 | screamerTurn:3763 | attack:3778 | shove:3847 | updateGrab:3896 | pinnedBite:3910 | knockBack:3925 | splat:3935 | hitFeel:3941 | tryGrab:3949 | releaseGrab:3961 | bite:3972 | hurt:3988 | move:4036 | follow:4073 | walkTo:4099 | target:4111 | approach:4118 | updatePlayer:4134 | canTargetEva:4224 | leaveTrack:4232 | nearbyTrack:4247 | inspectTrack:4260 | updateEnemies:4273 | updateNpc:4416 | explore:4439 | updateExposure:4450 | updateNeeds:4463 | tick:4501 | updateDoorLure:4568 | breakLeg:4600 | healFracture:4608 | updateSickness:4617 | freeSpot:4642 | unstick:4655 | startSleep:4672 | fastSleep:4682 | sleep:4708 | moodles:4715 | snapshotPlayer:4739 | snapshotZone:4743 | snapshotRun:4752 | zoneShape:4774 | migrate:4792 | restore:4798

## game/view.js (3689 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1368 | roofArt:1390 | roofCoversPlayer:1441 | marker:1449 | survivorPalette:1498 | actorFrame:1510 | drawHeldWeapon:1719 | weaponIcon:1748 | drawZombieSprite:1768 | pickPlainInfected:1831 | recolouredAtlas:1849 | lookTable:1928 | lookRandom:1945 | lookJob:1951 | infectedLook:1958 | lookBase:1987 | paintLook:2013 | infectedSheet:2033 | characterFor:2056 | charImage:2075 | restPoseFor:2084 | occluded:2101 | drawPropSprite:2110 | drawRestPose:2121 | charactersReady:2148 | drawCharacter:2166 | microActor:2215 | equipmentPortrait:2284 | deathFall:2300 | actor:2307 | actorBody:2316 | beamReach:2495 | flashlightBeam:2505 | warmBeamSprite:2525 | warmFlashlight:2548 | windowGlow:2574 | weatherEffects:2598 | drawDestination:2634 | chunkSignature:2661 | buildChunk:2669 | groundLayer:2697 | dimAround:2714 | afterlifePixels:2752 | afterlifePortrait:2779 | darkAtlas:2798 | afterlifeSprite:2828 | afterlifeDirection:2888 | afterlifeStride:2900 | afterlifeCover:2914 | renderAfterlife:2928 | afterlifeOverlay:3178 | render:3233 | locate:3581 | mapFit:3601 | mapPoint:3606 | minimapLayer:3614 | minimap:3633

## game/game.js (3048 lines)
feelHits:34 | keepJournal:46 | applyJournal:51 | read:94 | write:98 | backUp:102 | save:111 | clearStick:132 | resetInput:139 | updateDisplayMode:152 | toggleFullscreen:164 | activate:189 | setNavigation:210 | opening:217 | startLesson:231 | endLesson:244 | updateLesson:258 | startAfterlife:282 | deathSummary:293 | skipAfterlife:306 | endAfterlife:313 | afterlifeAction:327 | confirmNewRun:334 | start:350 | traitsReady:380 | startStory:390 | startRecommended:401 | showStartDetail:419 | savedAssists:437 | assistsOn:444 | difficultyPanel:449 | applyDifficulty:470 | rememberSetup:499 | worldRulesEditor:505 | applyWorldRules:523 | importSummary:540 | continueLabel:551 | resumeSaved:559 | aiChat:578 | show:588 | close:602 | menu:616 | titleScreen:626 | wakeSound:645 | cue:658 | uiSound:680 | updateSoundscape:681 | syncSound:732 | objectives:741 | objectiveHtml:756 | skillsHtml:760 | conditions:773 | nearbyObjects:793 | guidedBat:808 | interactionLabel:814 | canTalk:827 | setHtml:833 | updateHud:839 | help:982 | landmarks:992 | map:1002 | savePinForm:1052 | itemIcon:1069 | weaponCondition:1079 | itemDescription:1085 | matches:1115 | inventoryItems:1125 | nearbyItems:1148 | updateInventoryLists:1169 | bag:1211 | useBelt:1249 | updateBelt:1256 | beltPanel:1278 | gear:1292 | survivorFields:1347 | survivorProfile:1356 | showTraitPoints:1365 | updateSurvivorPreview:1373 | setSetupSurvivor:1381 | editSurvivor:1391 | crafting:1405 | health:1426 | dailySummary:1456 | diary:1469 | dispatchStatus:1500 | fieldLedger:1515 | ledgerEntry:1554 | ledgerReport:1560 | ledgerPanel:1569 | playtestReport:1608 | copyPlaytest:1652 | knownStory:1665 | storyText:1670 | outbreakLog:1674 | storyEntry:1683 | supplyRun:1692 | gardenStatus:1720 | gardenProject:1729 | waterProject:1749 | utilities:1770 | releases:1789 | research:1796 | npcPanel:1804 | gardenPanel:1821 | stationPanel:1845 | objectPanel:1895 | interact:2080 | interactions:2089 | nearbyAction:2106 | strike:2143 | quickUse:2151 | pause:2158 | visualAtmosphere:2168 | atmospherePanel:2172 | applyAtmosphere:2185 | runCard:2203 | shareRun:2230 | exportSave:2246 | refreshPanel:2253 | bagChanged:2261 | changeInventory:2271 | bindTap:2643 | updateStick:2716 | shoveOrBrake:2744 | frame:2890
