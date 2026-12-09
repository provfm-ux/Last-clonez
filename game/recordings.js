"use strict";

// Map sound cue IDs to approved files in game/audio. An omitted cue uses its synth.
// Generated in code by tools/sounds/generate.js, or real recordings: see tools/sounds/README.md and docs/ORIGEM_LICENCA.md.
const Recordings = Object.freeze({
  rainLight:"audio/rain-light.mp3",
  rainHeavy:"audio/rain-heavy.mp3",
  rainIndoor:"audio/rain-indoor.mp3",
  windBreeze:"audio/wind-breeze.mp3",
  night:"audio/night.mp3",
  fire:"audio/fire.mp3",
  engine:"audio/engine.mp3",
  generatorRun:"audio/generator-run.mp3",
  drip:"audio/drip.mp3",
  thunderNear:"audio/thunder-near.mp3",
  thunderFar:"audio/thunder-far.mp3",
  molotov:"audio/molotov.mp3",
  carStart:"audio/car-start.mp3",
  carSkid:"audio/car-skid.mp3",
  generatorStart:"audio/generator-start.mp3",
  generatorStop:"audio/generator-stop.mp3",
  tapRun:"audio/tap-run.mp3",
  painLight:"audio/pain-light.mp3",
  // CC0 "ouch" takes (EZduzziteh, OpenGameArt): hard and heavy alternate between the two, never the same twice in a row.
  painHard:["audio/lcz_ouch_01.ogg","audio/lcz_ouch_02.ogg"],
  painHeavy:["audio/lcz_ouch_01.ogg","audio/lcz_ouch_02.ogg"],
  bitten:"audio/bitten.mp3",
  grabbed:"audio/grabbed.mp3",
  breathless:"audio/lcz_cansaco_3.ogg",   // CC0 breath (SPAudiobooks, Freesound 843335), one quiet gasp per exhaustion after a sprint
  cough:"audio/cough.mp3",
  eat:["audio/eat.mp3","audio/eat-2.mp3"],
  // Screamer: the alert is the CC0 witch-like scream (mvVoiceActing, Freesound 218193), positional, in place of the synth alarm.
  screamerAlarm:"audio/lcz_witch_3.ogg",
  // Screamer's death: the CC0 Wilhelm clip (qubodup from the USC archive, Freesound 813308), rolled 10% per death in soundscape.js.
  screamerWilhelm:"audio/lcz_screamer_wilhelm.ogg",
  drink:"audio/drink.mp3",
  bandage:"audio/bandage.mp3",
  craft:"audio/craft.mp3",
  zip:"audio/zip.mp3",
  flashlight:"audio/flashlight.mp3",
  dryFire:"audio/dry-fire.mp3",
  uiClick:"audio/ui-click.mp3",
  uiOpen:"audio/ui-open.mp3",
  uiClose:"audio/ui-close.mp3",
  uiConfirm:"audio/ui-confirm.mp3",
  uiError:"audio/ui-error.mp3",
  uiNotify:"audio/ui-notify.mp3",
  uiLevelUp:"audio/ui-level-up.mp3",
  tension:"audio/tension.mp3",
  danger:"audio/danger.mp3",
  violin:"audio/violin.mp3",
  horde:"audio/horde.mp3",
  // Real recordings chosen in the listening review (OpenGameArt CC0 and the author's own takes): docs/ORIGEM_LICENCA.md.
  windHowl:"audio/wind-howl.mp3",
  effort:"audio/effort.mp3",
  doorClose:"audio/door-close.mp3",
  // Listening round 9: Interface SFX Pack 1 (ObsydianX, CC0) for the menus above. Doors, steps and the danger and tension
  // growls: CC0 recordings from OpenGameArt (tools/sounds/import-cc0.js, docs/ORIGEM_LICENCA.md).
  doorOpen:["audio/door-open.mp3","audio/door-open-2.mp3","audio/door-open-3.mp3","audio/door-open-4.mp3"],
  stepConcrete:[1,2,3,4,5,6].map(n => "audio/step-concrete-" + n + ".mp3"),
  stepFloor:[1,2,3,4,5,6].map(n => "audio/step-floor-" + n + ".mp3")
});

// The standalone build fills this with the embedded zombie event catalogue.
const ZombieEventFiles = null;
