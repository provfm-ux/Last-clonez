# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> research -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (797 lines)
worldRules:240 | traitLoadout:608 | character:693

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

## game/soundscape.js (606 lines)
spaced:41 | voicesFor:49 | setVolumes:57 | makeBuffer:114 | makeStep:249 | decodeRecording:303 | preload:313 | recordingsFor:321 | load:326 | bankFor:340 | zombieClip:353 | playZombie:364 | play:391 | pickRecording:440 | setIndoor:450 | output:453 | impulse:495 | setRoom:510 | roomFor:523 | ambience:533 | stop:586

## game/afterlife.js (363 lines)
search:43 | pathTo:57 | start:63 | range:127 | heat:136 | jolt:140 | burst:144 | summary:150 | finish:156 | objective:169 | ready:176 | screenInput:183 | action:189 | tick:234

## game/field-stories.js (258 lines)
place:187

## game/campaign-hints.js (48 lines)
track:23 | progress:28 | next:33 | restore:40

## game/campaign.js (100 lines)
closedReason:75 | missing:89

## game/sim.js (5270 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:581 | difficultyOptions:633 | setDifficulty:642 | dangerRating:661 | recordPlaytest:669 | createRecommended:673 | campaignGoals:691 | campaignGoal:719 | campaignTarget:724 | idleIdea:757 | radioNeeds:781 | radioChecklist:791 | startOpening:801 | openingHint:810 | baseDoor:814 | openingWalker:818 | advanceOpening:830 | campaignTip:842 | pinnedGoal:887 | nearby:901 | containers:905 | readCinemaNote:927 | unreadClueAt:935 | nearbyClues:942 | readClue:947 | isSupplyCache:953 | nearbySupplyCache:958 | collectSupplyCache:964 | sources:976 | available:980 | consume:984 | collect:998 | collectAll:1031 | drop:1050 | stash:1079 | use:1089 | beltItem:1197 | setBelt:1205 | useBelt:1212 | activeLight:1221 | replaceBattery:1226 | toggleLight:1235 | recipeProblem:1255 | craft:1279 | place:1306 | vehicle:1349 | enterVehicle:1353 | exitVehicle:1375 | refuel:1403 | vehicleRepairProblem:1417 | repairVehicle:1425 | brake:1437 | updateVehicle:1448 | longHaulGoals:1537 | longHaulHint:1550 | updateLongHaul:1574 | destination:1599 | markDestination:1623 | markStation:1643 | restoreCampaign:1656 | placeCampaignPages:1684 | takeStatue:1704 | rafflePrizes:1749 | releaseFromToilets:1761 | updateCinemaTrap:1772 | updatePineRidge:1792 | updateCinemaBuff:1823 | placeIronworks:1834 | dismantleCage:1859 | readTerminal:1884 | placeGrottoPlate:1893 | readGrottoPlate:1900 | placeFatHill:1913 | bossDamage:1947 | removeGuard:1983 | fathillFear:1992 | fathillFinale:2002 | playViolin:2013 | spotIn:2029 | placeAmigo1:2037 | placeRandomFinds:2056 | roomSpots:2086 | placeOptional:2093 | updateOptional:2121 | updateTide:2136 | updateViolinCall:2154 | placeFortress:2186 | throwMolotov:2217 | updateFire:2236 | pipBurn:2246 | pipFinale:2253 | aiSend:2265 | useAiTerminal:2295 | seeEpilogue:2304 | vicFinale:2310 | readVicDiary:2319 | placeFieldsLedger:2333 | fieldsAlarm:2349 | readFieldsLedger:2357 | finishGrotto:2375 | placeEvaDiary:2385 | updateEva:2396 | readEvaDiary:2414 | readCampaignPage:2423 | campaignProblem:2451 | travelProblem:2460 | arrivalPosition:2472 | travel:2483 | exploredTile:2526 | saveMapPin:2531 | markPin:2550 | removePin:2558 | noise:2567 | hear:2585 | hearZombie:2607 | encounterSlots:2622 | newInfected:2628 | freeEncounterSpot:2634 | wakeNest:2640 | touchFungus:2659 | noticeCrib:2663 | inspectCrib:2673 | warnHorde:2679 | resumeEncounterWarning:2687 | waveSpots:2691 | updateHordes:2701 | waitWithWatch:2758 | armWatch:2781 | updateAtmosphere:2791 | listenAtDoor:2852 | sceneProblem:2872 | revealLedgerCache:2877 | resolveScene:2883 | dispatchProblem:2909 | sendDispatch:2918 | readDispatchReport:2925 | settleDispatch:2933 | openingOccupied:2965 | climbThrough:2980 | breachProblem:2998 | breach:3008 | door:3047 | barricade:3078 | unboard:3094 | removeBarrier:3105 | minutesToRain:3117 | watchReading:3133 | sight:3153 | canSee:3160 | drainLight:3169 | useTap:3178 | useGenerator:3199 | updateUtilities:3220 | fireBatch:3253 | startFireBatch:3260 | collectFireBatch:3276 | mushroomProblem:3319 | harvestMushroom:3326 | updateFungalAlert:3341 | readFieldNote:3357 | wildProblem:3377 | useWild:3399 | sow:3434 | waterGarden:3444 | gardenYield:3452 | harvestGarden:3458 | growGarden:3476 | updateOutdoor:3488 | catchUpArea:3499 | evaAtShelter:3536 | toggleGardenHelp:3541 | tendShelterGarden:3550 | restOnSeat:3572 | dismantleFurniture:3583 | contextual:3593 | recruit:3651 | threats:3661 | damageFactor:3665 | aimChance:3672 | inAttackRange:3677 | closestInReach:3681 | attackTarget:3692 | touchAttackTarget:3698 | weaponProblem:3713 | endPursuit:3719 | endWindup:3725 | faceTowards:3730 | carriedSupply:3736 | defeat:3748 | burstGas:3767 | updateGas:3774 | screamerTurn:3787 | attack:3802 | shove:3872 | updateGrab:3921 | pinnedBite:3935 | knockBack:3950 | splat:3960 | hitFeel:3966 | tryGrab:3974 | releaseGrab:3986 | bite:3997 | hurt:4013 | move:4061 | follow:4098 | walkTo:4124 | target:4136 | approach:4143 | updatePlayer:4159 | canTargetEva:4249 | leaveTrack:4257 | nearbyTrack:4272 | inspectTrack:4285 | updateEnemies:4298 | updateNpc:4441 | explore:4464 | updateExposure:4475 | updateNeeds:4488 | tick:4531 | updateDoorLure:4598 | breakLeg:4630 | healFracture:4638 | updateSickness:4647 | freeSpot:4672 | unstick:4685 | startSleep:4705 | beginSleep:4717 | sleepStep:4723 | sleepIntruder:4738 | wake:4755 | waitTarget:4777 | waitProblem:4781 | beginWait:4789 | waitStep:4799 | endWait:4812 | fastSleep:4819 | sleep:4824 | moodles:4831 | snapshotPlayer:4855 | snapshotZone:4859 | snapshotRun:4868 | zoneShape:4890 | migrate:4908 | restore:4914

## game/view.js (3736 lines)
drawBurst:13 | resize:43 | updateCamera:54 | poly:77 | line:86 | shadow:96 | box:104 | tint:112 | prepare:118 | bloodPool:183 | microDetail:188 | tileArt:239 | tendril:305 | tile:319 | glowSprite:337 | glow:354 | wall:364 | paintWall:391 | gardenTree:424 | paintFurniture:468 | drawFurniture:747 | campfireSmoke:767 | prop:787 | roof:1376 | roofArt:1398 | roofCoversPlayer:1449 | marker:1457 | survivorPalette:1506 | actorFrame:1519 | drawHeldWeapon:1728 | weaponIcon:1757 | drawZombieSprite:1777 | pickPlainInfected:1840 | recolouredAtlas:1861 | lookTable:1942 | lookRandom:1959 | lookJob:1965 | infectedLook:1972 | lookBase:2001 | paintLook:2027 | infectedSheet:2047 | characterFor:2070 | charImage:2089 | restPoseFor:2098 | occluded:2115 | drawPropSprite:2124 | drawRestPose:2135 | charactersReady:2162 | preloadCharacters:2181 | drawCharacter:2191 | microActor:2261 | equipmentPortrait:2330 | deathFall:2346 | actor:2353 | actorBody:2362 | beamReach:2541 | flashlightBeam:2551 | warmBeamSprite:2571 | warmFlashlight:2594 | windowGlow:2620 | weatherEffects:2644 | drawDestination:2680 | chunkSignature:2707 | buildChunk:2715 | groundLayer:2743 | dimAround:2760 | afterlifePixels:2798 | afterlifePortrait:2825 | darkAtlas:2844 | afterlifeSprite:2874 | afterlifeDirection:2934 | afterlifeStride:2946 | afterlifeCover:2960 | renderAfterlife:2974 | afterlifeOverlay:3223 | render:3278 | locate:3628 | mapFit:3648 | mapPoint:3653 | minimapLayer:3661 | minimap:3680

## game/game.js (3122 lines)
feelHits:34 | keepJournal:46 | applyJournal:51 | read:95 | write:99 | backUp:103 | save:112 | clearStick:133 | resetInput:140 | updateDisplayMode:153 | toggleFullscreen:165 | activate:190 | setNavigation:211 | opening:218 | startLesson:232 | endLesson:245 | updateLesson:259 | startAfterlife:283 | deathSummary:294 | skipAfterlife:307 | endAfterlife:314 | afterlifeAction:328 | confirmNewRun:335 | start:351 | traitsReady:381 | startStory:391 | startRecommended:402 | showStartDetail:420 | savedAssists:438 | assistsOn:445 | difficultyPanel:450 | applyDifficulty:471 | rememberSetup:500 | worldRulesEditor:506 | applyWorldRules:524 | importSummary:541 | continueLabel:552 | resumeSaved:560 | aiChat:579 | show:589 | close:603 | menu:617 | showNewRunChoices:629 | newRunMenu:639 | titleScreen:645 | wakeSound:665 | cue:678 | uiSound:700 | updateSoundscape:701 | syncSound:753 | objectives:762 | objectiveHtml:777 | skillsHtml:781 | conditions:794 | nearbyObjects:814 | guidedBat:829 | interactionLabel:835 | canTalk:848 | setHtml:854 | updateHud:860 | help:1009 | landmarks:1019 | map:1029 | savePinForm:1079 | itemIcon:1096 | weaponCondition:1106 | itemDescription:1112 | matches:1142 | inventoryItems:1152 | nearbyItems:1175 | updateInventoryLists:1196 | bag:1238 | useBelt:1276 | updateBelt:1283 | beltPanel:1305 | gear:1319 | survivorFields:1375 | survivorProfile:1384 | showTraitPoints:1393 | updateSurvivorPreview:1401 | setSetupSurvivor:1409 | editSurvivor:1419 | crafting:1433 | health:1454 | dailySummary:1484 | diary:1497 | dispatchStatus:1528 | fieldLedger:1543 | ledgerEntry:1582 | ledgerReport:1588 | ledgerPanel:1597 | playtestReport:1636 | copyPlaytest:1680 | knownStory:1693 | storyText:1698 | outbreakLog:1702 | storyEntry:1711 | supplyRun:1720 | gardenStatus:1748 | gardenProject:1757 | waterProject:1777 | utilities:1798 | releases:1817 | research:1824 | npcPanel:1832 | gardenPanel:1849 | stationPanel:1873 | waitButtons:1924 | objectPanel:1930 | interact:2121 | interactions:2130 | nearbyAction:2147 | strike:2184 | quickUse:2192 | pause:2199 | visualAtmosphere:2209 | atmospherePanel:2213 | applyAtmosphere:2226 | runCard:2244 | shareRun:2271 | exportSave:2287 | refreshPanel:2294 | bagChanged:2302 | changeInventory:2312 | bindTap:2691 | updateStick:2764 | shoveOrBrake:2792 | frame:2942
