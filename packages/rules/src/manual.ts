import { COLUNAS_DE_GLIFOS } from './modulos/glifos.js';
import { FREQUENCIAS } from './modulos/sintonia.js';
import { TABELAS_DO_PULSO } from './modulos/pulso.js';
import type { TipoModulo } from './tipos.js';

/**
 * O Manual de Desarme de Lacre, em dados. O cliente desenha; o conteúdo vive
 * aqui, ao lado das regras, para manual e motor nunca discordarem — os
 * testes conferem `fioCerto` contra o texto destas tabelas.
 */

export const NOMES_DOS_MODULOS: Readonly<Record<TipoModulo, string>> = {
  FIOS: 'Fios',
  GLIFOS: 'Glifos',
  SINTONIA: 'Sintonia',
  PULSO: 'Pulso',
};

export const REGRAS_DOS_FIOS: Readonly<Record<3 | 4 | 5 | 6, readonly string[]>> = {
  3: [
    'Se o primeiro e o último fio têm a mesma cor, corte o 2º fio.',
    'Senão, se há um fio preto, corte o fio logo abaixo do primeiro preto (se o preto for o último, corte o 1º).',
    'Senão, corte o 1º fio.',
  ],
  4: [
    'Se há exatamente um fio vermelho, corte o vermelho.',
    'Senão, se o último dígito da série é ímpar, corte o 3º fio.',
    'Senão, se há mais fios azuis que amarelos, corte o último azul.',
    'Senão, corte o 2º fio.',
  ],
  5: [
    'Se não há fio branco, corte o 4º fio.',
    'Senão, se há dois ou mais fios pretos, corte o primeiro preto.',
    'Senão, se o 1º fio é verde ou amarelo, corte o último fio.',
    'Senão, corte o primeiro fio branco.',
  ],
  6: [
    'Se há exatamente um fio amarelo e a série tem vogal, corte o amarelo.',
    'Senão, se o 3º fio é vermelho, corte o 6º fio.',
    'Senão, se não há duas cores iguais, corte o 5º fio.',
    'Senão, corte o 2º fio.',
  ],
};

export const MANUAL = {
  colunasDeGlifos: COLUNAS_DE_GLIFOS,
  frequencias: FREQUENCIAS,
  tabelasDoPulso: TABELAS_DO_PULSO,
  regrasDosFios: REGRAS_DOS_FIOS,
} as const;
