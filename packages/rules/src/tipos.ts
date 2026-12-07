/** Os três robôs. Cada pessoa é um, e cada um percebe uma parte do núcleo. */
export const PAPEIS = ['BREU', 'CHIADO', 'LACRE'] as const;
export type Papel = (typeof PAPEIS)[number];

export const CORES = ['VERMELHO', 'AZUL', 'AMARELO', 'BRANCO', 'PRETO', 'VERDE'] as const;
export type Cor = (typeof CORES)[number];

export const TIPOS_DE_MODULO = ['FIOS', 'GLIFOS', 'SINTONIA', 'PULSO'] as const;
export type TipoModulo = (typeof TIPOS_DE_MODULO)[number];

export interface ModuloFios {
  tipo: 'FIOS';
  id: string;
  fios: Cor[];
  cortados: boolean[];
  resolvido: boolean;
}

export interface ModuloGlifos {
  tipo: 'GLIFOS';
  id: string;
  /** Glifo em cada uma das 4 teclas (1 = cima-esquerda, 2 = cima-direita, 3 e 4 embaixo). */
  glifos: number[];
  /** Posições (0..3) na ordem certa de apertar. Nunca sai do servidor. */
  ordem: number[];
  apertados: boolean[];
  resolvido: boolean;
}

export interface ModuloSintonia {
  tipo: 'SINTONIA';
  id: string;
  palavra: string;
  /** Frequência certa, de 1 a 12. Nunca sai do servidor. */
  alvo: number;
  resolvido: boolean;
}

export interface ModuloPulso {
  tipo: 'PULSO';
  id: string;
  /** Cor de cada lâmpada, por posição (0..3). */
  lampadas: Cor[];
  /** Tudo o que vai piscar até o fim. Só o trecho da etapa atual sai para quem vê. */
  sequencia: Cor[];
  /** Etapa atual, a partir de 1: pisca as `etapa` primeiras cores. */
  etapa: number;
  /** Quantos toques certos já foram dados nesta etapa. */
  entrada: number;
  resolvido: boolean;
}

export type Modulo = ModuloFios | ModuloGlifos | ModuloSintonia | ModuloPulso;

export type EstadoPartida = 'JOGANDO' | 'DESARMADA' | 'EXPLODIU';

export interface Partida {
  semente: string;
  fase: number;
  /** Número de série na carcaça do núcleo. Várias regras do manual dependem dele. */
  serie: string;
  modulos: Modulo[];
  falhas: number;
  maxFalhas: number;
  inicioEm: number;
  prazoEm: number;
  estado: EstadoPartida;
  fimEm: number | null;
  motivo: 'TEMPO' | 'FALHAS' | null;
}

/** O que Breu, o único com mãos no núcleo, pode fazer. */
export type Acao =
  | { tipo: 'CORTAR'; modulo: string; indice: number }
  | { tipo: 'APERTAR'; modulo: string; indice: number }
  | { tipo: 'SINTONIZAR'; modulo: string; valor: number }
  | { tipo: 'PULSAR'; modulo: string; indice: number };

export type ResultadoAcao = 'ACERTO' | 'FALHA' | 'MODULO_RESOLVIDO' | 'DESARMADA' | 'EXPLODIU';
