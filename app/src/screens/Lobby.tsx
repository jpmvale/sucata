import { FASES, PAPEIS, NOMES_DOS_MODULOS, type Papel } from '@sucata/rules';
import type { RoomView } from '@sucata/protocol';
import { Robo } from '../components/Robo';
import { ROBOS } from '../jogo/papeis';
import { linkDoConvite } from '../net/sessao';
import { avisar } from '../state/loja';
import { frase } from '../net/mensagens';

/** A oficina: quem é qual robô, que fase jogar, e o convite. */
export function Lobby({ sala, enviar, aoSair, aoAbrirRegras }: {
  sala: RoomView;
  enviar: (tipo: string, payload?: unknown) => void;
  aoSair: () => void;
  aoAbrirRegras: () => void;
}) {
  const host = sala.hostId === sala.eu;
  const eu = sala.jogadores.find((j) => j.id === sala.eu);
  const dono = (p: Papel) => sala.jogadores.find((j) => j.papel === p);
  const link = linkDoConvite(sala.codigo);

  const papeis = new Set(sala.jogadores.map((j) => j.papel));
  const problema = sala.jogadores.length < 3 ? 'FALTA_GENTE'
    : papeis.has(null) || papeis.size < 3 ? 'PAPEIS_INCOMPLETOS'
    : sala.jogadores.some((j) => !j.conectado) ? 'ALGUEM_DESCONECTADO' : null;

  const convidar = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: 'Sucata', text: 'Bora desarmar um núcleo? Precisamos de três robôs.', url: link }); return; } catch { /* cancelou */ }
    }
    try { await navigator.clipboard.writeText(link); avisar('Link copiado'); } catch { avisar(link); }
  };

  return (
    <div className="pilha" style={{ gap: 16 }}>
      <header className="linha" style={{ justifyContent: 'space-between', paddingTop: 8 }}>
        <div className="pilha" style={{ gap: 2 }}>
          <span className="rotulo">sala</span>
          <span style={{ fontSize: 30, fontWeight: 800, letterSpacing: '0.18em' }}>{sala.codigo}</span>
        </div>
        <div className="linha">
          <button className="fantasma mini" onClick={aoAbrirRegras}>Como se joga</button>
          <button className="perigo mini" onClick={aoSair}>Sair</button>
        </div>
      </header>

      {sala.jogadores.length < 3 && (
        <div className="cartao pilha" style={{ gap: 8 }}>
          <span>Faltam {3 - sala.jogadores.length} robô(s). Mande o link:</span>
          <button onClick={() => void convidar()}>Convidar</button>
        </div>
      )}

      <section className="pilha" style={{ gap: 8 }}>
        <span className="rotulo">escolha seu robô</span>
        {PAPEIS.map((p) => {
          const j = dono(p);
          const meu = j?.id === sala.eu;
          return (
            <button
              key={p}
              className={`papel-cartao robo-${p} ${meu ? 'papel-cartao--meu' : ''}`}
              disabled={!!j && !meu}
              style={{ opacity: j && !meu ? 0.85 : 1, cursor: j ? 'default' : 'pointer' }}
              onClick={() => { if (!j) enviar('sala:papel', { papel: p }); }}
            >
              <Robo papel={p} />
              <div className="pilha cresce" style={{ gap: 2 }}>
                <span><span className="papel-nome">{ROBOS[p].nome}</span> <span className="fraco pequeno">· {ROBOS[p].defeito}</span></span>
                <span className="pequeno fraco">{ROBOS[p].resumo}</span>
                <span className="pequeno">
                  {j ? <>{meu ? 'Você' : j.apelido}{!j.conectado && <span className="fraco"> (desconectado)</span>}</> : <span style={{ color: 'var(--cor)' }}>Livre: toque para pegar</span>}
                </span>
              </div>
            </button>
          );
        })}
        {sala.jogadores.filter((j) => j.papel === null).map((j) => (
          <span key={j.id} className="pequeno fraco">{j.id === sala.eu ? 'Você está' : `${j.apelido} está`} sem robô.</span>
        ))}
        {host && <button className="fantasma" onClick={() => enviar('sala:sortear')}>Sortear robôs</button>}
      </section>

      <section className="pilha" style={{ gap: 8 }}>
        <span className="rotulo">fase</span>
        <div className="fases">
          {FASES.map((f) => {
            const trancada = f.numero > sala.faseLiberada;
            return (
              <button
                key={f.numero}
                className={`fase-botao ${sala.faseEscolhida === f.numero ? 'fase-botao--escolhida' : ''}`}
                disabled={!host || trancada}
                onClick={() => enviar('sala:fase', { fase: f.numero })}
                aria-label={`Fase ${f.numero}: ${f.nome}${trancada ? ', trancada' : ''}`}
              >
                <strong>{trancada ? '🔒' : f.numero}</strong>
                <span className="pequeno">{f.nome}</span>
              </button>
            );
          })}
        </div>
        <FaseResumo numero={sala.faseEscolhida} />
      </section>

      {host ? (
        <div className="pilha" style={{ gap: 6 }}>
          <button style={{ height: 52 }} disabled={problema !== null} onClick={() => enviar('sala:iniciar')}>Ir para o briefing</button>
          {problema && <span className="pequeno fraco centro">{frase(problema)}</span>}
        </div>
      ) : (
        <p className="fraco centro">Esperando {sala.jogadores.find((j) => j.id === sala.hostId)?.apelido ?? 'o anfitrião'} começar.{eu?.papel ? '' : ' Escolha um robô.'}</p>
      )}
    </div>
  );
}

export function FaseResumo({ numero }: { numero: number }) {
  const f = FASES[numero - 1]!;
  const m = Math.floor(f.tempo / 60);
  const s = f.tempo % 60;
  return (
    <div className="cartao pilha" style={{ gap: 6 }}>
      <strong>Fase {f.numero} · {f.nome}</strong>
      <span className="pequeno">{f.resumo}</span>
      <div className="linha quebra pequeno" style={{ gap: 6 }}>
        <span className="etiqueta">⏱ {m}:{String(s).padStart(2, '0')}</span>
        <span className="etiqueta">falhas: {f.maxFalhas}</span>
        {f.modulos.map((x, i) => <span key={i} className="etiqueta">{NOMES_DOS_MODULOS[x.tipo]}</span>)}
      </div>
    </div>
  );
}
