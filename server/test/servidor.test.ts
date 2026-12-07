import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { serve, type ServerType } from '@hono/node-server';
import { WebSocket } from 'ws';
import { CORES, fioCerto } from '@sucata/rules';
import { PROTOCOL_VERSION, type RoomView } from '@sucata/protocol';
import { createHub } from '../src/hub.js';
import { createHttpApp } from '../src/http.js';
import { createSigner } from '../src/session.js';
import { attachWebSocket } from '../src/ws.js';

/** De ponta a ponta: três navegadores de mentira numa sala de verdade. */

let base = '';
let server: ServerType;
let fecharWs: () => void;
const hub = createHub({ randomSeed: () => 'semente-fixa' });

beforeAll(async () => {
  const cliente = mkdtempSync(join(tmpdir(), 'sucata-'));
  writeFileSync(join(cliente, 'index.html'),
    '<!doctype html><html><head><title>Sucata</title><meta property="og:title" content="Sucata"><meta property="og:description" content=""><meta name="description" content=""><meta property="og:image" content="/og.png"></head><body><script type="module" src="/x.js"></script></body></html>');
  const signer = createSigner('x'.repeat(40));
  const app = createHttpApp({ hub, signer, clientPath: cliente });
  server = serve({ fetch: app.fetch, port: 0 });
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  fecharWs = attachWebSocket(server, { hub, signer }).close;
});

afterAll(() => {
  fecharWs();
  server.close();
});

interface Sessao { roomCode: string; playerId: string; sessionToken: string; wsUrl: string }

const post = async (caminho: string, corpo: unknown) => {
  const r = await fetch(base + caminho, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  return { status: r.status, corpo: (await r.json()) as Sessao & { code?: string } };
};

class Cliente {
  ws: WebSocket;
  ultima: RoomView | null = null;
  private esperando: Array<(v: RoomView) => boolean> = [];
  constructor(s: Sessao) {
    this.ws = new WebSocket(`${s.wsUrl.replace('ws://', 'ws://')}?token=${s.sessionToken}`);
    this.ws.on('message', (raw) => {
      const m = JSON.parse(String(raw)) as { type: string; payload: RoomView };
      if (m.type !== 'sala:estado') return;
      this.ultima = m.payload;
      this.esperando = this.esperando.filter((f) => !f(m.payload));
    });
  }
  ate(cond: (v: RoomView) => boolean): Promise<RoomView> {
    if (this.ultima && cond(this.ultima)) return Promise.resolve(this.ultima);
    return new Promise((ok, falhou) => {
      const t = setTimeout(() => falhou(new Error('timeout')), 2000);
      this.esperando.push((v) => { if (!cond(v)) return false; clearTimeout(t); ok(v); return true; });
    });
  }
  enviar(type: string, payload: unknown = {}) {
    this.ws.send(JSON.stringify({ v: PROTOCOL_VERSION, id: `${Math.random()}`, type, payload }));
  }
}

describe('servidor', () => {
  it('cria, entra, joga a fase 1 e cada um recebe só o que o seu robô percebe', async () => {
    const criada = await post('/api/rooms', { apelido: 'Ana' });
    expect(criada.status).toBe(201);
    const codigo = criada.corpo.roomCode;
    const b = await post(`/api/rooms/${codigo}/join`, { apelido: 'Bia' });
    const c = await post(`/api/rooms/${codigo}/join`, { apelido: 'Caio' });
    expect((await post(`/api/rooms/${codigo}/join`, { apelido: 'Duda' })).status).toBe(409);

    const [breu, chiado, lacre] = [new Cliente(criada.corpo), new Cliente(b.corpo), new Cliente(c.corpo)];
    await breu.ate((v) => v.jogadores.every((j) => j.conectado));

    breu.enviar('sala:iniciar');
    await lacre.ate((v) => v.status === 'BRIEFING');
    for (const x of [breu, chiado, lacre]) x.enviar('briefing:pronto', { pronto: true });
    const vBreu = await breu.ate((v) => v.status === 'JOGANDO');
    const vChiado = await chiado.ate((v) => v.status === 'JOGANDO');
    const vLacre = await lacre.ate((v) => v.status === 'JOGANDO');

    for (const cor of CORES) {
      expect(JSON.stringify(vBreu.partida)).not.toContain(cor);
      expect(JSON.stringify(vLacre.partida)).not.toContain(cor);
    }
    const m = vChiado.partida!.modulos[0]!;
    if (m.tipo !== 'FIOS' || 'oculto' in m) throw new Error();
    expect(m.fios).toHaveLength(3);

    breu.enviar('jogo:acao', { acao: { tipo: 'CORTAR', modulo: m.id, indice: fioCerto(m.fios!, vChiado.partida!.serie!) } });
    const fim = await lacre.ate((v) => v.status === 'RESULTADO');
    expect(fim.partida!.estado).toBe('DESARMADA');
    expect(fim.faseLiberada).toBe(2);
    for (const x of [breu, chiado, lacre]) x.ws.close();
  });

  it('o convite chega como cartão com o código da sala', async () => {
    const criada = await post('/api/rooms', { apelido: 'Zé' });
    const html = await (await fetch(`${base}/j/${criada.corpo.roomCode}`)).text();
    expect(html).toContain(`Sala ${criada.corpo.roomCode}`);
    expect(html).toMatch(/<script type="module" nonce="/);
  });

  it('recusa apelido vazio e token de outra sala', async () => {
    expect((await post('/api/rooms', { apelido: ' ' })).status).toBe(422);
    const a = await post('/api/rooms', { apelido: 'Um' });
    const outra = await post('/api/rooms', { apelido: 'Dois' });
    const r = await post(`/api/rooms/${outra.corpo.roomCode}/session`, { sessionToken: a.corpo.sessionToken });
    expect(r.status).toBe(401);
  });
});
