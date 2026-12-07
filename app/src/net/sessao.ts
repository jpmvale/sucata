/**
 * HTTP da sala e o token guardado no aparelho (por sala, no localStorage): é
 * o que permite recarregar a página no meio da partida e voltar no mesmo robô.
 */

export interface Sessao {
  playerId: string;
  sessionToken: string;
  roomCode: string;
  wsUrl: string;
}

const chave = (codigo: string) => `sucata.sessao.${codigo}`;

function tentar<T>(f: () => T, padrao: T): T {
  try { return f(); } catch { return padrao; }
}

export const guardado = (codigo: string) => tentar(() => localStorage.getItem(chave(codigo)), null);
export const guardar = (codigo: string, token: string) => tentar(() => localStorage.setItem(chave(codigo), token), undefined);
export const esquecer = (codigo: string) => tentar(() => localStorage.removeItem(chave(codigo)), undefined);
export const ultimaSala = () => tentar(() => localStorage.getItem('sucata.ultima'), null);
export const lembrarSala = (codigo: string) => tentar(() => localStorage.setItem('sucata.ultima', codigo), undefined);
export const esquecerUltima = () => tentar(() => localStorage.removeItem('sucata.ultima'), undefined);
export const apelidoGuardado = () => tentar(() => localStorage.getItem('sucata.apelido'), null);
export const guardarApelido = (a: string) => tentar(() => localStorage.setItem('sucata.apelido', a), undefined);

export class ErroApi extends Error {
  constructor(readonly codigo: string) {
    super(codigo);
  }
}

async function api<T>(caminho: string, corpo?: unknown): Promise<T> {
  const r = await fetch(caminho, corpo === undefined
    ? { method: 'GET' }
    : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  const dados = (await r.json().catch(() => ({}))) as { code?: string; params?: { motivo?: string } };
  if (!r.ok) throw new ErroApi(dados.params?.motivo ?? dados.code ?? 'ERRO');
  return dados as T;
}

export const criarSala = (apelido: string) => api<Sessao>('/api/rooms', { apelido });
export const entrarNaSala = (codigo: string, apelido: string) => api<Sessao>(`/api/rooms/${codigo}/join`, { apelido });
export const retomarSessao = (codigo: string, sessionToken: string) => api<Sessao>(`/api/rooms/${codigo}/session`, { sessionToken });

export async function retomar(codigoDoLink: string | null): Promise<Sessao | null> {
  const codigo = codigoDoLink ?? ultimaSala();
  if (!codigo) return null;
  const token = guardado(codigo);
  if (!token) return null;
  try {
    return await retomarSessao(codigo, token);
  } catch {
    esquecer(codigo);
    return null;
  }
}

export function codigoDoConvite(): string | null {
  const m = /^\/j\/([A-Za-z0-9]{5})\/?$/.exec(location.pathname);
  return m ? m[1]!.toUpperCase() : null;
}

export const linkDoConvite = (codigo: string): string => `${location.origin}/j/${codigo}`;
