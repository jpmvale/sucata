import type { ModuloSintonia } from '../tipos.js';
import type { Rng } from '../rng.js';

/**
 * Sintonia: o visor mostra uma palavra (só Chiado vê). O manual traduz a
 * palavra numa frequência de 1 a 12. Breu gira o seletor contando os
 * entalhes (não há números para ele) e transmite.
 *
 * As palavras são parecidas de propósito: soletrar com cuidado faz parte.
 */
export const FREQUENCIAS: Readonly<Record<string, number>> = {
  BRASA: 7,
  BRISA: 3,
  BRUMA: 11,
  PRUMO: 5,
  PRATA: 9,
  PRAIA: 2,
  TRAMA: 12,
  TRAVA: 4,
  CRAVO: 8,
  CRAVA: 1,
  GRAMA: 10,
  GRAVE: 6,
};

export const PALAVRAS_DE_SINTONIA = Object.keys(FREQUENCIAS);
export const ENTALHES = 12;

export function gerarSintonia(rng: Rng, id: string): ModuloSintonia {
  const palavra = rng.pick(PALAVRAS_DE_SINTONIA);
  return { tipo: 'SINTONIA', id, palavra, alvo: FREQUENCIAS[palavra]!, resolvido: false };
}
