# Diário do projeto: convite Raquel & Flávio

Registo do que foi decidido e porquê, do estado das branches e de como testar. Vai a par com [`qa-v3.md`](qa-v3.md), o registo de testes da v3.

---

## Como ver e testar

| O quê | Como |
|---|---|
| Servidor local | `npm start` na pasta do projeto. Serve sempre a versão que está na pasta (a branch atual, incluindo alterações sem commit). |
| No computador | http://localhost:5173 |
| No iPhone ou Android (mesma rede Wi-Fi) | http://192.168.1.5:5173. Basta fazer refresh para ver alterações. |
| Com giroscópio ("Ativar movimento") | https://192.168.1.5:5174. Exige `npm run cert` uma vez; o certificado fica em `.cert/`, fora do git. No iPhone: *Mostrar detalhes → visitar este site*. |
| Código alterado | WebStorm → *Git → Local Changes*, ou `git diff` |

**O que observar na v3:** depois do vídeo, descer a página.
- A capa escurece até ao preto.
- As linhas de texto sobem uma a uma.
- As fotografias abrem de baixo para cima.
- A linha da nota "Local, horário…" desenha-se.
- O rodapé entra por último.

---

## Branches

| Branch | Estado |
|---|---|
| `master` | Igual à `v2` (`6792894`), por fast-forward. Falta o teu push: `git push origin master`. |
| `v2` | No GitHub (`6792894`). |
| `v3` | Local, **sem commit**: animações de scroll, correção das animações ligadas ao scroll, QA e estes documentos. |

**GitHub:** o repositório é da conta **FlaviusAdm28**. A conta guardada neste Mac (OFlavioBliss) não tem permissão de escrita, por isso o push faz-se com um token da FlaviusAdm28.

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

## v3: animações de scroll (sem commit)

- **Passagem da capa para o preto:** ao descer, a fotografia ou o vídeo escurece até ao preto da secção seguinte e desliza mais devagar; os nomes e os controlos saem primeiro. As "memórias" nascem desse preto.
- **Texto com o gesto da abertura:** as linhas das "memórias", do "Guardem esta data…", de "Raquel / & / Flávio" e do "R & F" do rodapé sobem por trás de um corte, uma de cada vez. O texto pequeno entra a seguir ao título.
- **Fotografias reveladas, não esbatidas:** a moldura abre de baixo para cima e a imagem assenta. A última fotografia tem parallax.
- **Linha da nota** desenhada da esquerda para a direita.
- **Sem zonas vazias:** cada bloco começa a entrar assim que aparece no ecrã.
- **"Reduzir movimento":** só fades.
- **Bug corrigido:** o `body` com `overflow-x: hidden` bloqueava todas as animações ligadas ao scroll (incluindo o escurecimento que já existia na v2 e nunca funcionou). Passou a `overflow-x: clip`.

Os testes e os pormenores estão em [`qa-v3.md`](qa-v3.md).

---

## v4: storyboard do percurso de ponta a ponta (proposta, sem código)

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

## Pendente (por decidir)

- **Storyboard (quatro ecrãs):** aprovar a composição do ecrã 3, a nota e o crédito no vidro, "Rever o vídeo" e a linha do "Desliza" a parar. Depois, construir na `v3`, um ecrã de cada vez.

- **B1, só iPhone:** ao voltar ao topo de uma vez, aparece durante ~0,4 s uma faixa preta atrás do relógio e a capa descaída 80 px. Não está implementado. Recomendação: experimentar scroll snap no iPhone real. Opções em `qa-v3.md`.
- **Melhorias:** 8 propostas em `qa-v3.md`.
  - **Feito:** a 2. A dica da cor passou a frase *"Mantém o dedo na fotografia para a ver a cores"*, com o "Ativar movimento" redesenhado (delicado) centrado por cima dela.
  - **Retirado:** o aceno do "Ver mais" (animações a mais).
  - **Por decidir:**
    - (a 1 ficou resolvida: o "Ver mais" passou a "Desliza", tudo o resto igual);
    - a 3, a 4 e a 7.
  - Manter a 5 e a 6 como estão; não fazer a 8.

---

## Notas de ambiente de testes

- **Simulador iOS:** a app Simulator do Xcode 16 fecha logo ao abrir neste macOS 27.2 ("Simulator quit unexpectedly"). Usar só em segundo plano (`xcrun simctl boot`, `openurl`, `io screenshot`/`recordVideo`) e **não abrir a app**. Atualizar o Xcode deve resolver.
- O simulador não aceita toques. Os gestos no iPhone (swipe, inércia, puxar) testam-se no iPhone real.
- **Xiaomi:** testes via DevTools do Chrome (`adb forward tcp:9223 localabstract:chrome_devtools_remote`, `adb reverse tcp:5173 tcp:5173`). A MIUI bloqueia teclas enviadas por adb (`input keyevent`).
