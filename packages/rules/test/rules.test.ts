import { describe, expect, it } from 'vitest';
import {
  agir, avancar, colunasCom, corEsperada, COLUNAS_DE_GLIFOS, criarPartida, FASES, fioCerto, FREQUENCIAS,
  ordemDosGlifos, PENALIDADE_MS, visaoPara, CORES, type Acao, type Partida, type VisaoModulo,
} from '@sucata/rules';

/**
 * Joga como os três robôs jogariam juntos, sem trapaça: lê a visão de
 * Chiado, aplica o manual e devolve as ações que Breu faria.
 */
function solucao(p: Partida): Acao[] {
  const chiado = visaoPara(p, 'CHIADO');
  const acoes: Acao[] = [];
  for (const m of chiado.modulos as Exclude<VisaoModulo, { oculto: true }>[]) {
    if (m.resolvido) continue;
    switch (m.tipo) {
      case 'FIOS': acoes.push({ tipo: 'CORTAR', modulo: m.id, indice: fioCerto(m.fios!, chiado.serie!) }); break;
      case 'GLIFOS': {
        const coluna = COLUNAS_DE_GLIFOS[colunasCom(m.glifos!)[0]!]!;
        for (const i of ordemDosGlifos(m.glifos!, coluna)) acoes.push({ tipo: 'APERTAR', modulo: m.id, indice: i });
        break;
      }
      case 'SINTONIA': acoes.push({ tipo: 'SINTONIZAR', modulo: m.id, valor: FREQUENCIAS[m.palavra!]! }); break;
      case 'PULSO': break; // tratado à parte: a sequência cresce a cada etapa
    }
  }
  return acoes;
}

function resolverPulso(p: Partida, agora: number): Partida {
  let atual = p;
  for (;;) {
    const m = visaoPara(atual, 'CHIADO').modulos.find((x) => x.tipo === 'PULSO' && !x.resolvido);
    if (!m || m.tipo !== 'PULSO' || 'oculto' in m) return atual;
    const cor = corEsperada(m.piscando![m.entrada]!, atual.serie, atual.falhas);
    const r = agir(atual, 'BREU', { tipo: 'PULSAR', modulo: m.id, indice: m.lampadas!.indexOf(cor) }, agora);
    if (!r.ok) throw new Error(r.motivo);
    expect(r.resultado).not.toBe('FALHA');
    atual = r.partida;
  }
}

describe('fios', () => {
  it('3 fios: pontas iguais cortam o do meio', () => {
    expect(fioCerto(['AZUL', 'PRETO', 'AZUL'], 'AB-1C1')).toBe(1);
  });
  it('3 fios: corta abaixo do preto, ou o primeiro se o preto é o último', () => {
    expect(fioCerto(['PRETO', 'AZUL', 'VERDE'], 'AB-1C1')).toBe(1);
    expect(fioCerto(['AZUL', 'VERDE', 'PRETO'], 'AB-1C1')).toBe(0);
  });
  it('4 fios: série ímpar corta o terceiro', () => {
    expect(fioCerto(['AZUL', 'AZUL', 'VERDE', 'VERDE'], 'AB-1C3')).toBe(2);
    expect(fioCerto(['AZUL', 'AZUL', 'VERDE', 'VERDE'], 'AB-1C2')).toBe(1);
  });
  it('6 fios: amarelo único só vale com vogal na série', () => {
    const fios = ['AMARELO', 'AZUL', 'AZUL', 'PRETO', 'PRETO', 'VERDE'] as const;
    expect(fioCerto(fios, 'AB-1C2')).toBe(0);
    expect(fioCerto(fios, 'BC-1D2')).toBe(1);
  });
});

describe('glifos', () => {
  it('toda instância gerada tem exatamente uma coluna possível', () => {
    for (let i = 0; i < 300; i++) {
      const p = criarPartida(`g${i}`, 2, 0);
      const m = p.modulos.find((x) => x.tipo === 'GLIFOS');
      if (m?.tipo !== 'GLIFOS') throw new Error('sem glifos');
      expect(colunasCom(m.glifos)).toHaveLength(1);
    }
  });
});

describe('partida', () => {
  it.each(FASES.map((f) => f.numero))('fase %i: jogando certo, o núcleo é desarmado', (numero) => {
    for (let s = 0; s < 40; s++) {
      let p = criarPartida(`semente-${s}`, numero, 1_000);
      for (const acao of solucao(p)) {
        const r = agir(p, 'BREU', acao, 2_000);
        if (!r.ok) throw new Error(r.motivo);
        expect(r.resultado).not.toBe('FALHA');
        p = r.partida;
      }
      p = resolverPulso(p, 2_000);
      expect(p.estado).toBe('DESARMADA');
    }
  });

  it('só Breu mexe no núcleo', () => {
    const p = criarPartida('x', 1, 0);
    const r = agir(p, 'CHIADO', { tipo: 'CORTAR', modulo: 'm1', indice: 0 }, 10);
    expect(r).toEqual({ ok: false, motivo: 'SO_BREU_MEXE' });
  });

  it('falha custa tempo e, passando do limite, explode', () => {
    let p = criarPartida('falhas', 1, 0);
    const m = p.modulos[0];
    if (m?.tipo !== 'FIOS') throw new Error();
    const errados = [0, 1, 2].filter((i) => i !== fioCerto(m.fios, p.serie));
    const r1 = agir(p, 'BREU', { tipo: 'CORTAR', modulo: 'm1', indice: errados[0]! }, 10);
    if (!r1.ok) throw new Error();
    expect(r1.resultado).toBe('FALHA');
    expect(r1.partida.prazoEm).toBe(p.prazoEm - PENALIDADE_MS);
    p = { ...r1.partida, falhas: r1.partida.maxFalhas };
    const r2 = agir(p, 'BREU', { tipo: 'CORTAR', modulo: 'm1', indice: errados[1]! }, 20);
    if (!r2.ok) throw new Error();
    expect(r2.resultado).toBe('EXPLODIU');
    expect(r2.partida.motivo).toBe('FALHAS');
  });

  it('o relógio zerado explode o núcleo', () => {
    const p = criarPartida('tempo', 1, 0);
    expect(avancar(p, p.prazoEm - 1).estado).toBe('JOGANDO');
    const fim = avancar(p, p.prazoEm);
    expect(fim.estado).toBe('EXPLODIU');
    expect(fim.motivo).toBe('TEMPO');
  });

  it('a mesma semente gera o mesmo núcleo', () => {
    expect(criarPartida('igual', 5, 0)).toEqual(criarPartida('igual', 5, 0));
  });
});

describe('visão por papel', () => {
  const p = criarPartida('visao', 6, 0);
  const texto = (papel: 'BREU' | 'CHIADO' | 'LACRE') => JSON.stringify(visaoPara(p, papel));

  it('Breu não recebe cor, palavra, símbolo nem série', () => {
    const breu = texto('BREU');
    for (const cor of CORES) expect(breu).not.toContain(cor);
    for (const palavra of Object.keys(FREQUENCIAS)) expect(breu).not.toContain(palavra);
    expect(breu).not.toContain(p.serie);
    expect(breu).not.toMatch(/"glifos":\[/);
  });

  it('Lacre não recebe nada do painel', () => {
    const lacre = texto('LACRE');
    for (const cor of CORES) expect(lacre).not.toContain(cor);
    expect(lacre).not.toContain(p.serie);
    expect(lacre).not.toContain('quantos');
  });

  it('ninguém recebe a resposta', () => {
    for (const papel of ['BREU', 'CHIADO', 'LACRE'] as const) {
      expect(texto(papel)).not.toMatch(/"(ordem|alvo|sequencia)"/);
    }
  });

  it('Chiado vê só o trecho do pulso da etapa atual', () => {
    const v = visaoPara(p, 'CHIADO').modulos.find((m) => m.tipo === 'PULSO');
    if (v?.tipo !== 'PULSO' || 'oculto' in v) throw new Error();
    expect(v.piscando).toHaveLength(1);
  });
});
