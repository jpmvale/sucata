import { useEffect, useState } from 'react';
import { fase as faseDe, type VisaoPartida } from '@sucata/rules';

/** Relógio, falhas e fase. `desvio` acerta o relógio daqui pelo do servidor. */
export function Hud({ visao, desvio, direita }: { visao: VisaoPartida; desvio: number; direita?: React.ReactNode }) {
  const [agora, setAgora] = useState(() => Date.now() + desvio);
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now() + desvio), 250);
    return () => clearInterval(t);
  }, [desvio]);
  const fim = visao.estado === 'JOGANDO' ? agora : (visao.fimEm ?? agora);
  const resta = Math.max(0, Math.ceil((visao.prazoEm - fim) / 1000));
  const mm = String(Math.floor(resta / 60)).padStart(2, '0');
  const ss = String(resta % 60).padStart(2, '0');
  return (
    <div className="hud linha" style={{ justifyContent: 'space-between' }}>
      <div className="pilha" style={{ gap: 0 }}>
        <span className="rotulo">fase {visao.fase} · {faseDe(visao.fase).nome}</span>
        <span className={`relogio ${resta <= 30 && visao.estado === 'JOGANDO' ? 'relogio--aperto' : ''}`}>{mm}:{ss}</span>
      </div>
      <div className="pilha" style={{ gap: 4, alignItems: 'flex-end' }}>
        <span className="rotulo">falhas {visao.falhas}/{visao.maxFalhas}</span>
        <span className="falhas" aria-label={`${visao.falhas} de ${visao.maxFalhas} falhas`}>
          {Array.from({ length: visao.maxFalhas }, (_, i) => <span key={i} className={`falha ${i < visao.falhas ? 'falha--marcada' : ''}`} />)}
        </span>
        {direita}
      </div>
    </div>
  );
}
