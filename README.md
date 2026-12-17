# 🏜️ Tundra City

https://tundra-city.vercel.app/

Mini jogo de gerenciamento de cidade em 3D (Babylon.js, sem build). Mantém o visual do protótipo anterior: deserto, névoa quente, dunas, cactos e poeira ao vento.

## Rodar

```bash
python3 servidor.py
```

Abra http://localhost:8000/index.html (módulos ES não funcionam via `file://`).

## Como jogar

- **Estradas**: de terra (barata, limita prédios ao nível 1, levanta poeira) ou asfalto (caro, libera níveis 2 e 3).
  No começo toda estrada custa **3×**; o preço cai até 1× conforme a população cresce.
- **Energia (como no Cities: Skylines)**: a usina só gera. Quem leva a energia é a **fiação** 🔌 (postes e fios): prédio com poste colado nele recebe energia; os postes se ligam a até 2 casas de distância, em linha reta (máx. 4 fios por poste). Trocar de aba do menu solta a ferramenta e esconde as sobreposições (rede, água, esgoto).
  Se o consumo passa da produção, dá apagão (serviços têm prioridade, depois lojas/fábricas, depois casas). Carvão solta fumaça num raio de 7 casas; eólica e solar são limpas.
- **Água**: o **poço artesiano** ⛲ produz água, mas a bomba precisa de energia. Os **canos** 🚰 (subterrâneos, aparecem com a ferramenta/botão 🚰) levam a água: prédio com cano colado recebe.
  Sem água ou sem fiação o prédio não funciona (casas não enchem, lojas e fábricas não dão emprego nem imposto).
- **Zonas** residencial, comercial e **industrial**: os prédios nascem sozinhos com estrada ao lado, fiação e canos por perto.
- **Indústria**: muitos empregos e dinheiro, mas **barulho e cheiro** num raio de 6 casas. Casas ao lado reclamam e lojas perdem clientes. Mantenha longe!
- **Dia e noite**: ciclo contínuo (160 s por dia a 1x). À noite o céu escurece e as janelas dos prédios que funcionam acendem.
- **Moradores exigentes**: pedem energia, água, ar limpo, silêncio, comércio, empregos, parque, asfalto, clínica, escola e polícia.
  As exigências aumentam com o tamanho da cidade; pedidos aparecem em balões sobre as casas e no painel à esquerda.
  Moradores infelizes vão embora; impostos altos também derrubam a felicidade.
- **Progressão**: novas construções liberam com a população (loja 15, industrial 20, asfalto 40, parque 60, eólica 120, clínica 200, escola 300, solar 450, delegacia 500).

## Controles

| Ação | Controle |
|---|---|
| Construir / pintar | clique ou arraste esquerdo |
| Demolir | 🧨 tudo (uma camada por clique: prédio → poste → cano → zona → estrada), ✂️ só fiação, 🪠 só canos. Clique direito rápido demole; com 🔌/🚰 selecionado demole só essa camada |
| Inspecionar | sem ferramenta, clique num prédio ou zona: mostra por que ela não cresce (✅/❌) |
| Mapas de cobertura | `G` energia ⚡ · `H` água 💧 (amarelo/azul = chega, cinza = rede sem fonte, vermelho = prédio sem serviço). Abrem sozinhos ao escolher fiação/canos/usinas/poço |
| Girar câmera | `Q` / `E`, arrastar com botão direito, ou botões ⟲ ⟳ |
| Inclinar / zoom | `R` / `F` · roda do mouse |
| Mover câmera | `W A S D` / setas (`Shift` acelera) · arrastar botão do meio |
| Ferramentas | `1`–`9`, `0`, `-`, `=` · `X` demolir · `Esc` solta |
| Pausar | `Espaço` |

## Estrutura

`config.js` dados e balanceamento · `city.js` simulação (redes de energia e água, necessidades, crescimento, economia, relógio) ·
`world.js` grade/estradas/zonas/postes/canos · `buildings.js` modelos 3D · `scenery.js` deserto · `camera.js` câmera orbital ·
`input.js` mouse · `ui.js` interface · `icons.js` balões · `cars.js` trânsito.

## Novidades (dificuldade, serviços, lixo e cenários)

- **Cenário costeiro**: praia com guarda-sóis, palmeiras, píer, navios cargueiros, balsa, veleiros, farol com facho à noite, boias e gaivotas. (Tundra, montanha e neve estão arquivadas em `archive/cenarios_arquivados.js`.)
- **Sem níveis**: tudo está liberado desde o início; o limite é o dinheiro (as áreas ficam mais caras a cada compra). Os **Marcos** ("construa X", "chegue a N habitantes") são opcionais e pagam um prêmio em dinheiro. Há ☢️ usina nuclear e 🗼 estação de tratamento para cidades enormes.
- **Infraestrutura realista**: energia a diesel → carvão → gás → eólica/solar (solar só de dia) → hidrelétrica (junto à água) → nuclear; água de poço → captação do mar/lago → estação de tratamento → dessalinizadora; **rede de esgoto** + estação de tratamento de esgoto (a partir de 60 habitantes os moradores cobram). Tudo liberado, mas as grandes obras custam e gastam uma fortuna: comprar cedo demais quebra a cidade.
- **Impostos e manutenção contínuos**: asfalto ($45, manutenção $3,5/mês) e avenida ($150, $10/mês) pesam no bolso; toda obra de $400+ paga ainda um **imposto de conservação progressivo**: quanto mais cara a obra for para o tamanho da cidade, maior a taxa (de 0,3% até ~12% do preço por mês). Uma usina nuclear ou a gás no começo do jogo leva à falência; numa cidade grande o mesmo imposto pesa pouco. Os gastos são descontados continuamente (passo a passo), com detalhamento ao passar o mouse sobre o dinheiro.
- **🏛️ Prefeitura e pré-requisitos**: a Prefeitura (só uma, $1.200) é o governo: sem ela não se compra área, avenida, serviços nem usinas. Ela evolui (Prefeitura → Secretarias → Centro administrativo) e libera obras maiores: gás/hidrelétrica/estação de água/estádio exigem Secretarias; nuclear, dessalinizadora e aeroporto exigem o Centro administrativo (e polícia/bombeiros/clínica). O botão mostra 🔒 e o que falta.
- **🏦 Banco**: empréstimos (botão 🏦). Limite de crédito sobe com a população e a Prefeitura; juros de 1% a 2,5% ao mês (sobem com o endividamento), descontados continuamente. Os prêmios dos marcos são pequenos.
- **Serviços evoluem**: posto de bombeiros → quartel → central, delegacia → distrito → batalhão, posto de saúde → clínica → hospital, escola → colégio → universidade, rádio, ETE (em 2.500 e 15.000 habitantes, pagando parte do preço; alcance, empregos e manutenção crescem).
- **Crimes e memória**: ladrões a pé chegam pelas ruas e assaltam casas, lojas, moradores na rua e o 🏦 Banco (alvo preferido, mas seu seguro corta as perdas pela metade e rende juros). A viatura da polícia pode prendê-los em flagrante se chegar a tempo; incêndios ganham causa e os moradores da vizinhança lembram (😨 medo, menos felicidade e pedem polícia/bombeiros) por alguns meses.
- **Estádio** (1.500 hab.) e **✈️ Aeroporto** (20.000 hab., o objetivo final: funcionando, você zera o jogo).
- **Estações do ano** (3 meses cada): primavera, verão, outono e inverno mudam as cores, o clima e o consumo — inverno pesa na energia e a beira do mar congela; verão gasta mais água.
- **Luz nos postes**: postes e avenidas acendem à noite (com brilho barato: instâncias com mistura aditiva, sem pós-processamento) quando a rede tem usina.
- **Efeitos sonoros** sintetizados (construir, demolir, erro, nível, incêndio/sirene, ondas, pássaros, grilos, vento). Botão 🔊 liga/desliga.
- **Mais difícil**: zonas crescem mais devagar, moradores mais exigentes, custos maiores e falência se o caixa passar de −$2500.
- **Serviços funcionais**: bombeiros apagam incêndios, polícia resolve crimes, rádio reduz riscos e agrada moradores, parques.
- **Lixo**: caminhões coletam e levam ao aterro; o incinerador queima (precisa de energia).
- **Menu em seções** (Tab alterna; números escolhem o item da seção aberta).

## Progressão, áreas, ruas e saves

- **Áreas**: o mundo tem 9 áreas enormes (3×3, cada uma do tamanho do mapa inicial, 36×36). Você começa só com uma e compra as vizinhas na aba 🗺️ *Áreas*; o preço sobe a cada compra e o limite aumenta com o nível. Áreas não compradas ficam só como paisagem.
- **Metas e níveis** (8 níveis, de Acampamento a Megalópole): cumpra as metas do painel para ganhar prêmio e liberar construções, terrenos e ruas.
- **Zonas, lojas e casas só nascem ao lado de ruas.**
- **Ruas em 3 níveis** (terra, asfalto, avenida). O trânsito congestiona conforme a cidade cresce (mapa 🚦, tecla `T`); melhorar a rua muda o visual.
- **Evolução dos prédios** até arranha-céus (nível 5), conforme o *valor do terreno* (serviços, ruas boas, poluição e trânsito). Só em cidades enormes (800+ hab.) prédios altos valorizam a vizinhança.
- **Salvar/carregar**: o botão 💾 abre o menu de saves (salvar no navegador, baixar/carregar `.json`, apagar o save, recomeçar). Há também autosave no navegador (botão *Continuar* na tela inicial). Cada save tem um número de versão e é adaptado ao carregar (`migrate` em `save.js`), então atualizações do jogo não quebram o progresso.

## Celular e tablet

Interface responsiva e controles de toque: 1 dedo constrói/arrasta (ou move o mapa sem ferramenta; toque num lote para inspecionar), 2 dedos fazem zoom (pinça), giram a câmera e movem o mapa. 🧰 abre câmera/mapas/salvar e 📋 abre metas, demanda e pedidos.

## Ajustes de jogabilidade

- **Lixo**: aterro e incinerador recolhem o lixo de tudo que estiver no raio e ligado a ele por estrada (sem depender de rota exata). Os caminhões viram só enfeite.
- **Demanda**: considera os moradores que ainda vão chegar nas casas, e cada tipo de zona (residencial, comercial, industrial) tenta crescer a cada passo, então o comercial e o industrial não ficam para trás.
- **Toque**: ver a seção *Celular e tablet*; agora há botões flutuantes (zoom, girar, ✋ navegar, demolir, soltar) e prédios usam um fantasma acima do dedo, confirmado ao soltar.

- **Prédios grandes**: estádio (4×3), aeroporto (6×4), usinas (carvão/gás/solar 2×2, hidrelétrica 3×2, nuclear 3×3), estações de água/esgoto, Prefeitura, escola, aterro e incineradora ocupam várias casas; o preview mostra a área inteira.
- **Ruas com dobra automática**: ao arrastar com rua, fiação ou cano o jogo traça um trajeto com uma dobra (primeiro no eixo mais longo; Shift inverte) e mostra a prévia — só constrói ao soltar. Cantos de terra/asfalto são desenhados arredondados.
- **Rio e pontes**: um rio corta o mapa de leste a oeste, ao sul da área inicial. Ruas sobre a água viram ponte (preço 4×, manutenção 3×). Hidrelétrica, captação e dessalinizadora ficam junto à água.
- **Morros**: terrenos com 1 a 3 degraus de altura. Dá para construir ruas, zonas, fiação e prédios pequenos em cima (valorizam o terreno); prédios grandes exigem terreno plano. A ferramenta ⛏️ Aplainar (aba Demolir) remove um degrau por $220 × altura atual, só em tile vazio.
- **Torres de transmissão** 🗼 (aba Energia, $220): ligam-se à torre mais próxima em linha reta ou diagonal até 10 casas e a postes encostados nelas. São a forma de atravessar o rio e cruzar a cidade; ao arrastar, põem uma torre a cada 6 casas. Canos e esgoto atravessam o rio apenas por cima de pontes.

## Tabela de preços (equilíbrio da economia)
Os preços sobem em degraus: cada melhoria custa várias vezes a anterior e, quanto mais cara a obra para o tamanho da cidade, mais imposto de conservação ela paga (capacidade = $4.000 + $150 por habitante; taxa de 0,3% a ~12% do preço por mês).

| Item | Preço | Manutenção/mês |
|---|---|---|
| Rua de terra / asfalto / avenida (por casa) | $20 / $350 / $4.000 | $1 / $9 / $45 |
| Fiação / torre / cano / esgoto | $35 / $600 / $25 / $30 | $0,8 / $8 / $0,5 / $0,6 |
| Diesel · eólica · carvão · solar | $600 (16 MW) · $3.500 (14) · $9.000 (40) · $14.000 (24) | $45 · $14 · $110 · $20 |
| Gás · hidrelétrica · nuclear | $38.000 (110 MW) · $110.000 (180) · $420.000 (480) | $520 · $300 · $1.700 |
| Poço · captação · ETA · dessalinizadora · ETE | $900 · $5.500 · $24.000 · $70.000 · $7.000 | $16 · $110 · $400 · $900 · $150 |
| Prefeitura · bombeiros · delegacia · posto de saúde · escola | $3.000 · $1.600 · $1.800 · $1.500 · $2.000 | $90 · $55 · $55 · $55 · $60 |
| Estádio · aeroporto | $120.000 · $1.500.000 | $1.100 · $6.000 |

Exemplo: no começo (população 0) a eólica custa ~$116/mês entre manutenção e imposto, mais que o dobro do diesel (~$50); a usina a gás passa de $5.000/mês e a nuclear de $50.000/mês — falência na certa. Com 1.000 habitantes o gás cai para ~$900/mês e com 5.000 a nuclear para ~$10.000/mês. O limite de crédito do banco subiu para $4.000 + $40/hab. (+ $5.000 por nível de Prefeitura).

## Gerenciamento e objetivo final
- **📜 Leis municipais** (exigem a Prefeitura): coleta seletiva (−40% de lixo), economia de energia (−10% de consumo), incentivo à indústria (+30% nas fábricas, −2 de felicidade) e turismo (+15% nas lojas). Cada lei tem custo mensal.
- **🎲 Eventos aleatórios**: boom econômico, temporada de turistas (verão), greve, verba federal, tempestade e multa ambiental.
- **📊 Estatísticas**: gráficos de população e caixa por mês (entram no save).
- **Objetivo final**: ✈️ aeroporto funcionando (8.000 habitantes, $900 mil, 150 MW, muita água) zera o jogo.
- Tela inicial resumida; o mouse não "gruda" mais na câmera quando o botão é solto fora da janela.
- **Rolagem pelas bordas** (PC): encostar o mouse na borda da janela move a câmera, como no Cities: Skylines. A tecla G liga/desliga.
- **Splash**: logo da produtora (img/splash.webp) em fade por ~2,3 s ao abrir a página.

## Recursos do mapa e obras pequenas
- **Recursos naturais**: florestas 🌲, rochas nas encostas dos morros, jazidas de minério 💎 (só fora da área inicial — razão para comprar a 2ª área) e cardumes no mar.
- **Aba ⛏️ Recursos**: serraria (floresta), pedreira (rochas), mina (jazida), porto pesqueiro (cardumes; pesca cai pela metade no inverno), fazenda e estufa (rendem +40% perto de água e barateiam até 12% do custo de serviços por habitante). Rendem dinheiro por mês e dão empregos.
- **Obras pequenas** (aba Serviços): praça, feira livre (atende como comércio), quiosque de praia (só na praia; rende mais no verão) e mirante (só em morro de 2+ degraus).

## Ruas, desgaste, pedidos, festas e hora do dia
- **Ruas com opções** (aba Ruas): 🔄 rotatória (só em cruzamento, +35% de capacidade), 🚲 ciclovia (+10% de capacidade, casas vizinhas mais felizes), 🚸 faixa de pedestres (felicidade). 🚌 **Ponto de ônibus** (aba Serviços): −25% de viagens de carro num raio de 8.
- **Desgaste**: toda rua envelhece por mês. Terra gasta em 8 meses, asfalto em 24, avenida em 48. Rua gasta tem buracos, −30% de capacidade e deixa as casas vizinhas irritadas; 🧰 *Reparar rua* custa 25% do preço da rua e zera a idade (melhorar o tipo da rua também). A idade e as melhorias entram no save.
- **Pedidos nomeados**: a cada poucos meses um morador ("Dona Marta…") pede algo que falta na casa dele; atenda em até 3 meses e ganhe uma recompensa, senão ele desiste e fica infeliz.
- **Datas e festas**: Carnaval (mês 2: lojas +25%, mais trânsito e lixo), Festival de verão (mês 7, 300+ hab.), Feira de Natal (mês 12: renda +10%, energia +10%). O ícone da estação mostra a festa.
- **Hora do dia**: trânsito pesa 50% mais nos horários de pico (7–9h e 17–19h) e 60% menos de madrugada; lojas rendem mais à noite (18–22h) e menos de manhã cedo; crime é maior à noite.

## Clima e poluição visível
- **Clima** (sorteado todo mês, depende da estação): 🌧️ chuva (poços e captações +30% de água, partículas de chuva), 🏜️ seca no verão (poços −40%), 🌨️ nevasca no inverno (ruas −30% de capacidade, +15% de energia, neve forte), 🥵 onda de calor no verão (+15% energia, +10% água, moradores incomodados). O ícone ao lado da hora mostra o clima atual. Código em `weather.js` e `city.rollWeather`.
- **Poluição visível**: usinas a carvão/diesel, fábricas, lixões e incineradores escurecem o céu e engrossam a neblina (quanto mais fumaça, mais marrom-acinzentado). Ainda causam a queixa de fumaça nas casas próximas.
- **🌿 Filtro de chaminé** (aba Lixo, clique no prédio): 15% do preço do prédio, +$4/mês; reduz o raio de poluição em 60% e o escurecimento do céu. Entra no save.

## Acabamento visual
- Sombras suaves sob os prédios (manchas planas, baratas para celular), bruma marrom sobre as casas atingidas pela fumaça, pedestres minúsculos nas ruas (`people.js`, somem de madrugada) e rotatória/faixa de pedestres mais visíveis.

## Menu de pausa (Esc ou ☰)
Esc (ou o botão ☰ da barra) pausa o jogo e abre o menu: continuar, saves, como jogar, **gráficos** (qualidade alta/média/baixa, sombras, pedestres, carros, chuva e neve, rolagem pelas bordas), **som** (volume, ambiente, efeitos), **idioma** (português, English e Español: o jogo inteiro muda; ao trocar, o jogo é salvo e a página recarrega), versão (`VERSION` em `config.js`) e link do desenvolvedor. As opções ficam guardadas no navegador (`settings.js`). Esc fecha primeiro qualquer janela aberta; sem janela, abre o menu.

## Idiomas (pt-BR, English, Español)
O texto original do código é em português. Todo texto visível passa por `Tr('texto')` ou, com valores, por `` Tr`Faltam ${n} casas` `` (em `i18n.js`). A tradução é procurada em `lang/en.js` e `lang/es.js`, cujas chaves são o texto em português (modelos usam `{0}`, `{1}`… no lugar dos valores, e a tradução pode reordenar). Texto sem tradução aparece em português, então nada quebra. O HTML estático (`index.html`) é traduzido ao iniciar (`translateDOM`) pelo texto de cada trecho. Para um texto novo: escreva em português dentro de `Tr(...)` e acrescente a chave nos dois arquivos de `lang/`. O idioma fica em `tc_settings` (menu Esc) e também muda o formato dos números.

## Esgoto simples e correções
- 🌊 **Emissário de esgoto** (aba Água): joga o esgoto direto no mar/lago, sem Prefeitura e sem energia (40 de água usada), mas cheira mal num raio de 4. A estação de tratamento (precisa da Prefeitura) continua sendo a solução limpa.
- A rede de esgoto agora aparece (mais grossa, laranja) quando a ferramenta ou o mapa de esgoto está ativo; os canos de água só aparecem com a água.
- À noite, a água rasa e o gelo da beira do mar escurecem junto com o mar (antes brilhavam).
- O **Emissário** só pode ser colocado em **terra encostada na água**; com a ferramenta escolhida, os pontos válidos aparecem em verde (vale também para obras que dependem do terreno: serraria, pedreira, mina, porto, quiosque, mirante, hidrelétrica…).
- 🧰 **Reparar rua**: um clique numa rua gasta conserta todas as ruas gastas ligadas a ela (o custo mostrado é o total).
- O cano do emissário agora **aponta para a água**. Ele **polui a água**: o esgoto que ele despeja forma uma mancha marrom que a **correnteza arrasta** (no mar, para o sul; no rio, em direção ao mar) e vai sumindo aos poucos (`pollution.js`, `city.stepPollution`). Água muito poluída cheira mal nas casas próximas, derruba a renda do porto pesqueiro e do quiosque e a captação de água. Só o emissário polui; a estação de tratamento não.


### Aterro, avisos e dicas
- 🚛 **Esvaziar aterro** (aba Lixo): clique num aterro para zerar o lixo por ~$0,06 por unidade (lotado ≈ $240).
- Avisos na tela agora são menores, no máximo 2 ao mesmo tempo e somem em 4–6 s; no menu ☰ dá para mostrar todos, só os importantes ou nenhum.
- Painel **💡 Dicas** com sugestões contextuais; quando o caixa fica negativo ele fica vermelho, pulsa e mostra até 5 dicas de recuperação.

### Tela principal mais limpa
- Na tela ficam só **Demanda**, **Satisfação** e **Pedidos dos moradores**.
- Clique no 💰 do topo para abrir **🏛️ Gestão da cidade**: caixa, imposto, áreas, 🏦 Banco, 📜 Leis, 📊 Estatísticas, Objetivo, Dicas e Marcos.
- Caixa negativo: o 💰 pulsa em vermelho e as dicas de recuperação aparecem na tela.

### Encanamento único
- 🚰 **Encanamento** assenta água e esgoto de uma vez ($45); a ferramenta separada de esgoto saiu da paleta. Remover encanamento tira os dois. Ao usar a ferramenta (ou o mapa 💧) as duas redes aparecem, com a linha azul por cima da marrom.

### Avisos antecipados
- Painel 💡 Dicas fica amarelo (urgente) ou vermelho (caixa negativo) e mostra o motivo: quanto a cidade perde por mês e o maior gasto.
- Lixo: aviso quando há lixo acumulando e nenhum aterro, e quando o aterro chega a 60% e 85%. Moradores passam a reclamar de lixo bem mais cedo (a partir de 8 habitantes).
- Todo mês com saldo negativo aparece um aviso explicando o porquê.

### Prefeitura barata e evolutiva
- A Prefeitura custa $800 (manutenção $30/mês). Evolui sozinha: Secretarias a 400 hab. (modernização $1.920) e Centro administrativo a 2.500 hab. ($4.800), liberando mais crédito (+$8 mil por nível), obras maiores e mais arrecadação.

### Menu do prédio e dicas visuais
- Clique (ou botão direito) num prédio abre um menu sobre ele com as informações e ações; **a Prefeitura** mostra o nível (1–3), o crédito, e botões 🏦 Empréstimos, 📊 Estatísticas, 📜 Leis e 💰 Gestão. O aterro tem 🚛 Esvaziar. Demolir pede confirmação, então o botão direito não apaga mais prédios sem querer.
- Botões 🏦 📊 📜 🏛️ ficaram visíveis na barra do topo.
- 💡 Dicas ficou em formato de ícone + frase curta; o texto completo está em 💰 Gestão da cidade.

### Valorização visível e pedidos mais cedo
- Ao construir parque, serviços (clínica, escola, polícia, bombeiros, rádio, estádio) ou melhorar uma rua (asfalto/avenida), as casas e lojas ao redor mostram 😊 por alguns segundos e o terreno valoriza; obras poluentes mostram 🤢 nos imóveis atingidos.
- Os moradores pedem parque, comércio, asfalto, bombeiros etc. bem mais cedo (a partir de 15–70 habitantes); o peso do pedido cresce aos poucos para não derrubar a cidade de repente.
- O menu da Prefeitura tem um botão único 🏛️ Gestão (banco, estatísticas, leis).
- Na barra do topo, os botões 🏦 📊 📜 🏛️ viraram um só: **🏛️ Gestão** (o 💰 do caixa abre o mesmo menu).

### Dicas de obra e menu do prédio
- Passar o mouse numa obra da paleta mostra uma janelinha com custo, produção, empregos, alcance, consumo, poluição e manutenção.
- Passar o mouse num prédio mostra só o nome; os detalhes ficam no menu que abre ao clicar (casa: moradores, barra de felicidade, terreno e pedidos em etiquetas).

### Menu principal
- Ao abrir o jogo aparece um menu de verdade sobre uma cidade de demonstração (`demo.json`) com a câmera passeando em vários cortes (hora do dia e ângulo mudam a cada corte): ▶ Continuar (com miniatura e dados do save), 🆕 Novo jogo, 📂 Carregar jogo, ⚙️ Configurações e ❓ Como jogar.
- Continuar é o primeiro botão; Novo jogo pede confirmação se já existe save.
- A miniatura do save é desenhada na hora (canvas) a partir das ruas, zonas e prédios do próprio JSON, então o arquivo não cresce. Aparece no menu principal e no menu de saves.
- Chuva refeita: fios finos que seguem a direção real da queda no mundo (não mais pontos esticados na vertical da tela), volume deslocado para longe da lente; o fundo do menu principal não tem chuva nem neve.
- Fundo do menu mais fluido: sem simulação da cidade (só carros e pedestres), câmera guiada pelo relógio (sem soluços); começa na qualidade escolhida e só reduz a resolução (no máximo +0,5) se o fps ficar abaixo de ~22 por vários segundos; sem antialias em celular.
