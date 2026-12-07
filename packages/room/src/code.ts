import { ROOM_CODE_LENGTH } from '@sucata/protocol';

/** Sem 0/O, 1/I/L: o código é ditado em voz alta e digitado no celular. */
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateCode(bytes: (n: number) => Uint8Array): string {
  const b = bytes(ROOM_CODE_LENGTH);
  let code = '';
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) code += ALFABETO[b[i]! % ALFABETO.length];
  return code;
}

export function generateFreeCode(bytes: (n: number) => Uint8Array, taken: (code: string) => boolean): string {
  for (let i = 0; i < 50; i++) {
    const code = generateCode(bytes);
    if (!taken(code)) return code;
  }
  throw new Error('não achei código livre');
}
