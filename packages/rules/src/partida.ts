import { fase as faseDe, PENALIDADE_MS } from './fases.js';
import { criarRng } from './rng.js';
import { gerarSerie } from './serie.js';
import { fioCerto, gerarFios } from './modulos/fios.js';
import { gerarGlifos } from './modulos/glifos.js';
import { ENTALHES, gerarSintonia } from './modulos/sintonia.js';
import { corEsperada, gerarPulso } from './modulos/pulso.js';
import type { Acao, Modulo, Papel, Partida, ResultadoAcao } from './tipos.js';

/**
 * O motor de uma partida. Puro: o tempo (`agora`) e o acaso (`semente`) entram
 * por parâmetro, e toda função devolve uma partida nova.
 */

export function criarPartida(semente: string, numeroDaFase: number, agora: number): Partida {
  const f = faseDe(numeroDaFase);
  const rng = criarRng(`${semente}:${numeroDaFase}`);
  const serie = gerarSerie(rng);
  const modulos: Modulo[] = f.modulos.map((receita, i) => {
    const id = `m${i + 1}`;
    switch (receita.tipo) {
      case 'FIOS': return gerarFios(rng, id, rng.pick(receita.fios));
      case 'GLIFOS': return gerarGlifos(rng, id);
      case 'SINTONIA': return gerarSintonia(rng, id);
      case 'PULSO': return gerarPulso(rng, id, receita.etapas);
    }
  });
  return {
    semente,
    fase: numeroDaFase,
    serie,
    modulos,
    falhas: 0,
    maxFalhas: f.maxFalhas,
    inicioEm: agora,
    prazoEm: agora + f.tempo * 1000,
    estado: 'JOGANDO',
    fimEm: null,
    motivo: null,
  };
}

export type ResultadoDeAgir =
  | { ok: true; partida: Partida; resultado: ResultadoAcao; modulo: string }
  | { ok: false; motivo: 'SO_BREU_MEXE' | 'PARTIDA_ACABOU' | 'MODULO_INEXISTENTE' | 'MODULO_RESOLVIDO' | 'ACAO_INVALIDA' };

/** O relógio venceu? Chamado pela sala a cada batida e antes de cada ação. */
export function avancar(p: Partida, agora: number): Partida {
  if (p.estado !== 'JOGANDO' || agora < p.prazoEm) return p;
  return { ...p, estado: 'EXPLODIU', motivo: 'TEMPO', fimEm: p.prazoEm };
}

export function agir(partida: Partida, papel: Papel, acao: Acao, agora: number): ResultadoDeAgir {
  const p = avancar(partida, agora);
  if (p.estado !== 'JOGANDO') return { ok: false, motivo: 'PARTIDA_ACABOU' };
  if (papel !== 'BREU') return { ok: false, motivo: 'SO_BREU_MEXE' };

  const indice = p.modulos.findIndex((m) => m.id === acao.modulo);
  const modulo = p.modulos[indice];
  if (!modulo) return { ok: false, motivo: 'MODULO_INEXISTENTE' };
  if (modulo.resolvido) return { ok: false, motivo: 'MODULO_RESOLVIDO' };

  const tentativa = aplicar(modulo, acao, p);
  if (!tentativa) return { ok: false, motivo: 'ACAO_INVALIDA' };

  const modulos = p.modulos.map((m, i) => (i === indice ? tentativa.modulo : m));
  let nova: Partida = { ...p, modulos };

  if (!tentativa.certo) {
    const falhas = p.falhas + 1;
    nova = { ...nova, falhas, prazoEm: Math.max(agora, p.prazoEm - PENALIDADE_MS) };
    if (falhas > p.maxFalhas) {
      return { ok: true, partida: { ...nova, estado: 'EXPLODIU', motivo: 'FALHAS', fimEm: agora }, resultado: 'EXPLODIU', modulo: modulo.id };
    }
    return { ok: true, partida: nova, resultado: 'FALHA', modulo: modulo.id };
  }

  if (modulos.every((m) => m.resolvido)) {
    return { ok: true, partida: { ...nova, estado: 'DESARMADA', fimEm: agora }, resultado: 'DESARMADA', modulo: modulo.id };
  }
  return { ok: true, partida: nova, resultado: tentativa.modulo.resolvido ? 'MODULO_RESOLVIDO' : 'ACERTO', modulo: modulo.id };
}

/** Aplica a ação num módulo. `null` = ação que não cabe neste módulo. */
function aplicar(m: Modulo, a: Acao, p: Partida): { modulo: Modulo; certo: boolean } | null {
  switch (m.tipo) {
    case 'FIOS': {
      if (a.tipo !== 'CORTAR' || !inteiroEntre(a.indice, 0, m.fios.length - 1) || m.cortados[a.indice]) return null;
      const certo = a.indice === fioCerto(m.fios, p.serie);
      const cortados = m.cortados.map((c, i) => c || i === a.indice);
      return { modulo: { ...m, cortados, resolvido: certo }, certo };
    }
    case 'GLIFOS': {
      if (a.tipo !== 'APERTAR' || !inteiroEntre(a.indice, 0, 3) || m.apertados[a.indice]) return null;
      const feitos = m.apertados.filter(Boolean).length;
      const certo = m.ordem[feitos] === a.indice;
      if (!certo) return { modulo: m, certo };
      const apertados = m.apertados.map((x, i) => x || i === a.indice);
      return { modulo: { ...m, apertados, resolvido: apertados.every(Boolean) }, certo };
    }
    case 'SINTONIA': {
      if (a.tipo !== 'SINTONIZAR' || !inteiroEntre(a.valor, 1, ENTALHES)) return null;
      const certo = a.valor === m.alvo;
      return { modulo: { ...m, resolvido: certo }, certo };
    }
    case 'PULSO': {
      if (a.tipo !== 'PULSAR' || !inteiroEntre(a.indice, 0, 3)) return null;
      const piscou = m.sequencia[m.entrada]!;
      const certo = m.lampadas[a.indice] === corEsperada(piscou, p.serie, p.falhas);
      if (!certo) return { modulo: { ...m, entrada: 0 }, certo };
      const entrada = m.entrada + 1;
      if (entrada < m.etapa) return { modulo: { ...m, entrada }, certo };
      if (m.etapa >= m.sequencia.length) return { modulo: { ...m, entrada, resolvido: true }, certo };
      return { modulo: { ...m, etapa: m.etapa + 1, entrada: 0 }, certo };
    }
  }
}

function inteiroEntre(x: number, min: number, max: number): boolean {
  return Number.isInteger(x) && x >= min && x <= max;
}

/** Segundos restantes, arredondados para cima, nunca negativos. */
export function restante(p: Partida, agora: number): number {
  const fim = p.estado === 'JOGANDO' ? agora : (p.fimEm ?? agora);
  return Math.max(0, Math.ceil((p.prazoEm - fim) / 1000));
}
