import { formaDe, marcaDe } from '@sucata/rules';

/**
 * Um glifo: forma + marca. Sem nome escrito em lugar nenhum — Chiado precisa
 * descrever o que vê, e Lacre reconhecer pelo desenho do manual.
 */
export function Glifo({ id, tamanho = 44, cor = 'currentColor' }: { id: number; tamanho?: number; cor?: string }) {
  const forma = formaDe(id);
  const marca = marcaDe(id);
  const traco = { stroke: cor, strokeWidth: 3.2, fill: 'none', strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 48 48" aria-hidden="true">
      {forma === 'CIRCULO' && <circle cx="24" cy="24" r="17" {...traco} />}
      {forma === 'TRIANGULO' && <path d="M24 6L42 39H6z" {...traco} />}
      {forma === 'QUADRADO' && <rect x="8" y="8" width="32" height="32" rx="2" {...traco} />}
      {forma === 'LOSANGO' && <path d="M24 4L43 24 24 44 5 24z" {...traco} />}
      {forma === 'HEXAGONO' && <path d="M15 8h18l9 16-9 16H15L6 24z" {...traco} />}
      {forma === 'LUA' && <path d="M30 6a18 18 0 1 0 0 36a14 14 0 1 1 0-36z" {...traco} />}
      {marca === 'PONTO' && <circle cx="24" cy={forma === 'TRIANGULO' ? 28 : 24} r="3.6" fill={cor} />}
      {marca === 'TRACO' && <path d={forma === 'TRIANGULO' ? 'M17 30h14' : 'M16 24h16'} {...traco} />}
      {marca === 'ANEL' && <circle cx="24" cy={forma === 'TRIANGULO' ? 28 : 24} r="6" {...traco} strokeWidth={2.4} />}
      {marca === 'XIS' && (
        <path d={forma === 'TRIANGULO' ? 'M19 24l10 10M29 24L19 34' : 'M18 18l12 12M30 18L18 30'} {...traco} />
      )}
    </svg>
  );
}
