# Last CloneZ · avaliação de mercado e plano de lançamento (2026-12-02)

Skills usados: `evaluating-game-ideas` e `launching-on-zero-budget` (game-trend-skills). Termos de portais verificados
online a 2026-12-02 (fontes no fim). Não há perfil de criador gravado: assumi dev a solo, orçamento ~0, forte em
programação. Complementa o brief de design `docs/briefs/last-clonez-campanha.md` (metas da demo itch.io).

## 1. Veredicto: GO (web primeiro), com uma condição

O jogo já existe, corre no browser e no telemóvel, e ocupa um espaço que os jogadores pedem e não encontram: um survival
isométrico a sério que se joga num telemóvel ou num portal web sem instalar. A condição é medir a retenção antes de
gastar seja o que for (secção 7).

**Ciclo principal:** explorar uma casa → saquear, ouvir e esconder-se → o barulho e as portas abertas atraem infetados →
lutar, empurrar ou fugir → voltar ao abrigo com recursos antes da noite; falha = morte permanente (com resumo e
"afterlife").

## 2. Scorecard (rubrica 7×5)

| Critério | Nota | Razão (com evidência) |
|---|---|---|
| Simplicidade | 4 | Já está feito: JS puro, sem backend, `dist/single.html` 4.9 MB. Distância até versão publicável num portal: ~2 dias (SDK). |
| Custo de conteúdo | 3 | Mundo e regiões geradas por seed; a campanha de 30 dias é escrita à mão. |
| Viralidade | 3 | Clip mudo legível (horda do cinema, agarrão, molotov), mas sem resultado partilhável. Ver secção 5. |
| Monetização | 2 | Pausas naturais (morte, dormir, mudar de região) servem para anúncios; ainda nada ligado. |
| Lacuna na concorrência | 4 | No telemóvel, os survival "tipo Zomboid" são criticados como rasos ou inacabados (Kefir, Undawn); o Project Zomboid não tem versão mobile e a The Indie Stone diz que não planeia ter. |
| Timing | 3 | Género zombie-survival maduro, procura estável; não é tendência nova. |
| Fit do criador | 4 | Joga com programação e automação (testes, playtest automático, render tests). |
| **Total** | **23/35** | Fronteira PIVOT/GO; ligar anúncios num portal web sobe a Monetização para 3 → 24. |

Jogo existente: distância até versão shippable ≈ 2 dias; peças reutilizáveis: tudo (sim, render, áudio, campanha).

## 3. Comparáveis (confirmar números ao vivo antes de decidir)

| Jogo | Plataforma | Notas / queixas |
|---|---|---|
| Project Zomboid | PC (Steam) | Referência do género; sem mobile nem consola; apps mobile com o nome são falsas. |
| Zed Zone | PC | Comparado como "mais acessível"; queixas: spawns injustos, dificuldade desequilibrada, UI de crafting desajeitada. |
| Jogo mobile da Kefir | Android/iOS | Reviews TapTap 2025: "podia ter sido o Project Zomboid do mobile", "parece um side project barato". |
| Undawn | Mobile | Preview dura: "jogo mobile insosso, feito para comer tempo". |
| Dead Land: Survival, Idle Zombie Wave | CrazyGames | Nas listas de zombie mais jogados do portal; são arcade/idle, não survival a sério. |

## 4. Lacunas a explorar
1. **Survival a sério no telemóvel, sem instalar.** Queixa nº 1 dos fãs do género. Last CloneZ já tem HUD de paisagem
   para telemóvel e agora instala-se no ecrã inicial (manifest adicionado hoje).
2. **Dificuldade justa.** A queixa contra o Zed Zone é "spawns injustos". Hoje corrigi exatamente um defeito desses: a
   porta interior aberta do abrigo puxava a rua toda e 15 de 20 jogos novos morriam em 2 minutos, parados.
3. **Crafting claro.** O Last CloneZ tem receitas em lista e a checklist do rádio; usar isso como argumento.

## 5. Afinar (a mudança que mais sobe a nota)
**Cartão de fim de jogo partilhável.** Ao morrer (ou no dia 30) gerar uma imagem 1200×630: "Sobrevivi N dias em Cold
Vale · X infetados · morto por …" + o link. Cada morte vira um post. Sobe a Viralidade de 3 para 4. O resumo pós-morte
já tem os dados; falta desenhar o cartão e um botão "Share" (Web Share API no telemóvel). Próxima tarefa sugerida.

## 6. Plano de lançamento (zero orçamento)

### Termos verificados
| Canal | O que diz (2026-12-02) | Cuidado |
|---|---|---|
| CrazyGames | Licença **não exclusiva** por defeito; anúncios só via SDK deles; receita só depois do Full Launch com QA. Split não publicado (60/70 aparece só nas regras de uma jam). Limite citado por terceiros: ≤50 MB inicial. | Confirmar no developer portal. O `single.html` (4.9 MB) cabe. |
| Poki | 50/50 no tráfego Poki, mas pede **exclusividade web** (7 anos por defeito na página de deals; terceiros dizem 5). Programa em beta fechado. | Não assinar exclusividade no primeiro jogo. |
| itch.io | Upload HTML5 grátis, sem exclusividade. | Página "oficial" + devlog. Já planeado no brief. |
| Cloudflare Workers | Já em produção. | O link de partilha agora mostra o cartão. |

### Sequência
1. **Esta semana:** itch.io (zip do `dist/`) + link de produção com cartão de partilha. GIF da horda do cinema e do agarrão.
2. **Semana 2:** CrazyGames (não exclusivo). SDK só em `game.js` (regra 3: o `sim.js` não toca no DOM). Intersticial só na
   morte e ao mudar de região, nunca no dia 1. Rewarded opcional: "rever a última pista" ou "+1 slot de mochila por um dia".
3. **Paralelo:** Google Play via TWA (o manifest é o primeiro passo). Abrir a conta já: contas pessoais novas precisam de
   um teste fechado (o brief anota 12 testers durante 14 dias; confirmar na consola).

### Orgânico (3 ganchos para Shorts/Reels/TikTok, 1 vídeo por dia)
- **"A porta que ficou aberta"** · 1.º segundo: porta aberta e silhuetas a chegar; texto: "Never leave a door open."
- **"50 na casa de banho do cinema"** · a horda a sair dos WC (cena do playtest `cinema-trap`, 60 fps).
- **"1.9 s para te soltares"** · o contador "Break free!", o empurrão e o "COUNTER".

### Copy pronta (inglês, como o jogo)
- **Título:** Last CloneZ · Zombie Survival in Your Browser
- **Curta:** Scavenge, barricade and outlast the dead. Grim isometric survival, free on phone or PC.
- **Longa:** Two developers asked an AI to clone a zombie game. It made a real virus. Search Cold Vale's abandoned houses,
  board up your shelter, keep the noise down and follow a radio rumour across 30 days and a dozen regions. Every door you
  leave open is an invitation. Every building might hide something useful, something terrible, or something deeply
  stupid.
- **Tags:** zombie, survival, isometric, pixel art, crafting, story, singleplayer, mobile, html5.

## 7. Kill switch (para `tracking-game-metrics`)
Usar as metas da demo do brief (≥ 60 % chegam ao cinema, ≥ 35 % saem com a estátua) e juntar D1 e sessão mediana.
Parar o investimento em portais se, após 2 semanas e ≥ 1 000 jogadores, D1 < 15 % ou sessão mediana < 4 min.
Confirmar os valores de referência nos benchmarks do portal antes de os fixar.

## 8. Pressupostos e incógnitas
- Sem perfil de criador: orçamento e horas assumidos.
- Splits do CrazyGames não publicados oficialmente.
- O jogo cita o Project Zomboid só como pesquisa (`game/research.js`); não usa nomes, arte nem personagens dele. Manter
  assim: nada de "Zomboid" em títulos ou tags de loja.
- Diversão, áudio e dificuldade real precisam do playtest humano (`.claude/skills/playtest/report-template.md`).

## Fontes
- [Project Zomboid: sem versão mobile](https://projectzomboid.com/blog/news/2024/01/project-zomboid-mobile/)
- [Zed Zone review summary](https://vaporlens.app/app/1211600/zed_zone) · [TapTap reviews Kefir](https://www.taptap.io/post/10241281) · [Undawn preview](https://videogames.si.com/guides/undawn-preview)
- [CrazyGames requirements](https://docs.crazygames.com/requirements/intro/) · [CrazyGames developer terms 2025](https://files.crazygames.com/documents/developer_terms_20250818.pdf) · [Cinevva CrazyGames guide](https://app.cinevva.com/guides/publish-game-crazygames)
- [Poki for developers](https://sdk.poki.com/) · [Poki deals](https://sdk.poki.com/deals) · [Playgama portal comparison](https://playgama.com/blog/business-faqs/poki-vs-crazygames-vs-gamedistribution-revenue-share/)
- [CrazyGames zombie list](https://www.crazygames.com/hu/game/bio-zone?crawl=true) · [Poki zombie games](https://poki.com/en/zombie)
