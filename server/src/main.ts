/**
 * O processo: HTTP + WebSocket + relógio, e desligamento gracioso no SIGTERM.
 *
 * As salas vivem só na memória (ADR-S03): um deploy no meio de uma partida
 * derruba a sala, e as pessoas criam outra pelo mesmo caminho.
 */

import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { createHub, CLOSE_CODES } from './hub.js';
import { createHttpApp } from './http.js';
import { createSigner } from './session.js';
import { attachWebSocket } from './ws.js';

const PORT = Number(process.env.PORT ?? 3000);
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN;
const TRUST_PROXY = process.env.TRUST_PROXY === '1';
const VERSION = process.env.SUCATA_VERSION ?? 'dev';
const PRODUCTION = process.env.NODE_ENV === 'production';
const CLOCK_MS = 200;

function sessionSecret(): string {
  const configured = process.env.SUCATA_SESSION_SECRET;
  if (configured && configured.length >= 32) return configured;
  if (configured) {
    console.error('SUCATA_SESSION_SECRET precisa de pelo menos 32 caracteres');
    process.exit(1);
  }
  if (PRODUCTION) {
    console.error('SUCATA_SESSION_SECRET é obrigatório em produção');
    process.exit(1);
  }
  console.warn('SUCATA_SESSION_SECRET ausente: usando segredo efêmero. As sessões morrem a cada reinício.');
  return randomBytes(32).toString('hex');
}

const hub = createHub({ randomSeed: () => randomBytes(16).toString('hex') });
const signer = createSigner(sessionSecret());

const app = createHttpApp({
  hub,
  signer,
  clientPath: fileURLToPath(new URL('../../app/build/', import.meta.url)),
  trustProxy: TRUST_PROXY,
  version: VERSION,
});

const server = serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`Sucata em http://localhost:${info.port}`);
});

const ws = attachWebSocket(server, { hub, signer, allowedOrigin: ALLOWED_ORIGIN });
const clock = setInterval(() => hub.advance(Date.now()), CLOCK_MS);

let leaving = false;
const shutdown = (signal: string): void => {
  if (leaving) return;
  leaving = true;
  console.log(`${signal}: fechando sockets`);
  clearInterval(clock);
  hub.closeAll(CLOSE_CODES.SERVER_RESTART);
  ws.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5_000).unref();
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
