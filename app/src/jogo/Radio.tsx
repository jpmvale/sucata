import { useEffect, useRef, useState } from 'react';
import { RADIO_MAX, SINAIS, type JogadorView, type RadioView, type SinalView } from '@sucata/protocol';
import type { Papel } from '@sucata/rules';
import { rotuloSinal } from './papeis';

const corDe = (papel: Papel | null | undefined) => (papel ? `var(--${papel.toLowerCase()})` : undefined);

/**
 * O rádio: texto e sinais. A tela segue o que o servidor manda — Chiado
 * recebe as mensagens dos outros sem o texto, e é isso que aparece.
 */
export function Radio({
  radio, jogadores, eu, podeEscrever, motivoMudo, aoEnviar,
}: {
  radio: RadioView[];
  jogadores: JogadorView[];
  eu: string;
  podeEscrever: boolean;
  motivoMudo?: string;
  aoEnviar: (texto: string) => void;
}) {
  const [texto, setTexto] = useState('');
  const fim = useRef<HTMLDivElement>(null);
  useEffect(() => { fim.current?.scrollIntoView({ block: 'nearest' }); }, [radio.length]);
  const quem = (id: string) => jogadores.find((j) => j.id === id);

  const enviar = () => {
    const t = texto.trim();
    if (!t) return;
    aoEnviar(t);
    setTexto('');
  };

  return (
    <div className="pilha" style={{ gap: 8 }}>
      <div className="radio-log" aria-live="polite">
        {radio.length === 0 && <span className="fraco pequeno">Rádio em silêncio.</span>}
        {radio.map((m) => {
          const autor = quem(m.de);
          return (
            <div key={m.id} className={`msg ${m.texto === null ? 'msg--ruido' : ''}`} style={{ ['--cor' as string]: corDe(autor?.papel) }}>
              <span className="msg-autor">{m.de === eu ? 'você' : autor?.apelido ?? '?'}</span>
              {m.texto ?? '▒▓▒░ chhhh ░▒▓▒'}
            </div>
          );
        })}
        <div ref={fim} />
      </div>
      {podeEscrever ? (
        <form className="linha" onSubmit={(e) => { e.preventDefault(); enviar(); }}>
          <input value={texto} maxLength={RADIO_MAX} onChange={(e) => setTexto(e.target.value)} placeholder="Escreva no rádio…" aria-label="Mensagem de rádio" />
          <button type="submit" disabled={!texto.trim()}>Enviar</button>
        </form>
      ) : (
        <p className="pequeno fraco">{motivoMudo}</p>
      )}
    </div>
  );
}

export function FaixaSinais({ sinais, jogadores }: { sinais: SinalView[]; jogadores: JogadorView[] }) {
  const ultimos = sinais.slice(-10);
  const fim = useRef<HTMLDivElement>(null);
  useEffect(() => { fim.current?.scrollIntoView({ inline: 'end', block: 'nearest' }); }, [sinais.length]);
  return (
    <div className="faixa-sinais" aria-live="polite" aria-label="Últimos sinais">
      {ultimos.length === 0 && <span className="fraco pequeno">Nenhum sinal ainda.</span>}
      {ultimos.map((s, i) => {
        const autor = jogadores.find((j) => j.id === s.de);
        return (
          <span key={s.id} className={`sinal-chip ${i === ultimos.length - 1 ? 'sinal-chip--novo' : ''}`} style={{ ['--cor' as string]: corDe(autor?.papel) }} title={autor?.apelido}>
            {rotuloSinal(s.sinal)}
          </span>
        );
      })}
      <div ref={fim} />
    </div>
  );
}

export function TecladoSinais({ aoSinalizar }: { aoSinalizar: (s: (typeof SINAIS)[number]) => void }) {
  return (
    <div className="teclado-sinais">
      {SINAIS.map((s) => (
        <button key={s} onClick={() => aoSinalizar(s)} aria-label={`Sinal ${s.toLowerCase()}`}>{rotuloSinal(s)}</button>
      ))}
    </div>
  );
}
