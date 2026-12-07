import type { JogadorView, RadioView, Sinal, SinalView } from '@sucata/protocol';
import type { Acao, VisaoPartida } from '@sucata/rules';
import { Robo } from '../components/Robo';
import { Hud } from './Hud';
import { Manual } from './Manual';
import { Nucleo } from './Nucleo';
import { ROBOS } from './papeis';
import { FaixaSinais, Radio, TecladoSinais } from './Radio';

/**
 * A tela de um robô durante a partida. A mesma para o jogo em rede e para o
 * treino: muda só de onde vêm a visão e para onde vão as ações.
 */
export function Painel({
  visao, radio, sinais, jogadores, eu, desvio, tremendo, aoAgir, aoTexto, aoSinal, topoDireita,
}: {
  visao: VisaoPartida;
  radio: RadioView[];
  sinais: SinalView[];
  jogadores: JogadorView[];
  eu: string;
  desvio: number;
  tremendo: boolean;
  aoAgir: (a: Acao) => void;
  aoTexto: (t: string) => void;
  aoSinal: (s: Sinal) => void;
  topoDireita?: React.ReactNode;
}) {
  const papel = visao.papel;
  const robo = ROBOS[papel];
  const escreve = papel !== 'LACRE';
  const lacre = papel === 'LACRE';

  return (
    <div className={tremendo ? 'tremer' : ''}>
      <Hud visao={visao} desvio={desvio} direita={topoDireita} />
      <div className="grade-jogo">
        <div className="pilha" style={{ gap: 14 }}>
          <div className={`linha robo-${papel}`} style={{ gap: 10 }}>
            <Robo papel={papel} tamanho={40} />
            <span className="pequeno"><span className="papel-nome" style={{ fontSize: 15 }}>{robo.nome}</span> <span className="fraco">· {robo.defeito}</span></span>
          </div>
          {lacre ? (
            <>
              <Nucleo visao={visao} />
              <span className="rotulo">manual de desarme</span>
              <Manual tipos={visao.modulos.map((m) => m.tipo)} />
            </>
          ) : (
            <Nucleo visao={visao} aoAgir={papel === 'BREU' ? aoAgir : undefined} />
          )}
          {papel === 'BREU' && <p className="pequeno fraco">Fios: um toque arma, o segundo corta. Teclas e lâmpadas: 1 e 2 em cima, 3 e 4 embaixo.</p>}
          {papel === 'CHIADO' && <p className="pequeno fraco">Você não mexe no núcleo e não lê o rádio. Descreva o que vê e acompanhe os sinais.</p>}
        </div>

        <div className="pilha" style={{ gap: 14 }}>
          <section className="cartao pilha" style={{ gap: 8 }}>
            <span className="rotulo">sinais</span>
            <FaixaSinais sinais={sinais} jogadores={jogadores} />
            <TecladoSinais aoSinalizar={aoSinal} />
          </section>
          <section className="cartao pilha" style={{ gap: 8 }}>
            <span className="rotulo">rádio {papel === 'CHIADO' ? '· receptor queimado' : ''}</span>
            <Radio
              radio={radio}
              jogadores={jogadores}
              eu={eu}
              podeEscrever={escreve}
              motivoMudo="Seu alto-falante está queimado: responda com os sinais."
              aoEnviar={aoTexto}
            />
          </section>
        </div>
      </div>
    </div>
  );
}
