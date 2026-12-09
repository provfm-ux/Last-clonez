# Origem, licença e rastreabilidade

- Ficheiro fornecido nesta conversa: `zombies.zip`, contendo 24 WAV com nomes `zombie-1.wav` ... `zombie-24.wav`.
- Fonte candidata (identificada por nome do pacote e estrutura): Zombies Sound Pack, artisticdude, OpenGameArt.
- Página do criador: https://opengameart.org/content/zombies-sound-pack
- A fonte candidata declara licença CC0 (Creative Commons Zero), incluindo uso comercial.
- Verificação de 20 de novembro de 2026: os 24 SHA-256 dos WAV originais indicados no catálogo coincidem com os WAV extraídos do ZIP oficial do OpenGameArt. A identidade binária do ZIP originalmente fornecido não foi verificada.
- Crédito voluntário: Zombies Sound Pack — artisticdude (OpenGameArt, CC0).
- Nenhum Wilhelm scream original está incluído. Uma futura homenagem deverá ser uma gravação original ou ficheiro com direitos verificados.

## Tratamento técnico
As versões OGG/MP3 foram herdadas do conjunto adaptado anteriormente nesta conversa: conversão para mono, atenuação de picos e fades curtos. O WAV original não foi alterado no pacote de origem.

## SHA-256 WAV originais
- `zombie-1.wav` — `dad8280256985cadc5745f407c53ebdcf428d55e6369a70847e5b83d60e98c17`
- `zombie-2.wav` — `b8833b90e2f929cb28ce067e10dacc6e807f47f92393b8f2e6fd17d34f207efe`
- `zombie-3.wav` — `8097e5c1da76b30ae5a1dca0b85d70fab0e1386170a03acc77f9492047ac4e84`
- `zombie-4.wav` — `36b6376649969e11112361afb00e6d161a2433f9db045273d9ed40d6e9b06ab0`
- `zombie-5.wav` — `6920b559f953d19737f65a9da5b31f7bb3e1421c48552f52d7a57399d507574b`
- `zombie-6.wav` — `2ad9acaccc9bc29f77f89581767699c3ed8d9630c19a11a8bbf6332ce89686a2`
- `zombie-7.wav` — `8e63e327c960bfe76d0402f7a54f7629272e6346e5c6b84ac35ad52b9597dec8`
- `zombie-8.wav` — `98dadef79f3cdbf120277e24e95919dfc2e853a45a7d72273a1d3c2cbc1ea823`
- `zombie-9.wav` — `938c9a75828cda0ec78482e7a969cebc8f989968dcde15326e8c5a2f437fd468`
- `zombie-10.wav` — `be9223a5c65ad1c1444e6e2153918d8c2a2a1dee59efeb36fa5bbb060c2bfed8`
- `zombie-11.wav` — `edbe930f09f61f034c90b80a6f5b06757fbea2a8f2b9ccdc263ed9246b33a400`
- `zombie-12.wav` — `2b1984e3485715642a1195393fd35227eadc27b8f7eeb968956e18f4e8cb9400`
- `zombie-13.wav` — `b8a64c3a557d7ce0b69492717bc1a88706b69c499a2714f02527d822a8462545`
- `zombie-14.wav` — `b1fffbf93fd9cf353a9dd0d519b6cd6e739bd3fb28853a580e018ac73efdda4b`
- `zombie-15.wav` — `19d0955dfcca86939dbce76388dad5d3ad4dd8ed70bf7ce457d9a46b555e220b`
- `zombie-16.wav` — `637f8d26b186005246a279fb19def56c81eebcf144c2346460ac1e4fc0075fc7`
- `zombie-17.wav` — `c954b6173399ed574c1c1350b8da4a5b465e0454cc810d6e49779fe121fafa34`
- `zombie-18.wav` — `91c33adaf9efa32d87c364eb2a679833a24ac5586c52f675f3e9cf8cedfde199`
- `zombie-19.wav` — `79fa7bb077c0b5c46837a63299a1df3269a2310f25b6a3055dd27a4700c74789`
- `zombie-20.wav` — `3a962ea1d8517ad4c2fea8221e6a0e622dcad3ba34bae5a436d4f0971774b56d`
- `zombie-21.wav` — `d58c26ae8df808238becc3434cf46778fca4582e9fcda138bdc01f720ecbbefc`
- `zombie-22.wav` — `3224f8e3e9e446e5e424a9f6ce11ee78784ebd7bdc2db535306b337c973e6e02`
- `zombie-23.wav` — `d467553c380b0c2fb04cd5e5583ec53d0d3620902cf3b90e6aa64438f3e5e84c`
- `zombie-24.wav` — `3776a39a471c215f26115290837012084fc07f37e20b4808ce76f5dafe98f2fb`

## Sons gerados (game/audio/)
- Todos os ficheiros de `game/audio/` são gerados em código por `tools/sounds/generate.js` (síntese, filtros e reverberação
  calculada), sem gravações externas. São trabalho próprio do projeto, CC0.
- Exceções dentro desses ficheiros: `horde.mp3`, `grabbed.mp3`, `bitten.mp3` e `cough.mp3` misturam ou cortam vozes do
  Zombies Sound Pack (artisticdude, OpenGameArt, CC0) descrito acima.
- Como regenerar: `tools/sounds/README.md`.

## Gravações reais escolhidas na revisão (dezembro de 2026)
Importadas por `tools/sounds/import.js`, ao mesmo volume do som gerado que substituem.

### OpenGameArt, CC0 (via espelho zuujis-cc0 no GitHub, que só guarda entradas CC0)
- `rain-light.mp3`: AMB Rain Loop 2 (https://opengameart.org/content/amb-rain-loop-2)
- `rain-heavy.mp3`: Rain long thunder (https://opengameart.org/content/rain-long-thunder)
- `rain-indoor.mp3`: Rain on window loop (https://opengameart.org/content/rain-on-window-loop)
- `night.mp3`: Crickets Ambient Noise, loopable (https://opengameart.org/content/crickets-ambient-noise-loopable)
- `wind-breeze.mp3`: Mild wind background noise (https://opengameart.org/content/mild-wind-background-noise)
- `wind-howl.mp3`: 25 sounds from Avalanche minigame, howl (https://opengameart.org/content/25-sounds-from-avalanche-minigame)
- `fire.mp3` e o fogo do `molotov.mp3`: Fireplace sound loop (https://opengameart.org/content/fireplace-sound-loop)
- `engine.mp3`, `car-start.mp3`: Car sound effects pack (https://opengameart.org/content/car-sound-effects-pack-low-quality)
- `generator-run.mp3`, `thunder-near.mp3`, `thunder-far.mp3`: 100 CC0 SFX #2, rubberduck (https://opengameart.org/content/100-cc0-sfx-2)
- `tap-run.mp3`: General household sound effects (https://opengameart.org/content/general-household-sound-effects)
- vidro do `molotov.mp3`: Unleeched sound effects pack (https://opengameart.org/content/unleeched-sound-effects-pack)
- `eat.mp3`: 7 Eating Crunches (https://opengameart.org/content/7-eating-crunches)
- `bandage.mp3`: 50 RPG sound effects, Kenney (https://opengameart.org/content/50-rpg-sound-effects)
- `flashlight.mp3`: 10 Clicks and Switches, StarNinjas (https://opengameart.org/content/10-clicks-and-switches)
- `door-close.mp3`: 4 Door Closes, StarNinjas (https://opengameart.org/content/4-door-closes)

### Packs escolhidos pelo autor (ronda 9, dezembro de 2026)
Importados por `tools/sounds/import-packs.js` (mais graves e abafados, ao volume do som que substituem).
- Interface SFX Pack 1, ObsydianX, CC0 (https://obsydianx.itch.io/interface-sfx-pack-1; README do pack: "License: CC0"):
  `ui-click`, `ui-open`, `ui-close`, `ui-confirm`, `ui-error`, `ui-notify`, `ui-level-up`.
- Pack "horror_sfx_vol_1" RETIRADO (4 de dezembro de 2026): não trazia licença nem autor. Os sons que vinham dele foram
  trocados por gravações CC0 do OpenGameArt (via espelho zuujis-cc0 no GitHub), com `tools/sounds/import-cc0.js`:
  - `danger`, `tension`: 16 Monster Growls, StarNinjas (https://opengameart.org/content/16-monster-growls), mais graves e com eco.
  - `door-open`, `door-open-4`: Various sound effects, door creak open (https://opengameart.org/content/various-sound-effects);
    `door-open-2`, `door-open-3`: Creaky door hinge (spooky) (https://opengameart.org/content/creaky-door-hinge-spooky).
  - `step-concrete-1..6`: Footsteps (https://opengameart.org/content/footsteps-0).
  - `step-floor-1..6`: 100 CC0 SFX #2, rubberduck, footstep e footstep_wood (https://opengameart.org/content/100-cc0-sfx-2).
- Removidos nesta ronda (eram síntese): `pain-hard.mp3` (grito sintético; o jogo usa as gravações do autor) e
  `night-theme.mp3` (música gerada).

### Gravações do autor do jogo
Feitas pelo autor do projeto com o gravador do telemóvel (dezembro de 2026), limpas e niveladas:
`pain-light.mp3`, `pain-heavy.mp3`, `cough.mp3`, `breathless.mp3`, `drink.mp3`, `eat-2.mp3`, `effort.mp3`, `bitten.mp3`
e as vozes de infetado `lcz_zombie_25` a `lcz_zombie_30` (gemido, bufar, grito, rosnar, gorgolejo, morte; "zombificadas":
15% mais graves, mais escuras).

### Pacote CC0 aprovado (dezembro de 2026, LCZ-020 a LCZ-023)
Todos CC0-1.0. Fontes, recortes, edições e checksums SHA-256 em `docs/licencas_audio_cc0.json`. Nada é descarregado em
tempo de execução.
- `lcz_ouch_01.ogg`, `lcz_ouch_02.ogg`: EZduzziteh, Hurt sound effects (https://opengameart.org/content/hurt-sound-effects).
  Dor forte e pesada (`painHard`, `painHeavy`), alternados sem repetir. `pain-light.mp3` fica para a dor leve.
- `lcz_cansaco_3.ogg` (C3): SPAudiobooks, Freesound 843335. Um fôlego quando a corrida esgota a resistência (`breathless`).
- `lcz_witch_3.ogg` (W3): mvVoiceActing, Freesound 218193. Grito de alerta do gritador (`screamerAlarm`), posicional; o alarme
  sintético antigo toca só enquanto o W3 não está pronto.
- `lcz_screamer_wilhelm.ogg`: recorte de qubodup (Freesound 813308) da gravação digitalizada por Craig Smith do arquivo da
  USC (Freesound 675810). Não vem de um filme. Toca na morte de um gritador com 10% de probabilidade (sorteio só de áudio),
  nunca por cima do W3 nem com outra voz de morte.
- `pain-heavy.mp3` e `breathless.mp3` ficam no repositório mas deixaram de ser usados.
