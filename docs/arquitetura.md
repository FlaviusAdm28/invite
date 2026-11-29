# Como o convite funciona (29 nov 2026)

HTML, CSS e JavaScript sem dependências: `index.html`, `src/styles.css`, `src/main.js`, `media/web/`. Os comentários no código explicam cada regra; aqui está o mapa.

## O percurso

| Ecrã | O que acontece |
|---|---|
| 1 · Capa | Cores → preto e branco, nomes, "Toca para ver o nosso vídeo". Até o vídeo tocar (ou ser saltado), a página fica presa e o resto está `inert`. |
| 2 · Memórias | As frases sobem; por trás nasce a fotografia 156. |
| 3 · Save the date | A fotografia enche o ecrã, recolhe ao seu lugar e o texto entra à volta. |
| 4 · Fim | O ecrã 3 levanta-se e destapa a fotografia 335, parada; R & F, data, nota e "Rever o vídeo" entram sozinhos e ficam presos a ela. |

Regra: uma composição, um ecrã.

A linha ao lado do "Desliza" mexe sempre, depois do primeiro vídeo.

**Escondido:** manter o dedo (ou o rato) na última fotografia troca a frase "em breve" por "Faltam N semanas." (`weeksLeft()`; na última semana "É esta semana.", no dia "É hoje.", depois nada). Não há dica.

## As cenas presas (`html.pinned`)

`main.js` põe `pinned` quando o browser suporta animações ligadas ao scroll e não há "Reduzir movimento".

- **Como ficam presas:** `position: sticky`. Uma transformação ligada ao scroll chegava um fotograma atrasada e a cena saltava 27 a 39px num flick (medido em vídeo, 29/11). O `sticky` só não servia no iPhone enquanto era o documento a deslizar.
- **Passagem 2 → 3:** dura `--hold` (255 × `--lv`): 21 parados nas frases, a fotografia até 165, e 90 parados no "Guardem esta data", para um gesto cair lá e não passar à frente. `measureFrame()` mede a moldura final e entrega-a aos keyframes (`--x* --y* --k` e o recorte `--t* --r* --b* --l*`); `shot-move` desloca e recorta a própria fotografia, `shot-back` leva atrás dela o escuro de onde nasce, e `shot-light` ilumina. Recortar o pai e mover a imagem em separado mostrava um fio preto.
- **Entradas por sinal:** os textos que já estão no ecrã antes do seu momento esperam por um elemento invisível mais abaixo (`data-cued` → `#cue-invite`, `#cue-finale`).
- **Recomeço:** ver o vídeo outra vez repõe as entradas (`armReveals`); um sobe-e-desce normal não.
- **Fim:** `.finale` é `--slack` mais alta do que a página e `.pinned .scroller` corta esse excesso, para a fotografia não se soltar com a barra do browser à vista.
- **Sem `pinned`:** os ecrãs seguem-se no fluxo.

## O iPhone (`html.ios-bleed`, só Safari ao alto)

O documento **não desliza**. É um pouco mais alto do que o ecrã e fica parado 80px abaixo do topo (`park()`); quem desliza é `.scroller`, que cobre o ecrã inteiro, da ilha à borda de baixo.

Porquê (medido):
- no topo do documento, o Safari pinta uma faixa lisa atrás do relógio;
- depois do fim do documento, pinta só a cor de fundo: fixo, preso, fundo da raiz e transformações param todos ali;
- um documento que desliza faz a barra encolher e crescer, e o fim da página anda 40px com ela.

Consequências:
- **A barra do Safari fica sempre visível.**
- **Nunca usar `window.scrollTo`, `scrollY` ou `scrollIntoView`:** usar `scrollPage()`, `scrolled()` e `onScroll()`.
- **Nunca corrigir o scroll contra um dedo ou contra a inércia:** foi a causa do tremor de 29/11. `parkSoon()` espera que a página pare.
- **Unidades:** `--sv` e `--lv`, nunca `svh`/`lvh` diretos. No iPhone são `1dvh`, porque o Safari aberto a frio dá por vezes `svh`/`lvh` errados.
- **Deitado:** desliza o documento; rodar mantém o sítio.

É comportamento não documentado do Safari: rever a cada versão do iOS.

## Cenas (protótipo, `?cenas`)

**Posto de lado a 29/11:** o Flávio prefere o scroll. Fica no código até decidir se sai.

`src/cenas.js`. Nada desliza: um gesto toca a cena seguinte ou a anterior, pelo relógio. Sem `?cenas`, o convite é o de scroll.

- **Uma linha de tempo** (ms) com uma paragem por ecrã (`STOPS`); cada elemento é uma faixa (`track`). Para afinar, mexe-se nos tempos de `build()`.
- **Um gesto, uma cena.** O mesmo para dedo, roda, trackpad e teclas. No mesmo sentido, um gesto só conta depois de a cena ter sido vista (`SOFT`); no sentido contrário, a cena volta de onde está.
- **A folha do "Save the date"** responde ao dedo (`pull`, resistência `GIVE`), solta-se aos 12% do ecrã (`FREE`) ou com um gesto rápido, e volta a pousar se for largada antes.
- **Na capa, nada fica aplicado** (tempo −1): as faixas não mandam no vídeo nem nos controlos.
- **Não há puxar para rever.** "Reduzir movimento" fica com a página normal.
- **O fundo escuro da fotografia** sai antes de ela recolher: o recorte e o movimento correm em motores diferentes e via-se um fio.
- **Painel absoluto no iPhone, também deitado:** depois de um fixo, o Safari fica com faixas lisas.
- **Tocar no relógio do iPhone** não muda de cena; o Safari desce a página 80px e ela recompõe-se em ~2s (não há forma de o impedir).

## Puxar para rever (modo de scroll)

No topo, parado: dedo, 130px depois de 1,2s sem dedos; roda ou trackpad, 340px depois de 2s sem scroll. Os tempos evitam que um regresso rápido ao topo toque o vídeo com som.

## Gravador

`npm run gravador` serve o convite com um gravador injetado, na rede de casa e só para quem tem a chave que aparece no terminal (porta 5190). Regista dedos, scroll, barra do browser, posições das cenas, scrolls feitos pelo código e erros, com um relógio no ecrã para acertar com a gravação do ecrã. O vídeo envia-se em `/enviar`. Tudo fica em `.gravacoes/`, fora do git. O convite publicado não inclui nada disto.
