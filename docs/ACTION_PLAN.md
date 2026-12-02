# Last CloneZ: plano de ação (demo itch.io, vídeos, redes sociais, Android)

Fontes verificadas em 2026-12-02: [regras de teste para contas pessoais novas](https://support.google.com/googleplay/android-developer/answer/14151465) e [registo e verificação de identidade](https://support.google.com/googleplay/android-developer/answer/6112435). Confirma tudo na Play Console antes de pagar ou submeter: estas regras mudam.

## Fase 0: fechar o que está feito (esta semana)
- [ ] Juntar as alterações no GitHub (merge do branch `ccr-1ee5d392-t45fjq`; pedir PR quando quiseres).
- [ ] Publicar a demo no itch.io (zip do jogo + capa + screenshots) e copiar o link para gerar o zip com `DEMO_URL`.
- [ ] Criar contas com o mesmo nome em todo o lado: Toilet Break Studios (Instagram, Facebook, TikTok, YouTube, itch.io).

## Fase 1: melhorar a demo (semanas 1-2)
1. Jogar a demo inteira em 3 pessoas diferentes (ver `/playtest`) e anotar onde pararam e onde morreram.
2. Primeiros 60 s: objetivo claro no ecrã, abrigo do Cold Vale sem pontos mortos.
3. Ritmo dos 30 min: Cold Vale ~10 min, cinema ~10 min, gruta ~10 min; ajustar o limite se o tempo não chegar.
4. Telemóvel: testar toque, joystick e botões no Android real (Chrome).
5. Ler os reports que chegam a toiletbreakstudios@gmail.com e corrigir os 3 mais frequentes.

## Fase 2: vídeos de playthrough (semanas 1-3)
- **Gravar:** OBS no PC (1080p, 60 fps) ou gravação de ecrã do Android; jogar 3 sessões completas de 30 min.
- **Material em bruto:** 1 vídeo longo (demo completa, 30 min), 1 de 8-10 min (melhores momentos), 8-10 clipes verticais de 15-40 s.
- **Clipes verticais (9:16):** ídolo e horda; fuga pela janela; bateria da lanterna a acabar na gruta; abrigo (barricada, fogo, comida); momento engraçado (caixa de bilhetes, torneira de cerveja); "morri a 10 segundos do fim".
- **Edição:** CapCut (grátis). Primeiro segundo com ação, texto grande no ecrã, legendas sempre, som do jogo + uma música curta sem direitos.
- **YouTube:** o vídeo longo e o de 10 min na conta do estúdio; clipes como Shorts.
- **Checklist antes de postar:** link na bio, legenda com 3 hashtags, thumbnail legível.

## Fase 3: redes sociais (semanas 2-8)
Cadência: 4 a 5 vídeos por semana, o mesmo clip em TikTok, Reels e Shorts.
| Rede | O que fazer |
|---|---|
| TikTok | Clipes de 15-40 s, gancho no 1º segundo, responder a comentários com vídeo. Pico de alcance novo. |
| Instagram | Reels (os mesmos clips), Stories com bastidores e votações ("vais buscar o ídolo?"), destaques fixos: Jogar, Notícias, Bastidores. |
| Facebook | Página do estúdio, publicar os Reels, procurar grupos de jogos de sobrevivência/zombies (ler as regras de cada grupo antes de publicar). |
Conteúdo por semana: 2 clipes de jogo, 1 bastidores (como se faz o jogo em JavaScript puro), 1 "vocês disseram, nós corrigimos", 1 pergunta à comunidade.
Metas realistas para decidir seguir para a Play Store: 500+ jogadores da demo, 100+ seguidores a pedir versão Android, feedback positivo repetido, poucos bugs graves.

## Fase 4: Android / Google Play (semanas 4-12)
1. **Conta:** taxa única de 25 USD e verificação de identidade (cerca de 3 dias úteis). Conta pessoal nova: teste fechado com **12 testadores** durante **14 dias seguidos** antes de pedir produção. Contas de organização estão isentas, mas precisam de número D-U-N-S.
2. **Recrutar testadores já** (a partir do Instagram, Facebook e do Discord): pedir mais de 12, porque quem sai reinicia a contagem.
3. **Empacotar o jogo para Android:** como é web, usar TWA (Bubblewrap) ou Capacitor. Preciso de: ícone 512×512, imagem de destaque 1024×500, 4-8 screenshots, vídeo opcional.
4. **Obrigatório na loja:** política de privacidade (link público), formulário de segurança de dados, classificação de conteúdo (violência de zombies), alvo de API atual.
5. **Teste fechado → pedido de produção** (revisão da Google pode levar alguns dias).
6. **Lançamento:** anunciar nas 3 redes, no itch.io e pedir avaliações.
7. **Monetização (depois):** preço único ou anúncios recompensados; nada de anúncios nos primeiros minutos.

## Outras coisas a fazer (não esqueças)
- **Política de privacidade e termos** (a Play exige).
- **Discord ou lista de email** só se os fores usar.
- **Press kit** (já tens: logo, capa, screenshots). Acrescentar ficha técnica e um GIF.
- **Analítica leve** (quantos chegam aos 30 min): perguntar nos comentários ou adicionar contagem simples depois.
- **Backup do código** no GitHub e tags de versão para cada demo publicada.
- **Acessibilidade e idiomas:** versão em português do texto da loja; opções de flicker já existem.
- **Direitos:** confirmar licenças de música, sons e fontes usados no jogo e nos vídeos.
- **Orçamento:** gastar zero em anúncios até haver retenção validada.
