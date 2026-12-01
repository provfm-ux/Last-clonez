"use strict";

// Map sound cue IDs to approved files in game/audio. An omitted cue uses its synth.
// All of these are generated in code by tools/sounds/generate.js (our own work, CC0): see tools/sounds/README.md.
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
  painHard:"audio/pain-hard.mp3",
  painHeavy:"audio/pain-heavy.mp3",
  bitten:"audio/bitten.mp3",
  grabbed:"audio/grabbed.mp3",
  breathless:"audio/breathless.mp3",
  cough:"audio/cough.mp3",
  eat:["audio/eat.mp3","audio/eat-2.mp3"],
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
  nightTheme:"audio/night-theme.mp3",
  danger:"audio/danger.mp3",
  violin:"audio/violin.mp3",
  horde:"audio/horde.mp3",
  // Real recordings chosen in the listening review (OpenGameArt CC0 and the author's own takes): docs/ORIGEM_LICENCA.md.
  windHowl:"audio/wind-howl.mp3",
  effort:"audio/effort.mp3",
  doorClose:"audio/door-close.mp3"
});

// The standalone build fills this with the embedded zombie event catalogue.
const ZombieEventFiles = null;
