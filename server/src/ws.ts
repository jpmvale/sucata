/**
 * O WebSocket da sala: `/api/rooms/{code}/ws?token=...`.
 *
 * Autentica, limita, valida e encaminha o comando para a sala. O retrato de
 * cada um sai pelo hub, já recortado pelo papel.
 */

import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocketServer, type WebSocket } from 'ws';
import { CLOSE_CODES, LIMITS, type ServerEvent } from '@sucata/protocol';
import { isWithinSizeLimit, parseClientMessage } from '@sucata/protocol/validate';
import { applyCommand, disconnect, reconnect } from '@sucata/room';
import type { Hub } from './hub.js';
import { createIdempotencyCache, createRateLimiter } from './limits.js';
import type { SessionSigner } from './session.js';

export interface WsOptions {
  hub: Hub;
  signer: SessionSigner;
  now?: () => number;
  allowedOrigin?: string | undefined;
}

const WS_PATH = /^\/api\/rooms\/([^/]+)\/ws$/;
const HEARTBEAT_MS = 20_000;
const HEARTBEAT_TIMEOUT_MS = 45_000;

export interface Upgradable {
  on(event: 'upgrade', listener: (req: IncomingMessage, socket: Duplex, head: Buffer) => void): unknown;
}

export function attachWebSocket(server: Upgradable, options: WsOptions): { close(): void } {
  const { hub, signer } = options;
  const now = options.now ?? Date.now;
  const wss = new WebSocketServer({ noServer: true, maxPayload: LIMITS.maxMessageBytes * 2 });
  const lastSeen = new WeakMap<WebSocket, number>();

  const refuse = (socket: Duplex, status: string): void => {
    socket.write(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
    socket.destroy();
  };

  server.on('upgrade', (request, socket, head) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const match = WS_PATH.exec(url.pathname);
    if (!match) return refuse(socket, '404 Not Found');
    // CSWSH: navegador de outro site não abre socket na sala de ninguém.
    const origin = request.headers.origin;
    if (options.allowedOrigin && origin !== undefined && origin !== options.allowedOrigin) return refuse(socket, '403 Forbidden');

    const code = (match[1] ?? '').toUpperCase();
    const verified = signer.verify(url.searchParams.get('token') ?? '', now(), code);
    wss.handleUpgrade(request, socket, head, (ws) => {
      if (!verified.ok) {
        hub.sendError(ws, { code: 'INVALID_TOKEN', params: { motivo: verified.reason } }, 0);
        ws.close(CLOSE_CODES.INVALID_TOKEN, 'sessão inválida');
        return;
      }
      onConnection(ws, verified.claims.roomCode, verified.claims.playerId);
    });
  });

  const onConnection = (ws: WebSocket, code: string, playerId: string): void => {
    const room = hub.get(code);
    if (!room || room.encerrada) {
      hub.sendError(ws, { code: 'ROOM_NOT_FOUND' }, 0);
      ws.close(CLOSE_CODES.ROOM_NOT_FOUND, 'sala não existe');
      return;
    }
    if (!room.jogadores.some((j) => j.id === playerId)) {
      hub.sendError(ws, { code: 'INVALID_TOKEN', params: { motivo: 'FORA_DA_SALA' } }, room.stateVersion);
      ws.close(CLOSE_CODES.INVALID_TOKEN, 'fora da sala');
      return;
    }

    // Uma aba por pessoa: a nova assume, a antiga é avisada e não insiste.
    const previous = hub.socketOf(code, playerId);
    if (previous && previous !== ws) {
      hub.sendError(previous, { code: 'SESSION_TAKEN' }, room.stateVersion);
      previous.close(CLOSE_CODES.SESSION_TAKEN, 'sessão assumida em outra aba');
    }
    hub.attach(code, playerId, ws);
    lastSeen.set(ws, now());

    const rate = createRateLimiter({ limit: LIMITS.commandsPerWindow, windowMs: LIMITS.commandWindowMs });
    const seen = createIdempotencyCache<ServerEvent>(LIMITS.idempotencyWindowMs);

    const back = reconnect(room, playerId, hub.ctx());
    if (back.ok) hub.commit(back);
    else hub.sendView(code, playerId);

    ws.on('pong', () => lastSeen.set(ws, now()));

    ws.on('message', (raw) => {
      lastSeen.set(ws, now());
      const text = raw.toString();
      if (!isWithinSizeLimit(text)) return;
      const current = hub.get(code);
      if (!current) return;
      const version = current.stateVersion;

      let payload: unknown;
      try {
        payload = JSON.parse(text);
      } catch {
        hub.sendError(ws, { code: 'VALIDATION_FAILED' }, version);
        return;
      }
      const parsed = parseClientMessage(payload);
      if (!parsed.ok) {
        hub.sendError(ws, { code: parsed.code, ...(parsed.issues ? { params: { issues: parsed.issues } } : {}) }, version);
        return;
      }
      const decision = rate.check(playerId, now());
      if (!decision.allowed) {
        hub.sendError(ws, { code: 'RATE_LIMITED', params: { retryAfterMs: decision.retryAfterMs } }, version);
        return;
      }
      const commandId = parsed.value.envelope.id;
      const remembered = seen.recall(commandId, now());
      if (remembered) {
        hub.send(ws, remembered, version);
        return;
      }
      if (parsed.value.command.type === 'sala:resync') {
        hub.sendView(code, playerId);
        return;
      }
      const result = applyCommand(current, playerId, parsed.value.command, hub.ctx());
      if (!result.ok) {
        hub.send(ws, { type: 'error', payload: { commandId, code: result.code, params: { motivo: result.motivo } } }, version);
        return;
      }
      hub.commit(result);
      const ack: ServerEvent = { type: 'ack', payload: { commandId } };
      seen.remember(commandId, ack, now());
      hub.send(ws, ack, result.room.stateVersion);
    });

    ws.on('close', () => {
      hub.detach(code, playerId, ws);
      const live = hub.get(code);
      if (!live || hub.socketOf(code, playerId)) return;
      const r = disconnect(live, playerId, hub.ctx());
      if (r.ok) hub.commit(r);
    });
  };

  const heartbeat = setInterval(() => {
    const at = now();
    for (const ws of wss.clients) {
      if (at - (lastSeen.get(ws) ?? at) > HEARTBEAT_TIMEOUT_MS) {
        ws.terminate();
        continue;
      }
      if (ws.readyState === ws.OPEN) ws.ping();
    }
  }, HEARTBEAT_MS);
  heartbeat.unref();

  return {
    close() {
      clearInterval(heartbeat);
      wss.close();
    },
  };
}
