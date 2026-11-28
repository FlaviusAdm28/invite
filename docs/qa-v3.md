# QA — v3 (entradas e passagem de scroll)

**Data:** 27 de novembro de 2026  ·  **Branch:** `v3` (sobre `v2` / `6792894`)

## Ambientes

| Ambiente | Como foi testado |
|---|---|
| Safari iOS 27.3, simulador iPhone 17 | Em segundo plano, scroll feito por código (o simulador não aceita toques). Gravação em vídeo e análise frame a frame. |
| Chrome 158, Xiaomi Mi 11 Lite 5G (Android 13) | Telemóvel real, gestos de toque reais via DevTools: swipes, flings, puxar no topo. Capturas do ecrã real. |
| Chrome 158, computador 1440×900 e 1280×720 | Roda do rato, cliques e teclado (espaço, setas, PageDown, End, Home). |

## Cenários

1. Abertura: swipe ou roda à força durante a abertura; puxar para atualizar no topo.
2. Frase "Toca para ver o nosso vídeo": swipe ou roda (sem som permitido) e depois toque.
3. Durante o vídeo: swipes, roda, PageDown; "Saltar".
4. Percurso completo até ao fundo, a velocidade de leitura.
5. Fundo: insistir para baixo (fling ou roda) depois do fim.
6. Regresso rápido ao topo (fling ou scroll suave) e empurrar acima do topo.
7. Puxão deliberado no topo, depois de repousar (repetir o vídeo).

## Resultados

| Cenário | iPhone (simulador) | Xiaomi | Computador |
|---|---|---|---|
| 1. Forçar na abertura | n/t (sem toque) | OK: não faz scroll nem corta a abertura; puxar não recarrega | OK: roda e teclas ignoradas |
| 2. Frase | n/t (sem toque) | OK: o swipe inicia o vídeo com som (o Chrome no Android permite) | OK: a roda faz a frase pulsar; o clique ou o espaço inicia com som |
| 3. Durante o vídeo | OK | OK: a página não se mexe | OK |
| 4. Percurso | OK | OK | OK (nas duas resoluções) |
| 5. Forçar no fundo | OK | OK | OK |
| 6. Regresso ao topo | **B1** (ver abaixo) | OK: o vídeo não repete por engano | OK: o vídeo não repete por engano |
| 7. Puxão deliberado | n/t (sem toque) | OK: repete o vídeo (versão longa) | OK |

Sem erros de JavaScript nem avisos na consola em nenhum ambiente. Com "Reduzir movimento" ligado, tudo aparece só com fades e nenhum bloco fica escondido.

## Bugs

### Corrigido nesta versão: as animações ligadas ao scroll nunca corriam

- **Causa:** o `body` tinha `overflow-x: hidden`. Isso torna-o um contentor de scroll que nunca faz scroll, e as animações ligadas ao scroll seguiam esse contentor parado.
- **Consequência:** o escurecimento da capa que já existia na v2 nunca funcionou, em nenhum browser.
- **Correção:**
  - `overflow-x: clip` no `body`;
  - a última fotografia usa a sua própria linha temporal (`view-timeline: --coda`), em vez de depender do contentor recortado.
- **Verificação:** Chrome e Safari 27.3, onde a capa passa de 0 → 0,23 → 0,53 → 0,83 → 1,00 de escurecimento ao descer.

### B2 (corrigido): depois de "Ver mais", um refresh nunca mais voltava à abertura

- **Reportado pelo Flávio no iPhone:** carregar em "Ver mais" levava ao "Guardem esta data", e a partir daí qualquer refresh abria sempre lá, sem forma de recomeçar o site.
- **Causa:** o "Ver mais" era uma ligação para `#convite` e deixava `#convite` no endereço. Num refresh, o browser abria nessa âncora, e o código tratava um endereço com `#…` como "já passou a abertura".
- **Correção:**
  - o "Ver mais" desce até à secção sem escrever nada no endereço (`index.html`, `main.js`);
  - se um endereço chegar com um `#` antigo, ele é retirado antes de a página aparecer, e o site começa pela abertura.
- **Verificado:**
  - no Chrome: depois de "Ver mais" o endereço fica `/`, um refresh volta à abertura, e carregar `/#convite` abre na abertura com o endereço limpo;
  - no Safari iOS 27.3 (simulador): carregar `/#convite` abre na abertura, com a fotografia de ponta a ponta.

### B3 (corrigido): o "Desliza" aparecia por cima do fim do vídeo

- **O que acontecia:** no fim do vídeo (ou com "Saltar"), o "Desliza" aparecia logo, por cima dos últimos frames do vídeo a apagar-se. Os outros controlos esperam 1,3 s, até a capa assentar.
- **Correção:** o "Desliza" também espera 1,3 s depois do vídeo (`styles.css`).
- **Verificado no Chrome:** 0,3 s e 0,9 s depois de "Saltar", opacidade 0; aparece com o "Rever" (1,5 s: 0,09 e 0,74; 2,4 s: os dois a 0,92).

### B1 (aberto, só iPhone): faixa preta e capa descaída ao voltar ao topo de uma vez

**Estado:** não implementado. Aguarda decisão; a recomendação está no fim desta secção.

- **O que acontece:** depois de um scroll rápido até ao topo, a página chega a `scrollY = 0`, acima do "runway" de 80 px. Durante cerca de 0,4 s:
  - o Safari pinta de preto a faixa atrás do relógio;
  - a capa aparece 80 px mais abaixo.

  Depois o código devolve a página a `scrollY = 80`, e a fotografia volta a ficar atrás do relógio.
- **Evidência:** gravação no simulador, regresso suave ao topo e salto para `scrollY = 0`. A faixa é visível entre 1,0 s e 1,2 s, e a página está de volta aos 1,4–1,6 s.
- **Porque não é simples:** a única solução robusta mexe no comportamento nativo do scroll do iOS (inércia e efeito elástico), que não dá para testar no simulador sem toque.
- **Opções:**
  - **(a) Scroll snap nativo:** um ponto de encaixe em `y = 80`, só no iPhone, com `scroll-snap-type: y proximity`. A inércia do próprio Safari acaba em 80 em vez de 0, sem salto. Risco: perto do topo, o encaixe pode puxar a página quando a pessoa pára a meio da capa. Tem de ser afinado no iPhone real.
  - **(b) Encurtar o regresso:** reduzir a espera de 220 ms para cerca de 100 ms e tornar a animação de volta mais curta. A falha fica mais breve, mas continua lá.
  - **(c) Disfarçar a faixa:** no iPhone, pintar o fundo da página no tom claro do céu da fotografia. Quando o Safari pinta a faixa, ela confunde-se com o céu em vez de ser preta. A capa continua a descair 80 px por um instante.
- **Recomendação:** experimentar **(a)** no iPhone real. Se o encaixe se notar, combinar **(b) + (c)**.

## A testar no iPhone real (o simulador não tem toque)

- [ ] Swipe forte durante a abertura: não faz scroll nem corta a abertura.
- [ ] Swipe na frase: a frase pulsa e o vídeo não arranca sem som. Depois, tocar inicia com som.
- [ ] Puxar para baixo no topo durante a abertura e o vídeo: nada recarrega.
- [ ] Fling até ao fundo e efeito elástico no fim.
- [ ] Fling até ao topo (é o B1, para confirmar o quão visível é).
- [ ] Puxar no topo depois do vídeo: repete o vídeo e a página volta ao lugar.

## Melhorias sugeridas (para decidir)

A recomendação de cada uma está na tabela a seguir à lista.

1. **Convite ao scroll depois do vídeo.** Antes do vídeo o scroll estava bloqueado, por isso pode não ser óbvio que agora já se pode descer. O "Ver mais" pode pulsar uma vez quando a capa volta.
2. **Espaço entre "Ativar movimento" e "Mantém premido…" no telemóvel.** Estão demasiado juntos (vê-se no Xiaomi). Bastam uns 6–8 px a mais.
3. **Fim no computador.** A última fotografia ocupa só 40% da largura, no meio de muito preto. Pode ser maior ou de ponta a ponta, como no telemóvel, com o parallax, para um final mais forte.
4. **"Memórias" no computador.** Em ecrãs largos, a frase fica pequena para tanto preto. Pode crescer mais a partir de cerca de 1200 px.
5. **Mesma regra para começar o vídeo em todo o lado.** Hoje, no Android, um swipe na frase inicia o vídeo (o Chrome permite som). No iPhone só o toque o inicia. Opções: manter, ou exigir sempre o toque, por coerência.
6. **"Puxar para rever" é invisível.** Repetir o vídeo puxando no topo funciona, mas ninguém o vai descobrir. Opções: uma pista discreta ao repousar no topo, deixar como surpresa, ou retirar.
7. **Um gesto de fecho no fim da página.** Hoje a página acaba no crédito do fotógrafo. Pode ter uma última linha ("Até 28 de agosto", por exemplo) ou um "↺ Rever o vídeo" discreto.
8. **No computador, a passagem para o preto também apaga os nomes da coluna esquerda.** Pode escurecer só a fotografia e deixar os nomes saírem com o scroll. É um detalhe.

### Recomendação

| # | Melhoria | Recomendação | Porquê |
|---|---|---|---|
| 1 | Deixar claro que é para fazer scroll ("Ver mais") | **Feito**: o texto passou a **"Desliza"** | O aceno foi feito e retirado (animações a mais). Das opções S1 e S2, o Flávio escolheu manter tudo como estava e só trocar a palavra. |
| 2 | Dica da cor ("Mantém premido para ver a cor") | **Feito** (C2 ajustada, ver abaixo) | A dica passava despercebida. |
| 3 | Última fotografia maior no computador | **Fazer** | O fim é a última impressão. No telemóvel já é de ponta a ponta. |
| 4 | "Memórias" maiores em ecrãs largos | **Fazer** | O mesmo problema de antes ("muito espaço com pouca coisa"), que agora só se nota no computador. |
| 5 | Mesma regra para começar o vídeo | **Manter como está** | No Android, o swipe começa com som e isso é bom. Obrigar o toque só tornava o Android pior para ficar igual ao iPhone. |
| 6 | "Puxar para rever" invisível | **Manter como está** | É um extra para quem descobre. O "Rever" já existe à vista, e uma pista no ecrã voltaria a encher a capa. |
| 7 | Gesto de fecho no fim da página | **Fazer** | Um "↺ Rever o vídeo" discreto por baixo do crédito fecha o percurso e devolve o vídeo ao centro, como pediste. |
| 8 | No computador, não apagar os nomes ao passar para o preto | **Não fazer** | A passagem para o preto inteiro é mais cinematográfica; os nomes já saem antes. |

**B1:** experimentar a **(a)** (scroll snap) no iPhone real. Se se notar o encaixe, usar **(b) + (c)**.

**Pacote recomendado para a próxima ronda:** B1 (a) + melhorias 1, 2, 3, 4 e 7.

### Melhoria 2: dica da cor (feito)

O manter premido para revelar a cor passa despercebido. A dica é um rótulo de 12 px em maiúsculas, colado ao "Ativar movimento", e lê-se como mais um controlo.

| Opção | O que é | Avaliação |
|---|---|---|
| A | Como está | Passa despercebida. |
| B | O rótulo por cima do "Ver mais", à direita (ideia do Flávio) | Equilibra a barra, mas no telemóvel fica colado ao "Ativar movimento" e continua a ser um rótulo pequeno. |
| C1 | Uma frase na voz do "Toca para ver o nosso vídeo" (itálico, com a sombra nas letras), centrada acima dos controlos: *"Mantém o dedo na fotografia para a ver a cores"* | **Recomendada.** É o mesmo gesto da primeira frase, que as pessoas já aprenderam a seguir. Desaparece depois do primeiro toque longo. |
| C2 | Como C1, com o "Ativar movimento" no canto superior esquerdo | Não resulta: lá em cima o botão desaparece contra o céu claro e compete com os nomes. |

**Escolha do Flávio:** C2 ajustada. O "Ativar movimento" não vai para o topo: fica **centrado por cima da frase**, e o botão foi redesenhado mais delicado. Sem a demonstração de cor, para não somar animações.

**Como ficou (só no telemóvel):**
- Depois do primeiro vídeo, centrado acima de "Rever" / "Ver mais", aparece primeiro o **"Ativar movimento"**: sem cápsula nem fundo, com um ícone fino de nível (um anel com um ponto), letras pequenas espaçadas e um sublinhado subtil.
- Por baixo, a frase *"Mantém o dedo na fotografia para a ver a cores"*, em itálico, com a sombra nas letras e sem animação própria.
- A frase sai depois do primeiro toque longo; o botão fica exatamente onde estava (verificado: 0 px de deslocação).
- No computador mantém-se a dica pequena antiga ("Mantém o clique…"), porque lá não há "Ativar movimento".
- Imagem (temporária): `scratchpad/dica-cor-nova.png`.

**Recomendação original (não escolhida):** C1, mais uma demonstração. Quando a frase aparece, a fotografia ganha cor devagar durante ~1,5 s e volta ao preto e branco, uma única vez: mostra o que acontece em vez de o explicar. No computador, o texto seria "Mantém o clique na fotografia para a ver a cores".

Imagens das quatro opções (temporárias): `scratchpad/dica-cor-opcoes.png`.

### Melhoria 1: deixar claro que é para fazer scroll (feito: "Desliza")

O aceno do "Ver mais" foi feito e depois retirado (animações a mais). Objetivo do Flávio: que se perceba que é para **fazer scroll** e não para clicar.

| Opção | O que é | Avaliação |
|---|---|---|
| S0 | Como está: "Ver mais" com uma linha vertical **ao lado**, que se desenha e recolhe | A linha ao lado lê-se como um separador, não como "para baixo". |
| S1 | "Ver mais" com a mesma linha **por baixo**, a escorrer para baixo | **Recomendada.** É o sinal universal de "desce", não precisa de palavras e não acrescenta animação (reaproveita a linha que já existe). Faz eco do traço por baixo do "Toca para ver o nosso vídeo". |
| S2 | "Ver mais" e, por baixo, em pequeno: **"desliza ↓"**, sem linha | A mais explícita, com uma instrução escrita e sem nenhuma animação. Em português de Portugal, "desliza" é mais natural do que "scroll". |

Imagem (temporária): `scratchpad/ver-mais-s1-s2.png`.

**Escolha do Flávio:** nem S1 nem S2. Fica tudo como estava (a linha ao lado), só o texto muda de "Ver mais" para **"Desliza"**.

