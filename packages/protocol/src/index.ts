/**
 * O contrato entre o navegador e o servidor. Tipos puros: a validação (zod)
 * mora em `./validate`, que só o servidor importa.
 */

import type { Acao, Papel, VisaoPartida } from '@sucata/rules';

export const PROTOCOL_VERSION = 1;

export const ROOM_CODE_LENGTH = 5;
export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 16;
export const RADIO_MAX = 140;

export const LIMITS = {
  maxPlayers: 3,
  roomMaxLifeMs: 6 * 60 * 60_000,
  /** Sala sem ninguém conectado por tanto tempo fecha. */
  roomIdleMs: 30 * 60_000,
  maxMessageBytes: 4_096,
  commandsPerWindow: 30,
  commandWindowMs: 5_000,
  idempotencyWindowMs: 60_000,
  radioHistorico: 60,
  sinaisHistorico: 24,
} as const;

/**
 * Os sinais de Lacre (e de quem mais quiser): o único jeito de quem não fala
 * responder. Números, sim/não, direções e dois pedidos.
 */
export const SINAIS = [
  '1', '2', '3', '4', '5', '6', '7', '8', '9', '0',
  'SIM', 'NAO', 'CIMA', 'BAIXO', 'ESQUERDA', 'DIREITA', 'ESPERA', 'REPETE', 'PRONTO',
] as const;
export type Sinal = (typeof SINAIS)[number];

export const CLOSE_CODES = {
  NORMAL: 1000,
  SERVER_RESTART: 4000,
  INVALID_TOKEN: 4001,
  ROOM_NOT_FOUND: 4004,
  SESSION_TAKEN: 4009,
} as const;

/** Fechamentos que são resposta do servidor, e não queda de rede, não pedem reconexão. */
export function shouldReconnect(code: number): boolean {
  return code !== CLOSE_CODES.INVALID_TOKEN && code !== CLOSE_CODES.ROOM_NOT_FOUND && code !== CLOSE_CODES.SESSION_TAKEN;
}

export type StatusSala = 'LOBBY' | 'BRIEFING' | 'JOGANDO' | 'RESULTADO';

export interface JogadorView {
  id: string;
  apelido: string;
  papel: Papel | null;
  conectado: boolean;
  pronto: boolean;
}

/** Mensagem de rádio como chega a cada um: Chiado recebe o texto apagado. */
export interface RadioView {
  id: string;
  de: string;
  em: number;
  /** `null` para quem tem o receptor queimado. */
  texto: string | null;
}

export interface SinalView {
  id: string;
  de: string;
  em: number;
  sinal: Sinal;
}

export interface RoomView {
  codigo: string;
  stateVersion: number;
  hostId: string;
  eu: string;
  status: StatusSala;
  jogadores: JogadorView[];
  faseEscolhida: number;
  faseLiberada: number;
  /** Hora do servidor quando o retrato saiu: o cliente acerta o relógio por ela. */
  agora: number;
  partida: VisaoPartida | null;
  radio: RadioView[];
  sinais: SinalView[];
}

export type Command =
  | { type: 'sala:papel'; payload: { papel: Papel | null } }
  | { type: 'sala:sortear'; payload: Record<string, never> }
  | { type: 'sala:fase'; payload: { fase: number } }
  | { type: 'sala:iniciar'; payload: Record<string, never> }
  | { type: 'briefing:pronto'; payload: { pronto: boolean } }
  | { type: 'jogo:acao'; payload: { acao: Acao } }
  | { type: 'radio:texto'; payload: { texto: string } }
  | { type: 'radio:sinal'; payload: { sinal: Sinal } }
  | { type: 'sala:voltar'; payload: Record<string, never> }
  | { type: 'sala:resync'; payload: Record<string, never> }
  | { type: 'jogador:sair'; payload: Record<string, never> };

export type ErrorCode =
  | 'VALIDATION_FAILED'
  | 'PROTOCOL_VERSION'
  | 'RATE_LIMITED'
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'INVALID_TOKEN'
  | 'SESSION_TAKEN'
  | 'NOT_ALLOWED';

export interface ErrorPayload {
  code: ErrorCode;
  commandId?: string;
  params?: Record<string, unknown>;
}

export type ServerEvent =
  | { type: 'sala:estado'; payload: RoomView }
  | { type: 'jogo:evento'; payload: { resultado: string; modulo: string; por: string } }
  | { type: 'ack'; payload: { commandId: string } }
  | { type: 'error'; payload: ErrorPayload };
