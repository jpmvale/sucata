/**
 * A sala: quem está, que papel tem, em que fase estão e o rádio.
 *
 * Funções puras sobre `Room`: cada comando devolve uma sala nova (com
 * `stateVersion` + 1) e o que precisa ser avisado. Tempo e acaso vêm de `ctx`.
 */

import { agir, avancar, criarPartida, criarRng, PAPEIS, TOTAL_FASES, visaoPara, type Papel, type Partida } from '@sucata/rules';
import { LIMITS, type Command, type RoomView } from '@sucata/protocol';
import type { Emission, Jogador, Room, RoomCtx, RoomResult } from './types.js';

const falha = (code: 'NOT_ALLOWED' | 'ROOM_FULL' | 'VALIDATION_FAILED', motivo: string): RoomResult => ({ ok: false, code, motivo });

function bump(room: Room, mudancas: Partial<Room>, emissions: Emission[] = []): RoomResult {
  return { ok: true, room: { ...room, ...mudancas, stateVersion: room.stateVersion + 1 }, emissions };
}

export interface Entrada {
  playerId: string;
  apelido: string;
}

export function createRoom(code: string, host: Entrada, ctx: RoomCtx): Room {
  return {
    code,
    criadaEm: ctx.now,
    hostId: host.playerId,
    jogadores: [{ id: host.playerId, apelido: host.apelido, papel: 'BREU', conectado: false, pronto: false }],
    status: 'LOBBY',
    faseEscolhida: 1,
    faseLiberada: 1,
    partida: null,
    radio: [],
    sinais: [],
    stateVersion: 1,
    vistaEm: ctx.now,
    encerrada: false,
  };
}

/** Primeiro papel livre, na ordem Breu, Chiado, Lacre. */
function papelLivre(jogadores: readonly Jogador[]): Papel | null {
  return PAPEIS.find((p) => !jogadores.some((j) => j.papel === p)) ?? null;
}

export function join(room: Room, quem: Entrada, ctx: RoomCtx): RoomResult {
  if (room.jogadores.length >= LIMITS.maxPlayers) return falha('ROOM_FULL', 'SALA_LOTADA');
  const apelido = quem.apelido.toLocaleLowerCase('pt-BR');
  if (room.jogadores.some((j) => j.apelido.toLocaleLowerCase('pt-BR') === apelido)) {
    return falha('VALIDATION_FAILED', 'APELIDO_TOMADO');
  }
  const novo: Jogador = { id: quem.playerId, apelido: quem.apelido, papel: papelLivre(room.jogadores), conectado: false, pronto: false };
  return bump(room, { jogadores: [...room.jogadores, novo], vistaEm: ctx.now });
}

export function reconnect(room: Room, playerId: string, ctx: RoomCtx): RoomResult {
  if (!room.jogadores.some((j) => j.id === playerId)) return falha('NOT_ALLOWED', 'FORA_DA_SALA');
  return bump(room, {
    jogadores: room.jogadores.map((j) => (j.id === playerId ? { ...j, conectado: true } : j)),
    vistaEm: ctx.now,
  });
}

export function disconnect(room: Room, playerId: string, ctx: RoomCtx): RoomResult {
  if (!room.jogadores.some((j) => j.id === playerId)) return falha('NOT_ALLOWED', 'FORA_DA_SALA');
  return bump(room, {
    jogadores: room.jogadores.map((j) => (j.id === playerId ? { ...j, conectado: false } : j)),
    vistaEm: ctx.now,
  });
}

function sair(room: Room, playerId: string): RoomResult {
  const jogadores = room.jogadores.filter((j) => j.id !== playerId);
  if (jogadores.length === 0) return bump(room, { jogadores, encerrada: true });
  const hostId = room.hostId === playerId ? jogadores[0]!.id : room.hostId;
  // Saiu alguém no meio: a partida não tem como seguir com um robô a menos.
  const meio = room.status === 'BRIEFING' || room.status === 'JOGANDO';
  return bump(room, {
    jogadores: meio ? jogadores.map((j) => ({ ...j, pronto: false })) : jogadores,
    hostId,
    status: meio ? 'LOBBY' : room.status,
    partida: meio ? null : room.partida,
  });
}

/** Três pessoas, três papéis diferentes, todo mundo conectado. */
function equipeCompleta(room: Room): string | null {
  if (room.jogadores.length < LIMITS.maxPlayers) return 'FALTA_GENTE';
  const papeis = new Set(room.jogadores.map((j) => j.papel));
  if (papeis.has(null) || papeis.size !== LIMITS.maxPlayers) return 'PAPEIS_INCOMPLETOS';
  if (room.jogadores.some((j) => !j.conectado)) return 'ALGUEM_DESCONECTADO';
  return null;
}

function terminou(room: Room, partida: Partida): Partial<Room> {
  if (partida.estado === 'JOGANDO') return { partida };
  const liberou = partida.estado === 'DESARMADA' && partida.fase === room.faseLiberada && room.faseLiberada < TOTAL_FASES;
  const faseLiberada = liberou ? room.faseLiberada + 1 : room.faseLiberada;
  return {
    partida,
    status: 'RESULTADO',
    faseLiberada,
    // Desarmou: a próxima já vem escolhida.
    faseEscolhida: partida.estado === 'DESARMADA' ? Math.min(partida.fase + 1, faseLiberada) : partida.fase,
    jogadores: room.jogadores.map((j) => ({ ...j, pronto: false })),
  };
}

export function applyCommand(room: Room, playerId: string, command: Command, ctx: RoomCtx): RoomResult {
  const eu = room.jogadores.find((j) => j.id === playerId);
  if (!eu) return falha('NOT_ALLOWED', 'FORA_DA_SALA');
  const host = room.hostId === playerId;
  const entreRodadas = room.status === 'LOBBY' || room.status === 'RESULTADO';

  switch (command.type) {
    case 'sala:papel': {
      if (!entreRodadas) return falha('NOT_ALLOWED', 'PARTIDA_EM_ANDAMENTO');
      const { papel } = command.payload;
      if (papel !== null && room.jogadores.some((j) => j.id !== playerId && j.papel === papel)) {
        return falha('NOT_ALLOWED', 'PAPEL_TOMADO');
      }
      return bump(room, { jogadores: room.jogadores.map((j) => (j.id === playerId ? { ...j, papel } : j)) });
    }

    case 'sala:sortear': {
      if (!host) return falha('NOT_ALLOWED', 'SO_ANFITRIAO');
      if (!entreRodadas) return falha('NOT_ALLOWED', 'PARTIDA_EM_ANDAMENTO');
      const papeis = criarRng(ctx.randomSeed()).shuffle(PAPEIS);
      return bump(room, { jogadores: room.jogadores.map((j, i) => ({ ...j, papel: papeis[i] ?? null })) });
    }

    case 'sala:fase': {
      if (!host) return falha('NOT_ALLOWED', 'SO_ANFITRIAO');
      if (!entreRodadas) return falha('NOT_ALLOWED', 'PARTIDA_EM_ANDAMENTO');
      if (command.payload.fase > room.faseLiberada) return falha('NOT_ALLOWED', 'FASE_TRANCADA');
      return bump(room, { faseEscolhida: command.payload.fase });
    }

    case 'sala:iniciar': {
      if (!host) return falha('NOT_ALLOWED', 'SO_ANFITRIAO');
      if (!entreRodadas) return falha('NOT_ALLOWED', 'PARTIDA_EM_ANDAMENTO');
      const problema = equipeCompleta(room);
      if (problema) return falha('NOT_ALLOWED', problema);
      return bump(room, {
        status: 'BRIEFING',
        partida: null,
        radio: [],
        sinais: [],
        jogadores: room.jogadores.map((j) => ({ ...j, pronto: false })),
      });
    }

    case 'briefing:pronto': {
      if (room.status !== 'BRIEFING') return falha('NOT_ALLOWED', 'FORA_DO_BRIEFING');
      const jogadores = room.jogadores.map((j) => (j.id === playerId ? { ...j, pronto: command.payload.pronto } : j));
      if (!jogadores.every((j) => j.pronto) || equipeCompleta({ ...room, jogadores })) return bump(room, { jogadores });
      return bump(room, {
        jogadores,
        status: 'JOGANDO',
        partida: criarPartida(ctx.randomSeed(), room.faseEscolhida, ctx.now),
        radio: [],
        sinais: [],
      });
    }

    case 'jogo:acao': {
      if (room.status !== 'JOGANDO' || !room.partida) return falha('NOT_ALLOWED', 'SEM_PARTIDA');
      if (!eu.papel) return falha('NOT_ALLOWED', 'SEM_PAPEL');
      const r = agir(room.partida, eu.papel, command.payload.acao, ctx.now);
      if (!r.ok) return falha('NOT_ALLOWED', r.motivo);
      return bump(room, terminou(room, r.partida), [
        { audience: 'ALL', event: { type: 'jogo:evento', payload: { resultado: r.resultado, modulo: r.modulo, por: playerId } } },
      ]);
    }

    case 'radio:texto': {
      const jogando = room.status === 'JOGANDO';
      // Lacre tem o alto-falante queimado: durante a partida, só sinais.
      if (jogando && eu.papel === 'LACRE') return falha('NOT_ALLOWED', 'LACRE_NAO_FALA');
      const mensagem = { id: ctx.newId(), de: playerId, em: ctx.now, texto: command.payload.texto, restrita: jogando };
      return bump(room, { radio: [...room.radio, mensagem].slice(-LIMITS.radioHistorico) });
    }

    case 'radio:sinal': {
      const sinal = { id: ctx.newId(), de: playerId, em: ctx.now, sinal: command.payload.sinal };
      return bump(room, { sinais: [...room.sinais, sinal].slice(-LIMITS.sinaisHistorico) });
    }

    case 'sala:voltar': {
      if (!host) return falha('NOT_ALLOWED', 'SO_ANFITRIAO');
      if (room.status !== 'RESULTADO') return falha('NOT_ALLOWED', 'SEM_RESULTADO');
      return bump(room, { status: 'LOBBY', partida: null });
    }

    case 'jogador:sair':
      return sair(room, playerId);

    case 'sala:resync':
      return { ok: true, room, emissions: [] };
  }
}

/** A batida do relógio: o tempo da partida acabou? A sala ficou abandonada? */
export function tick(room: Room, ctx: RoomCtx): { changed: boolean; room: Room } {
  const alguem = room.jogadores.some((j) => j.conectado);
  const abandonada = !alguem && ctx.now - room.vistaEm > LIMITS.roomIdleMs;
  const velha = ctx.now - room.criadaEm > LIMITS.roomMaxLifeMs;
  if (!room.encerrada && (abandonada || velha)) {
    return { changed: true, room: { ...room, encerrada: true, stateVersion: room.stateVersion + 1 } };
  }
  if (room.status !== 'JOGANDO' || !room.partida) return { changed: false, room };
  const partida = avancar(room.partida, ctx.now);
  if (partida === room.partida) return { changed: false, room };
  return { changed: true, room: { ...room, ...terminou(room, partida), stateVersion: room.stateVersion + 1 } };
}

/** Quando o relógio precisa olhar esta sala de novo. */
export function nextDeadline(room: Room): number | null {
  return room.status === 'JOGANDO' && room.partida ? room.partida.prazoEm : null;
}

/** O retrato da sala como ESTA pessoa pode percebê-lo. */
export function viewFor(room: Room, playerId: string, now: number): RoomView {
  const eu = room.jogadores.find((j) => j.id === playerId);
  const papel = eu?.papel ?? null;
  const surdo = room.status === 'JOGANDO' && papel === 'CHIADO';
  return {
    codigo: room.code,
    stateVersion: room.stateVersion,
    hostId: room.hostId,
    eu: playerId,
    status: room.status,
    jogadores: room.jogadores.map(({ id, apelido, papel: p, conectado, pronto }) => ({ id, apelido, papel: p, conectado, pronto })),
    faseEscolhida: room.faseEscolhida,
    faseLiberada: room.faseLiberada,
    agora: now,
    partida: room.partida && papel ? visaoPara(room.partida, papel) : null,
    radio: room.radio.map((m) => ({
      id: m.id,
      de: m.de,
      em: m.em,
      texto: surdo && m.restrita && m.de !== playerId ? null : m.texto,
    })),
    sinais: room.sinais.map(({ id, de, em, sinal }) => ({ id, de, em, sinal })),
  };
}
