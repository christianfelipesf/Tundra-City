# 🏜️ Tundra City

Mini jogo de gerenciamento de cidade em 3D (Babylon.js, sem build). Mantém o visual do protótipo anterior: deserto, névoa quente, dunas, cactos e poeira ao vento.

## Rodar

```bash
python3 servidor.py
```

Abra http://localhost:8000/index.html (módulos ES não funcionam via `file://`).

## Como jogar

- **Estradas**: de terra (barata, limita prédios ao nível 1, levanta poeira) ou asfalto (caro, libera níveis 2 e 3).
  No começo toda estrada custa **3×**; o preço cai até 1× conforme a população cresce.
- **Zonas** residencial/comercial: os prédios nascem sozinhos ao lado de uma estrada **com energia disponível**.
- **Energia**: usinas (carvão, eólica, solar) precisam ficar ao lado de uma estrada; a energia viaja pela rede de ruas.
  Se a demanda passa da produção, falta energia (serviços e lojas têm prioridade sobre casas). Carvão polui num raio de 6 casas.
- **Moradores exigentes**: pedem energia, ar limpo, comércio, empregos, parque, asfalto, clínica, escola e polícia.
  As exigências aumentam com o tamanho da cidade; pedidos aparecem em balões sobre as casas e no painel à esquerda.
  Moradores infelizes vão embora; impostos altos também derrubam a felicidade.
- **Progressão**: novas construções liberam com a população (parque 60, eólica 120, clínica 200, escola 300, solar 450, delegacia 500…).

## Controles

| Ação | Controle |
|---|---|
| Construir / pintar | clique ou arraste esquerdo |
| Demolir | ferramenta 🧨 ou clique direito rápido |
| Girar câmera | `Q` / `E`, arrastar com botão direito, ou botões ⟲ ⟳ |
| Inclinar / zoom | `R` / `F` · roda do mouse |
| Mover câmera | `W A S D` / setas (`Shift` acelera) · arrastar botão do meio |
| Ferramentas | `1`–`9`, `0`, `-`, `=` · `X` demolir · `Esc` solta |
| Pausar | `Espaço` |

## Estrutura

`config.js` dados e balanceamento · `city.js` simulação (energia, necessidades, crescimento, economia) ·
`world.js` grade/estradas/zonas · `buildings.js` modelos 3D · `scenery.js` deserto · `camera.js` câmera orbital ·
`input.js` mouse · `ui.js` interface · `icons.js` balões · `cars.js` trânsito.
