import type { ModuloGlifos } from '../tipos.js';
import type { Rng } from '../rng.js';

/**
 * Glifos: 4 teclas com símbolos gravados. O manual tem colunas de símbolos;
 * só uma coluna tem os 4 da tecla, e a ordem de apertar é a ordem da coluna.
 *
 * Breu vê só 4 teclas lisas. Chiado vê os símbolos e precisa DESCREVER cada
 * um por escrito (não há nome no símbolo). Lacre acha a coluna e sinaliza as
 * posições na ordem.
 *
 * Cada glifo é uma forma com uma marca: `id = forma * 4 + marca`.
 */
export const FORMAS = ['CIRCULO', 'TRIANGULO', 'QUADRADO', 'LOSANGO', 'HEXAGONO', 'LUA'] as const;
export const MARCAS = ['PONTO', 'TRACO', 'ANEL', 'XIS'] as const;
export const TOTAL_GLIFOS = FORMAS.length * MARCAS.length;

export const formaDe = (glifo: number) => FORMAS[Math.floor(glifo / MARCAS.length)]!;
export const marcaDe = (glifo: number) => MARCAS[glifo % MARCAS.length]!;

/** As colunas do manual. Mudar aqui muda o manual também (ele lê daqui). */
export const COLUNAS_DE_GLIFOS: readonly (readonly number[])[] = [
  [0, 7, 13, 18, 3, 22, 9],
  [5, 13, 1, 20, 7, 16, 11],
  [2, 19, 9, 14, 23, 5, 18],
  [10, 4, 22, 1, 15, 19, 6],
  [12, 17, 3, 8, 21, 14, 20],
];

/** As colunas que têm os 4 glifos. Uma instância válida tem exatamente uma. */
export function colunasCom(glifos: readonly number[]): number[] {
  return COLUNAS_DE_GLIFOS.flatMap((coluna, i) => (glifos.every((g) => coluna.includes(g)) ? [i] : []));
}

/** Posições (0..3) na ordem em que aparecem na coluna. */
export function ordemDosGlifos(glifos: readonly number[], coluna: readonly number[]): number[] {
  return glifos
    .map((g, posicao) => ({ posicao, lugar: coluna.indexOf(g) }))
    .sort((a, b) => a.lugar - b.lugar)
    .map((x) => x.posicao);
}

export function gerarGlifos(rng: Rng, id: string): ModuloGlifos {
  for (;;) {
    const coluna = rng.pick(COLUNAS_DE_GLIFOS);
    const glifos = rng.shuffle(coluna).slice(0, 4);
    if (colunasCom(glifos).length !== 1) continue;
    return {
      tipo: 'GLIFOS',
      id,
      glifos,
      ordem: ordemDosGlifos(glifos, coluna),
      apertados: [false, false, false, false],
      resolvido: false,
    };
  }
}
