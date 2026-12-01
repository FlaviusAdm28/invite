# Como o convite funciona (1 dez 2026)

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

## As cenas presas (`html.pinned`, na versão de scroll)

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

## As cenas (`html.cenas`, `src/cenas.js`)

Desde 1/12: **os quatro ecrãs são cenas** (capa, frases, "Guardem esta data", fotografia da noite). Um gesto toca uma cena inteira; a página nunca desliza. `?scroll` abre a versão só de scroll, para comparar. "Reduzir movimento" e browsers sem `dvh` não têm cenas.

- **Canais.** Cada propriedade de cada elemento é um canal de uma só cena, sempre entre 0 (primeiro fotograma) e 1 (último), com uma só animação em cima. Uma passagem leva todos os canais da cena, de onde estão, para 0 ou 1. Os tempos (ida e volta) estão em `ch(...)`.
- **Recuar é o espelho da ida**, um pouco mais curto: o que entrou por último sai primeiro.
- **Virar a meio responde logo**, do ponto em que cada parte está (`play`, `midway`); o que ainda não tinha começado fica quieto. Não há cortes, fundidos nem animações tocadas ao contrário.
- **Gestos a mais:** para a frente durante uma ida não conta, exceto nos últimos 0,8s (`LATE`): fica guardado. `FREE` diz quando a cena já foi vista (1,75s, 1,8s e 1,4s).
- **Depois do vídeo**, um gesto espera que a capa esteja inteira (`landsAt`): 0,75s se foi saltado, 1,85s se acabou. Saltar usa um fundido curto (`data-cut`). O vídeo completo só se prepara com as cenas paradas.
- **O que saiu fica escondido** (`hide`): a capa do ecrã 2 em diante, a folha no fim. A folha sobe 106%, para levar a sombra; sem isto via-se o linho atrás do relógio do iPhone.
- **Os valores misturam-se número a número** (`value`), em percentagens: mudar o tamanho do ecrã a meio não parte nada; só a fotografia (em píxeis) é refeita (`rebuild`).
- **`persist()`:** o browser retira as animações acabadas que outras cobrem.
- **Cada cena espera** pela fotografia descodificada (`ready`) e tem as camadas feitas antes (`will-change`); com o separador escondido, pára.
- **A fotografia é sempre opaca.** O que muda é o escuro por cima (`shade`) e o linho à volta (`slab`), só com opacidade e transformações: sem recorte, sem fio preto. Ao voltar, o escuro só entra com o linho já fora do ecrã.
- **A cor da barra do browser** só muda no escuro ou com tudo parado: a meio custava 90 ms no Safari.
- **Zoom com dois dedos:** ampliado, um dedo serve para ver a página e não muda de cena.
- **iPhone deitado:** o documento também fica parado a 80px; ao voltar ao alto, `unstrip()` limpa a faixa atrás do relógio.
- **Android:** `.scroller` tem 1px a mais do que a janela. Com o tamanho exato, o Chrome toma-o pela própria página e mexe a barra.
- **A cor da fotografia** na capa espera 0,14s pelo dedo, para um deslize não a acender.
- **Quando houver local e horário:** o último ecrã pode precisar de scroll próprio; hoje não tem.

## Deslizar para trás na capa

Não há nada antes: o "Rever" pisca (`nudgeReplay`), como o "Saltar" quando se desliza com o vídeo a tocar (o mesmo `is-nudged`, o mesmo gesto de 28px, no máximo de 1,2 em 1,2s). Nunca toca o vídeo e não prende o gesto seguinte. O gesto que traz de volta à capa não conta. Só na versão de cenas.

## "Rever o vídeo", no fim

O vídeo arranca dentro do toque e funde-se sobre a fotografia da noite, sem passar pela capa (`filmFromEnd`, `data-direct`, `cenas.dissolve`, 1,1s). Só aparece com fotogramas a andar; se demorar mais de 2,5s, entra o escuro com "Saltar"; se não puder tocar, entra a capa.

## Gravador

`npm run gravador` serve o convite com um gravador injetado, na rede de casa e só para quem tem a chave que aparece no terminal (porta 5190). Regista dedos, scroll, barra do browser, posições das cenas, scrolls feitos pelo código e erros, com um relógio no ecrã para acertar com a gravação do ecrã. O vídeo envia-se em `/enviar`. Tudo fica em `.gravacoes/`, fora do git. O convite publicado não inclui nada disto.
