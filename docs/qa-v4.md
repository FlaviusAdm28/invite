# QA — v4 (quatro ecrãs)

**Datas:** 28 e 29 de novembro de 2026 · **Branch:** `v4` (sobre `v3` / `3bee525`)

## Implementado

- Quatro ecrãs, cada um exatamente um ecrã (100lvh, com o texto dentro de 100svh): capa · memórias · save the date · fim.
- Memórias em ecrã inteiro.
- **Save the date** num só ecrã. A composição:
  - o texto em cima;
  - a fotografia 156 encostada à margem direita (56vw; 52vw abaixo de 360px), que abre a partir da margem quando entra;
  - os nomes em coluna à esquerda, com a data em duas linhas.
- **Fim, quando a página levanta:** o save the date sobe e a fotografia 114 fica segura por baixo, com uma animação de scroll em CSS, em fluxo e não `sticky` (lab4 E do studio). No iPhone a fotografia sobe 80px, para aparecer por trás da ilha.
- **O vidro do fim:** é a receita do `bar.css` do studio. Tem R & F, a data, a nota "em breve", o crédito e "↺ Rever o vídeo". Fica no fundo da página e sobe com o último scroll.
- **Sem animações de scroll, ou com "Reduzir movimento":** o fim fica em fluxo normal, num ecrã.
- **"Desliza":** leva às memórias. A linha anima três vezes depois do primeiro vídeo e depois fica parada e desenhada. Escondido durante qualquer vídeo, também no "Rever" (D2).
- **"Rever o vídeo":** volta ao topo e toca o vídeo inteiro com som, dentro do próprio toque.
- **Android:** a cor da barra do Chrome acompanha o ecrã (escura, ou linho no save the date).

## Testes corridos (29 nov, código final)

| Ambiente | Como | Resultado |
|---|---|---|
| iPhone 17 Pro, simulador iOS 27.3 (Safari) | **Toques reais** (Device Hub + `simtouch`), consola remota, capturas | **20/20.** Um toque toca o vídeo **com som**; deslizar não. "Rever o vídeo" e puxar no topo tocam o vídeo inteiro com som, e a página fica no lugar (B8). Depois do "Rever" as entradas voltam a tocar (D3); no fim a fotografia não se mexe (B7) |
| iPhone, simulador | Gravador de frames na página (scroll, `innerHeight`, posições) + vídeo do ecrã, gestos reais | B8: o topo nunca desce abaixo de 62 (sem preto); no fim, com a barra a mudar, vidro e fotografia imóveis |
| iPhone, simulador | Scroll por código, medição das faixas debaixo da pílula, pixel a pixel | B6 corrigido em todas as posições, também com "Reduzir movimento" |
| Safari 27.2 no Mac | Janela visível, roda/trackpad/cliques reais | **15/15** |
| Chrome no Mac | Janela visível, roda/trackpad/cliques reais | **34/34** |
| Chrome no Mac | Sem janela, input CDP | **34/34** |
| Tamanhos (11, de 320×640 a 1920×1080, incluindo telemóvel deitado) | Chrome, emulação | 0 problemas |
| Xiaomi (Chrome Android) | Toques reais via CDP, capturas do ecrã real, fps | **20/20.** Passagem com o vidro: ~72 fps, 0 fotogramas lentos. O fim fica igual ao de 28 nov (o degradê é só no iPhone); no "Rever" só "Saltar" e o som (D2) |

A bateria antiga do simulador (scroll por código) continua 11/13: as 2 falhas são do teste (um `.click()` por código não é um gesto, e o convite recusa, bem, um vídeo sem som). Os toques reais cobrem esse caminho.

## Bugs

- **B4 (corrigido a 28):** durante a primeira visita, um Tab levava o foco ao "Rever o vídeo" no fim da página, passando por cima do bloqueio. **Correção:** `main` fica `inert` enquanto o bloqueio está ativo.
- **B5 (corrigido a 28, reaberto e corrigido a 29):** um regresso rápido ao topo com a roda ou o trackpad podia repetir o vídeo com som.
  - A 28 a regra passou a "puxar com a roda só conta depois de 1s sem scroll". Com input sintético passava.
  - A 29, com **trackpad real** no Chrome visível, falhou. A página recebe flicks a ~1,06s uns dos outros: o primeiro já chega ao topo, e o seguinte passava a regra de 1s.
  - **Correção:** 2s sem scroll (`WHEEL_DWELL = 2000` em `main.js`). Testado com flicks a ~1,76s (como a página os vê): sem vídeo. Um puxar deliberado (2,4s parado, depois 10 cliques de roda) toca o vídeo.
  - Com a roda do rato, puxar pede ~9 cliques no topo (340px a 40px por clique).
  - O toque ficou igual.
- **B6 (corrigido a 29, só iPhone):** a pílula do Safari 27 deixa ver 58px de página abaixo de 100lvh (ecrã 874 = barra de estado 62 + lvh 754 + 58).
  - **Memórias e save the date:** cada secção desce mais `--bleed` (100px), como a capa. Por baixo da pílula fica agora a própria secção (carvão / linho), não a seguinte.
  - **Subida:** o palco do fim desce `max(lvh − svh, --under)`, com `--under` = 64px no iPhone. A fotografia chega à borda de baixo durante toda a subida. Não usei `--bleed` aqui: a fotografia preenche o palco pela altura, e um palco 100px mais alto aumentava o casal 11% e baixava-o para debaixo do vidro.
  - **Fim (medido):** abaixo do último pixel da página, o Safari só mostra o fundo da página. Nenhuma página consegue desenhar ali, por isso essa faixa não se pode encher. **Solução:** no iPhone, a fotografia escurece até ao carvão no fundo da página (`.finale::after`, sobe com o vidro). A faixa debaixo da pílula passa a ser o chão da página, não um corte.
  - Com `overflow: clip` no fim, a última fiada fracionária da fotografia já não aparece como uma linha cinzenta.
  - **Com "Reduzir movimento":** no fim espreitavam ~22px do linho por trás do relógio. O fim em fluxo sobe `--run` por baixo do save the date e fica `--under` mais alto. Medido no simulador com "Reduzir movimento" ligado.

- **B7 (iPhone real, 29 nov, corrigido):** no fim, num vaivém, a fotografia subia junto com o vidro.
  - **Causa (medida no simulador):** a fotografia ficava parada durante 140lvh, mas com as barras do browser a página ainda continua lvh − svh (40px no iPhone). Nesses últimos 40px a fotografia passava de −80 para −120, com o vidro.
  - **Correção:** a paragem vai até ao fim real da página (+ lvh − svh). Onde a página acaba antes, a paragem simplesmente nunca chega ao fim.
  - **Verificado:**
    - a fotografia fica em −80 até ao último pixel (por código, de 0 a 300px do fim);
    - num vaivém com toques reais (6 arrastos);
    - a meio de um puxão para lá do fim, a imagem fica igual: não há elástico (`overscroll-behavior: none`).
  - No computador lvh = svh: nada muda.

- **B8 (iPhone real, 29 nov, corrigido):** dois efeitos da página ao forçar o scroll.
  - **Topo preto:** depois do vídeo, puxar para baixo no topo arrastava a página para o corredor de 80px (`--run`). Acima dele o Safari não tem nada para mostrar por trás do relógio a não ser preto. Um flick rápido até ao topo também lá chegava.
    - **Correção (`main.js`):** só no iPhone e só com a página no topo, um dedo que puxa para baixo não arrasta a página. O puxar para rever lê o dedo, não a página, e continua a funcionar.
    - O momento de um flick que passe do corredor volta logo a ele.
    - **Medido com toques reais:** puxar curto e longo, y fica em 80. Flick até ao topo: mínimo 67, ou seja, nunca abaixo dos 62 da barra de estado, por isso não aparece preto.
  - **Saltos no fim (medido frame a frame):** a barra do Safari encolhe ao descer e cresce ao forçar no fim. `innerHeight` passa de 754 a 714 e o fim da página muda 40px (lvh − svh). Quando a barra encolhia com a página nessa zona, o Safari puxava o scroll para trás, e o vidro e o degradê saltavam.
    - **Correção (CSS, só iPhone ao alto):** o vidro e o degradê esperam 40px mais acima e ficam parados nesses últimos 40px, como a fotografia. O degradê ganhou uma cauda sólida para encontrar o fim da página nos dois estados.
    - **Medido:** em 785 frames na zona final, com a barra a passar por 754, 730, 717 e 714, o vidro ficou sempre em 463 e a fotografia em −80. Capturas com a barra grande e pequena: imagem igual, só muda a pílula.

## Decisões

- **D1 (aceite):** no computador, em janelas baixas (1366×633) e no telemóvel deitado, o vidro tapa o casal até ao peito. Fica assim: os convidados abrem sobretudo no telemóvel ao alto.
- **D2 (feito):** o "Desliza" fica escondido durante qualquer vídeo, também no "Rever".
- **D3 (feito, 29 nov):** depois do "Rever", ao descer outra vez, as entradas já tinham tocado e via-se tudo pousado. Agora, ver o vídeo outra vez ("Rever", ou puxar no topo) recomeça a visita: as memórias e o save the date voltam a entrar como da primeira vez.
  - Um simples sobe-e-desce, sem rever, continua a não repetir as entradas.
  - Um bloco que esteja à vista no momento do "Rever" não desaparece.
  - Verificado com toques reais no simulador.

## Por fazer

- **No iPhone real:** confirmar o B6 (as faixas debaixo da pílula, o chão escuro no fim), o B7 (vaivém no fim), o B8 (puxar no topo, forçar no fim com a barra a mudar), o D3, o som com um toque, a ilha e a pílula.
- **Xiaomi:** repetir a bateria depois do B7 e do D3 (a 29 nov o telemóvel bloqueou a meio). No Android a paragem do fim também ficou mais longa (lvh − svh = a barra de endereço). O B8 não muda nada no Android (só iPhone).

## Ferramentas de teste (fora do projeto)

Na pasta da sessão de 29 nov (`scratchpad/`):
- `e2e/diag-server.js` — servidor com consola remota invisível, só em `127.0.0.1:5181`;
- `e2e/chrome.js` — Chrome numa janela visível com input real;
- `e2e/chrome-headless.js` — Chrome sem janela;
- `e2e/safari.js` — Safari do Mac, janela nova, input real;
- `e2e/xiaomi.js` — Xiaomi (antes: `adb reverse tcp:5173 tcp:5173`, `adb forward tcp:9223 localabstract:chrome_devtools_remote` e um separador do convite aberto no Chrome do telemóvel);
- `e2e/ios.js` — simulador do iPhone, scroll por código;
- `b6/ios-touch.js` — simulador do iPhone com toques reais (precisa do Device Hub aberto e do `simtouch` a correr);
- `b6/b6.js`, `b6/rm-end.js` — medição das faixas do B6 (normal e com "Reduzir movimento");
- `cdp/fit.js` — os 11 tamanhos.

**Atenção:** a consola remota responde só à página mais recente. Antes de abrir uma página nova, manda a antiga para `about:blank`, como fazem agora o `b6/lib.js` e o `e2e/ios.js`. Senão, um separador esquecido responde no lugar da página nova.
