/**
 * O estado do cliente: uma loja mínima, sem biblioteca. Quase tudo aqui é o
 * último retrato da sala que chegou; o cliente nunca decide regra.
 */

import { useSyncExternalStore } from 'react';
import type { RoomView } from '@sucata/protocol';
import type { EstadoConexao } from '../net/socket';

export interface Aviso {
  id: number;
  texto: string;
  tipo: 'info' | 'erro' | 'ok';
}

export interface Estado {
  tela: 'home' | 'sala' | 'treino';
  codigo: string | null;
  conexao: EstadoConexao;
  sala: RoomView | null;
  /** Diferença entre o relógio do servidor e o daqui, em ms. */
  desvio: number;
  avisos: Aviso[];
  /** Muda a cada falha: a tela treme quando muda. */
  ultimaFalha: number;
}

let estado: Estado = { tela: 'home', codigo: null, conexao: 'CONECTADO', sala: null, desvio: 0, avisos: [], ultimaFalha: 0 };
const ouvintes = new Set<() => void>();

export function definir(parcial: Partial<Estado>): void {
  estado = { ...estado, ...parcial };
  for (const o of ouvintes) o();
}

export const ler = (): Estado => estado;

export function useEstado(): Estado {
  return useSyncExternalStore((o) => { ouvintes.add(o); return () => ouvintes.delete(o); }, () => estado);
}

let proximo = 1;
function empurrar(texto: string, tipo: Aviso['tipo'], ms: number): void {
  const id = proximo++;
  definir({ avisos: [...estado.avisos, { id, texto, tipo }].slice(-3) });
  setTimeout(() => definir({ avisos: estado.avisos.filter((a) => a.id !== id) }), ms);
}

export const avisar = (texto: string) => empurrar(texto, 'info', 3_000);
export const errar = (texto: string) => empurrar(texto, 'erro', 4_000);
export const comemorar = (texto: string) => empurrar(texto, 'ok', 3_000);
