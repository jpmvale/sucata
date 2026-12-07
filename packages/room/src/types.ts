import type { Papel, Partida } from '@sucata/rules';
import type { ErrorCode, ServerEvent, Sinal, StatusSala } from '@sucata/protocol';

export interface Jogador {
  id: string;
  apelido: string;
  papel: Papel | null;
  conectado: boolean;
  /** Deu "pronto" no briefing. */
  pronto: boolean;
}

export interface MensagemRadio {
  id: string;
  de: string;
  em: number;
  texto: string;
  /** Enviada durante a partida: Chiado não consegue ler. */
  restrita: boolean;
}

export interface SinalEnviado {
  id: string;
  de: string;
  em: number;
  sinal: Sinal;
}

export interface Room {
  code: string;
  criadaEm: number;
  hostId: string;
  jogadores: Jogador[];
  status: StatusSala;
  faseEscolhida: number;
  /** A maior fase que esta sala já pode jogar: desarmar a fase N libera a N+1. */
  faseLiberada: number;
  partida: Partida | null;
  radio: MensagemRadio[];
  sinais: SinalEnviado[];
  stateVersion: number;
  /** Última vez em que havia alguém conectado. */
  vistaEm: number;
  encerrada: boolean;
}

export interface RoomCtx {
  now: number;
  randomSeed: () => string;
  newId: () => string;
}

export type Emission = { audience: 'ALL' | { playerId: string }; event: ServerEvent };

export type RoomResult =
  | { ok: true; room: Room; emissions: Emission[] }
  | { ok: false; code: ErrorCode; motivo: string };
