import type { Aviso } from '../state/loja';

export function Avisos({ avisos }: { avisos: Aviso[] }) {
  return (
    <div className="avisos" role="status" aria-live="polite">
      {avisos.map((a) => (
        <div key={a.id} className={`aviso ${a.tipo === 'erro' ? 'aviso--erro' : a.tipo === 'ok' ? 'aviso--ok' : ''}`}>{a.texto}</div>
      ))}
    </div>
  );
}
