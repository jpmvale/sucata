import { useState } from 'react';
import { CORES_DO_PULSO, MANUAL, NOMES_DOS_MODULOS, type TipoModulo } from '@sucata/rules';
import { Glifo } from '../components/Glifo';
import { NOME_DA_COR } from './papeis';

/** O Manual de Desarme de Lacre. Só as páginas dos módulos desta fase. */
export function Manual({ tipos }: { tipos: TipoModulo[] }) {
  const unicos = [...new Set(tipos)];
  const [aba, setAba] = useState<TipoModulo>(unicos[0] ?? 'FIOS');
  return (
    <div className="pilha" style={{ gap: 10 }}>
      <div className="manual-abas" role="tablist">
        {unicos.map((t) => (
          <button key={t} role="tab" aria-selected={aba === t} className={aba === t ? '' : 'fantasma'} onClick={() => setAba(t)}>
            {NOMES_DOS_MODULOS[t]}
          </button>
        ))}
      </div>
      <div className="manual">
        {aba === 'FIOS' && <PaginaFios />}
        {aba === 'GLIFOS' && <PaginaGlifos />}
        {aba === 'SINTONIA' && <PaginaSintonia />}
        {aba === 'PULSO' && <PaginaPulso />}
        <p style={{ fontSize: 12, marginTop: 10, opacity: 0.75 }}>
          Série: vogais são A, E, I, O, U. O último caractere da série é sempre um dígito.
        </p>
      </div>
    </div>
  );
}

function PaginaFios() {
  return (
    <div className="pilha" style={{ gap: 10 }}>
      <h3>Fios</h3>
      <p style={{ fontSize: 13 }}>Conte os fios. Use a tabela da quantidade e aplique a <strong>primeira</strong> regra que valer. Posições contam de cima (1) para baixo.</p>
      {([3, 4, 5, 6] as const).map((n) => (
        <div key={n}>
          <strong>{n} fios</strong>
          <ol>{MANUAL.regrasDosFios[n].map((r) => <li key={r}>{r}</li>)}</ol>
        </div>
      ))}
    </div>
  );
}

function PaginaGlifos() {
  return (
    <div className="pilha" style={{ gap: 10 }}>
      <h3>Glifos</h3>
      <p style={{ fontSize: 13 }}>Só uma coluna tem os quatro símbolos das teclas. Apertem na ordem em que aparecem nela, de cima para baixo.</p>
      <div className="colunas-glifos">
        {MANUAL.colunasDeGlifos.map((coluna, i) => (
          <div key={i} className="coluna-glifos">
            <strong style={{ fontSize: 12 }}>{String.fromCharCode(65 + i)}</strong>
            {coluna.map((g) => <Glifo key={g} id={g} tamanho={34} cor="#241c14" />)}
          </div>
        ))}
      </div>
    </div>
  );
}

function PaginaSintonia() {
  const linhas = Object.entries(MANUAL.frequencias).sort(([a], [b]) => a.localeCompare(b));
  return (
    <div className="pilha" style={{ gap: 10 }}>
      <h3>Sintonia</h3>
      <p style={{ fontSize: 13 }}>Ache a palavra do visor e transmita na frequência indicada. Atenção: as palavras se parecem.</p>
      <table>
        <thead><tr><th>Palavra</th><th>Frequência</th><th>Palavra</th><th>Frequência</th></tr></thead>
        <tbody>
          {linhas.slice(0, 6).map(([p, f], i) => {
            const [p2, f2] = linhas[i + 6]!;
            return <tr key={p}><td>{p}</td><td><strong>{f}</strong></td><td>{p2}</td><td><strong>{f2}</strong></td></tr>;
          })}
        </tbody>
      </table>
    </div>
  );
}

function PaginaPulso() {
  return (
    <div className="pilha" style={{ gap: 10 }}>
      <h3>Pulso</h3>
      <p style={{ fontSize: 13 }}>Para cada cor que piscou, toque a lâmpada da cor da tabela. A tabela depende da série ter vogal e de quantas falhas o núcleo já tem. Errar zera a etapa.</p>
      {(['COM_VOGAL', 'SEM_VOGAL'] as const).map((k) => (
        <div key={k}>
          <strong>Série {k === 'COM_VOGAL' ? 'COM' : 'SEM'} vogal</strong>
          <table>
            <thead><tr><th>Piscou</th><th>0 falhas</th><th>1 falha</th><th>2+ falhas</th></tr></thead>
            <tbody>
              {CORES_DO_PULSO.map((cor) => (
                <tr key={cor}>
                  <td><strong>{NOME_DA_COR[cor]}</strong></td>
                  {MANUAL.tabelasDoPulso[k].map((t, i) => <td key={i}>{NOME_DA_COR[t[cor]]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}
