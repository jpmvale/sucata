import { ENTALHES } from './modulos/sintonia.js';
import type { Cor, EstadoPartida, Modulo, Papel, Partida, TipoModulo } from './tipos.js';

/**
 * O que cada robô percebe do núcleo. É AQUI que a deficiência de cada um
 * vira regra: o servidor só manda a cada pessoa a visão do seu papel, então
 * não há como "espiar" pelo código do navegador.
 *
 * - Breu (sem câmera): formas e posições. Nenhuma cor, símbolo ou palavra.
 * - Chiado (sem receptor): o núcleo inteiro, com a série.
 * - Lacre (sem alto-falante): só quais módulos existem e quais já caíram.
 *
 * Nenhum papel recebe a resposta. Quando a partida acaba, todos recebem a
 * visão completa: a revisão do que aconteceu é parte do aprendizado.
 */

interface Base { id: string; resolvido: boolean }

export type VisaoModulo =
  | (Base & { tipo: 'FIOS'; quantos: number; cortados: boolean[]; fios: Cor[] | null })
  | (Base & { tipo: 'GLIFOS'; apertados: boolean[]; glifos: number[] | null })
  | (Base & { tipo: 'SINTONIA'; entalhes: number; palavra: string | null })
  | (Base & { tipo: 'PULSO'; etapa: number; etapas: number; entrada: number; lampadas: Cor[] | null; piscando: Cor[] | null })
  | (Base & { tipo: TipoModulo; oculto: true });

export interface VisaoPartida {
  fase: number;
  papel: Papel;
  estado: EstadoPartida;
  motivo: Partida['motivo'];
  falhas: number;
  maxFalhas: number;
  inicioEm: number;
  prazoEm: number;
  fimEm: number | null;
  /** Só Chiado lê a carcaça (e todos, depois do fim). */
  serie: string | null;
  modulos: VisaoModulo[];
}

export function visaoPara(p: Partida, papel: Papel): VisaoPartida {
  const fim = p.estado !== 'JOGANDO';
  const vePainel = fim || papel === 'CHIADO';
  return {
    fase: p.fase,
    papel,
    estado: p.estado,
    motivo: p.motivo,
    falhas: p.falhas,
    maxFalhas: p.maxFalhas,
    inicioEm: p.inicioEm,
    prazoEm: p.prazoEm,
    fimEm: p.fimEm,
    serie: vePainel ? p.serie : null,
    modulos: p.modulos.map((m) => visaoModulo(m, fim ? 'TUDO' : papel)),
  };
}

function visaoModulo(m: Modulo, quem: Papel | 'TUDO'): VisaoModulo {
  const base = { id: m.id, resolvido: m.resolvido };
  if (quem === 'LACRE') return { ...base, tipo: m.tipo, oculto: true };
  const ve = quem === 'CHIADO' || quem === 'TUDO';
  switch (m.tipo) {
    case 'FIOS':
      return { ...base, tipo: 'FIOS', quantos: m.fios.length, cortados: [...m.cortados], fios: ve ? [...m.fios] : null };
    case 'GLIFOS':
      return { ...base, tipo: 'GLIFOS', apertados: [...m.apertados], glifos: ve ? [...m.glifos] : null };
    case 'SINTONIA':
      return { ...base, tipo: 'SINTONIA', entalhes: ENTALHES, palavra: ve ? m.palavra : null };
    case 'PULSO':
      return {
        ...base,
        tipo: 'PULSO',
        etapa: m.etapa,
        etapas: m.sequencia.length,
        entrada: m.entrada,
        lampadas: ve ? [...m.lampadas] : null,
        piscando: ve ? m.sequencia.slice(0, quem === 'TUDO' ? m.sequencia.length : m.etapa) : null,
      };
  }
}
