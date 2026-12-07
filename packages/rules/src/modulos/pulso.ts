import type { Cor, ModuloPulso } from '../tipos.js';
import type { Rng } from '../rng.js';
import { serieTemVogal } from '../serie.js';

/**
 * Pulso: as lâmpadas piscam uma sequência que cresce a cada etapa. Para cada
 * cor que pisca, Breu precisa tocar a lâmpada de OUTRA cor, dada pela tabela
 * do manual — e a tabela muda com a série e com as falhas do núcleo.
 *
 * Breu não vê pisca nenhum. Chiado vê as cores. Lacre traduz.
 */
export const CORES_DO_PULSO = ['VERMELHO', 'AZUL', 'VERDE', 'AMARELO'] as const satisfies readonly Cor[];
export type CorDoPulso = (typeof CORES_DO_PULSO)[number];

type Tabela = Readonly<Record<CorDoPulso, CorDoPulso>>;

/** `[comVogal][falhas 0, 1, 2+]`. O manual imprime exatamente isto. */
export const TABELAS_DO_PULSO: Readonly<Record<'COM_VOGAL' | 'SEM_VOGAL', readonly Tabela[]>> = {
  COM_VOGAL: [
    { VERMELHO: 'AZUL', AZUL: 'VERMELHO', VERDE: 'AMARELO', AMARELO: 'VERDE' },
    { VERMELHO: 'AMARELO', AZUL: 'VERDE', VERDE: 'AZUL', AMARELO: 'VERMELHO' },
    { VERMELHO: 'VERDE', AZUL: 'VERMELHO', VERDE: 'AMARELO', AMARELO: 'AZUL' },
  ],
  SEM_VOGAL: [
    { VERMELHO: 'VERDE', AZUL: 'AMARELO', VERDE: 'VERMELHO', AMARELO: 'AZUL' },
    { VERMELHO: 'AZUL', AZUL: 'VERDE', VERDE: 'AMARELO', AMARELO: 'VERMELHO' },
    { VERMELHO: 'AMARELO', AZUL: 'AZUL', VERDE: 'VERDE', AMARELO: 'VERMELHO' },
  ],
};

export function corEsperada(piscou: Cor, serie: string, falhas: number): CorDoPulso {
  const tabela = TABELAS_DO_PULSO[serieTemVogal(serie) ? 'COM_VOGAL' : 'SEM_VOGAL'][Math.min(falhas, 2)]!;
  return tabela[piscou as CorDoPulso];
}

export function gerarPulso(rng: Rng, id: string, etapas: number): ModuloPulso {
  return {
    tipo: 'PULSO',
    id,
    lampadas: rng.shuffle(CORES_DO_PULSO),
    sequencia: Array.from({ length: etapas }, () => rng.pick(CORES_DO_PULSO)),
    etapa: 1,
    entrada: 0,
    resolvido: false,
  };
}
