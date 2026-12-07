import { useState } from 'react';
import { NICKNAME_MAX, NICKNAME_MIN, ROOM_CODE_LENGTH } from '@sucata/protocol';
import { PAPEIS } from '@sucata/rules';
import { Robo } from '../components/Robo';

/** A porta de entrada: apelido e sala. Entre o link e a oficina, o mínimo de toques. */
export function Home({
  codigoDoConvite, apelidoInicial, ocupado, aoCriar, aoEntrar, aoTreinar, aoAbrirRegras,
}: {
  codigoDoConvite: string | null;
  apelidoInicial: string;
  ocupado: boolean;
  aoCriar: (apelido: string) => void;
  aoEntrar: (codigo: string, apelido: string) => void;
  aoTreinar: () => void;
  aoAbrirRegras: () => void;
}) {
  const [apelido, setApelido] = useState(apelidoInicial);
  const [codigo, setCodigo] = useState(codigoDoConvite ?? '');
  const limpo = apelido.trim();
  const apelidoOk = limpo.length >= NICKNAME_MIN && limpo.length <= NICKNAME_MAX;
  const codigoOk = codigo.length === ROOM_CODE_LENGTH;

  return (
    <div className="pilha" style={{ gap: 18 }}>
      <header className="pilha" style={{ gap: 10, paddingTop: 16 }}>
        <div className="linha" style={{ gap: 6 }}>{PAPEIS.map((p) => <Robo key={p} papel={p} tamanho={52} />)}</div>
        <h1 className="marca">Suca<span>ta</span></h1>
        <p className="fraco">Três robôs com defeito, um núcleo prestes a explodir. Um não vê, um não ouve, um não fala. Cada um no seu celular.</p>
      </header>

      <section className="cartao pilha">
        <span className="rotulo">seu apelido na oficina</span>
        <input value={apelido} onChange={(e) => setApelido(e.target.value.slice(0, NICKNAME_MAX))} placeholder="Seu apelido" aria-label="Seu apelido" maxLength={NICKNAME_MAX} />
      </section>

      {codigoDoConvite ? (
        <section className="pilha">
          <p>Você foi chamado para a sala <strong style={{ letterSpacing: '0.12em' }}>{codigoDoConvite}</strong>.</p>
          <button style={{ height: 52 }} disabled={!apelidoOk || ocupado} onClick={() => aoEntrar(codigoDoConvite, limpo)}>Entrar na sala</button>
          <button className="fantasma" disabled={!apelidoOk || ocupado} onClick={() => aoCriar(limpo)}>Criar outra sala</button>
        </section>
      ) : (
        <>
          <button style={{ height: 52 }} disabled={!apelidoOk || ocupado} onClick={() => aoCriar(limpo)}>Criar sala</button>
          <div className="linha">
            <span style={{ flex: 1, height: 1, background: 'var(--linha)' }} />
            <span className="fraco pequeno">ou entre com o código</span>
            <span style={{ flex: 1, height: 1, background: 'var(--linha)' }} />
          </div>
          <div className="linha">
            <input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, ROOM_CODE_LENGTH))}
              placeholder="ABCDE" aria-label="Código da sala" autoCapitalize="characters"
              style={{ letterSpacing: '0.3em', fontWeight: 700, textAlign: 'center' }}
            />
            <button className="fantasma" disabled={!apelidoOk || !codigoOk || ocupado} onClick={() => aoEntrar(codigo, limpo)}>Entrar</button>
          </div>
        </>
      )}
      {!apelidoOk && apelido.length > 0 && <span className="fraco pequeno">O apelido precisa ter de {NICKNAME_MIN} a {NICKNAME_MAX} letras.</span>}

      <div className="linha">
        <button className="fantasma cresce" onClick={aoAbrirRegras}>Como se joga</button>
        <button className="fantasma cresce" onClick={aoTreinar}>Treinar sozinho</button>
      </div>
    </div>
  );
}
