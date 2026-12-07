import type { Cor, ModuloFios } from '../tipos.js';
import { CORES } from '../tipos.js';
import type { Rng } from '../rng.js';
import { serieTemVogal, ultimoDigito } from '../serie.js';

/**
 * Fios: só existe um fio certo para cortar. Chiado vê as cores e a série,
 * Lacre aplica a tabela do manual, Breu corta contando de cima para baixo.
 *
 * As regras abaixo são as mesmas que o manual mostra (`manual.ts`), na mesma
 * ordem: a primeira que valer decide. Índices a partir de 0.
 */
export function fioCerto(fios: readonly Cor[], serie: string): number {
  const n = fios.length;
  const conta = (cor: Cor) => fios.filter((f) => f === cor).length;
  const primeiro = (cor: Cor) => fios.indexOf(cor);
  const ultimo = (cor: Cor) => fios.lastIndexOf(cor);

  if (n === 3) {
    if (fios[0] === fios[2]) return 1;
    const preto = primeiro('PRETO');
    if (preto !== -1) return preto === n - 1 ? 0 : preto + 1;
    return 0;
  }
  if (n === 4) {
    if (conta('VERMELHO') === 1) return primeiro('VERMELHO');
    if (ultimoDigito(serie) % 2 === 1) return 2;
    if (conta('AZUL') > conta('AMARELO')) return ultimo('AZUL');
    return 1;
  }
  if (n === 5) {
    if (conta('BRANCO') === 0) return 3;
    if (conta('PRETO') >= 2) return primeiro('PRETO');
    if (fios[0] === 'VERDE' || fios[0] === 'AMARELO') return n - 1;
    return primeiro('BRANCO');
  }
  if (n === 6) {
    if (conta('AMARELO') === 1 && serieTemVogal(serie)) return primeiro('AMARELO');
    if (fios[2] === 'VERMELHO') return 5;
    if (new Set(fios).size === n) return 4;
    return 1;
  }
  throw new Error(`núcleo com ${n} fios não existe`);
}

export function gerarFios(rng: Rng, id: string, quantidade: number): ModuloFios {
  const fios = Array.from({ length: quantidade }, () => rng.pick(CORES));
  return { tipo: 'FIOS', id, fios, cortados: fios.map(() => false), resolvido: false };
}
