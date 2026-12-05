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

## game/sim.js (5282 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:581 | difficultyOptions:633 | setDifficulty:642 | dangerRating:661 | recordPlaytest:669 | createRecommended:673 | campaignGoals:691 | campaignGoal:719 | campaignTarget:724 | idleIdea:757 | radioNeeds:781 | radioChecklist:791 | startOpening:801 | openingHint:810 | baseDoor:814 | openingWalker:818 | advanceOpening:830 | campaignTip:842 | pinnedGoal:887 | nearby:901 | containers:905 | readCinemaNote:927 | unreadClueAt:935 | nearbyClues:942 | readClue:947 | isSupplyCache:953 | nearbySupplyCache:958 | collectSupplyCache:964 | sources:976 | available:980 | consume:984 | collect:998 | collectAll:1031 | drop:1050 | stash:1079 | use:1089 | beltItem:1197 | setBelt:1205 | useBelt:1212 | activeLight:1221 | replaceBattery:1226 | toggleLight:1235 | recipeProblem:1255 | craft:1279 | place:1306 | vehicle:1349 | enterVehicle:1353 | exitVehicle:1375 | refuel:1403 | vehicleRepairProblem:1417 | repairVehicle:1425 | brake:1437 | updateVehicle:1448 | longHaulGoals:1537 | longHaulHint:1550 | updateLongHaul:1574 | destination:1599 | markDestination:1623 | markStation:1643 | restoreCampaign:1656 | placeCampaignPages:1684 | takeStatue:1704 | rafflePrizes:1749 | releaseFromToilets:1761 | updateCinemaTrap:1772 | updatePineRidge:1792 | updateCinemaBuff:1823 | placeIronworks:1834 | dismantleCage:1859 | readTerminal:1884 | placeGrottoPlate:1893 | readGrottoPlate:1900 | placeFatHill:1913 | bossDamage:1947 | removeGuard:1983 | fathillFear:1992 | fathillFinale:2002 | playViolin:2013 | spotIn:2029 | placeAmigo1:2037 | placeRandomFinds:2056 | roomSpots:2086 | placeOptional:2093 | updateOptional:2121 | updateTide:2136 | updateViolinCall:2154 | placeFortress:2186 | throwMolotov:2217 | updateFire:2236 | pipBurn:2246 | pipFinale:2253 | aiSend:2265 | useAiTerminal:2295 | seeEpilogue:2304 | vicFinale:2310 | readVicDiary:2319 | placeFieldsLedger:2333 | fieldsAlarm:2349 | readFieldsLedger:2357 | finishGrotto:2375 | placeEvaDiary:2385 | updateEva:2396 | readEvaDiary:2414 | readCampaignPage:2423 | campaignProblem:2451 | travelProblem:2460 | arrivalPosition:2472 | travel:2483 | exploredTile:2526 | saveMapPin:2531 | markPin:2550 | removePin:2558 | noise:2567 | hear:2585 | hearZombie:2607 | encounterSlots:2622 | newInfected:2628 | freeEncounterSpot:2634 | wakeNest:2640 | touchFungus:2659 | noticeCrib:2663 | inspectCrib:2673 | warnHorde:2679 | resumeEncounterWarning:2687 | waveSpots:2691 | updateHordes:2701 | waitWithWatch:2758 | armWatch:2781 | updateAtmosphere:2791 | listenAtDoor:2852 | sceneProblem:2872 | revealLedgerCache:2877 | resolveScene:2883 | dispatchProblem:2909 | sendDispatch:2918 | readDispatchReport:2925 | settleDispatch:2933 | openingOccupied:2965 | climbThrough:2980 | breachProblem:2998 | breach:3008 | door:3047 | barricade:3078 | unboard:3094 | removeBarrier:3105 | minutesToRain:3117 | watchReading:3133 | sight:3153 | canSee:3160 | drainLight:3169 | useTap:3178 | useGenerator:3199 | updateUtilities:3220 | fireBatch:3253 | startFireBatch:3260 | collectFireBatch:3276 | mushroomProblem:3319 | harvestMushroom:3326 | updateFungalAlert:3341 | readFieldNote:3357 | wildProblem:3377 | useWild:3399 | sow:3434 | waterGarden:3444 | gardenYield:3452 | harvestGarden:3458 | growGarden:3476 | updateOutdoor:3488 | catchUpArea:3499 | evaAtShelter:3536 | toggleGardenHelp:3541 | tendShelterGarden:3550 | restOnSeat:3572 | dismantleFurniture:3583 | contextual:3593 | recruit:3651 | threats:3661 | damageFactor:3665 | aimChance:3672 | inAttackRange:3677 | closestInReach:3681 | attackTarget:3692 | touchAttackTarget:3698 | weaponProblem:3713 | endPursuit:3719 | endWindup:3725 | faceTowards:3730 | carriedSupply:3736 | defeat:3748 | burstGas:3767 | updateGas:3774 | screamerTurn:3787 | attack:3802 | shove:3872 | updateGrab:3921 | pinnedBite:3935 | knockBack:3950 | splat:3960 | hitFeel:3966 | tryGrab:3974 | releaseGrab:3986 | bite:3997 | hurt:4013 | move:4061 | follow:4098 | walkTo:4124 | target:4136 | approach:4143 | updatePlayer:4159 | canTargetEva:4249 | leaveTrack:4257 | nearbyTrack:4272 | inspectTrack:4285 | updateEnemies:4298 | updateNpc:4441 | explore:4464 | updateExposure:4475 | updateNeeds:4488 | tick:4531 | updateDoorLure:4598 | breakLeg:4630 | healFracture:4638 | updateSickness:4647 | freeSpot:4672 | unstick:4685 | startSleep:4707 | beginSleep:4719 | sleepStep:4727 | sleepIntruder:4742 | wake:4759 | waitTarget:4781 | autoPauseDue:4788 | waitProblem:4793 | beginWait:4801 | waitStep:4811 | endWait:4824 | fastSleep:4831 | sleep:4836 | moodles:4843 | snapshotPlayer:4867 | snapshotZone:4871 | snapshotRun:4880 | zoneShape:4902 | migrate:4920 | restore:4926

## game/view.js (3822 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | campfireSmoke:769 | prop:789 | roof:1378 | roofArt:1400 | roofCoversPlayer:1451 | clearOfSurvivor:1462 | marker:1473 | survivorPalette:1522 | actorFrame:1535 | drawHeldWeapon:1744 | weaponIcon:1773 | drawZombieSprite:1793 | pickPlainInfected:1862 | recolouredAtlas:1884 | lookTable:1965 | lookRandom:1982 | lookJob:1988 | infectedLook:1995 | lookBase:2024 | paintLook:2050 | infectedSheet:2070 | characterFor:2093 | bossVariant:2114 | bossGuardLeft:2122 | charImage:2129 | restPoseFor:2145 | occluded:2162 | drawPropSprite:2171 | drawRestPose:2182 | charactersReady:2209 | preloadCharacters:2232 | drawCharacter:2242 | microActor:2314 | equipmentPortrait:2383 | deathFall:2399 | actor:2406 | actorBody:2415 | beamReach:2623 | flashlightBeam:2633 | warmBeamSprite:2653 | warmFlashlight:2676 | windowGlow:2702 | weatherEffects:2726 | drawDestination:2762 | chunkSignature:2789 | buildChunk:2797 | groundLayer:2825 | dimAround:2842 | afterlifePixels:2880 | afterlifePortrait:2907 | darkAtlas:2926 | afterlifeSprite:2956 | afterlifeDirection:3016 | afterlifeStride:3028 | afterlifeCover:3042 | renderAfterlife:3056 | afterlifeOverlay:3305 | render:3360 | locate:3714 | mapFit:3734 | mapPoint:3739 | minimapLayer:3747 | minimap:3766

## game/game.js (3190 lines)
applyDisplay:42 | feelHits:60 | keepJournal:72 | applyJournal:77 | read:121 | write:125 | backUp:129 | save:138 | clearStick:159 | resetInput:166 | updateDisplayMode:179 | toggleFullscreen:191 | activate:216 | setNavigation:239 | opening:246 | startLesson:260 | endLesson:273 | updateLesson:287 | startAfterlife:311 | dayCheckpoint:322 | takeDayCheckpoint:326 | restartDay:332 | deathSummary:344 | skipAfterlife:359 | endAfterlife:366 | afterlifeAction:380 | confirmNewRun:387 | start:403 | traitsReady:432 | startStory:442 | startRecommended:453 | showStartDetail:470 | savedAssists:488 | assistsOn:495 | difficultyPanel:500 | applyDifficulty:521 | rememberSetup:550 | worldRulesEditor:556 | applyWorldRules:574 | importSummary:591 | continueLabel:602 | resumeSaved:610 | aiChat:629 | show:639 | close:653 | menu:667 | showNewRunChoices:679 | newRunMenu:689 | titleScreen:695 | wakeSound:715 | uiSound:743 | updateSoundscape:749 | syncSound:795 | objectives:804 | objectiveHtml:819 | skillsHtml:823 | conditions:836 | nearbyObjects:856 | guidedBat:871 | interactionLabel:877 | canTalk:890 | setHtml:896 | updateHud:902 | help:1051 | landmarks:1061 | map:1071 | savePinForm:1121 | itemIcon:1138 | weaponCondition:1148 | itemDescription:1154 | matches:1184 | inventoryItems:1194 | nearbyItems:1217 | updateInventoryLists:1238 | bag:1280 | useBelt:1318 | updateBelt:1325 | beltPanel:1347 | gear:1361 | survivorFields:1417 | survivorProfile:1426 | showTraitPoints:1435 | updateSurvivorPreview:1443 | setSetupSurvivor:1451 | editSurvivor:1461 | crafting:1475 | health:1496 | dailySummary:1526 | diary:1539 | dispatchStatus:1570 | fieldLedger:1585 | ledgerEntry:1624 | ledgerReport:1630 | ledgerPanel:1639 | playtestReport:1678 | copyPlaytest:1722 | knownStory:1735 | storyText:1740 | outbreakLog:1744 | storyEntry:1753 | supplyRun:1762 | gardenStatus:1790 | gardenProject:1799 | waterProject:1819 | utilities:1840 | npcPanel:1859 | gardenPanel:1876 | stationPanel:1900 | waitButtons:1951 | objectPanel:1957 | interact:2148 | interactions:2157 | nearbyAction:2174 | strike:2211 | quickUse:2219 | pause:2226 | visualAtmosphere:2242 | atmospherePanel:2246 | applyAtmosphere:2265 | runCard:2291 | shareRun:2318 | exportSave:2334 | refreshPanel:2341 | bagChanged:2349 | changeInventory:2359 | bindTap:2746 | updateStick:2819 | shoveOrBrake:2847 | frame:3001
