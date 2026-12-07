/**
 * O hub: as salas vivas na memória do processo e os sockets de cada uma.
 *
 * Diferente do OmiBomba, aqui NÃO existe um retrato único para a sala: cada
 * robô percebe o núcleo de um jeito, então cada socket recebe o seu
 * (`viewFor`). É o que garante que a limitação de cada papel é de verdade.
 */

import { randomUUID } from 'node:crypto';
import type { WebSocket } from 'ws';
import { CLOSE_CODES, PROTOCOL_VERSION, type ErrorPayload, type ServerEvent } from '@sucata/protocol';
import { nextDeadline, tick, viewFor, type Emission, type Room, type RoomCtx, type RoomResult } from '@sucata/room';

export interface Hub {
  get(code: string): Room | undefined;
  adopt(room: Room): void;
  commit(result: RoomResult): void;
  attach(code: string, playerId: string, socket: WebSocket): void;
  detach(code: string, playerId: string, socket: WebSocket): void;
  socketOf(code: string, playerId: string): WebSocket | undefined;
  send(socket: WebSocket | undefined, event: ServerEvent, stateVersion: number): void;
  sendError(socket: WebSocket | undefined, payload: ErrorPayload, stateVersion: number): void;
  sendView(code: string, playerId: string): void;
  ctx(): RoomCtx;
  advance(now: number): void;
  closeAll(code: number): void;
  readonly roomCount: number;
}

export interface HubOptions {
  now?: () => number;
  randomSeed: () => string;
  newId?: () => string;
}

export function createHub({ now = Date.now, randomSeed, newId = randomUUID }: HubOptions): Hub {
  const rooms = new Map<string, Room>();
  const sockets = new Map<string, Map<string, WebSocket>>();

  const send: Hub['send'] = (socket, event, stateVersion) => {
    if (!socket || socket.readyState !== socket.OPEN) return;
    socket.send(JSON.stringify({ v: PROTOCOL_VERSION, id: newId(), ts: now(), stateVersion, ...event }));
  };

  const sendView = (room: Room, playerId: string, socket: WebSocket | undefined): void => {
    send(socket, { type: 'sala:estado', payload: viewFor(room, playerId, now()) }, room.stateVersion);
  };

  const deliver = (room: Room, emissions: Emission[], changed: boolean): void => {
    const peers = sockets.get(room.code);
    if (!peers) return;
    if (changed) for (const [playerId, socket] of peers) sendView(room, playerId, socket);
    for (const emission of emissions) {
      if (emission.audience === 'ALL') for (const socket of peers.values()) send(socket, emission.event, room.stateVersion);
      else send(peers.get(emission.audience.playerId), emission.event, room.stateVersion);
    }
    // Quem saiu da sala não tem mais o que ver.
    for (const [playerId, socket] of peers) {
      if (!room.jogadores.some((j) => j.id === playerId)) {
        send(socket, { type: 'error', payload: { code: 'INVALID_TOKEN', params: { motivo: 'FORA_DA_SALA' } } }, room.stateVersion);
        socket.close(CLOSE_CODES.INVALID_TOKEN, 'fora da sala');
        peers.delete(playerId);
      }
    }
  };

  const retire = (code: string): void => {
    for (const socket of sockets.get(code)?.values() ?? []) socket.close(CLOSE_CODES.ROOM_NOT_FOUND, 'sala encerrada');
    rooms.delete(code);
    sockets.delete(code);
  };

  const settle = (room: Room, emissions: Emission[]): void => {
    const before = rooms.get(room.code);
    rooms.set(room.code, room);
    deliver(room, emissions, before?.stateVersion !== room.stateVersion);
    if (room.encerrada) retire(room.code);
  };

  /** Salas sem prazo também precisam ser olhadas de vez em quando (abandono). */
  let ultimaVarredura = 0;

  return {
    get: (code) => rooms.get(code),
    adopt(room) {
      rooms.set(room.code, room);
      if (!sockets.has(room.code)) sockets.set(room.code, new Map());
    },
    commit(result) {
      if (result.ok) settle(result.room, result.emissions);
    },
    attach(code, playerId, socket) {
      const peers = sockets.get(code) ?? new Map<string, WebSocket>();
      peers.set(playerId, socket);
      sockets.set(code, peers);
    },
    detach(code, playerId, socket) {
      if (sockets.get(code)?.get(playerId) === socket) sockets.get(code)?.delete(playerId);
    },
    socketOf: (code, playerId) => sockets.get(code)?.get(playerId),
    send,
    sendError(socket, payload, stateVersion) {
      send(socket, { type: 'error', payload }, stateVersion);
    },
    sendView(code, playerId) {
      const room = rooms.get(code);
      if (room) sendView(room, playerId, sockets.get(code)?.get(playerId));
    },
    ctx: () => ({ now: now(), randomSeed, newId }),
    advance(at) {
      const varrer = at - ultimaVarredura > 30_000;
      if (varrer) ultimaVarredura = at;
      for (const room of [...rooms.values()]) {
        const deadline = nextDeadline(room);
        if (!varrer && (deadline === null || at < deadline)) continue;
        const result = tick(room, { now: at, randomSeed, newId });
        if (result.changed) settle(result.room, []);
      }
    },
    closeAll(code) {
      for (const peers of sockets.values()) for (const socket of peers.values()) socket.close(code, 'reconecte');
    },
    get roomCount() {
      return rooms.size;
    },
  };
}

export { CLOSE_CODES };
