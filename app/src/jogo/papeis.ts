import type { Papel, TipoModulo } from '@sucata/rules';

/** Quem é cada robô, em texto. O que cada um RECEBE é decidido no servidor. */
export const ROBOS: Record<Papel, { nome: string; defeito: string; resumo: string; pode: string[]; naoPode: string[] }> = {
  BREU: {
    nome: 'Breu',
    defeito: 'câmera queimada',
    resumo: 'O único com garras no núcleo. Corta, aperta e gira, mas enxerga tudo em silhueta: sem cores, sem símbolos, sem palavras.',
    pode: ['Mexer no núcleo', 'Escrever no rádio', 'Ler o rádio', 'Ver e mandar sinais'],
    naoPode: ['Ver cores, símbolos e palavras'],
  },
  CHIADO: {
    nome: 'Chiado',
    defeito: 'receptor queimado',
    resumo: 'Enxerga o núcleo inteiro, com cores, símbolos e a série da carcaça. Escreve no rádio, mas não consegue ler o que os outros escrevem.',
    pode: ['Ver o núcleo inteiro e a série', 'Escrever no rádio', 'Ver e mandar sinais'],
    naoPode: ['Ler o rádio', 'Mexer no núcleo'],
  },
  LACRE: {
    nome: 'Lacre',
    defeito: 'alto-falante queimado',
    resumo: 'Guarda o Manual de Desarme e lê o rádio, mas não vê o núcleo. Durante a partida só responde com sinais: números, sim, não e setas.',
    pode: ['Ler o Manual de Desarme', 'Ler o rádio', 'Ver e mandar sinais'],
    naoPode: ['Escrever no rádio', 'Ver o núcleo', 'Mexer no núcleo'],
  },
};

export const NOME_DO_SINAL: Record<string, string> = {
  SIM: '✓', NAO: '✗', CIMA: '↑', BAIXO: '↓', ESQUERDA: '←', DIREITA: '→', ESPERA: '✋', REPETE: '↻', PRONTO: 'OK',
};
export const rotuloSinal = (s: string) => NOME_DO_SINAL[s] ?? s;
export const DESCRICAO_DO_SINAL: Record<string, string> = {
  SIM: 'sim', NAO: 'não', CIMA: 'cima', BAIXO: 'baixo', ESQUERDA: 'esquerda', DIREITA: 'direita', ESPERA: 'espera', REPETE: 'repete', PRONTO: 'pronto',
};

/** O briefing de cada módulo: o que cada robô percebe e faz. */
export const TUTORIAL: Record<TipoModulo, { titulo: string; ideia: string; papel: Record<Papel, string>; fluxo: string }> = {
  FIOS: {
    titulo: 'Fios',
    ideia: 'De 3 a 6 fios coloridos. Só um pode ser cortado: o manual diz qual.',
    papel: {
      BREU: 'Você sente os fios, de cima para baixo, mas não as cores. Toque num fio para cortá-lo. Cortar o errado é falha.',
      CHIADO: 'Escreva as cores dos fios de cima para baixo e a série da carcaça. Algumas regras usam o último dígito ou se há vogal.',
      LACRE: 'Abra a tabela pela quantidade de fios e use a PRIMEIRA regra que valer. Sinalize a posição do fio (1 é o de cima).',
    },
    fluxo: 'Chiado descreve → Lacre consulta → Lacre sinaliza o número → Breu corta.',
  },
  GLIFOS: {
    titulo: 'Glifos',
    ideia: 'Quatro teclas com símbolos gravados, que precisam ser apertadas numa ordem.',
    papel: {
      BREU: 'Quatro teclas lisas: 1 e 2 em cima, 3 e 4 embaixo. Aperte na ordem que Lacre sinalizar. A certa afunda; a errada é falha.',
      CHIADO: 'Cada símbolo é uma forma com uma marca dentro (ponto, traço, anel ou xis). Descreva pela posição: "1 losango com xis".',
      LACRE: 'O manual tem 5 colunas de símbolos e só uma tem os quatro. A ordem é a da coluna, de cima para baixo. Sinalize as posições, uma por vez.',
    },
    fluxo: 'Chiado descreve os 4 → Lacre acha a coluna → sinaliza as posições na ordem → Breu aperta.',
  },
  SINTONIA: {
    titulo: 'Sintonia',
    ideia: 'Um visor com uma palavra e um seletor de 12 frequências.',
    papel: {
      BREU: 'O seletor tem 12 entalhes, sem números. Gire com ◀ ▶ contando a partir do primeiro e aperte Transmitir. Frequência errada é falha.',
      CHIADO: 'O visor mostra uma palavra. Elas são muito parecidas (BRASA, BRISA, BRUMA…): soletre letra por letra.',
      LACRE: 'Ache a palavra na tabela e sinalize a frequência. Para 10, 11 ou 12, mande os dois dígitos em sequência.',
    },
    fluxo: 'Chiado soletra → Lacre traduz → sinaliza o número → Breu conta entalhes e transmite.',
  },
  PULSO: {
    titulo: 'Pulso',
    ideia: 'Quatro lâmpadas piscam uma sequência que cresce a cada etapa. Para cada cor que pisca, é preciso tocar OUTRA cor.',
    papel: {
      BREU: 'Quatro lâmpadas (1 e 2 em cima, 3 e 4 embaixo). Você não vê os piscas. Toque as posições que Lacre sinalizar. Errar zera a etapa.',
      CHIADO: 'Diga onde está cada cor ("1 azul, 2 verde…") e escreva as cores que piscam, em ordem. A cada etapa a sequência ganha uma cor.',
      LACRE: 'A tabela traduz a cor que piscou na cor a tocar. Ela muda com a vogal na série e com as falhas do núcleo! Converta em posição e sinalize.',
    },
    fluxo: 'Chiado: cores e piscas → Lacre traduz pela tabela → sinaliza posições → Breu toca. Repete a cada etapa.',
  },
};

/** Cores da tela de Chiado (e da revisão no fim). */
export const COR_CSS: Record<string, string> = {
  VERMELHO: '#e5383b',
  AZUL: '#3a86ff',
  AMARELO: '#ffd23f',
  BRANCO: '#f4f1ea',
  PRETO: '#1d1b1a',
  VERDE: '#2fbf71',
};

export const NOME_DA_COR: Record<string, string> = {
  VERMELHO: 'vermelho', AZUL: 'azul', AMARELO: 'amarelo', BRANCO: 'branco', PRETO: 'preto', VERDE: 'verde',
};

export const NOME_DA_FORMA: Record<string, string> = {
  CIRCULO: 'círculo', TRIANGULO: 'triângulo', QUADRADO: 'quadrado', LOSANGO: 'losango', HEXAGONO: 'hexágono', LUA: 'lua',
};
export const NOME_DA_MARCA: Record<string, string> = { PONTO: 'ponto', TRACO: 'traço', ANEL: 'anel', XIS: 'xis' };
