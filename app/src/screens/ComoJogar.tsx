import { PAPEIS, TIPOS_DE_MODULO } from '@sucata/rules';
import { Robo } from '../components/Robo';
import { Glifo } from '../components/Glifo';
import { ROBOS, TUTORIAL } from '../jogo/papeis';

/** O tutorial geral: quem é quem, como se conversa, e cada módulo. */
export function ComoJogar({ aoFechar, aoTreinar }: { aoFechar: () => void; aoTreinar?: () => void }) {
  return (
    <div className="gaveta-fundo" onClick={aoFechar}>
      <div className="gaveta pilha" role="dialog" aria-label="Como se joga" onClick={(e) => e.stopPropagation()}>
        <div className="linha" style={{ justifyContent: 'space-between' }}>
          <h2>Como se joga</h2>
          <button className="fantasma" onClick={aoFechar} aria-label="Fechar">✕</button>
        </div>
        <p>Um núcleo instável vai explodir no ferro-velho. Três robôs com defeito precisam desarmá-lo antes do relógio zerar. Nenhum deles consegue sozinho: cada um percebe uma parte e só pode se comunicar de um jeito.</p>

        <span className="rotulo">os três robôs</span>
        {PAPEIS.map((p) => (
          <div key={p} className={`papel-cartao robo-${p}`}>
            <Robo papel={p} />
            <div className="pilha" style={{ gap: 4 }}>
              <span><span className="papel-nome">{ROBOS[p].nome}</span> <span className="fraco pequeno">· {ROBOS[p].defeito}</span></span>
              <span className="pequeno">{ROBOS[p].resumo}</span>
            </div>
          </div>
        ))}

        <span className="rotulo">a conversa</span>
        <ul className="pilha pequeno" style={{ gap: 6, paddingLeft: 18 }}>
          <li><strong>Rádio</strong>: mensagens de texto. Breu e Chiado escrevem; Breu e Lacre leem. Chiado recebe só chiado.</li>
          <li><strong>Sinais</strong>: números, ✓ sim, ✗ não, setas, ✋ espera, ↻ repete. Todos veem e todos podem mandar. É a voz de Lacre.</li>
          <li><strong>Regra da casa</strong>: ninguém fala em voz alta durante a partida. Tudo passa pelo rádio e pelos sinais.</li>
          <li>No <strong>briefing</strong>, antes de cada fase, o rádio é livre para todos: combinem códigos e estratégias.</li>
        </ul>

        <span className="rotulo">o núcleo</span>
        <ul className="pilha pequeno" style={{ gap: 6, paddingLeft: 18 }}>
          <li>Cada módulo errado conta uma <strong>falha</strong> e tira 15 s do relógio. Passou do limite de falhas, ou o relógio zerou: BUM.</li>
          <li>Desarmar uma fase libera a próxima. São 6 fases, cada uma com mais módulos e menos margem.</li>
        </ul>
        {TIPOS_DE_MODULO.map((t) => (
          <div key={t} className="cartao pilha" style={{ gap: 6 }}>
            <h3>{TUTORIAL[t].titulo}</h3>
            <p className="pequeno">{TUTORIAL[t].ideia}</p>
            <p className="pequeno fraco">{TUTORIAL[t].fluxo}</p>
            {t === 'GLIFOS' && (
              <div className="linha quebra" style={{ gap: 4, color: 'var(--texto-fraco)' }}>
                {[2, 7, 9, 13, 16, 23].map((g) => <Glifo key={g} id={g} tamanho={30} />)}
              </div>
            )}
          </div>
        ))}
        <div className="linha">
          {aoTreinar && <button className="fantasma cresce" onClick={aoTreinar}>Treinar sozinho</button>}
          <button className="cresce" onClick={aoFechar}>Entendi</button>
        </div>
      </div>
    </div>
  );
}
