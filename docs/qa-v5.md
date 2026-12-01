# QA da versão por cenas (30 nov a 1 dez 2026)

O código é o do commit `0506328`. Como funciona: [`arquitetura.md`](arquitetura.md). Decisões: [`projeto.md`](projeto.md). Versão de scroll: [`qa-v4.md`](qa-v4.md).

## Bugs

| # | O que se via | Causa | Correção |
|---|---|---|---|
| B16 | Recuar parecia só um fade | O fade de segurança tocava sempre que se recuava antes de a cena soltar (2,9s e 2,7s), com as frases legíveis aos 1,8s; e a capa descia quase metade às escuras | Recuar é o espelho da ida e começa de onde cada parte está; o fade saiu |
| B17 | "Saltar" e deslizar logo: a primeira cena parecia saltar para o fim | O gesto contava enquanto o vídeo se desfazia (1,7s); a cena tocava escondida | Fundido de 0,6s ao saltar; o gesto espera pela capa inteira (`landsAt`) |
| B18 | Linho da folha e sombra por trás do relógio, no último ecrã (iPhone) | O scroll acabava 5px antes de a folha sair, medido no simulador | 3 → 4 é cena: a folha sobe 106% e fica escondida |
| B19 | "Guardem esta data" lento a acabar | As letras só entravam com a fotografia já pousada (3,4s) | Entram enquanto ela pousa (2,5s) |
| B20 | Puxar na capa arrancava o vídeo com som | É o mesmo gesto de recuar | Não toca o vídeo: o "Rever" pisca como o "Saltar" |
| B21 | "Rever o vídeo", no fim, passava pela capa | Corte para a capa antes de o vídeo arrancar | O vídeo funde-se sobre a fotografia da noite |
| B22 | Deitado, a última frase ficava cortada em baixo | O tamanho da letra só dependia da largura | Limite pela altura (13% do ecrã) |
| B23 | Ao voltar às frases, um fio claro à volta da fotografia | O escuro entrava antes de o linho sair (só nas capturas, antes de publicar) | O escuro começa depois |

**Tentado e rejeitado pelo Flávio:** o "Rever" a crescer preso ao dedo ao puxar (parecia preso).

**Lição:** os testes esperavam 4 a 5s entre gestos e não apanharam B16 nem B17. Testar sempre com pressa: gesto logo após "Saltar", recuar a 0,1, 0,5, 1 e 2s.

## Testes

O Xiaomi, o iPhone e o motor do Safari correram numa cópia com o mesmo motor, antes de o código passar para o projeto; alguns foram repetidos lá. Só os marcados com * correram depois da última mudança (a piscadela do "Rever").

| Onde | O quê | Resultado |
|---|---|---|
| Xiaomi (Chrome)* | 25 verificações, toques pelo Chrome, gestos ao acaso | 25/25; cenas a 90 fps; 0 saltos |
| iPhone, simulador, filmado* | A piscadela | Certa |
| iPhone, simulador, filmado | Percurso, viragens a meio, 3 arranques a frio com "Saltar", rotação, relógio, fundido do fim | Certo |
| Motor do Safari (Playwright) | 36 viragens a meio em computador e 36 em telemóvel | 0 saltos, posições finais certas |
| Chrome* | Idas, voltas, 36 viragens a meio, "Saltar" com pressa, puxar | Tudo passa |
| Chrome* | Roda, trackpad simulado, teclas, redimensionar a meio, "Rever" | Passa; o "no jumps" falha só por redimensionar a janela |
| Chrome* | Gestos ao acaso (390×844) | 0 saltos, 0 sem resposta |
| Chrome | Gestos ao acaso em 7 tamanhos; 10 tamanhos de ecrã; zoom com dois dedos | 0 saltos; nada cortado; certo |
| Chrome | Vídeo do fim lento, em falta, saltado a meio, tocado duas vezes | Certo |
| Versão de scroll (`?scroll`) | 34 verificações, antes da piscadela | 33: a que falha é o puxar, retirado de propósito |
| iPhone do Flávio | Cenas, recuos, "Saltar", topo do último ecrã, "Rever" | Validado |

## Por resolver ou por testar

- Abrir a partir de um link do WhatsApp; Safari do Mac em janela; trackpad real.
- **Congelamento a frio:** uma vez, no simulador, com o Mac muito carregado e o código anterior, a capa congelou e saltou para as frases. A troca do ficheiro de vídeo não era a causa (experimentado no Chrome). Não voltou.
- **Relógio do iPhone:** tocar nele desce a página 80px; recompõe-se em 2 a 3s.
- **VoiceOver:** os ecrãs que não estão à vista são inertes e só há um controlo para avançar, o "Desliza" da capa. Por avaliar.
- Gestos ao acaso no iPhone: só se fizeram percursos definidos.

## Ferramentas

`~/.local/share/savedate-lab/v7/` (fora do git); as instruções estão no `LEIAME.md` dessa pasta-mãe.
