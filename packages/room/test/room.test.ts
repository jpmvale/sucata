import { describe, expect, it } from 'vitest';
import { applyCommand, createRoom, join, reconnect, tick, viewFor, type Room, type RoomCtx, type RoomResult } from '@sucata/room';
import { fioCerto as certo } from '@sucata/rules';

let n = 0;
const ctx = (now = 1_000): RoomCtx => ({ now, randomSeed: () => 'semente', newId: () => `id${++n}` });

function ok(r: RoomResult): Room {
  if (!r.ok) throw new Error(`${r.code} ${r.motivo}`);
  return r.room;
}

const cmd = (room: Room, id: string, c: unknown, now = 1_000) => applyCommand(room, id, c as never, ctx(now));

function salaCheia(): Room {
  let s = createRoom('ABCDE', { playerId: 'a', apelido: 'Ana' }, ctx());
  s = ok(join(s, { playerId: 'b', apelido: 'Bia' }, ctx()));
  s = ok(join(s, { playerId: 'c', apelido: 'Caio' }, ctx()));
  for (const id of ['a', 'b', 'c']) s = ok(reconnect(s, id, ctx()));
  return s;
}

function jogando(): Room {
  let s = ok(cmd(salaCheia(), 'a', { type: 'sala:iniciar', payload: {} }));
  for (const id of ['a', 'b', 'c']) s = ok(cmd(s, id, { type: 'briefing:pronto', payload: { pronto: true } }));
  return s;
}

describe('sala', () => {
  it('distribui os papéis na ordem de chegada e lota em 3', () => {
    const s = salaCheia();
    expect(s.jogadores.map((j) => j.papel)).toEqual(['BREU', 'CHIADO', 'LACRE']);
    const quarto = join(s, { playerId: 'd', apelido: 'Duda' }, ctx());
    expect(quarto.ok).toBe(false);
  });

  it('não deixa dois robôs com o mesmo papel', () => {
    const r = cmd(salaCheia(), 'b', { type: 'sala:papel', payload: { papel: 'BREU' } });
    expect(r.ok).toBe(false);
  });

  it('só começa com três pessoas e passa pelo briefing', () => {
    const s = createRoom('ABCDE', { playerId: 'a', apelido: 'Ana' }, ctx());
    expect(cmd(ok(reconnect(s, 'a', ctx())), 'a', { type: 'sala:iniciar', payload: {} }).ok).toBe(false);
    const b = ok(cmd(salaCheia(), 'a', { type: 'sala:iniciar', payload: {} }));
    expect(b.status).toBe('BRIEFING');
    expect(jogando().status).toBe('JOGANDO');
  });

  it('só o anfitrião escolhe fase, e só até a liberada', () => {
    expect(cmd(salaCheia(), 'b', { type: 'sala:fase', payload: { fase: 1 } }).ok).toBe(false);
    expect(cmd(salaCheia(), 'a', { type: 'sala:fase', payload: { fase: 2 } }).ok).toBe(false);
  });

  it('desarmar libera a próxima fase', () => {
    const s = jogando();
    const m = s.partida!.modulos[0]!;
    if (m.tipo !== 'FIOS') throw new Error();
    const fim = ok(cmd(s, 'a', { type: 'jogo:acao', payload: { acao: { tipo: 'CORTAR', modulo: m.id, indice: certo(m.fios, s.partida!.serie) } } }));
    expect(fim.status).toBe('RESULTADO');
    expect(fim.faseLiberada).toBe(2);
    expect(fim.faseEscolhida).toBe(2);
  });

  it('o relógio explode o núcleo', () => {
    const s = jogando();
    const r = tick(s, ctx(s.partida!.prazoEm + 1));
    expect(r.changed).toBe(true);
    expect(r.room.status).toBe('RESULTADO');
    expect(r.room.partida!.estado).toBe('EXPLODIU');
    expect(r.room.faseLiberada).toBe(1);
  });
});

describe('rádio', () => {
  it('Lacre não escreve durante a partida, mas sinaliza', () => {
    const s = jogando();
    expect(cmd(s, 'c', { type: 'radio:texto', payload: { texto: 'oi' } }).ok).toBe(false);
    expect(cmd(s, 'c', { type: 'radio:sinal', payload: { sinal: '3' } }).ok).toBe(true);
  });

  it('Chiado não lê o que os outros escrevem durante a partida', () => {
    const s = ok(cmd(jogando(), 'a', { type: 'radio:texto', payload: { texto: 'qual a cor?' } }));
    expect(viewFor(s, 'b', 0).radio[0]!.texto).toBeNull();
    expect(viewFor(s, 'c', 0).radio[0]!.texto).toBe('qual a cor?');
    const proprio = ok(cmd(s, 'b', { type: 'radio:texto', payload: { texto: 'vermelho' } }));
    expect(viewFor(proprio, 'b', 0).radio[1]!.texto).toBe('vermelho');
  });

  it('no briefing todo mundo conversa livre', () => {
    const s = ok(cmd(salaCheia(), 'a', { type: 'sala:iniciar', payload: {} }));
    const r = ok(cmd(s, 'c', { type: 'radio:texto', payload: { texto: 'combinado: 1 = sim' } }));
    expect(viewFor(r, 'b', 0).radio[0]!.texto).toBe('combinado: 1 = sim');
  });
});

describe('quem sai', () => {
  it('no meio da partida, a sala volta para o lobby e o anfitrião passa adiante', () => {
    const s = ok(cmd(jogando(), 'a', { type: 'jogador:sair', payload: {} }));
    expect(s.status).toBe('LOBBY');
    expect(s.hostId).toBe('b');
    expect(s.partida).toBeNull();
  });
});

