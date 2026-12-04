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

## game/view.js (3801 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | campfireSmoke:769 | prop:789 | roof:1378 | roofArt:1400 | roofCoversPlayer:1451 | clearOfSurvivor:1462 | marker:1473 | survivorPalette:1522 | actorFrame:1535 | drawHeldWeapon:1744 | weaponIcon:1773 | drawZombieSprite:1793 | pickPlainInfected:1862 | recolouredAtlas:1884 | lookTable:1965 | lookRandom:1982 | lookJob:1988 | infectedLook:1995 | lookBase:2024 | paintLook:2050 | infectedSheet:2070 | characterFor:2093 | bossVariant:2114 | bossGuardLeft:2122 | charImage:2129 | restPoseFor:2145 | occluded:2162 | drawPropSprite:2171 | drawRestPose:2182 | charactersReady:2209 | preloadCharacters:2232 | drawCharacter:2242 | microActor:2314 | equipmentPortrait:2383 | deathFall:2399 | actor:2406 | actorBody:2415 | beamReach:2602 | flashlightBeam:2612 | warmBeamSprite:2632 | warmFlashlight:2655 | windowGlow:2681 | weatherEffects:2705 | drawDestination:2741 | chunkSignature:2768 | buildChunk:2776 | groundLayer:2804 | dimAround:2821 | afterlifePixels:2859 | afterlifePortrait:2886 | darkAtlas:2905 | afterlifeSprite:2935 | afterlifeDirection:2995 | afterlifeStride:3007 | afterlifeCover:3021 | renderAfterlife:3035 | afterlifeOverlay:3284 | render:3339 | locate:3693 | mapFit:3713 | mapPoint:3718 | minimapLayer:3726 | minimap:3745

## game/game.js (3128 lines)
feelHits:40 | keepJournal:52 | applyJournal:57 | read:101 | write:105 | backUp:109 | save:118 | clearStick:139 | resetInput:146 | updateDisplayMode:159 | toggleFullscreen:171 | activate:196 | setNavigation:217 | opening:224 | startLesson:238 | endLesson:251 | updateLesson:265 | startAfterlife:289 | deathSummary:300 | skipAfterlife:313 | endAfterlife:320 | afterlifeAction:334 | confirmNewRun:341 | start:357 | traitsReady:386 | startStory:396 | startRecommended:407 | showStartDetail:424 | savedAssists:442 | assistsOn:449 | difficultyPanel:454 | applyDifficulty:475 | rememberSetup:504 | worldRulesEditor:510 | applyWorldRules:528 | importSummary:545 | continueLabel:556 | resumeSaved:564 | aiChat:583 | show:593 | close:607 | menu:621 | showNewRunChoices:633 | newRunMenu:643 | titleScreen:649 | wakeSound:669 | uiSound:697 | updateSoundscape:703 | syncSound:749 | objectives:758 | objectiveHtml:773 | skillsHtml:777 | conditions:790 | nearbyObjects:810 | guidedBat:825 | interactionLabel:831 | canTalk:844 | setHtml:850 | updateHud:856 | help:1005 | landmarks:1015 | map:1025 | savePinForm:1075 | itemIcon:1092 | weaponCondition:1102 | itemDescription:1108 | matches:1138 | inventoryItems:1148 | nearbyItems:1171 | updateInventoryLists:1192 | bag:1234 | useBelt:1272 | updateBelt:1279 | beltPanel:1301 | gear:1315 | survivorFields:1371 | survivorProfile:1380 | showTraitPoints:1389 | updateSurvivorPreview:1397 | setSetupSurvivor:1405 | editSurvivor:1415 | crafting:1429 | health:1450 | dailySummary:1480 | diary:1493 | dispatchStatus:1524 | fieldLedger:1539 | ledgerEntry:1578 | ledgerReport:1584 | ledgerPanel:1593 | playtestReport:1632 | copyPlaytest:1676 | knownStory:1689 | storyText:1694 | outbreakLog:1698 | storyEntry:1707 | supplyRun:1716 | gardenStatus:1744 | gardenProject:1753 | waterProject:1773 | utilities:1794 | npcPanel:1813 | gardenPanel:1830 | stationPanel:1854 | waitButtons:1905 | objectPanel:1911 | interact:2102 | interactions:2111 | nearbyAction:2128 | strike:2165 | quickUse:2173 | pause:2180 | visualAtmosphere:2195 | atmospherePanel:2199 | applyAtmosphere:2214 | runCard:2235 | shareRun:2262 | exportSave:2278 | refreshPanel:2285 | bagChanged:2293 | changeInventory:2303 | bindTap:2688 | updateStick:2761 | shoveOrBrake:2789 | frame:2942
