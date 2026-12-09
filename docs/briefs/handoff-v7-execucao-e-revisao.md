# Last CloneZ | Execução dos prompts 1–4 e revisão final (handoff v7)

Branch `ccr-c688c32d-k6mpdy`, sobre `main` d7e5a5f (posterior a dcd69fd, a build de referência do handoff). Um commit por prompt. Nada foi fundido nem publicado. O prompt 5 é backlog e não foi implementado, como ele próprio pede.

## O que foi feito

| Prompt | Resultado | Commit |
|---|---|---|
| 1. Continue sem perder partidas | Os dois bugs reproduziram-se no d7e5a5f (`Invalid infected data` em Hard seed 17 vaga 3, walker 94 HP; `Invalid world data` em seeds 100 e 2026 antes da vaga 1). Corrigidos. | 39376e8 |
| 2. Endless Siege | Eva a dormir, prazo de ataque, avisos, spawn a 5 tiles, runners a partir da 50, piada da 100, limpeza de corpos. | 7be2b1e |
| 3. Loja, drops, casa, ajuda, preview | Loja, drops independentes, Insta-Kill, kit da casa, ajuda em Easy e preview C atrás de `?farm=c`. | 98d8a60 |
| 4. Demo de 20 vagas | Modo `wavesdemo` e `npm run build:demo`, que gera `dist/Last_CloneZ_Demo_20_Waves.html`. | último commit |

### 1. Retoma

- **HP:** a validação de infetados da vaga usa a mesma fórmula do spawn (`waveHealth(vaga) × waveScale`). Story e Survival mantêm o teto de 88 HP. Um valor adulterado acima do da vaga continua recusado.
- **Árvore na borda:** uma árvore no último tile do recorte 44×44 só é aceite se coincidir exatamente com o mapa Arcade. Uma árvore deslocada é recusada. Não alarguei as coordenadas de personagens nem de objetos do jogador.
- **Slot preservado:** um erro ao retomar já não apaga o slot. O ecrã mostra o motivo real, com "Try again" e "Choose difficulty". O slot só se apaga com derrota ou com uma nova partida escolhida pelo jogador.
- **Diário de XP:** entrar no Arcade já não consome o diário de XP do Survival.
- **Testes:** seeds 17/100/2026, antes da vaga 1 e nas vagas 3, 6, 50 e 100. Comparam vaga, pontos, spawns pendentes e HP após retoma. Também testam a combinação árvore + HP (seed 100, vaga 3).
- **Falta:** comparar explicitamente barreiras e inventário depois da retoma (só a validação geral os cobre). Testar o botão Continue num Android físico e depois de pôr a app em segundo plano.

### 2. Endless Siege

- **Eva:** dorme na cama desde a vaga 1, nunca acorda nem se mexe.
- **Prazo de derrota:** a derrota só chega após **6 s** de ataque contínuo a menos de 1,3 tiles dela. É um valor de teste em `Data.waves.eva`.
  - Atordoar ou afastar o infetado para o perigo. O ataque seguinte recomeça do zero.
  - Na derrota, o sobrevivente não morre. O resumo diz "The infected killed Eva in her bed".
- **Avisos no ecrã, legíveis sem som:**
  - `DOOR` ou `WINDOW` quando começam a partir uma entrada e quando ela cede.
  - `EVA ATTACKED 4.2s` no HUD.
  - Anel vermelho à volta da cama e um "z" a flutuar.
- **Spawn:** 4,5–5,5 tiles da parede exterior mais próxima e a mais de 3 tiles do jogador. Os testes confirmam rota até à porta e spawns em vários lados.
- **Runners:** sem vagas de corrida. Os runners entram a partir da 50 como 30% da mistura (proporção de teste). Antes da 50, qualquer runner vira walker.
- **Vaga 100:** ao limpá-la aparece a fala e um "zzz…", uma vez por tentativa. O estado fica gravado. Morrer na 100 não conta. A 101 começa normalmente.
- **Corpos:** no arranque de cada vaga saem os atores mortos e os cadáveres. O loot não recolhido fica como "Dropped items", no mesmo sítio. Pontos, power-ups, barricadas e Eva ficam intactos.
- **Saves antigos** sem Eva repõem-na na cama.

### 3. Loja, drops e casa

- **Loja:** diz que o contador está parado. Reabre-se em Pausa → Stash durante o intervalo. Cada compra grava logo.
- **Primeira arma de fogo:** a primeira pistola traz 6 balas e a primeira carabina 5. Comprar a mesma arma outra vez não dá munição.
- **Drops:** os sorteios agora são independentes. Em 3000 mortes saíram os quatro tipos (37 a 45 de cada), com uma taxa de cerca de 6%.
- **Insta-Kill:** um acerto válido mata infetados da vaga. Na vaga 50, 4033/5377/6990 HP → 0 nas três dificuldades. Um falhanço não mata.
- **Casa Arcade:**
  - A despensa passa a "Maintenance box" com 2 tábuas e 4 pregos (vazia para o Builder, que já traz kit).
  - O armário de sementes passa a "Hall cupboard" com tala, ligadura, sucata e fita.
  - Story e Survival não mudam.
- **Ajuda em Easy:** um kit de **+20 HP** por tentativa, se acabares a vaga com **25 HP ou menos**. Aparece na casa, só se apanha no intervalo e desaparece quando a vaga começa. Não volta depois de carregar o jogo e não existe em Moderate nem Hard. **Os números são de teste e falta confirmares.**
- **Preview C** (`index.html?farm=c`): chão liso só na quinta, vedação clara com contorno escuro, sem peças sólidas com aspeto partido. Desligada por defeito.
- **Só testado, não alterado:** os bónus recolhidos na última morte continuam a gastar-se no intervalo de 25 s. Congelá-los é uma proposta ainda por aprovar.
- **Arsenal:** a lança e o molotov já existem (receita e caixa). Não criei armas novas.

### 4. Demo de 20 vagas

- **Curva própria:** 3→10 infetados (130 no total), limite de 8 em simultâneo, intervalo de 6 s, primeira vaga aos 5 s. O HP cresce 3% por vaga e não há runners. Walkers nas vagas 1–4; a partir da 5 entram brutes e especiais.
- **Duração:** o mínimo por cálculo, só com espaçamento de spawns e intervalos, é ≈ **5 min**. Os 8–12 min dependem do combate e ainda não foram medidos com pessoas.
- **Fim:** "Demo complete" só depois de limpar a 20, com o jogador e a Eva vivos. Não há vaga 21. Morrer na 20 é derrota.
- **Saves isolados:** slot `clonez-demo-save-v1` e recorde próprios. Não toca no Arcade nem no save principal (confirmado no browser).
- **Ficheiro único:** `npm run build:demo` gera o HTML com **18,0 MB** e 232 assets embutidos (sprites mini sem bosses, fx, chão, ícones e sons).
  - Os pedidos a `assets/` são servidos do próprio ficheiro.
  - Um asset que não esteja embutido é recusado localmente, sem ir à rede.
  - Também se abre com `?demo=1` no jogo normal.
- **Verificado no Chromium a partir de `file://`, com a rede desligada:**
  - Ecrã inicial "Last CloneZ • 20-Wave Demo" e "Play demo".
  - A vaga 1 arranca com 3 infetados, sem erros e **com zero pedidos de rede**.
  - Pausa → menu → "Continue demo" aparece. Depois do reload, retoma a vaga.
  - Mesmo comportamento em retrato 412×840 e em paisagem 740×393.

## Não verificado (é preciso fazer)

- **Android físico:** toque, interrupção, desempenho, gravação ao abrir o HTML pelo gestor de ficheiros, e as 20 vagas completas jogadas à mão.
- **Capturas A/B/C** do chão em movimento: o classificador de permissões recusou o servidor local que eu usava para isso.
- **Leitura visual da Eva deitada:** não há sprite próprio de dormir, por isso ela é o sprite em pé rodado. Vale a pena um frame próprio no PixelLab, depois de aprovares.
- **Ronco:** só texto. Não há som.
- **Barricadas intactas contornadas:** não fiz um teste dedicado. O percurso usa as regras existentes de portas e janelas.
- **Tecla `J` no Arcade:** não verifiquei se abre o diário.

## Revisão final (handoff v7 e prompts)

1. **"Dentro do quarto" não existe no mapa.** O interior da casa é aberto. Implementei a derrota pela proximidade à Eva (1,3 tiles), não por uma zona de quarto. Se quiseres um quarto real, é preciso uma parede ou porta interior e uma decisão de design.
2. **Números ainda abertos**, todos em `Data.waves`, num só sítio: prazo de 6 s, 30% de runners, kit 25/20 HP, munição inicial 6/5, curva da demo e intervalo de 6 s.
3. **Insta-Kill:** o handoff dava duas opções (matar ou mudar o nome). Escolhi matar num acerto válido, porque o nome promete isso.
4. **Curva até à 100:** já foi equilibrada. Ver a secção "Balanceamento do Endless Siege" abaixo.
5. **Spoilers e tamanho da demo:** não leva as sprites dos bosses, mas o JS da campanha vai inteiro (o motor é partilhado). O handoff pedia "não incluir spoilers". Separar o motor da campanha seria um lote próprio. O mesmo vale para os 18 MB: só se reduzem com menos animações ou WebP.
6. **"Share your run"** existe no ecrã de derrota da demo. Confirma que não promete loja nem app.
7. **Ordem certa:** o P0 de retoma veio primeiro e é independente. Recomendo fundir o commit 1 sozinho, antes dos outros.
8. **O handoff mistura factos medidos com propostas.** Os prompts separam melhor. Para o próximo handoff, sugiro uma tabela única "decidido / valor de teste / em aberto" no topo.
9. **Prompt 5:** fica como backlog, por lotes, como pedes.

## Balanceamento do Endless Siege (valores de teste)

A curva antiga copiava o CoD: a quantidade crescia ao quadrado e a vida ×1,1 por vaga depois da 9. Até à 100 dava **51 202 infetados** e pelo menos **20 h** só de spawns e intervalos. Um walker de Moderate na vaga 100 tinha 631 187 HP.

Curva nova, toda em `Data.waves` (sigo o handoff §6: a dificuldade vem da composição e das entradas, não de vida exponencial):

- **Quantidade:** `6 + 1,5 × vaga`, até ao teto de 45 (a partir da vaga 26). Easy ×0,75, Hard ×1,3. O máximo de 14 em simultâneo não mudou.
- **Ritmo:** o intervalo entre spawns desce de 1,4 s para 0,7 s (chega ao mínimo na vaga 51).
- **Vida:** +10% por vaga até à 10, depois +2,5% por vaga, com teto de ×5.
- **Composição:** a partir da vaga 10, mais walkers passam a brutes (até mais 20%). A partir da 50, entram runners em ~30% dos walkers restantes. Os brutes continuam na mistura.

Medido no motor (Moderate, seed 17, mortes instantâneas, só ritmo de spawn):

| Vaga | Infetados | Tempo a nascer | Walker HP | Mistura |
|---|---|---|---|---|
| 1 | 8 | 10 s | 60 | 8 walkers |
| 10 | 21 | 26 s | 114 | 14 walkers, 3 brutes, especiais |
| 30 | 45 | 44 s | 144 | 31 walkers, 9 brutes |
| 50 | 45 | 33 s | 174 | 17 walkers, 12 brutes, 9 runners |
| 100 | 45 | 31 s | 249 | 20 walkers, 10 brutes, 8 runners |

- **Golpes para matar um walker na vaga 100:** machado 6, machado com Pack-a-Punch 4. Um bruto morre com 3 tiros de carabina com Pack-a-Punch.
- **Até à vaga 100:** cerca de **4 000 infetados** e **~1 h 37 min** no mínimo.
- **Em Hard na vaga 100:** walker com 324 HP e 59 infetados por vaga.

Estes números ainda não foram jogados por pessoas. O próximo passo é jogar 1→30 em cada dificuldade e medir mortes, munição e pontos.

## Ronda seguinte: jogo principal, backlog (prompt 5) e eficiência

Pedido: implementar tudo e rever a eficiência. Um commit por lote, cada um com testes.

| Lote | O que mudou | Commit |
|---|---|---|
| Runners no principal | O mix normal (Survival, Campaign…) tem ~5% de runners. Os sprites já existiam. | 15bac15 |
| Lock | Todo o infetado comum que chegue a 2 tiles e te veja apanha o rasto e nunca larga. No Arcade não há lock. | 9036dd4 |
| Cinto | Usa o atlas de itens do inventário (pixel art). Não houve gasto no PixelLab. | 5b0d0cf |
| Rótulos e loot | O rótulo de combate só aparece quando pede uma ação. Há três silhuetas de loot no chão: arma, ícone do item e saco. | 2b91682 |
| Obstáculos | Estantes, lava-loiças, lavatórios, bancadas, berço e gerador passam a bloquear. Exceção: ao lado de portas ficam passáveis. | 20d30c1 |
| Bosses | O rótulo mostra nome e fase. A mudança de fase aparece em texto grande com abanão. Hitboxes e tempos não mudaram. | aec11c7 |

**Já existia e foi verificado:**
- Começo Easy/Story/Survival, Show hint, pins em Survival e Espaço depois do rato: testes de browser.
- Fortaleza fechada no dia 24 e aberta no 25: `tests/campaign-e2e.js`.
- VHS em Slagline e previsão em Highmoor: smoke em 10 seeds, incluindo gravar e carregar.

**Eficiência (medida):**

| Cenário | Medida | Resultado |
|---|---|---|
| Sim, Last Stand com 141 infetados todos em lock | média / p99 | 1,3 / 3,3 ms |
| Render, Pixel 7 emulado, 80 infetados no ecrã | média / p95 | 6,4 / 13 ms |

- O ritmo mantém-se nos 60 fps.
- O JS do render é residual: o custo está no `drawImage`, com ~85 desenhos por frame.
- As cores das roupas ficam em cache, com orçamento por frame.
- Os móveis sólidos encarecem as rotas em 5–15%, um custo aceitável.
- Isto foi medido no Chromium sem GPU. No telemóvel real falta medir, incluindo o aquecimento ao fim de 15 minutos.

**Não feito (precisa de pessoas ou de aprovação):**
- Teste dos 5 minutos com uma pessoa nova.
- Android físico.
- Arte nova no PixelLab.
- Minijogos pós-morte, extras de mapa e marketing: ficam como lotes futuros, como o prompt pede.
- `tests/browser-playtest.js` estava desatualizado (esperava "Take bat" no Recomendado, que agora é Survival sem dicas).
  Corrigido na ronda seguinte: arranca pela Story sem prólogo e passa em computador, telemóvel e telemóvel deitado.

## Ronda seguinte: Eva no modo wave, telemóvel, visão e áudio CC0

Defesa da Eva só existe no modo wave (Easy, Moderate, Hard, demo). A campanha e as variantes não têm cama nem intro.
- **Defesa:** aviso a 4 tiles ("Infected heading for Eva's bed!"), seta para a Eva, HUD `INFECTED NEAR EVA` e
  `EVA ATTACKED xx%`. A vida só desce enquanto um infetado está na cama: 12 / 10 / 8 s por vaga (Easy / Moderate / Hard,
  demo 12). Afastá-lo para o dreno; o dano fica até limpar a vaga, que a repõe a 100%.
- **Intro:** cartão "Eva's bed" antes da primeira contagem num arranque novo, com os segundos do nível. O jogo fica parado
  até Start. Continue não o repete.
- **Cama:** a Eva fica deitada ao longo da cama, cabeça na almofada, do tamanho do colchão. Anel tracejado à volta da cama
  (verde, âmbar abaixo de 50%, vermelho quando atacada). Marcador "Eva · asleep / xx%" sempre visível na arena. Só é
  desenhada quando a cama é (nunca a flutuar com o jogador noutro edifício).
- **Visão:** de dia, na arena, o raio é 16 tiles (`Data.waves.arenaSight`; era 8,5, e a sala tem 12 × 11). A Eva e os
  infetados do outro lado da sala já não aparecem e desaparecem. Sem lanterna, em todos os modos, os infetados aparecem
  esbatidos no último 1,5 tile do raio, em vez de surgirem de repente.
- **Telemóvel:** com os botões de toque visíveis, o prólogo e as dicas de abertura usam os nomes dos botões
  ("Attack, or Shove and go.", "Take bat (tap Use)", "Close the shelter door: tap Use."). No computador ficam as teclas.
- **Áudio CC0 (LCZ-020 a 023):** dor forte e pesada com ouch 01/02 alternados; C3 no esgotamento depois de correr; W3
  como alerta posicional do gritador (o alarme sintético só enquanto o W3 não está descodificado, nunca os dois, sem
  sobrepor vários gritadores); Wilhelm a 10% por morte de gritador, sorteio só de áudio, nunca sobre o W3 nem com outra
  voz de morte. Fontes e checksums em `docs/licencas_audio_cc0.json`, créditos em `docs/ORIGEM_LICENCA.md`.
- **Memória:** sem leak no browser em 12 ciclos menu/Arcade, 5 min de Arcade até à vaga 13, os 6 minijogos e 2 min de
  carro. Na simulação, 30 min em Survival, Story e Arcade: gravação estável, rastos e sangue com limite.
- **Testes novos:** `tests/browser-arena.js` (intro, Continue, campanha sem cama, visão do canto da sala), Eva na cama e
  borda da visão em `render-test.js`, gritador e áudio em `smoke-test.js` e `audio-test.js`.

**Ainda por fazer (precisa de pessoas, de aprovação ou de hardware):**
- Juntar ao `main` a correção da retoma do Arcade. No `main`, 97 de 200 mapas falham ao carregar e a gravação é apagada;
  no branch, 0 de 200. É a primeira correção a juntar.
- Android físico: áudio com altifalante e auscultadores (pedido do pacote CC0), desempenho e aquecimento.
- O Wilhelm só é sorteado se o gritador morrer a menos de 20 tiles, porque mais longe não há som de morte.
- O `.ogg` pode não tocar em Safari antigo: o grito cai no alarme antigo e as outras gravações ficam sem som.
- `pain-heavy.mp3` e `breathless.mp3` ficaram no repositório sem uso.

## Como testar

```
npm test                      # smoke + render + áudio
npm run build:demo            # dist/Last_CloneZ_Demo_20_Waves.html
```

Previews no jogo normal: `index.html?farm=c` (chão e vedação C) e `index.html?demo=1` (demo).

## Ronda seguinte: quarto da Eva, máquina de venda, resumo de vaga e guia curto

- Casa do Arcade, layout 2 (`Data.waves.bedroom`, `arenaBedroom` em sim.js):
  - quarto 3×3 no canto noroeste, oposto à janela leste, todo em parede e sem janela;
  - a única entrada é a "Bedroom door" (150 HP), que começa fechada;
  - uma "West window" nova na parede oeste: as duas janelas ficam na sala, em lados opostos;
  - o kit de tábuas e pregos vai para junto da porta da frente e a máquina de venda ocupa o lugar antigo da cama.
- Os infetados das vagas vão direitos à cama da Eva e arrombam a porta do quarto. Aviso próprio: "EVA'S DOOR".
- Junto à cama, a vida da Eva continua a descer aos poucos (10 s em Moderate), nunca morte instantânea.
- O quarto é sempre desenhado (só na view), para a Eva e o que está à porta dela nunca desaparecerem.
- Gravações antigas do Arcade sem `arenaLayout` carregam no layout 1 e mantêm o botão Stash, porque esse layout não tem máquina.
- A loja só abre na máquina de venda, entre vagas, e fica trancada durante uma vaga.
- Fim de vaga: menu com abates, pontos (com o bónus), total, tempo, vida do jogador e da Eva, mais "Prepare the house" e "Next wave now".
- Guia de início:
  - mais curto, cabe num ecrã de telemóvel;
  - completo só na primeira partida de Arcade (`clonez-arcade-guide-seen`); depois, só uma linha de lembrete;
  - o botão "?" mostra-o sempre.
- Por testar num Android físico: ler o quarto e a máquina à escala real.
