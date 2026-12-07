import { useState } from 'react';
import { FASES, PAPEIS, type Papel, type TipoModulo } from '@sucata/rules';
import type { RoomView } from '@sucata/protocol';
import { Robo } from '../components/Robo';
import { ROBOS, TUTORIAL } from '../jogo/papeis';
import { FaixaSinais, Radio } from '../jogo/Radio';
import { FaseResumo } from './Lobby';

/**
 * O briefing: o tutorial antes de cada fase. Mostra o seu robô, o que há de
 * novo no núcleo do ponto de vista dele, e abre o rádio para TODOS combinarem
 * a estratégia — depois que a partida começa, cada defeito volta a valer.
 */
export function Briefing({ sala, enviar }: { sala: RoomView; enviar: (tipo: string, payload?: unknown) => void }) {
  const eu = sala.jogadores.find((j) => j.id === sala.eu);
  const papel = eu?.papel;
  const f = FASES[sala.faseEscolhida - 1]!;
  const tipos = [...new Set(f.modulos.map((m) => m.tipo))];
  if (!papel || !eu) return <p className="fraco">Esperando a equipe…</p>;

  return (
    <div className="pilha" style={{ gap: 16 }}>
      <header className="pilha" style={{ gap: 4, paddingTop: 8 }}>
        <span className="rotulo">briefing</span>
        <h2>Fase {f.numero}: {f.nome}</h2>
      </header>

      <div className={`papel-cartao papel-cartao--meu robo-${papel}`}>
        <Robo papel={papel} tamanho={64} />
        <div className="pilha" style={{ gap: 4 }}>
          <span>Você é <span className="papel-nome">{ROBOS[papel].nome}</span> <span className="fraco pequeno">· {ROBOS[papel].defeito}</span></span>
          <span className="pequeno">{ROBOS[papel].resumo}</span>
          <div className="linha quebra" style={{ gap: 4 }}>
            {ROBOS[papel].pode.map((x) => <span key={x} className="etiqueta etiqueta--ok">✓ {x}</span>)}
            {ROBOS[papel].naoPode.map((x) => <span key={x} className="etiqueta">✗ {x}</span>)}
          </div>
        </div>
      </div>

      <FaseResumo numero={f.numero} />

      {f.novos.length > 0 && <span className="rotulo">novo nesta fase</span>}
      {f.novos.map((t) => <CartaoModulo key={t} tipo={t} papel={papel} aberto />)}
      {tipos.filter((t) => !f.novos.includes(t)).length > 0 && <span className="rotulo">lembrete</span>}
      {tipos.filter((t) => !f.novos.includes(t)).map((t) => <CartaoModulo key={t} tipo={t} papel={papel} />)}

      <section className="cartao pilha" style={{ gap: 8 }}>
        <span className="rotulo">rádio livre do briefing</span>
        <p className="pequeno fraco">Agora todo mundo lê e escreve. Combinem a estratégia: quem fala primeiro, como numerar, o que cada sinal quer dizer.</p>
        <Radio radio={sala.radio} jogadores={sala.jogadores} eu={sala.eu} podeEscrever aoEnviar={(texto) => enviar('radio:texto', { texto })} />
        <FaixaSinais sinais={sala.sinais} jogadores={sala.jogadores} />
      </section>

      <section className="pilha" style={{ gap: 8 }}>
        <div className="linha quebra" style={{ gap: 6 }}>
          {PAPEIS.map((p) => {
            const j = sala.jogadores.find((x) => x.papel === p);
            return <span key={p} className={`etiqueta robo-${p} ${j?.pronto ? 'etiqueta--cor' : ''}`}>{ROBOS[p].nome}: {j?.pronto ? 'pronto' : 'lendo…'}</span>;
          })}
        </div>
        <button style={{ height: 52 }} className={eu.pronto ? 'fantasma' : ''} onClick={() => enviar('briefing:pronto', { pronto: !eu.pronto })}>
          {eu.pronto ? 'Esperando os outros… (cancelar)' : 'Pronto, entendi'}
        </button>
        <p className="pequeno fraco centro">A partida começa quando os três estiverem prontos. A partir daí, ninguém fala em voz alta.</p>
      </section>
    </div>
  );
}

export function CartaoModulo({ tipo, papel, aberto = false }: { tipo: TipoModulo; papel: Papel; aberto?: boolean }) {
  const [outros, setOutros] = useState(false);
  const t = TUTORIAL[tipo];
  return (
    <details className="cartao pilha" open={aberto} style={{ gap: 8 }}>
      <summary style={{ cursor: 'pointer', fontWeight: 650 }}>{t.titulo}</summary>
      <div className="pilha" style={{ gap: 8, marginTop: 8 }}>
        <p className="pequeno">{t.ideia}</p>
        <div className={`dica robo-${papel}`} style={{ borderColor: 'var(--cor)' }}>
          <strong style={{ color: 'var(--cor)' }}>{ROBOS[papel].nome}: </strong>{t.papel[papel]}
        </div>
        <p className="pequeno fraco">{t.fluxo}</p>
        <button className="fantasma mini" onClick={() => setOutros((x) => !x)}>{outros ? 'Esconder' : 'Ver'} o que os outros fazem</button>
        {outros && PAPEIS.filter((p) => p !== papel).map((p) => (
          <p key={p} className={`pequeno robo-${p}`}><strong style={{ color: 'var(--cor)' }}>{ROBOS[p].nome}: </strong>{t.papel[p]}</p>
        ))}
      </div>
    </details>
  );
}
