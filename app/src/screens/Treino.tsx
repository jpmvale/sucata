import { useEffect, useMemo, useState } from 'react';
import { agir, avancar, criarPartida, FASES, PAPEIS, visaoPara, type Papel, type Partida } from '@sucata/rules';
import type { JogadorView, RadioView, Sinal, SinalView } from '@sucata/protocol';
import { Robo } from '../components/Robo';
import { Painel } from '../jogo/Painel';
import { ROBOS, TUTORIAL } from '../jogo/papeis';
import { avisar, comemorar, errar } from '../state/loja';
import { Resultado } from './Resultado';
import { FaseResumo } from './Lobby';

/**
 * Treino num aparelho só: o motor roda aqui mesmo (é puro, o mesmo do
 * servidor), e as abas trocam de robô. Serve para aprender as três telas
 * antes de chamar os amigos — na partida de verdade cada um vê só a sua.
 */
export function Treino({ aoSair }: { aoSair: () => void }) {
  const [fase, setFase] = useState(1);
  const [partida, setPartida] = useState<Partida | null>(null);
  const [aba, setAba] = useState<Papel>('CHIADO');
  const [radio, setRadio] = useState<Array<RadioView & { texto: string }>>([]);
  const [sinais, setSinais] = useState<SinalView[]>([]);
  const [tremendo, setTremendo] = useState(false);

  const jogadores: JogadorView[] = useMemo(
    () => PAPEIS.map((p) => ({ id: p, apelido: ROBOS[p].nome, papel: p, conectado: true, pronto: true })),
    [],
  );

  useEffect(() => {
    if (!partida || partida.estado !== 'JOGANDO') return;
    const t = setInterval(() => setPartida((p) => (p ? avancar(p, Date.now()) : p)), 250);
    return () => clearInterval(t);
  }, [partida]);

  const comecar = (n = fase) => {
    setFase(n);
    setRadio([]);
    setSinais([]);
    setAba('CHIADO');
    setPartida(criarPartida(crypto.randomUUID(), n, Date.now()));
  };

  if (!partida) {
    return (
      <div className="pilha" style={{ gap: 16 }}>
        <header className="linha" style={{ justifyContent: 'space-between', paddingTop: 8 }}>
          <h2>Treino</h2>
          <button className="fantasma mini" onClick={aoSair}>Voltar</button>
        </header>
        <div className="dica">Aqui você vê pelos olhos dos três robôs, trocando de aba. Na partida de verdade, cada pessoa vê só a tela do seu robô, e é isso que torna o jogo difícil.</div>
        <div className="fases">
          {FASES.map((f) => (
            <button key={f.numero} className={`fase-botao ${fase === f.numero ? 'fase-botao--escolhida' : ''}`} onClick={() => setFase(f.numero)}>
              <strong>{f.numero}</strong><span className="pequeno">{f.nome}</span>
            </button>
          ))}
        </div>
        <FaseResumo numero={fase} />
        <button style={{ height: 52 }} onClick={() => comecar()}>Começar o treino</button>
      </div>
    );
  }

  if (partida.estado !== 'JOGANDO') {
    return (
      <Resultado
        visao={visaoPara(partida, aba)}
        ehHost
        nomeHost=""
        faseLiberada={partida.estado === 'DESARMADA' ? Math.min(fase + 1, FASES.length) : fase}
        aoProxima={() => comecar(fase + 1)}
        aoRepetir={() => comecar(fase)}
        aoVoltar={() => setPartida(null)}
      />
    );
  }

  const visao = visaoPara(partida, aba);
  const radioVisto: RadioView[] = radio.map((m) => ({ ...m, texto: aba === 'CHIADO' && m.de !== 'CHIADO' ? null : m.texto }));
  const tipos = [...new Set(partida.modulos.map((m) => m.tipo))];

  return (
    <div className="pilha" style={{ gap: 12 }}>
      <div className="abas-treino" role="tablist" aria-label="Robô">
        {PAPEIS.map((p) => (
          <button key={p} className={`robo-${p}`} aria-pressed={aba === p} onClick={() => setAba(p)}>
            <span className="linha" style={{ justifyContent: 'center', gap: 6 }}><Robo papel={p} tamanho={22} />{ROBOS[p].nome}</span>
          </button>
        ))}
      </div>
      <details className={`dica robo-${aba}`} open style={{ borderColor: 'var(--cor)' }}>
        <summary style={{ cursor: 'pointer' }}><strong style={{ color: 'var(--cor)' }}>Na pele de {ROBOS[aba].nome}</strong> <span className="fraco">· {ROBOS[aba].defeito}</span></summary>
        <ul className="pilha pequeno" style={{ gap: 4, paddingLeft: 18, marginTop: 6 }}>
          {tipos.map((t) => <li key={t}><strong>{TUTORIAL[t].titulo}:</strong> {TUTORIAL[t].papel[aba]}</li>)}
        </ul>
      </details>
      <Painel
        visao={visao}
        radio={radioVisto}
        sinais={sinais}
        jogadores={jogadores}
        eu={aba}
        desvio={0}
        tremendo={tremendo}
        topoDireita={<button className="fantasma mini" onClick={() => setPartida(null)}>Sair do treino</button>}
        aoAgir={(acao) => {
          const r = agir(partida, aba, acao, Date.now());
          if (!r.ok) return errar(r.motivo === 'SO_BREU_MEXE' ? 'Só Breu mexe no núcleo.' : 'Não deu.');
          setPartida(r.partida);
          if (r.resultado === 'FALHA' || r.resultado === 'EXPLODIU') {
            errar('Falha! −15 s');
            setTremendo(true);
            setTimeout(() => setTremendo(false), 400);
          } else if (r.resultado === 'MODULO_RESOLVIDO') comemorar('Módulo desarmado');
          else if (r.resultado === 'ACERTO') avisar('Certo');
        }}
        aoTexto={(texto) => setRadio((r) => [...r, { id: crypto.randomUUID(), de: aba, em: Date.now(), texto }])}
        aoSinal={(sinal: Sinal) => setSinais((s) => [...s, { id: crypto.randomUUID(), de: aba, em: Date.now(), sinal }].slice(-24))}
      />
    </div>
  );
}
