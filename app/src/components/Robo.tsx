import type { Papel } from '@sucata/rules';

/**
 * Os três robôs, desenhados aqui. Cada um traz o defeito no rosto: Breu com a
 * lente rachada, Chiado com a antena partida, Lacre com fita no alto-falante.
 */
export function Robo({ papel, tamanho = 56 }: { papel: Papel; tamanho?: number }) {
  const cor = { BREU: '#ff7a33', CHIADO: '#45c4d1', LACRE: '#e3c23c' }[papel];
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 64 64" aria-hidden="true" style={{ flex: 'none' }}>
      <rect width="64" height="64" rx="16" fill="#1a1614" />
      {papel === 'BREU' && (
        <g>
          <rect x="12" y="16" width="40" height="34" rx="6" fill="#3d342c" stroke={cor} strokeWidth="2.5" />
          <rect x="18" y="8" width="6" height="9" rx="2" fill="#5b4c40" />
          <circle cx="32" cy="31" r="11" fill="#0c0a09" stroke={cor} strokeWidth="2.5" />
          <path d="M25 25l6 6-3 3 8 6M37 23l-4 7 5 2" stroke={cor} strokeWidth="1.8" fill="none" />
          <rect x="20" y="44" width="24" height="3" rx="1.5" fill="#5b4c40" />
          <path d="M8 30h4M52 30h4" stroke="#5b4c40" strokeWidth="4" strokeLinecap="round" />
        </g>
      )}
      {papel === 'CHIADO' && (
        <g>
          <circle cx="32" cy="35" r="19" fill="#2c3a3c" stroke={cor} strokeWidth="2.5" />
          <path d="M32 16v-5l4-3-3-2 4-2" stroke={cor} strokeWidth="2" fill="none" strokeLinecap="round" />
          <circle cx="25" cy="33" r="5" fill="#0c0a09" />
          <circle cx="39" cy="33" r="5" fill="#0c0a09" />
          <circle cx="25" cy="33" r="2.2" fill={cor} />
          <circle cx="39" cy="33" r="2.2" fill={cor} />
          <path d="M11 30q-3 5 0 10M53 30q3 5 0 10" stroke="#5b6b6d" strokeWidth="3" fill="none" />
          <path d="M8 28l6 14M56 28l-6 14" stroke="#ff4d4d" strokeWidth="2" />
          <path d="M26 44h12" stroke="#5b6b6d" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {papel === 'LACRE' && (
        <g>
          <path d="M18 10h28l4 40H14z" fill="#3a3524" stroke={cor} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="22" y="18" width="7" height="7" rx="2" fill="#0c0a09" />
          <rect x="35" y="18" width="7" height="7" rx="2" fill="#0c0a09" />
          <rect x="24" y="20" width="3" height="3" fill={cor} />
          <rect x="37" y="20" width="3" height="3" fill={cor} />
          <g stroke="#6b6248" strokeWidth="2">
            <path d="M21 33h22M20 37h24M19 41h26" />
          </g>
          <path d="M16 31l32 14M48 31l-32 14" stroke="#cfc7b6" strokeWidth="5" opacity="0.9" />
        </g>
      )}
    </svg>
  );
}
