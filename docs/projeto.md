# Diário do projeto: convite Raquel & Flávio

O que foi decidido e porquê, por ordem, e como ver e testar. Testes e bugs: [`qa-v3.md`](qa-v3.md) e [`qa-v4.md`](qa-v4.md). Como o convite funciona hoje: [`arquitetura.md`](arquitetura.md).

---

## Como ver e testar

| O quê | Como |
|---|---|
| Servidor local | `npm start`. Serve o que está na pasta e mostra os endereços. |
| No computador | `http://localhost:5173` |
| No iPhone ou Android (mesma rede Wi-Fi) | `http://<IP do Mac>:5173`, no Safari ou no Chrome |
| Com giroscópio ("Ativar movimento") | `https://<IP do Mac>:5174`. Exige `npm run cert` uma vez; o certificado fica em `.cert/`, fora do git. No iPhone: *Mostrar detalhes → visitar este site*. |
| Gravar um problema no telemóvel | `npm run gravador` (ver [`arquitetura.md`](arquitetura.md#gravador)) |

---

## Branches

| Branch | Conteúdo |
|---|---|
| `v1`, `v2` | Versões anteriores. |
| `v3` | Animações de scroll. |
| `v4` | Quatro ecrãs, a passagem com a fotografia, o fim no céu, o painel do iPhone, o gravador. e o protótipo por cenas. Integrado na `master`. |
| `master` | Igual à `v4` (fast-forward, 29/11). |

**GitHub:** o repositório é da conta **FlaviusAdm28** e é público. O push faz-se só com essa conta.

---

## Decisões (v2)

### Vídeo e som
- **O vídeo começa sempre com som, e só o botão do altifalante o desliga.**
- No iPhone, o Safari só deixa tocar som depois de um **toque**: um swipe não conta (WebKit bug 212117). Por isso, na primeira visita, a página pede um toque ("Toca para ver o nosso vídeo") em vez de arrancar o vídeo sem som.
- Se o browser recusar o som à última hora, a página volta à capa e pede o toque; nunca toca sem som.
- No Android, um swipe na frase também inicia o vídeo com som, porque o Chrome permite.
- "Rever" toca sempre a versão longa e também começa com som.

### Entrada (primeira visita)
- A fotografia aparece logo a cores e passa a preto e branco em ~1,6 s. Os nomes sobem e a data segue. A abertura total dura ~2,1 s.
- **"Toca para ver o nosso vídeo"**:
  - aparece aos ~1,5 s, ainda com a data a assentar, para o ecrã nunca ficar vazio;
  - fica centrada, em itálico;
  - flutua 3 px num ciclo de 5,5 s, com um traço fino por baixo que estica e encolhe no mesmo ritmo;
  - tem uma sombra colada às letras, sem "nuvem" à volta.
- Tocar só funciona a partir do momento em que a frase aparece.
- **Antes do primeiro vídeo** só se vê a fotografia, os nomes, a data e a frase.
- **Depois do vídeo** (ou de "Saltar") aparecem "Ativar movimento", "Rever", "Mantém premido para ver a cor" e "Ver mais". Só aí fica ativo o manter premido para revelar a cor.
- Ao tocar, a frase desce e desvanece para onde aparece o "Saltar".

### Ecrã inteiro no iPhone
- O Safari do iPhone **não permite pôr uma página em ecrã inteiro**: o Fullscreen API existe só no iPad e no Android. O único ecrã inteiro verdadeiro é o leitor de vídeo nativo do iPhone, que foi experimentado e não escolhido.
- **Solução escolhida (variante A), só no Safari do iPhone:**
  - a página abre 80 px abaixo do topo ("runway"); assim o Safari desenha a fotografia e o vídeo por trás do relógio e da ilha;
  - a capa estende-se 100 px para baixo, até à borda inferior.

  Verificado no iOS 27.3 (iPhone 17, 17e e 18 Pro Max). É um comportamento não documentado do Safari, por isso deve ser revisto a cada nova versão do iOS.
- **Adicionado ao ecrã principal:** ocupa o ecrã inteiro, incluindo a ilha (manifest, ícones, barra de estado translúcida).
- O ecrã inteiro no Android foi **retirado**: fazia saltar a página e mostrava um aviso do sistema por cima do "Saltar".

### Comportamento da página
- **Um refresh começa sempre pela abertura.**
  - O browser não repõe a posição antiga.
  - "Estar no topo" tolera frações de pixel, que o Chrome no Android deixa.
  - O "Ver mais" não escreve `#convite` no endereço, e um `#` antigo é retirado ao carregar (bug B2 da v3).
- Puxar para baixo no topo, depois de repousar lá, repete o vídeo ("puxar para rever").

### Texto e composição
- A secção "Convite" passou a **"Save the date"**, com o texto, por frases:
  > *Guardem esta data.* / Vamos casar, / e não imaginamos / este dia sem vocês.
- O botão "Convite" passou a "Ver mais" e, na v3, a **"Desliza"**, para se perceber que é para fazer scroll.
- Letras maiores em todo o site e menos espaço vazio (a página ficou ~250 px mais curta). Os valores estão em `src/styles.css`.
- Sombra colada às letras em todo o texto claro por cima da fotografia e do vídeo.

### Bugs resolvidos (v2)
- A frase "saltava" ao tocar no iPhone: o compositor do Safari salta as transições de `translate`. Passou a usar `transform`.
- A frase saltava no Android: era o pedido de ecrã inteiro, que foi retirado.
- Um refresh saltava a abertura: era o scroll reposto pelo browser.

---

## v3: animações de scroll

- **Passagem da capa para o preto:** ao descer, a fotografia ou o vídeo escurece até ao preto da secção seguinte e desliza mais devagar; os nomes e os controlos saem primeiro. As "memórias" nascem desse preto.
- **Texto com o gesto da abertura:** as linhas das "memórias", do "Guardem esta data…", de "Raquel / & / Flávio" e do "R & F" do rodapé sobem por trás de um corte, uma de cada vez. O texto pequeno entra a seguir ao título.
- **Fotografias reveladas, não esbatidas:** a moldura abre de baixo para cima e a imagem assenta. A última fotografia tem parallax.
- **Linha da nota** desenhada da esquerda para a direita.
- **Sem zonas vazias:** cada bloco começa a entrar assim que aparece no ecrã.
- **"Reduzir movimento":** só fades.
- **Bug corrigido:** o `body` com `overflow-x: hidden` bloqueava todas as animações ligadas ao scroll (incluindo o escurecimento que já existia na v2 e nunca funcionou). Passou a `overflow-x: clip`.

Os testes e os pormenores estão em [`qa-v3.md`](qa-v3.md).

---

## v4: do storyboard à construção

- **Storyboard (privado, só o Flávio o abre):** https://claude.ai/artifact/NDEG26iNKYdijMPDzCLm18
- **Fonte:** [`docs/storyboard/index.html`](storyboard/index.html), com as imagens pequenas em `docs/storyboard/img/`.
- **Base:** o estudo do repositório do studio (Chapter One, `~/WebstormProjects/STUDIO`, branch `v5`), lido sem alterar nada:
  - marca e princípios (`docs/brand/03`, `04`);
  - a direção, as interações e o storyboard da V5 (`docs/design/v5/`);
  - a referência visual `storyboards/storyboard-hoje.html`.
- **O site do studio não foi corrido:** precisa de Node ≥ 20.9 e este Mac tem o 20.5.1. O preview da Vercel pede login.
- **Princípios do studio aplicados ao convite:**
  - uma só animação contínua (cada passagem leva algo da cena anterior);
  - a luz é a variável principal (uma mudança de fundo é um acontecimento, e enquanto a luz muda nada mais muda);
  - um momento acontece uma vez;
  - a sequência é composição;
  - palcos presos (`sticky`) com passagens ligadas ao scroll em CSS, medidas no Xiaomi.
- **A ideia:** a página segue **um dia inteiro**. Todas as fotografias menos a da capa são a preto e branco e vão da tarde à noite:
  - abertura: pôr do sol, a cores;
  - prólogo: escuro;
  - o dia: linho, com 022, 154 e 156;
  - a noite: carvão, com 343, 326 e 335;
  - fecho.
- **Passagens e opções (recomendada a negrito):**
  1. A capa apaga-se: fica como está.
  2. O prólogo: **A, o intertítulo fica** (ecrã preso, as frases assentam, o linho sobe) · B, afinar o que existe.
  3. O texto: **assenta como um bloco** · continua a subir por linhas.
  4. A fotografia: A, o arco abre · **B, um dia em três fotografias** (pilha de cartões presa) · C, a fotografia cresce.
  5. Os nomes: ficam como estão (o gesto da capa só aqui).
  6. O fim: A, a página levanta-se · **B, anoitece** (primeiro só a luz, depois a fotografia da noite, depois R & F) · C, abre-se ao centro.
- **Feedback do Flávio sobre o storyboard (27/11):** gosta de algumas opções, mas não da composição toda. *"A ideia não é tornar isto no site; é suposto ser só um save the date, mas transpirar o meu trabalho."*
  - **Regra daqui para a frente:** o convite não copia a estrutura do studio (secções, pilhas de cartões, capítulos). O trabalho do Flávio sente-se na **qualidade**: a luz como acontecimento, a tipografia, a calma, um momento de cada vez. Não na **quantidade**.
  - Propus uma composição mais curta; **o Flávio recusou (28/11): gosta dos momentos atuais** (a frase depois do vídeo, o "Guardem esta data" com a fotografia, o final). **A composição fica como está; mudam só as passagens.**
- **Storyboard, versão 2 (28/11), no mesmo endereço:** a composição atual, com opções para três passagens, cada uma ao lado de "como está hoje":
  1. *Há dias que se tornam memórias*: **A, o intertítulo fica** (o preto preso, as frases assentam, o claro sobe) · ou como está.
  2. A fotografia do *Guardem esta data*: **A, abre a partir da margem** (presa, abre da margem direita para a esquerda, como um obturador) · B, a câmara recua (dos rostos ao enquadramento inteiro) · C, o arco abre.
  3. O final: **A, a página levanta-se** (a 114 presa por baixo, a secção clara sobe e destapa-a) · B, a luz baixa (primeiro o escuro, depois a fotografia, depois R & F).
  - A versão 1 (o "dia inteiro", três fotografias, a noite) fica só como histórico: não repetir.
  - **Versão 3 do storyboard (28/11):** a pedido do Flávio, a passagem 1 começa no fim do vídeo. Cada telemóvel percorre a sequência inteira: o vídeo apaga-se → a capa volta com "Desliza" → ao deslizar a capa escurece → (A) o preto fica parado, as frases assentam, o claro sobe / (hoje) as frases sobem e passam, aresta seca. Por baixo de cada telemóvel, uma legenda diz o passo em que se está.
- **Versão 4 do storyboard (28/11), a partir das ideias do Flávio:** a 1A era boa, mas a 2 repetia a sobreposição; cada passagem passa a ter um gesto diferente:
  1. **A capa fica e sobe uma camada.** Depois do vídeo, ao deslizar, a capa não sai: sobe por cima dela uma camada escura **e sólida**, e dentro dela a fotografia fica desenhada só em **linhas finas (tracejado, como uma gravura)**, alinhada com a capa, para o fundo do "Há dias…" não ser uma cor sólida. As frases assentam sobre o tracejado; depois, scroll normal. Opções: A, em linhas horizontais (a ideia do Flávio) · B, em diagonal.
     - Correção (28/11): na primeira versão a camada era translúcida e lia-se como vidro. **O vidro é só na passagem 3**, no R & F.
     - **Revisto (28/11): o Flávio deixou cair as linhas** ("esquece a minha proposta das linhas"); não queria só uma cor sólida por baixo. A camada continua sólida e a subir; muda o que traz:
       - **A, a luz que fica** (recomendada): um brilho quente e suave do lado do pôr do sol da capa, mais o grão de filme da capa. A fotografia some-se e fica a sua luz.
       - B, a memória da fotografia: um pormenor da capa (o beijo na testa), muito escuro, a aproximar-se devagar.
       - C, um fotograma do filme: as mãos, muito escuras.
  2. **"Guardem esta data" em scroll normal**, sem nada preso; a fotografia **abre a partir da margem direita** enquanto entra.
  3. **A página levanta-se** e destapa a última fotografia, presa. No fim, o **R & F num vidro** (o "liquid glass" da barra do Chapter One, mesma receita de `STUDIO/src/components/bar/bar.css`: desfoque + saturação, brilho diagonal, aro de luz, sombra), em vez de um bloco de cor sólida. É o gesto mais caro: medir no Xiaomi.
- **Escolhas do Flávio (28/11), registadas no storyboard "o percurso escolhido":**
  - **0 · Abertura e vídeo:** ficam como estão.
  - **1 · "Há dias que se tornam memórias":** como está hoje (as frases sobem e passam, nada fica preso). As opções de fundo (linhas, luz, pormenor, fotograma) e o "intertítulo preso" ficam de fora.
  - **2 · "Guardem esta data":** scroll normal; a fotografia abre a partir da margem direita.
  - **3 · O final:** a página levanta-se e destapa a última fotografia; R & F, data e crédito num vidro (o único do convite).
- **Decisões do Flávio (28/11, depois do storyboard "o percurso escolhido"):**
  - **As memórias em ecrã inteiro:** aprovado.
  - **Regra de composição: cada composição ocupa sempre exatamente um ecrã, nunca mais.** Hoje o "Save the date" ocupa mais de um ecrã (os nomes ficam abaixo e é preciso fazer scroll). A página passa a ser **quatro ecrãs**: capa · memórias · save the date · final.
- **Proposta para a regra dos quatro ecrãs (storyboard "quatro ecrãs, um ecrã cada", 28/11):**
  - **Ecrã 3, "Save the date", num só ecrã:** composição editorial assimétrica, lida em diagonal: o texto em cima à esquerda ("Save the date", "Guardem esta data.", as três linhas); a fotografia 156 em baixo, encostada à margem direita (~58% da largura); os nomes em coluna à esquerda, ao lado dela, com a data por baixo. A fotografia é a parte que estica/encolhe para caber em qualquer altura (corta-se, nunca se deforma).
  - **Ecrã 4, o fim, que também é o rodapé:** a última fotografia de ponta a ponta e um vidro com R & F, a data, a nota "Local, horário… em breve" e o crédito do fotógrafo. A nota e o rodapé deixam de ter secções próprias.
  - **Computador:** a mesma ordem, na composição emoldurada da capa (fotografia numa moldura, texto ao lado); no fim, a fotografia ao centro à altura do ecrã, com o vidro sobre ela.
  - **Técnica prevista:** cada secção com a altura do ecrã visível (como os controlos da capa, que já descontam a barra do Safari); grelha com a fotografia na linha flexível; texto ajustado pela altura; confirmar nos tamanhos de 320 × 640 a 430 × 932.
  - **Por confirmar:** a composição do ecrã 3; a nota e o crédito no vidro; "Rever o vídeo" no vidro; a linha do "Desliza" a parar ao fim de três vezes.
- **Sugestões por aprovar (antes desta regra):**
  - as memórias em **ecrã inteiro** (a secção passa de 60% para 100% do ecrã; hoje, com as frases ao centro, o ecrã fica em três faixas e o "Guardem esta data" esconde-se atrás da barra do Safari); alternativa: a primeira frase do "Save the date" à vista;
  - **"↺ Rever o vídeo"** numa linha discreta no fundo do vidro;
  - a linha do **"Desliza" para ao fim de três ciclos** e fica visível (o "Toca para ver…" continua a flutuar: espera um toque e sai quando o recebe);
  - **o final maior no computador** (hoje 40% da largura), para o vidro assentar sobre a fotografia.
- **Pergunta aberta:** a frase "Toca para ver…", o traço e a linha do "Desliza" mexem sem parar; no studio, o movimento de interface resolve-se. Hipótese: parar ao fim de dois ciclos.

- **Storyboard, segunda volta (29/11), no mesmo endereço.** Feedback do Flávio sobre a v4 construída: gosta da passagem da capa para as memórias e da forma como a última fotografia se revela; não gosta da entrada no "Guardem esta data" (um bloco simples pousado em baixo, depois de um ecrã só com texto) nem do card do fim preso ao scroll. Opções, por decidir:
  - **Passagem 2:** A, a memória ganha imagem (recomendada) · B, amanhece · C, o obturador.
  - **O fim:** A, no céu, sem card (recomendada) · B, o vidro em cima · C, uma barra fina · D, no céu com a fotografia 335.

- **Escolhas do Flávio (29/11) e construção:** 2A e 3D, com a fotografia 335, sem o crédito do fotógrafo; a nota "em breve" fica por agora.
  - **2A:** as memórias e o "Guardem esta data" são um só ecrã preso (`html.pinned`; na altura 150lvh, hoje 255). A moldura final é medida em `main.js` e entregue aos keyframes (`shot-frame`, `shot-move`). O texto entra por um sinal (`#cue-invite`), não pelo scroll.
  - **3D:** as letras e "Rever o vídeo" estão dentro do palco preso, com a fotografia; entram uma vez (`#cue-finale`). O vidro saiu, e com ele as regras do B8 que só existiam por causa dele.
  - **No computador:** o fim tem a composição da capa (moldura à direita, letras à esquerda).
  - **Sem animações de scroll ou com "Reduzir movimento":** dois ecrãs em fluxo, como antes.
  - **Testado:** Chrome sem janela 34/34 (código final); Xiaomi 21/21 com toques reais, passagem 2A a 60 fps e fim a 78 fps, 0 fotogramas acima de 34 ms (antes de dois acertos de CSS no fim: enquadramento e degradê); simulador do iPhone com scroll por código, também com "Reduzir movimento" (idem); capturas em 8 tamanhos. **Por testar:** toques reais no iPhone e Safari do Mac.

- **O iPhone deixa de deslizar o documento (29/11), a partir da gravação do Flávio:**
  - **Tremor:** era a correção do B8 (o código empurrava a página para os 80px a cada frame contra a inércia: até 190 vezes em 3,6s na gravação). Saiu, com as outras compensações (`--under`, o chão escuro, o corte por cima da capa).
  - **Medido:** no fim do scroll do documento o Safari só pinta a cor de fundo (fixo, preso, fundo da raiz e transformações param todos ali).
  - **Agora:** no iPhone ao alto o documento fica parado a 80px e o que desliza é `.scroller`, do tamanho do ecrã inteiro. A barra do Safari deixa de mudar de tamanho. Nos outros dispositivos `.scroller` é um bloco normal.
  - **Unidades:** tudo passa por `--sv`/`--lv`; no iPhone são `dvh`, porque o Safari aberto a frio dá por vezes `svh`/`lvh` errados (874).
  - **Puxar com o dedo para rever:** só com a página parada no topo e sem dedos há 1,2s (flicks seguidos tocavam o vídeo).
  - **Cantos:** tocar no relógio vai ao topo; rodar o telemóvel mantém o sítio.
  - **Testado** (simulador, dedos sintetizados pelo Xcode, sem cursor): percurso inteiro com flicks violentos, 0 inversões sem dedo, cenas presas a −80 em 857 fotogramas, documento e `innerHeight` fixos. Chrome 34/34; 11 tamanhos. **Por testar:** iPhone real, Xiaomi (bloqueado), Safari do Mac.
  - **Ferramentas:** `scripts/gravador.js` (gravar no telemóvel); `~/.local/share/savedate-lab/` (dedos no simulador, `go.sh`).

- **Cenas em vez de scroll (29/11):** ideia do Flávio, a partir do studio. Lá, a lição foi "dois condutores a disputar a página"; aqui não há scroll por baixo, nem no telemóvel. Protótipo atrás de `?cenas`, para comparar; o levantar da página responde ao dedo e depois solta-se. Testado: Chrome (teclas, roda, trackpad sintético), simulador do iPhone com dedos sintetizados (flicks violentos, inverter a meio, folha largada, rotação, "Rever"). **Por testar:** iPhone real, Xiaomi, Safari do Mac, trackpad real. **Decisão (29/11): o Flávio prefere o scroll.**

- **Depois da escolha do scroll (29/11, noite):**
  - **Tremor e faixa preta** vistos pelo Flávio no iPhone: as cenas presas passaram a `sticky` e a fotografia recorta-se a si própria (B14, B15 em `qa-v4.md`).
  - **Linha do "Desliza":** mexe sempre, para se perceber que há mais abaixo.
  - **Paragens:** em vez de travões, mais descanso. 90% de um ecrã no "Guardem esta data" (um gesto normal anda 88%) e 21% nas frases. O encaixe nativo suave ficou por experimentar; um travão próprio está fora de questão (foi a causa do tremor).
  - **Escondido no fim:** manter o dedo na fotografia mostra quantas semanas faltam.
- **Publicado (29/11):** push da `v4` e da `master`, feito pelo Flávio com a FlaviusAdm28, até `583e27b`.

- **Cenas até ao "Guardem esta data", scroll para o fim (30/11):** decisão do Flávio, para ninguém ter de adivinhar onde parar. O protótipo saltava porque guardava o segundo gesto e acelerava 2,6× (as frases ficavam 0 ms paradas), e recuava tocando a cena ao contrário a 1,7–2,2×. Motor reescrito (ver `arquitetura.md`). `?scroll` abre a versão anterior. **Por confirmar no iPhone real:** os tempos e o gesto de recuar.

- **Tudo em cenas (1/12):** decisões do Flávio: 3 → 4 também é cena; recuar é o espelho da ida e responde logo; tempos mais curtos (frases 2,1s, "Guardem esta data" 2,5s, voltar 1,3 a 1,6s); puxar na capa já não toca o vídeo, o "Rever" pisca como o "Saltar" (a versão presa ao dedo foi rejeitada); no fim, "Rever o vídeo" funde-se direto no vídeo. **Bugs corrigidos:** deslizar logo depois de "Saltar" tocava a cena escondida pelo vídeo; a folha clara via-se no topo do último ecrã (iPhone); deitado, a última frase ficava cortada. **Validado pelo Flávio a 1/12.**

---

## Retomar aqui

**Estado a 1/12/2026:** a `v4` e a `master` são iguais. Tudo em cenas, validado pelo Flávio no telemóvel (cenas, recuos, "Saltar", topo do último ecrã, "Rever").

1. `npm start` e abrir `http://<IP do Mac>:5173` no iPhone (Safari).
2. Para gravar um problema: `npm run gravador` (o endereço, com a chave, aparece no terminal; a chave muda a cada arranque).
3. Testes: `~/.local/share/savedate-lab/LEIAME.md`.

### Por confirmar (Flávio)
- Abrir a frio a partir de um link (WhatsApp).
- A barra do Safari sempre visível agrada?

### Por testar
- Safari do Mac e Chrome em janela visível, com rato e trackpad reais.
- Um congelamento da capa no primeiro arranque a frio, visto uma vez no simulador com o Mac muito carregado, antes das cenas novas: causa por isolar, não voltou.

### Ideias por decidir
1. **Sinal para continuar** nos ecrãs 2 e 3 (discreto, após 3 ou 4s parado): avaliar no telemóvel se ainda falta.
2. **A capa seguir o dedo** antes de se soltar.
3. **Um toque avançar** nas frases, para quem não desliza.

### Por decidir
- **Tirar a versão só de scroll** (`?scroll`), se as cenas ficarem.
- **A nota "em breve":** sai quando houver local e horário (`.details`, em `index.html`); as semanas vivem no lugar dela.
- **Histórico público:** o IP local e o nome da outra conta estão em versões antigas dos documentos.
- **Melhorias 3, 4 e 7** de `qa-v3.md`.

### Limitações conhecidas
- Tocar no relógio do iPhone desce a página 80px e ela recompõe-se sozinha (o Safari não deixa impedi-lo).
- O painel do iPhone assenta em comportamento não documentado do Safari: rever a cada versão do iOS.

---

