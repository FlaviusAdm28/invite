# QA — v4

**Datas:** 28 e 29 de novembro de 2026. O estado final está em "Testes"; os bugs B4 a B8 são o histórico por ordem, e algumas das suas correções foram substituídas (indicado em cada caso e no B9).

## Testes (29 nov, noite)

Três mudanças entraram depois das primeiras linhas: a linha do "Desliza" (`443d854`), o descanso (`6e78969`) e as semanas (`389113f`). A última coluna diz o que cada teste já viu.

| Ambiente | Resultado | Código |
|---|---|---|
| iPhone, simulador: percurso violento completo, dedos sintetizados | 0 inversões de scroll sem dedo em 1085 fotogramas; documento e `innerHeight` fixos | `113552d` |
| iPhone, simulador: vídeo da passagem para o fim | 0 saltos (antes, 27 a 39px) | até `6e78969` |
| iPhone, simulador: vídeo da fotografia, ida e volta | 0 faixas pretas (antes, 12 fotogramas) | `113552d` |
| iPhone, simulador: onde pára um gesto normal (4 pontos de partida) | sempre no "Guardem esta data" | `6e78969` |
| iPhone, simulador: manter o dedo no fim | aparece e volta; um arrasto não conta; "Rever" responde | `389113f`, antes do retoque do tamanho e da troca |
| iPhone, simulador: "Reduzir movimento", rotação, relógio | certo | antes do `sticky` |
| Xiaomi, toques reais | 21/21; 63 e 77 fps, 0 fotogramas lentos | `113552d` |
| Chrome sem janela | 34 verificações: 32 passam; D1 e D2 verificavam a regra antiga da linha e foram atualizadas, sem voltar a correr | `389113f` |
| Chrome, 11 tamanhos | 0 problemas | `389113f` |
| Chrome, semanas com o rato, 4 tamanhos | certo | `389113f` |

**Por testar:** iPhone real, Safari do Mac, Chrome em janela visível, Xiaomi com o código final.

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

- **B9 (iPhone real, 29 nov, corrigido):** forçar o scroll ao voltar ao topo tremia o ecrã.
  - **Causa (na gravação):** a correção do B8 chamava `scrollTo` a cada fotograma contra a inércia, até 190 vezes em 3,6s. No simulador os flicks eram mais fracos e não se via.
  - **Correção:** o painel do iPhone (`arquitetura.md`). Saíram as correções do B6, B7 e B8 que só compensavam o documento a deslizar: `--under`, o chão escuro do fim, o travão no topo.
- **B10 (corrigido):** a passagem nova tapava 80px do fundo da capa no iPhone.
- **B11 (corrigido):** vários flicks até ao topo contavam como "puxar para rever" e tocavam o vídeo com som. Agora 1,2s parado e sem dedos.
- **B12 (corrigido):** aberto a frio por um link, o Safari dava `svh`/`lvh` de 874 e os controlos ficavam atrás da pílula. Tudo passa por `dvh` no iPhone.
- **B13 (corrigido):** o toque no relógio deixava a página descaída 80px; rodar o telemóvel perdia o sítio; deitado, a fotografia do fim era cortada.

- **B14 (iPhone real, 29 nov, corrigido):** faixa preta na fotografia do "Guardem esta data" ao andar para trás e para a frente. O recorte e o movimento corriam em motores diferentes do Safari, um fotograma desencontrados, e via-se o fundo escuro. Agora a fotografia recorta-se a si própria e o escuro anda colado a ela.
- **B15 (iPhone real, 29 nov, corrigido):** tremor na passagem para a última fotografia, com scroll forte. As cenas presas por transformação chegavam um fotograma atrasadas. Agora são `sticky`.

## Decisões

- **D1:** sem efeito: o vidro saiu.
- **D2:** o "Desliza" fica escondido durante qualquer vídeo.
- **D3:** ver o vídeo outra vez repõe as entradas.
- **D7:** no fim, manter o dedo mostra quantas semanas faltam.
- **D6:** a linha do "Desliza" mexe sempre (antes parava ao fim de três vezes).
- **D5:** scroll em vez de cenas (29/11). **Substituída a 30/11:** cenas até ao "Guardem esta data", scroll para o fim. **A 1/12:** tudo em cenas.
- **D4:** passagem 2A (a memória ganha imagem) e fim 3D (no céu, fotografia 335, sem o crédito; a nota fica por agora).

## Ferramentas

- `scripts/gravador.js` (no projeto): grava um telemóvel real.
- `~/.local/share/savedate-lab` (no Mac do Flávio, fora do git): dedos no simulador, filmagens, baterias do Chrome e do Xiaomi, tamanhos. Ver `LEIAME.md`.
