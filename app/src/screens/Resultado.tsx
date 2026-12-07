import { FASES, TOTAL_FASES, type VisaoPartida } from '@sucata/rules';
import { Nucleo } from '../jogo/Nucleo';

/** O fim: desarmou ou explodiu, e o núcleo inteiro revelado para todos. */
export function Resultado({
  visao, ehHost, nomeHost, faseLiberada, aoProxima, aoRepetir, aoVoltar,
}: {
  visao: VisaoPartida;
  ehHost: boolean;
  nomeHost: string;
  faseLiberada: number;
  aoProxima: () => void;
  aoRepetir: () => void;
  aoVoltar: () => void;
}) {
  const ok = visao.estado === 'DESARMADA';
  const segundos = Math.round(((visao.fimEm ?? visao.prazoEm) - visao.inicioEm) / 1000);
  const ultima = visao.fase >= TOTAL_FASES;
  return (
    <div className="pilha" style={{ gap: 16 }}>
      {!ok && <div className="clarao" />}
      <header className="pilha centro" style={{ gap: 6, paddingTop: 20 }}>
        <span className="rotulo">fase {visao.fase} · {FASES[visao.fase - 1]!.nome}</span>
        <h1 className={`resultado-titulo ${ok ? 'resultado--ok' : 'resultado--bum'}`}>{ok ? 'Núcleo desarmado!' : 'BUM.'}</h1>
        <p className="fraco">
          {ok
            ? `Em ${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}, com ${visao.falhas} falha(s).${ultima ? ' Vocês salvaram o ferro-velho inteiro!' : ''}`
            : visao.motivo === 'TEMPO' ? 'O relógio zerou.' : 'Falhas demais: o núcleo não aguentou.'}
        </p>
      </header>

      {ehHost ? (
        <div className="pilha" style={{ gap: 8 }}>
          {ok && !ultima && faseLiberada > visao.fase && <button style={{ height: 52 }} onClick={aoProxima}>Próxima fase: {FASES[visao.fase]!.nome}</button>}
          <button className={ok ? 'fantasma' : ''} style={{ height: ok ? undefined : 52 }} onClick={aoRepetir}>{ok ? 'Jogar esta de novo' : 'Tentar de novo'}</button>
          <button className="fantasma" onClick={aoVoltar}>Voltar à oficina (trocar robôs ou fase)</button>
        </div>
      ) : (
        <p className="fraco centro">Esperando {nomeHost} decidir o que fazer.</p>
      )}

      <span className="rotulo">o núcleo, revelado</span>
      <p className="pequeno fraco">Agora todo mundo vê tudo. Bom momento para entender onde a conversa travou.</p>
      <Nucleo visao={visao} />
    </div>
  );
}
