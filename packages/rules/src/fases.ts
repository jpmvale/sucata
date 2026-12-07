import type { TipoModulo } from './tipos.js';

export type ReceitaModulo =
  | { tipo: 'FIOS'; fios: readonly number[] }
  | { tipo: 'GLIFOS' }
  | { tipo: 'SINTONIA' }
  | { tipo: 'PULSO'; etapas: number };

export interface Fase {
  numero: number;
  nome: string;
  resumo: string;
  /** Segundos no relógio. */
  tempo: number;
  /** Quantas falhas o núcleo aguenta: na seguinte, explode. */
  maxFalhas: number;
  modulos: readonly ReceitaModulo[];
  /** Módulos que aparecem pela primeira vez aqui: o briefing explica estes em detalhe. */
  novos: readonly TipoModulo[];
}

/**
 * A campanha: cada fase pede mais etapas de conversa entre os três.
 *
 * `fios` é a lista de quantidades possíveis para aquele módulo de fios; a
 * partida sorteia uma.
 */
export const FASES: readonly Fase[] = [
  {
    numero: 1, nome: 'Primeiro contato', tempo: 300, maxFalhas: 3,
    resumo: 'Um módulo de fios. Aprendam a passar a informação de um robô para o outro.',
    modulos: [{ tipo: 'FIOS', fios: [3] }],
    novos: ['FIOS'],
  },
  {
    numero: 2, nome: 'Faísca', tempo: 300, maxFalhas: 3,
    resumo: 'Fios com mais regras e o primeiro painel de glifos: descrever símbolos sem nome.',
    modulos: [{ tipo: 'FIOS', fios: [4] }, { tipo: 'GLIFOS' }],
    novos: ['GLIFOS'],
  },
  {
    numero: 3, nome: 'Estática', tempo: 270, maxFalhas: 3,
    resumo: 'Glifos e o seletor de sintonia: soletrar e contar entalhes no escuro.',
    modulos: [{ tipo: 'GLIFOS' }, { tipo: 'SINTONIA' }],
    novos: ['SINTONIA'],
  },
  {
    numero: 4, nome: 'Curto-circuito', tempo: 300, maxFalhas: 3,
    resumo: 'O pulso pisca uma sequência que cresce, e cada erro muda a tabela.',
    modulos: [{ tipo: 'FIOS', fios: [5] }, { tipo: 'PULSO', etapas: 3 }],
    novos: ['PULSO'],
  },
  {
    numero: 5, nome: 'Pane geral', tempo: 390, maxFalhas: 2,
    resumo: 'Os quatro módulos ao mesmo tempo. Dividam a atenção sem perder o fio.',
    modulos: [{ tipo: 'FIOS', fios: [5, 6] }, { tipo: 'GLIFOS' }, { tipo: 'SINTONIA' }, { tipo: 'PULSO', etapas: 4 }],
    novos: [],
  },
  {
    numero: 6, nome: 'Núcleo vermelho', tempo: 420, maxFalhas: 1,
    resumo: 'Cinco módulos, pulso longo e só um erro permitido. O ferro-velho inteiro depende de vocês.',
    modulos: [
      { tipo: 'FIOS', fios: [6] },
      { tipo: 'GLIFOS' },
      { tipo: 'SINTONIA' },
      { tipo: 'PULSO', etapas: 5 },
      { tipo: 'FIOS', fios: [4, 5] },
    ],
    novos: [],
  },
];

export const TOTAL_FASES = FASES.length;

export function fase(numero: number): Fase {
  const f = FASES[numero - 1];
  if (!f) throw new Error(`fase ${numero} não existe`);
  return f;
}

/** Penalidade de tempo por falha, em ms: além de contar, o erro custa relógio. */
export const PENALIDADE_MS = 15_000;
