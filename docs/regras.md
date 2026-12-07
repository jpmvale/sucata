# Regras do Sucata

## RN-01 · A equipe

Três pessoas, cada uma num aparelho, cada uma com um robô diferente:

| Robô | Defeito | Percebe | Age |
|---|---|---|---|
| Breu | câmera queimada | o núcleo em silhueta: quantos fios, onde estão as teclas, lâmpadas e entalhes; o que já foi cortado ou apertado | é o único que mexe no núcleo; escreve e lê o rádio |
| Chiado | receptor queimado | o núcleo inteiro: cores, símbolos, palavra do visor, piscas e a série da carcaça | escreve no rádio, mas **não lê** o que os outros escrevem |
| Lacre | alto-falante queimado | o Manual de Desarme e quais módulos existem | lê o rádio; durante a partida **só responde com sinais** |

## RN-02 · Rádio e sinais

- **Rádio**: texto curto (até 140 caracteres). Durante a partida, Lacre não escreve e Chiado
  recebe as mensagens dos outros como chiado. As próprias mensagens Chiado vê.
- **Sinais**: 0–9, sim, não, ↑ ↓ ← →, espera, repete, pronto. Todos mandam, todos veem.
- No **briefing** o rádio é livre para todos: é a hora de combinar a estratégia.
- Regra da casa: durante a partida ninguém fala em voz alta.

## RN-03 · Partida

- O relógio corre desde o fim do briefing. Zerou: explode.
- Ação errada num módulo é **falha**: tira 15 s do relógio. Uma falha além do limite da
  fase: explode.
- Todos os módulos desarmados: vitória. Desarmar a fase N libera a N+1 na sala.
- No fim, o núcleo é revelado para todos.

## RN-04 · Fases

| # | Nome | Tempo | Falhas | Módulos |
|---|---|---|---|---|
| 1 | Primeiro contato | 5:00 | 3 | Fios (3) |
| 2 | Faísca | 5:00 | 3 | Fios (4), Glifos |
| 3 | Estática | 4:30 | 3 | Glifos, Sintonia |
| 4 | Curto-circuito | 5:00 | 3 | Fios (5), Pulso (3 etapas) |
| 5 | Pane geral | 6:30 | 2 | Fios (5 ou 6), Glifos, Sintonia, Pulso (4) |
| 6 | Núcleo vermelho | 7:00 | 1 | Fios (6), Glifos, Sintonia, Pulso (5), Fios (4 ou 5) |

## RN-05 · Série

Formato `AB-3C7`, sempre terminando em dígito. Vogais: A, E, I, O, U.

## RN-06 · Fios

Só um fio é o certo. Primeira regra que valer, posições de cima (1) para baixo:

- **3 fios**: pontas da mesma cor → 2º. Há preto → o fio logo abaixo do primeiro preto (preto
  por último → 1º). Senão → 1º.
- **4 fios**: exatamente um vermelho → o vermelho. Último dígito ímpar → 3º. Mais azuis que
  amarelos → último azul. Senão → 2º.
- **5 fios**: nenhum branco → 4º. Dois ou mais pretos → primeiro preto. 1º fio verde ou
  amarelo → último. Senão → primeiro branco.
- **6 fios**: exatamente um amarelo e série com vogal → o amarelo. 3º fio vermelho → 6º.
  Nenhuma cor repetida → 5º. Senão → 2º.

Cortar o errado é falha e o fio fica cortado.

## RN-07 · Glifos

Quatro teclas (1 e 2 em cima, 3 e 4 embaixo), cada uma com um símbolo: forma (círculo,
triângulo, quadrado, losango, hexágono, lua) com marca (ponto, traço, anel, xis). O manual
tem 5 colunas; exatamente uma contém os quatro. A ordem é a da coluna, de cima para baixo.
Tecla fora de ordem é falha (as já afundadas continuam).

## RN-08 · Sintonia

O visor mostra uma de 12 palavras parecidas. O manual dá a frequência (1–12). Breu conta os
entalhes do seletor e transmite. Frequência errada é falha.

## RN-09 · Pulso

Quatro lâmpadas de cores diferentes. A etapa k pisca as k primeiras cores da sequência.
Para cada cor que piscou, Breu toca a lâmpada da cor que a tabela manda. A tabela depende
de a série ter vogal e do número de falhas **no momento do toque** (0, 1, 2+). Errar é
falha e zera a etapa (a sequência não muda).
