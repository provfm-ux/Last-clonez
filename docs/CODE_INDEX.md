# Code index (generated - do not edit; run `npm run index`)

Use `grep -n "name" docs/CODE_INDEX.md` to find a function, then open only that line range of the file.

Load order (index.html): data -> legacy-level -> level -> expedition -> regions -> homes -> chronicle -> world -> atmosphere -> recordings -> soundscape -> afterlife -> field-stories -> campaign-hints -> campaign -> sim -> view -> game

## game/data.js (906 lines)
worldRules:262 | traitLoadout:717 | character:802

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

## game/sim.js (5521 lines)
weapon:21 | unequipWeapon:28 | wornItem:37 | addXp:47 | journalOf:56 | inheritSkills:59 | add:88 | remove:101 | notify:111 | stockGardenSeeds:117 | prepareSupplies:129 | addUtilities:148 | stockFieldGear:166 | placeStartingBat:194 | stockSkillBooks:206 | stockLongHaul:223 | stockStoneMaterials:249 | stockPantry:270 | balanceExploration:290 | stockTravelRoutes:347 | closeDaily:406 | testJump:419 | fastForward:428 | restoreDaily:434 | create:450 | createControl:584 | difficultyOptions:638 | setDifficulty:647 | dangerRating:666 | recordPlaytest:674 | createRecommended:678 | campaignGoals:698 | campaignGoal:726 | campaignTarget:731 | idleIdea:765 | radioNeeds:789 | radioChecklist:799 | startOpening:809 | openingHint:818 | baseDoor:822 | openingWalker:826 | advanceOpening:838 | skipOpening:852 | assistLevel:863 | pageLead:872 | placeWords:887 | giveFirstLead:899 | askHint:911 | campaignTip:936 | pinnedGoal:987 | nearby:1004 | containers:1008 | readCinemaNote:1030 | unreadClueAt:1038 | nearbyClues:1045 | readClue:1050 | isSupplyCache:1056 | nearbySupplyCache:1061 | collectSupplyCache:1067 | sources:1079 | available:1083 | consume:1087 | collect:1101 | collectAll:1134 | drop:1153 | stash:1182 | use:1192 | beltItem:1300 | setBelt:1308 | useBelt:1315 | activeLight:1324 | replaceBattery:1329 | toggleLight:1338 | recipeProblem:1358 | craft:1382 | place:1409 | vehicle:1452 | enterVehicle:1456 | exitVehicle:1478 | refuel:1506 | vehicleRepairProblem:1520 | repairVehicle:1528 | brake:1540 | updateVehicle:1551 | longHaulGoals:1640 | longHaulHint:1653 | updateLongHaul:1677 | destination:1702 | destinationFor:1707 | markDestination:1733 | markStation:1753 | restoreCampaign:1766 | placeCampaignPages:1794 | takeStatue:1814 | rafflePrizes:1859 | releaseFromToilets:1871 | updateCinemaTrap:1882 | updatePineRidge:1902 | updateCinemaBuff:1933 | placeIronworks:1944 | dismantleCage:1969 | readTerminal:1994 | placeGrottoPlate:2003 | readGrottoPlate:2010 | placeFatHill:2023 | bossDamage:2057 | removeGuard:2093 | fathillFear:2102 | fathillFinale:2112 | playViolin:2123 | spotIn:2139 | placeAmigo1:2147 | placeRandomFinds:2166 | placeSetPieces:2196 | placePub:2250 | placeLateRounds:2274 | updateLateRounds:2290 | roomSpots:2297 | placeOptional:2304 | updateOptional:2333 | updateTide:2348 | updateViolinCall:2366 | placeFortress:2398 | throwMolotov:2429 | updateFire:2448 | pipBurn:2458 | pipFinale:2465 | aiSend:2477 | useAiTerminal:2507 | seeEpilogue:2516 | vicFinale:2522 | readVicDiary:2531 | placeFieldsLedger:2545 | fieldsAlarm:2561 | readFieldsLedger:2569 | finishGrotto:2587 | placeEvaDiary:2597 | updateEva:2608 | readEvaDiary:2626 | readCampaignPage:2635 | campaignProblem:2660 | travelProblem:2669 | arrivalPosition:2681 | travel:2692 | exploredTile:2735 | saveMapPin:2740 | markPin:2762 | removePin:2770 | noise:2779 | hear:2797 | hearZombie:2819 | encounterSlots:2834 | newInfected:2840 | freeEncounterSpot:2846 | wakeNest:2852 | touchFungus:2871 | noticeCrib:2875 | inspectCrib:2885 | warnHorde:2891 | resumeEncounterWarning:2899 | waveSpots:2903 | updateHordes:2913 | waitWithWatch:2970 | armWatch:2993 | updateAtmosphere:3003 | listenAtDoor:3064 | sceneProblem:3084 | revealLedgerCache:3089 | resolveScene:3095 | dispatchProblem:3121 | sendDispatch:3130 | readDispatchReport:3137 | settleDispatch:3145 | openingOccupied:3177 | climbThrough:3192 | breachProblem:3210 | breach:3220 | door:3259 | barricade:3290 | unboard:3306 | removeBarrier:3317 | minutesToRain:3329 | watchReading:3345 | sight:3365 | canSee:3372 | drainLight:3381 | useTap:3390 | useGenerator:3411 | updateUtilities:3432 | fireBatch:3465 | startFireBatch:3472 | collectFireBatch:3488 | mushroomProblem:3531 | harvestMushroom:3538 | updateFungalAlert:3553 | readFieldNote:3569 | wildProblem:3589 | useWild:3611 | sow:3646 | waterGarden:3656 | gardenYield:3664 | harvestGarden:3670 | growGarden:3688 | updateOutdoor:3700 | catchUpArea:3711 | evaAtShelter:3748 | toggleGardenHelp:3753 | tendShelterGarden:3762 | restOnSeat:3784 | dismantleFurniture:3795 | contextual:3805 | inspectLandmark:3865 | recruit:3872 | threats:3882 | damageFactor:3886 | aimChance:3893 | inAttackRange:3898 | closestInReach:3902 | attackTarget:3913 | touchAttackTarget:3919 | weaponProblem:3936 | endPursuit:3942 | endWindup:3948 | faceTowards:3953 | carriedSupply:3959 | defeat:3971 | burstGas:3990 | updateGas:3997 | screamerTurn:4010 | attack:4025 | shove:4095 | updateGrab:4144 | pinnedBite:4158 | knockBack:4173 | splat:4183 | hitFeel:4189 | tryGrab:4197 | releaseGrab:4209 | bite:4220 | hurt:4236 | move:4284 | follow:4321 | walkTo:4347 | target:4359 | approach:4366 | updatePlayer:4382 | canTargetEva:4472 | leaveTrack:4480 | nearbyTrack:4495 | inspectTrack:4508 | updateEnemies:4521 | updateNpc:4673 | explore:4696 | updateExposure:4707 | updateNeeds:4720 | tick:4765 | updateDoorLure:4833 | breakLeg:4865 | healFracture:4873 | updateSickness:4882 | freeSpot:4907 | unstick:4920 | startSleep:4942 | beginSleep:4954 | sleepStep:4962 | sleepIntruder:4977 | wake:4994 | waitTarget:5016 | autoPauseDue:5023 | waitProblem:5028 | beginWait:5036 | waitStep:5046 | endWait:5059 | fastSleep:5066 | sleep:5071 | moodles:5078 | snapshotPlayer:5102 | snapshotZone:5106 | snapshotRun:5115 | zoneShape:5137 | migrate:5155 | restore:5161

## game/view.js (4008 lines)
drawBurst:13 | resize:43 | updateCamera:56 | poly:79 | line:88 | shadow:98 | box:106 | tint:114 | prepare:120 | bloodPool:185 | microDetail:190 | tileArt:241 | tendril:307 | tile:321 | glowSprite:339 | glow:356 | wall:366 | paintWall:393 | gardenTree:426 | paintFurniture:470 | drawFurniture:749 | pubRifle:886 | drawPiece:903 | campfireSmoke:922 | prop:942 | roof:1534 | roofArt:1556 | roofCoversPlayer:1607 | clearOfSurvivor:1618 | marker:1629 | survivorPalette:1678 | actorFrame:1691 | drawHeldWeapon:1902 | weaponIcon:1932 | drawZombieSprite:1952 | pickPlainInfected:2021 | recolouredAtlas:2043 | lookTable:2124 | lookRandom:2141 | lookJob:2147 | infectedLook:2154 | lookBase:2183 | paintLook:2209 | infectedSheet:2229 | characterFor:2252 | bossVariant:2273 | bossGuardLeft:2281 | charImage:2288 | restPoseFor:2304 | occluded:2321 | drawPropSprite:2330 | drawRestPose:2341 | charactersReady:2368 | preloadCharacters:2391 | drawCharacter:2401 | microActor:2473 | headwear:2553 | equipmentPortrait:2565 | deathFall:2581 | actor:2588 | actorBody:2597 | beamReach:2805 | flashlightBeam:2815 | warmBeamSprite:2835 | warmFlashlight:2858 | windowGlow:2884 | weatherEffects:2908 | drawDestination:2944 | chunkSignature:2971 | buildChunk:2979 | groundLayer:3007 | dimAround:3024 | afterlifePixels:3062 | afterlifePortrait:3089 | darkAtlas:3108 | afterlifeSprite:3138 | afterlifeDirection:3201 | afterlifeStride:3213 | afterlifeCover:3227 | renderAfterlife:3241 | afterlifeOverlay:3490 | render:3545 | locate:3900 | mapFit:3920 | mapPoint:3925 | minimapLayer:3933 | minimap:3952

## game/game.js (3433 lines)
applyDisplay:43 | feelHits:65 | keepJournal:77 | applyJournal:82 | read:127 | write:131 | backUp:135 | save:144 | clearStick:165 | resetInput:172 | updateDisplayMode:185 | toggleFullscreen:197 | activate:222 | setNavigation:245 | opening:252 | startPrologue:271 | updatePrologue:291 | prologueText:329 | startLesson:345 | endLesson:358 | updateLesson:374 | startAfterlife:399 | dayCheckpoint:410 | takeDayCheckpoint:414 | restartDay:420 | deathSummary:432 | skipAfterlife:447 | endAfterlife:454 | afterlifeAction:468 | confirmNewRun:476 | start:492 | traitsReady:529 | startStory:539 | startRecommended:558 | showStartDetail:576 | levelIcon:604 | chooseLevel:622 | pickLevel:635 | savedAssists:644 | assistsOn:651 | difficultyPanel:656 | applyDifficulty:677 | rememberSetup:706 | worldRulesEditor:712 | applyWorldRules:730 | importSummary:747 | continueLabel:758 | resumeSaved:766 | aiChat:785 | show:795 | close:809 | menu:823 | showNewRunChoices:835 | newRunMenu:847 | focusTitle:854 | titleScreen:859 | wakeSound:879 | uiSound:907 | updateSoundscape:913 | syncSound:959 | objectives:968 | objectiveHtml:983 | skillsHtml:987 | conditions:1000 | nearbyObjects:1020 | guidedBat:1035 | interactionLabel:1042 | canTalk:1055 | setHtml:1061 | hudGoal:1068 | updateHud:1075 | help:1230 | landmarks:1240 | map:1250 | savePinForm:1300 | itemIcon:1319 | weaponCondition:1329 | itemDescription:1335 | matches:1365 | inventoryItems:1375 | nearbyItems:1398 | updateInventoryLists:1419 | bag:1461 | useBelt:1499 | updateBelt:1506 | beltPanel:1528 | gear:1542 | survivorFields:1598 | survivorProfile:1607 | showTraitPoints:1616 | updateSurvivorPreview:1624 | setSetupSurvivor:1632 | editSurvivor:1642 | crafting:1656 | health:1677 | dailySummary:1707 | diary:1720 | dispatchStatus:1751 | fieldLedger:1766 | ledgerEntry:1805 | ledgerReport:1811 | ledgerPanel:1820 | playtestReport:1859 | copyPlaytest:1903 | knownStory:1916 | storyText:1921 | outbreakLog:1925 | storyEntry:1934 | supplyRun:1943 | gardenStatus:1971 | gardenProject:1980 | waterProject:2000 | utilities:2021 | npcPanel:2040 | gardenPanel:2057 | stationPanel:2081 | waitButtons:2132 | objectPanel:2138 | interact:2335 | interactions:2344 | nearbyAction:2361 | strike:2398 | quickUse:2406 | pause:2414 | focusIn:2430 | settingsMenu:2438 | saveFileMenu:2451 | visualAtmosphere:2458 | atmospherePanel:2462 | applyAtmosphere:2485 | runCard:2510 | shareRun:2537 | exportSave:2553 | refreshPanel:2560 | bagChanged:2568 | changeInventory:2578 | bindTap:2980 | updateStick:3053 | shoveOrBrake:3081 | frame:3242
