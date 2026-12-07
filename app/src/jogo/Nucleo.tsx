import { useEffect, useState } from 'react';
import { NOMES_DOS_MODULOS, type Acao, type Cor, type VisaoModulo, type VisaoPartida } from '@sucata/rules';
import { Glifo } from '../components/Glifo';
import { COR_CSS } from './papeis';

/**
 * O núcleo como ESTE robô o percebe. A tela não esconde nada por conta
 * própria: o que não veio do servidor (cores para Breu, por exemplo) chega
 * como `null` e é desenhado como silhueta.
 *
 * `aoAgir` só existe para Breu. Sem ele, o núcleo é só para olhar.
 */
export function Nucleo({ visao, aoAgir }: { visao: VisaoPartida; aoAgir?: ((a: Acao) => void) | undefined }) {
  const cego = visao.estado === 'JOGANDO' && visao.papel === 'BREU';
  return (
    <div className={`pilha ${cego ? 'visao-breu' : ''}`}>
      <div className="linha" style={{ justifyContent: 'space-between' }}>
        <span className="rotulo">{cego ? 'núcleo · em silhueta' : 'núcleo'}</span>
        {visao.serie
          ? <span className="linha pequeno"><span className="fraco">série</span><span className="serie">{visao.serie}</span></span>
          : <span className="serie" style={{ opacity: 0.25 }}>▒▒-▒▒▒</span>}
      </div>
      <div className="nucleo">
        {visao.modulos.map((m, i) => (
          <Modulo key={m.id} m={m} numero={i + 1} aoAgir={visao.estado === 'JOGANDO' ? aoAgir : undefined} />
        ))}
      </div>
    </div>
  );
}

function Modulo({ m, numero, aoAgir }: { m: VisaoModulo; numero: number; aoAgir?: ((a: Acao) => void) | undefined }) {
  const mexe = aoAgir && !m.resolvido ? aoAgir : undefined;
  return (
    <section className={`modulo ${m.resolvido ? 'modulo--resolvido' : ''}`} aria-label={`Módulo ${numero}: ${NOMES_DOS_MODULOS[m.tipo]}`}>
      <div className="modulo-topo">
        <span className="linha" style={{ gap: 8 }}>
          <span className={`led ${m.resolvido ? 'led--ok' : ''}`} />
          <strong>{numero}. {NOMES_DOS_MODULOS[m.tipo]}</strong>
        </span>
      </div>
      {'oculto' in m ? null : m.tipo === 'FIOS' ? <Fios m={m} aoAgir={mexe} />
        : m.tipo === 'GLIFOS' ? <Glifos m={m} aoAgir={mexe} />
        : m.tipo === 'SINTONIA' ? <Sintonia m={m} aoAgir={mexe} />
        : <Pulso m={m} aoAgir={mexe} />}
    </section>
  );
}


function Fios({ m, aoAgir }: { m: Extract<VisaoModulo, { quantos: number }>; aoAgir?: ((a: Acao) => void) | undefined }) {
  // Cortar não tem volta: o primeiro toque arma, o segundo corta.
  const [armado, setArmado] = useState<number | null>(null);
  useEffect(() => {
    if (armado === null) return;
    const t = setTimeout(() => setArmado(null), 2500);
    return () => clearTimeout(t);
  }, [armado]);
  return (
    <div className="fios">
      {Array.from({ length: m.quantos }, (_, i) => {
        const cor = m.fios?.[i];
        const cortado = m.cortados[i];
        return (
          <button
            key={i}
            className={`fio ${cortado ? 'fio--cortado' : ''}`}
            disabled={!aoAgir || cortado}
            onClick={() => {
              if (!aoAgir) return;
              if (armado !== i) return setArmado(i);
              setArmado(null);
              aoAgir({ tipo: 'CORTAR', modulo: m.id, indice: i });
            }}
            aria-label={`Fio ${i + 1}${cortado ? ', cortado' : ''}`}
          >
            <span style={{ width: 14 }}>{i + 1}</span>
            <span className="fio-borne" />
            <span className={`fio-linha ${cor ? '' : 'fio-cego'}`} style={cor ? { background: COR_CSS[cor] } : undefined} />
            <span className="fio-borne" />
            {armado === i && <span style={{ color: 'var(--perigo)', fontWeight: 800 }}>cortar?</span>}
          </button>
        );
      })}
    </div>
  );
}

function Glifos({ m, aoAgir }: { m: Extract<VisaoModulo, { apertados: boolean[] }>; aoAgir?: ((a: Acao) => void) | undefined }) {
  return (
    <div className="teclas">
      {[0, 1, 2, 3].map((i) => (
        <button
          key={i}
          className={`tecla ${m.apertados[i] ? 'tecla--afundada' : ''}`}
          disabled={!aoAgir || m.apertados[i]}
          onClick={() => aoAgir?.({ tipo: 'APERTAR', modulo: m.id, indice: i })}
          aria-label={`Tecla ${i + 1}`}
        >
          <span className="tecla-pos">{i + 1}</span>
          {m.glifos ? <Glifo id={m.glifos[i]!} tamanho={46} /> : null}
        </button>
      ))}
    </div>
  );
}

function Sintonia({ m, aoAgir }: { m: Extract<VisaoModulo, { entalhes: number }>; aoAgir?: ((a: Acao) => void) | undefined }) {
  const [valor, setValor] = useState(1);
  return (
    <div className="pilha" style={{ gap: 8 }}>
      <div className={`visor ${m.palavra ? '' : 'visor--apagado'}`}>{m.palavra ?? '▒▒▒▒▒'}</div>
      <div className="dial" aria-label="Seletor de frequência">
        {Array.from({ length: m.entalhes }, (_, i) => (
          <span key={i} className={`entalhe ${aoAgir && i + 1 === valor ? 'entalhe--atual' : ''}`} />
        ))}
      </div>
      {aoAgir && (
        <div className="linha">
          <button className="fantasma" aria-label="Girar para a esquerda" onClick={() => setValor((v) => Math.max(1, v - 1))}>◀</button>
          <button className="fantasma" aria-label="Girar para a direita" onClick={() => setValor((v) => Math.min(m.entalhes, v + 1))}>▶</button>
          <button className="cresce" onClick={() => aoAgir({ tipo: 'SINTONIZAR', modulo: m.id, valor })}>Transmitir</button>
        </div>
      )}
    </div>
  );
}

const ACESO_MS = 550;
const APAGADO_MS = 300;
const PAUSA_MS = 1600;

function Pulso({ m, aoAgir }: { m: Extract<VisaoModulo, { etapas: number }>; aoAgir?: ((a: Acao) => void) | undefined }) {
  const [aceso, setAceso] = useState<Cor | null>(null);
  const [tocado, setTocado] = useState<number | null>(null);
  const sequencia = m.piscando;
  const chave = sequencia?.join(',') ?? '';

  // Pisca a sequência da etapa em laço, enquanto o módulo estiver vivo.
  useEffect(() => {
    if (!sequencia || m.resolvido) return;
    let vivo = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const ciclo = () => {
      let t = 400;
      sequencia.forEach((cor) => {
        timers.push(setTimeout(() => vivo && setAceso(cor), t));
        t += ACESO_MS;
        timers.push(setTimeout(() => vivo && setAceso(null), t));
        t += APAGADO_MS;
      });
      timers.push(setTimeout(() => vivo && ciclo(), t + PAUSA_MS));
    };
    ciclo();
    return () => { vivo = false; timers.forEach(clearTimeout); setAceso(null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, m.resolvido]);

  return (
    <div className="pilha" style={{ gap: 10 }}>
      <div className="lampadas">
        {[0, 1, 2, 3].map((i) => {
          const cor = m.lampadas?.[i];
          const brilha = (cor && aceso === cor) || tocado === i;
          const fundo = cor ? (brilha ? COR_CSS[cor] : `color-mix(in srgb, ${COR_CSS[cor]} 32%, #1a1614)`) : brilha ? '#d8d2ca' : undefined;
          return (
            <button
              key={i}
              className={`lampada ${brilha ? 'lampada--acesa' : ''}`}
              style={{ background: fundo, ['--brilho' as string]: cor ? COR_CSS[cor] : '#d8d2ca' }}
              disabled={!aoAgir}
              onClick={() => {
                if (!aoAgir) return;
                setTocado(i);
                setTimeout(() => setTocado(null), 180);
                aoAgir({ tipo: 'PULSAR', modulo: m.id, indice: i });
              }}
              aria-label={`Lâmpada ${i + 1}`}
            >
              <span className="lampada-pos">{i + 1}</span>
            </button>
          );
        })}
      </div>
      <div className="linha" style={{ justifyContent: 'space-between' }}>
        <span className="pequeno fraco">etapa {Math.min(m.etapa, m.etapas)} de {m.etapas} · {m.entrada} toque(s)</span>
        <span className="etapas">
          {Array.from({ length: m.etapas }, (_, i) => (
            <span key={i} className={`etapa ${m.resolvido || i + 1 < m.etapa ? 'etapa--feita' : i + 1 === m.etapa ? 'etapa--atual' : ''}`} />
          ))}
        </span>
      </div>
    </div>
  );
}

