/**
 * Sessão assinada: JWT HS256 escopado a UMA sala, sobre `node:crypto` (o mesmo
 * desenho do OmiBomba, sem o token de conta, que aqui não existe).
 *
 * Escopar à sala é o que torna aceitável passar o token na query string do
 * WebSocket: o pior caso de vazamento é uma sala, por algumas horas.
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import { LIMITS } from '@sucata/protocol';

export interface SessionClaims {
  playerId: string;
  roomCode: string;
  iat: number;
  exp: number;
}

export type VerifyResult =
  | { ok: true; claims: SessionClaims }
  | { ok: false; reason: 'MALFORMED' | 'BAD_SIGNATURE' | 'EXPIRED' | 'WRONG_ROOM' };

export interface SessionSigner {
  sign(playerId: string, roomCode: string, now: number): string;
  verify(token: string, now: number, roomCode?: string): VerifyResult;
}

const HEADER = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');

export function createSigner(secret: string): SessionSigner {
  if (secret.length < 32) throw new Error('segredo de sessão precisa de ao menos 32 caracteres');
  const signature = (payload: string): string =>
    createHmac('sha256', secret).update(`${HEADER}.${payload}`).digest().toString('base64url');

  return {
    sign(playerId, roomCode, now) {
      const seconds = Math.floor(now / 1000);
      const claims: SessionClaims = {
        playerId,
        roomCode: roomCode.toUpperCase(),
        iat: seconds,
        exp: seconds + Math.floor(LIMITS.roomMaxLifeMs / 1000),
      };
      const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
      return `${HEADER}.${payload}.${signature(payload)}`;
    },

    verify(token, now, roomCode) {
      const parts = token.split('.');
      if (parts.length !== 3) return { ok: false, reason: 'MALFORMED' };
      const [header, payload, mac] = parts as [string, string, string];
      if (header !== HEADER) return { ok: false, reason: 'MALFORMED' };
      // Tempo constante: a diferença de tempo entre errar no primeiro byte e
      // no último é um oráculo para forjar a assinatura.
      const expected = Buffer.from(signature(payload));
      const received = Buffer.from(mac);
      if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
        return { ok: false, reason: 'BAD_SIGNATURE' };
      }
      let claims: SessionClaims;
      try {
        claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as SessionClaims;
      } catch {
        return { ok: false, reason: 'MALFORMED' };
      }
      if (typeof claims?.playerId !== 'string' || typeof claims?.roomCode !== 'string') return { ok: false, reason: 'MALFORMED' };
      if (typeof claims.exp !== 'number' || claims.exp * 1000 <= now) return { ok: false, reason: 'EXPIRED' };
      if (roomCode !== undefined && claims.roomCode !== roomCode.toUpperCase()) return { ok: false, reason: 'WRONG_ROOM' };
      return { ok: true, claims };
    },
  };
}
