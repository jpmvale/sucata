/** Erro do servidor em português de gente. */
const FRASES: Record<string, string> = {
  FALTA_GENTE: 'Precisa de três robôs na sala.',
  PAPEIS_INCOMPLETOS: 'Cada pessoa precisa de um robô diferente.',
  ALGUEM_DESCONECTADO: 'Alguém está desconectado.',
  PAPEL_TOMADO: 'Esse robô já é de outra pessoa.',
  SO_ANFITRIAO: 'Só quem criou a sala pode fazer isso.',
  FASE_TRANCADA: 'Desarmem a fase anterior para liberar esta.',
  LACRE_NAO_FALA: 'Seu alto-falante está queimado: use os sinais.',
  SO_BREU_MEXE: 'Só Breu tem garras no núcleo.',
  SALA_LOTADA: 'A sala já tem três robôs.',
  APELIDO_TOMADO: 'Esse apelido já está na sala.',
  SALAS_DEMAIS: 'Muitas salas criadas daqui. Tente mais tarde.',
  ROOM_NOT_FOUND: 'Essa sala não existe mais.',
  RATE_LIMITED: 'Muitos comandos seguidos. Respire um pouco.',
  VALIDATION_FAILED: 'Algo não bateu. Tente de novo.',
  PROTOCOL_VERSION: 'Saiu uma versão nova do jogo. Recarregue a página.',
  PARTIDA_EM_ANDAMENTO: 'A partida já está rolando.',
};

export const frase = (codigo: string): string => FRASES[codigo] ?? 'Não deu certo. Tente de novo.';
