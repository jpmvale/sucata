import type { EstadoConexao } from '../net/socket';

export function FaixaConexao({ estado }: { estado: EstadoConexao }) {
  if (estado !== 'RECONECTANDO' && estado !== 'CONECTANDO') return null;
  return <div className="faixa-conexao">{estado === 'CONECTANDO' ? 'Conectando…' : 'Sinal fraco. Reconectando…'}</div>;
}

export function BloqueioConexao({ estado, aoJogarAqui, aoVoltar }: { estado: EstadoConexao; aoJogarAqui: () => void; aoVoltar: () => void }) {
  if (estado !== 'SESSAO_ASSUMIDA' && estado !== 'ENCERRADA' && estado !== 'DESATUALIZADO') return null;
  return (
    <div className="bloqueio">
      <div className="cartao pilha centro" style={{ maxWidth: 360 }}>
        {estado === 'SESSAO_ASSUMIDA' && <>
          <h2>Aberto em outra aba</h2>
          <p className="fraco">Seu robô está sendo controlado em outra aba ou aparelho.</p>
          <button onClick={aoJogarAqui}>Jogar aqui</button>
        </>}
        {estado === 'ENCERRADA' && <>
          <h2>A sala fechou</h2>
          <button onClick={aoVoltar}>Voltar ao início</button>
        </>}
        {estado === 'DESATUALIZADO' && <>
          <h2>Versão nova no ar</h2>
          <button onClick={() => location.reload()}>Recarregar</button>
        </>}
      </div>
    </div>
  );
}
