import { CLOSE_CODES, PROTOCOL_VERSION, shouldReconnect, type Command } from '@sucata/protocol';

/**
 * Um WebSocket que se reconecta sozinho quando faz sentido. Reconectar É o
 * resync: o servidor manda o retrato inteiro a cada conexão.
 */

export type EstadoConexao = 'CONECTANDO' | 'CONECTADO' | 'RECONECTANDO' | 'SESSAO_ASSUMIDA' | 'ENCERRADA' | 'DESATUALIZADO';

export interface Ouvintes {
  aoReceber(mensagem: { type: string; payload: unknown }): void;
  aoMudarEstado(estado: EstadoConexao): void;
}

export interface Conexao {
  enviar(tipo: Command['type'], payload?: unknown): void;
  fechar(): void;
}

export function conectar(wsUrl: string, token: string, ouvintes: Ouvintes): Conexao {
  let ws: WebSocket | null = null;
  let vivo = true;
  let tentativa = 0;
  let agendada: ReturnType<typeof setTimeout> | null = null;

  const abrir = () => {
    if (!vivo) return;
    ouvintes.aoMudarEstado(tentativa === 0 ? 'CONECTANDO' : 'RECONECTANDO');
    // Em dev o Vite (5173) faz proxy para o servidor: usa a origem da página.
    const url = new URL(wsUrl);
    const destino = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${url.pathname}`;
    ws = new WebSocket(`${destino}?token=${encodeURIComponent(token)}`);
    ws.onopen = () => { tentativa = 0; ouvintes.aoMudarEstado('CONECTADO'); };
    ws.onmessage = (e) => {
      try { ouvintes.aoReceber(JSON.parse(String(e.data))); } catch { /* quadro ilegível: ignora */ }
    };
    ws.onclose = (e) => {
      if (!vivo) return;
      if (e.code === CLOSE_CODES.SESSION_TAKEN) { vivo = false; ouvintes.aoMudarEstado('SESSAO_ASSUMIDA'); return; }
      if (!shouldReconnect(e.code)) { vivo = false; ouvintes.aoMudarEstado('ENCERRADA'); return; }
      const espera = Math.min(400 * 2 ** tentativa, 4000);
      tentativa += 1;
      ouvintes.aoMudarEstado('RECONECTANDO');
      agendada = setTimeout(abrir, espera);
    };
  };

  /** Voltar à aba reconecta na hora: o celular congela o backoff junto com a aba. */
  const aoVoltar = () => {
    if (!vivo || document.visibilityState !== 'visible' || ws?.readyState === WebSocket.OPEN) return;
    if (agendada !== null) { clearTimeout(agendada); agendada = null; }
    tentativa = 0;
    abrir();
  };
  document.addEventListener('visibilitychange', aoVoltar);

  abrir();

  return {
    enviar(tipo, payload = {}) {
      if (ws?.readyState !== WebSocket.OPEN) return;
      ws.send(JSON.stringify({ v: PROTOCOL_VERSION, id: crypto.randomUUID(), type: tipo, ts: Date.now(), payload }));
    },
    fechar() {
      vivo = false;
      document.removeEventListener('visibilitychange', aoVoltar);
      if (agendada !== null) clearTimeout(agendada);
      ws?.close();
    },
  };
}
