/**
 * Acaso determinístico: a mesma semente gera o mesmo núcleo.
 *
 * O motor não sorteia sozinho (nada de `Math.random`): a semente entra por
 * parâmetro, o que torna cada partida reproduzível num teste.
 */

export interface Rng {
  /** Número em [0, 1). */
  next(): number;
  /** Inteiro em [0, n). */
  int(n: number): number;
  pick<T>(itens: readonly T[]): T;
  shuffle<T>(itens: readonly T[]): T[];
}

/** cyrb53 reduzido a 32 bits: espalha bem sementes parecidas ("a1", "a2"). */
function hash(texto: string): number {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < texto.length; i++) {
    const c = texto.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  return h1 >>> 0;
}

export function criarRng(semente: string): Rng {
  let estado = hash(semente) || 1;
  const next = (): number => {
    // mulberry32
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n: number): number => Math.floor(next() * n);
  return {
    next,
    int,
    pick: (itens) => itens[int(itens.length)]!,
    shuffle(itens) {
      const copia = [...itens];
      for (let i = copia.length - 1; i > 0; i--) {
        const j = int(i + 1);
        [copia[i], copia[j]] = [copia[j]!, copia[i]!];
      }
      return copia;
    },
  };
}
