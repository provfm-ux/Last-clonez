# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (800 lines)
worldRules:240 | traitLoadout:611 | character:696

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

## game/sim.js (5278 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:581 | difficultyOptions:633 | setDifficulty:642 | dangerRating:661 | recordPlaytest:669 | createRecommended:673 | campaignGoals:691 | campaignGoal:719 | campaignTarget:724 | idleIdea:757 | radioNeeds:781 | radioChecklist:791 | startOpening:801 | openingHint:810 | baseDoor:814 | openingWalker:818 | advanceOpening:830 | campaignTip:842 | pinnedGoal:887 | nearby:901 | containers:905 | readCinemaNote:927 | unreadClueAt:935 | nearbyClues:942 | readClue:947 | isSupplyCache:953 | nearbySupplyCache:958 | collectSupplyCache:964 | sources:976 | available:980 | consume:984 | collect:998 | collectAll:1031 | drop:1050 | stash:1079 | use:1089 | beltItem:1197 | setBelt:1205 | useBelt:1212 | activeLight:1221 | replaceBattery:1226 | toggleLight:1235 | recipeProblem:1255 | craft:1279 | place:1306 | vehicle:1349 | enterVehicle:1353 | exitVehicle:1375 | refuel:1403 | vehicleRepairProblem:1417 | repairVehicle:1425 | brake:1437 | updateVehicle:1448 | longHaulGoals:1537 | longHaulHint:1550 | updateLongHaul:1574 | destination:1599 | markDestination:1623 | markStation:1643 | restoreCampaign:1656 | placeCampaignPages:1684 | takeStatue:1704 | rafflePrizes:1749 | releaseFromToilets:1761 | updateCinemaTrap:1772 | updatePineRidge:1792 | updateCinemaBuff:1823 | placeIronworks:1834 | dismantleCage:1859 | readTerminal:1884 | placeGrottoPlate:1893 | readGrottoPlate:1900 | placeFatHill:1913 | bossDamage:1947 | removeGuard:1983 | fathillFear:1992 | fathillFinale:2002 | playViolin:2013 | spotIn:2029 | placeAmigo1:2037 | placeRandomFinds:2056 | roomSpots:2086 | placeOptional:2093 | updateOptional:2121 | updateTide:2136 | updateViolinCall:2154 | placeFortress:2186 | throwMolotov:2217 | updateFire:2236 | pipBurn:2246 | pipFinale:2253 | aiSend:2265 | useAiTerminal:2295 | seeEpilogue:2304 | vicFinale:2310 | readVicDiary:2319 | placeFieldsLedger:2333 | fieldsAlarm:2349 | readFieldsLedger:2357 | finishGrotto:2375 | placeEvaDiary:2385 | updateEva:2396 | readEvaDiary:2414 | readCampaignPage:2423 | campaignProblem:2451 | travelProblem:2460 | arrivalPosition:2472 | travel:2483 | exploredTile:2526 | saveMapPin:2531 | markPin:2550 | removePin:2558 | noise:2567 | hear:2585 | hearZombie:2607 | encounterSlots:2622 | newInfected:2628 | freeEncounterSpot:2634 | wakeNest:2640 | touchFungus:2659 | noticeCrib:2663 | inspectCrib:2673 | warnHorde:2679 | resumeEncounterWarning:2687 | waveSpots:2691 | updateHordes:2701 | waitWithWatch:2758 | armWatch:2781 | updateAtmosphere:2791 | listenAtDoor:2852 | sceneProblem:2872 | revealLedgerCache:2877 | resolveScene:2883 | dispatchProblem:2909 | sendDispatch:2918 | readDispatchReport:2925 | settleDispatch:2933 | openingOccupied:2965 | climbThrough:2980 | breachProblem:2998 | breach:3008 | door:3047 | barricade:3078 | unboard:3094 | removeBarrier:3105 | minutesToRain:3117 | watchReading:3133 | sight:3153 | canSee:3160 | drainLight:3169 | useTap:3178 | useGenerator:3199 | updateUtilities:3220 | fireBatch:3253 | startFireBatch:3260 | collectFireBatch:3276 | mushroomProblem:3319 | harvestMushroom:3326 | updateFungalAlert:3341 | readFieldNote:3357 | wildProblem:3377 | useWild:3399 | sow:3434 | waterGarden:3444 | gardenYield:3452 | harvestGarden:3458 | growGarden:3476 | updateOutdoor:3488 | catchUpArea:3499 | evaAtShelter:3536 | toggleGardenHelp:3541 | tendShelterGarden:3550 | restOnSeat:3572 | dismantleFurniture:3583 | contextual:3593 | recruit:3651 | threats:3661 | damageFactor:3665 | aimChance:3672 | inAttackRange:3677 | closestInReach:3681 | attackTarget:3692 | touchAttackTarget:3698 | weaponProblem:3713 | endPursuit:3719 | endWindup:3725 | faceTowards:3730 | carriedSupply:3736 | defeat:3748 | burstGas:3767 | updateGas:3774 | screamerTurn:3787 | attack:3802 | shove:3872 | updateGrab:3921 | pinnedBite:3935 | knockBack:3950 | splat:3960 | hitFeel:3966 | tryGrab:3974 | releaseGrab:3986 | bite:3997 | hurt:4013 | move:4061 | follow:4098 | walkTo:4124 | target:4136 | approach:4143 | updatePlayer:4159 | canTargetEva:4249 | leaveTrack:4257 | nearbyTrack:4272 | inspectTrack:4285 | updateEnemies:4298 | updateNpc:4441 | explore:4464 | updateExposure:4475 | updateNeeds:4488 | tick:4531 | updateDoorLure:4598 | breakLeg:4630 | healFracture:4638 | updateSickness:4647 | freeSpot:4672 | unstick:4685 | startSleep:4705 | beginSleep:4717 | sleepStep:4723 | sleepIntruder:4738 | wake:4755 | waitTarget:4777 | autoPauseDue:4784 | waitProblem:4789 | beginWait:4797 | waitStep:4807 | endWait:4820 | fastSleep:4827 | sleep:4832 | moodles:4839 | snapshotPlayer:4863 | snapshotZone:4867 | snapshotRun:4876 | zoneShape:4898 | migrate:4916 | restore:4922

## game/view.js (3796 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1376 | roofArt:1398 | roofCoversPlayer:1449 | clearOfSurvivor:1460 | marker:1471 | survivorPalette:1520 | actorFrame:1533 | drawHeldWeapon:1742 | weaponIcon:1771 | drawZombieSprite:1791 | pickPlainInfected:1860 | recolouredAtlas:1882 | lookTable:1963 | lookRandom:1980 | lookJob:1986 | infectedLook:1993 | lookBase:2022 | paintLook:2048 | infectedSheet:2068 | characterFor:2091 | bossVariant:2112 | bossGuardLeft:2120 | charImage:2127 | restPoseFor:2143 | occluded:2160 | drawPropSprite:2169 | drawRestPose:2180 | charactersReady:2207 | preloadCharacters:2230 | drawCharacter:2240 | microActor:2312 | equipmentPortrait:2381 | deathFall:2397 | actor:2404 | actorBody:2413 | beamReach:2600 | flashlightBeam:2610 | warmBeamSprite:2630 | warmFlashlight:2653 | windowGlow:2679 | weatherEffects:2703 | drawDestination:2739 | chunkSignature:2766 | buildChunk:2774 | groundLayer:2802 | dimAround:2819 | afterlifePixels:2857 | afterlifePortrait:2884 | darkAtlas:2903 | afterlifeSprite:2933 | afterlifeDirection:2993 | afterlifeStride:3005 | afterlifeCover:3019 | renderAfterlife:3033 | afterlifeOverlay:3282 | render:3337 | locate:3688 | mapFit:3708 | mapPoint:3713 | minimapLayer:3721 | minimap:3740

## game/game.js (3166 lines)
feelHits:46 | keepJournal:58 | applyJournal:63 | read:107 | write:111 | backUp:115 | save:124 | clearStick:145 | resetInput:152 | updateDisplayMode:165 | toggleFullscreen:177 | activate:202 | setNavigation:225 | opening:232 | startLesson:246 | endLesson:259 | updateLesson:273 | startAfterlife:297 | dayCheckpoint:308 | takeDayCheckpoint:312 | restartDay:318 | deathSummary:330 | skipAfterlife:345 | endAfterlife:352 | afterlifeAction:366 | confirmNewRun:373 | start:389 | traitsReady:418 | startStory:428 | startRecommended:439 | showStartDetail:456 | savedAssists:474 | assistsOn:481 | difficultyPanel:486 | applyDifficulty:507 | rememberSetup:536 | worldRulesEditor:542 | applyWorldRules:560 | importSummary:577 | continueLabel:588 | resumeSaved:596 | aiChat:615 | show:625 | close:639 | menu:653 | showNewRunChoices:665 | newRunMenu:675 | titleScreen:681 | wakeSound:701 | uiSound:729 | updateSoundscape:735 | syncSound:781 | objectives:790 | objectiveHtml:805 | skillsHtml:809 | conditions:822 | nearbyObjects:842 | guidedBat:857 | interactionLabel:863 | canTalk:876 | setHtml:882 | updateHud:888 | help:1037 | landmarks:1047 | map:1057 | savePinForm:1107 | itemIcon:1124 | weaponCondition:1134 | itemDescription:1140 | matches:1170 | inventoryItems:1180 | nearbyItems:1203 | updateInventoryLists:1224 | bag:1266 | useBelt:1304 | updateBelt:1311 | beltPanel:1333 | gear:1347 | survivorFields:1403 | survivorProfile:1412 | showTraitPoints:1421 | updateSurvivorPreview:1429 | setSetupSurvivor:1437 | editSurvivor:1447 | crafting:1461 | health:1482 | dailySummary:1512 | diary:1525 | dispatchStatus:1556 | fieldLedger:1571 | ledgerEntry:1610 | ledgerReport:1616 | ledgerPanel:1625 | playtestReport:1664 | copyPlaytest:1708 | knownStory:1721 | storyText:1726 | outbreakLog:1730 | storyEntry:1739 | supplyRun:1748 | gardenStatus:1776 | gardenProject:1785 | waterProject:1805 | utilities:1826 | npcPanel:1845 | gardenPanel:1862 | stationPanel:1886 | waitButtons:1937 | objectPanel:1943 | interact:2134 | interactions:2143 | nearbyAction:2160 | strike:2197 | quickUse:2205 | pause:2212 | visualAtmosphere:2228 | atmospherePanel:2232 | applyAtmosphere:2247 | runCard:2268 | shareRun:2295 | exportSave:2311 | refreshPanel:2318 | bagChanged:2326 | changeInventory:2336 | bindTap:2723 | updateStick:2796 | shoveOrBrake:2824 | frame:2978
