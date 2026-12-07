import type { Rng } from './rng.js';

const LETRAS = 'ABCDEFGHJKLMNPRSTUVXZ';
const VOGAIS = new Set(['A', 'E', 'I', 'O', 'U']);

/** Formato `AB-3C7`: sempre termina em dígito. */
export function gerarSerie(rng: Rng): string {
  const l = () => LETRAS[rng.int(LETRAS.length)]!;
  const d = () => String(rng.int(10));
  return `${l()}${l()}-${d()}${l()}${d()}`;
}

export const ultimoDigito = (serie: string): number => Number(serie.at(-1));
export const serieTemVogal = (serie: string): boolean => [...serie].some((c) => VOGAIS.has(c));
