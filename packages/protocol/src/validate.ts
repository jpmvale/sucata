/**
 * Validação de tudo que chega do navegador. Só o servidor importa este arquivo
 * (o zod fica fora do bundle do cliente).
 */

import { z } from 'zod';
import { PAPEIS, TOTAL_FASES } from '@sucata/rules';
import {
  LIMITS, NICKNAME_MAX, NICKNAME_MIN, PROTOCOL_VERSION, RADIO_MAX, ROOM_CODE_LENGTH, SINAIS,
  type Command, type ErrorCode,
} from './index.js';

/** Sem caractere de controle nem invisível: apelido aparece na tela dos outros. */
const semControle = (s: string) => !/[\p{Cc}\p{Cf}]/u.test(s);

export const nicknameSchema = z
  .string()
  .transform((s) => s.trim().replace(/\s+/g, ' '))
  .pipe(z.string().min(NICKNAME_MIN).max(NICKNAME_MAX).refine(semControle));

export const roomCodeSchema = z
  .string()
  .transform((s) => s.toUpperCase())
  .pipe(z.string().regex(new RegExp(`^[A-Z0-9]{${ROOM_CODE_LENGTH}}$`)));

const papel = z.enum(PAPEIS);
const vazio = z.object({}).strict();
const modulo = z.string().regex(/^m\d{1,2}$/);
const indice = z.number().int().min(0).max(9);

const acao = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('CORTAR'), modulo, indice }),
  z.object({ tipo: z.literal('APERTAR'), modulo, indice }),
  z.object({ tipo: z.literal('SINTONIZAR'), modulo, valor: z.number().int().min(1).max(12) }),
  z.object({ tipo: z.literal('PULSAR'), modulo, indice }),
]);

const command = z.discriminatedUnion('type', [
  z.object({ type: z.literal('sala:papel'), payload: z.object({ papel: papel.nullable() }) }),
  z.object({ type: z.literal('sala:sortear'), payload: vazio }),
  z.object({ type: z.literal('sala:fase'), payload: z.object({ fase: z.number().int().min(1).max(TOTAL_FASES) }) }),
  z.object({ type: z.literal('sala:iniciar'), payload: vazio }),
  z.object({ type: z.literal('briefing:pronto'), payload: z.object({ pronto: z.boolean() }) }),
  z.object({ type: z.literal('jogo:acao'), payload: z.object({ acao }) }),
  z.object({
    type: z.literal('radio:texto'),
    payload: z.object({
      texto: z.string().transform((s) => s.trim()).pipe(z.string().min(1).max(RADIO_MAX).refine(semControle)),
    }),
  }),
  z.object({ type: z.literal('radio:sinal'), payload: z.object({ sinal: z.enum(SINAIS) }) }),
  z.object({ type: z.literal('sala:voltar'), payload: vazio }),
  z.object({ type: z.literal('sala:resync'), payload: vazio }),
  z.object({ type: z.literal('jogador:sair'), payload: vazio }),
]);

const envelope = z.object({
  v: z.number(),
  id: z.string().min(1).max(64),
  ts: z.number().optional(),
  type: z.string(),
  payload: z.unknown(),
});

export type Parsed =
  | { ok: true; value: { envelope: { id: string }; command: Command } }
  | { ok: false; code: ErrorCode; issues?: string[] };

export function parseClientMessage(raw: unknown): Parsed {
  const env = envelope.safeParse(raw);
  if (!env.success) return { ok: false, code: 'VALIDATION_FAILED' };
  if (env.data.v !== PROTOCOL_VERSION) return { ok: false, code: 'PROTOCOL_VERSION' };
  const cmd = command.safeParse({ type: env.data.type, payload: env.data.payload ?? {} });
  if (!cmd.success) return { ok: false, code: 'VALIDATION_FAILED', issues: cmd.error.issues.map((i) => i.path.join('.')) };
  return { ok: true, value: { envelope: { id: env.data.id }, command: cmd.data as Command } };
}

export const isWithinSizeLimit = (text: string): boolean => Buffer.byteLength(text, 'utf8') <= LIMITS.maxMessageBytes;
