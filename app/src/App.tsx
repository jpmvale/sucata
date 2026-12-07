import { useCallback, useEffect, useRef, useState } from 'react';
import { PROTOCOL_VERSION, type RoomView } from '@sucata/protocol';
import { conectar, type Conexao } from './net/socket';
import * as sessao from './net/sessao';
import { frase } from './net/mensagens';
import { avisar, comemorar, definir, errar, ler, useEstado } from './state/loja';
import { Avisos } from './components/Avisos';
import { BloqueioConexao, FaixaConexao } from './components/Conexao';
import { Painel } from './jogo/Painel';
import { Briefing } from './screens/Briefing';
import { ComoJogar } from './screens/ComoJogar';
import { Home } from './screens/Home';
import { Lobby } from './screens/Lobby';
import { Resultado } from './screens/Resultado';
import { Treino } from './screens/Treino';

export function App() {
  const estado = useEstado();
  const conexao = useRef<Conexao | null>(null);
  const [regras, setRegras] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [tremendo, setTremendo] = useState(false);
  const [convite, setConvite] = useState<string | null>(() => sessao.codigoDoConvite());

  const voltarAoInicio = useCallback(() => {
    const codigo = ler().codigo;
    if (codigo) sessao.esquecer(codigo);
    sessao.esquecerUltima();
    conexao.current?.fechar();
    conexao.current = null;
    history.replaceState(null, '', '/');
    setConvite(null);
    definir({ tela: 'home', sala: null, codigo: null, conexao: 'CONECTADO' });
  }, []);

  const tremer = () => {
    setTremendo(true);
    setTimeout(() => setTremendo(false), 400);
  };

  const receber = (msg: { type: string; payload: unknown }) => {
    switch (msg.type) {
      case 'sala:estado': {
        const sala = msg.payload as RoomView;
        const atual = ler().sala;
        if (atual && atual.codigo === sala.codigo && sala.stateVersion < atual.stateVersion) break;
        definir({ sala, desvio: sala.agora - Date.now() });
        break;
      }
      case 'jogo:evento': {
        const { resultado } = msg.payload as { resultado: string };
        if (resultado === 'FALHA') { errar('Falha! O núcleo esquentou: −15 s'); tremer(); }
        else if (resultado === 'MODULO_RESOLVIDO') comemorar('Módulo desarmado!');
        else if (resultado === 'ACERTO') avisar('Certo. Continue.');
        else if (resultado === 'EXPLODIU') tremer();
        break;
      }
      case 'error': {
        const { code, params } = msg.payload as { code: string; params?: { motivo?: string } };
        if (code === 'INVALID_TOKEN' || code === 'ROOM_NOT_FOUND') {
          errar(params?.motivo === 'FORA_DA_SALA' ? 'Você saiu da sala.' : 'Essa sala não existe mais.');
          voltarAoInicio();
          return;
        }
        if (code === 'SESSION_TAKEN') return;
        errar(frase(params?.motivo ?? code));
        break;
      }
      default:
        break;
    }
  };

  const entrar = (s: sessao.Sessao) => {
    sessao.guardar(s.roomCode, s.sessionToken);
    sessao.lembrarSala(s.roomCode);
    history.replaceState(null, '', `/j/${s.roomCode}`);
    definir({ tela: 'sala', codigo: s.roomCode, sala: null });
    conexao.current?.fechar();
    conexao.current = conectar(s.wsUrl, s.sessionToken, {
      aoReceber: receber,
      aoMudarEstado: (c) => definir({ conexao: c }),
    });
  };

  useEffect(() => {
    void sessao.retomar(convite).then((s) => { if (s) entrar(s); });
    return () => conexao.current?.fechar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    void fetch('/api/health').then((r) => r.json()).then((d: { protocolVersion?: number }) => {
      if (typeof d.protocolVersion === 'number' && d.protocolVersion !== PROTOCOL_VERSION) definir({ conexao: 'DESATUALIZADO' });
    }).catch(() => {});
  }, []);

  const enviar = (tipo: string, payload?: unknown) => conexao.current?.enviar(tipo as never, payload ?? {});

  const comApelido = async (apelido: string, f: () => Promise<sessao.Sessao>) => {
    setOcupado(true);
    sessao.guardarApelido(apelido);
    try {
      entrar(await f());
    } catch (e) {
      const codigo = e instanceof sessao.ErroApi ? e.codigo : 'ERRO';
      errar(frase(codigo));
      if (codigo === 'ROOM_NOT_FOUND') { setConvite(null); history.replaceState(null, '', '/'); }
    } finally {
      setOcupado(false);
    }
  };

  const juntar = (codigo: string, apelido: string) => comApelido(apelido, async () => {
    const token = sessao.guardado(codigo);
    const retomada = token ? await sessao.retomarSessao(codigo, token).catch(() => null) : null;
    return retomada ?? sessao.entrarNaSala(codigo, apelido);
  });

  const sair = () => {
    enviar('jogador:sair');
    setTimeout(voltarAoInicio, 150);
  };

  const jogarAqui = () => {
    const codigo = estado.codigo;
    const token = codigo ? sessao.guardado(codigo) : null;
    if (!codigo || !token) return voltarAoInicio();
    void sessao.retomarSessao(codigo, token).then(entrar).catch(voltarAoInicio);
  };

  const sala = estado.sala;
  const naPartida = estado.tela === 'sala' && sala?.status === 'JOGANDO' && sala.partida;
  const larga = naPartida || estado.tela === 'treino';

  const iniciarFase = (fase: number) => {
    enviar('sala:fase', { fase });
    enviar('sala:iniciar');
  };

  return (
    <div className={`casca ${larga ? 'casca--larga' : ''}`}>
      <FaixaConexao estado={estado.tela === 'sala' ? estado.conexao : 'CONECTADO'} />
      <Avisos avisos={estado.avisos} />

      {estado.tela === 'home' && (
        <Home
          codigoDoConvite={convite}
          apelidoInicial={sessao.apelidoGuardado() ?? ''}
          ocupado={ocupado}
          aoCriar={(a) => void comApelido(a, () => sessao.criarSala(a))}
          aoEntrar={(c, a) => void juntar(c, a)}
          aoTreinar={() => definir({ tela: 'treino' })}
          aoAbrirRegras={() => setRegras(true)}
        />
      )}

      {estado.tela === 'treino' && <Treino aoSair={() => definir({ tela: 'home' })} />}

      {estado.tela === 'sala' && !sala && <p className="fraco centro" style={{ paddingTop: 40 }}>Entrando na oficina…</p>}

      {estado.tela === 'sala' && sala?.status === 'LOBBY' && (
        <Lobby sala={sala} enviar={enviar} aoSair={sair} aoAbrirRegras={() => setRegras(true)} />
      )}

      {estado.tela === 'sala' && sala?.status === 'BRIEFING' && <Briefing sala={sala} enviar={enviar} />}

      {naPartida && sala.partida && (
        <Painel
          visao={sala.partida}
          radio={sala.radio}
          sinais={sala.sinais}
          jogadores={sala.jogadores}
          eu={sala.eu}
          desvio={estado.desvio}
          tremendo={tremendo}
          aoAgir={(acao) => enviar('jogo:acao', { acao })}
          aoTexto={(texto) => enviar('radio:texto', { texto })}
          aoSinal={(sinal) => enviar('radio:sinal', { sinal })}
          topoDireita={<button className="fantasma mini" onClick={() => setRegras(true)}>Ajuda</button>}
        />
      )}
      {estado.tela === 'sala' && sala?.status === 'JOGANDO' && !sala.partida && (
        <p className="fraco centro" style={{ paddingTop: 40 }}>A partida está rolando, mas você está sem robô. Espere a próxima.</p>
      )}

      {estado.tela === 'sala' && sala?.status === 'RESULTADO' && sala.partida && (
        <Resultado
          visao={sala.partida}
          ehHost={sala.hostId === sala.eu}
          nomeHost={sala.jogadores.find((j) => j.id === sala.hostId)?.apelido ?? 'o anfitrião'}
          faseLiberada={sala.faseLiberada}
          aoProxima={() => iniciarFase(sala.partida!.fase + 1)}
          aoRepetir={() => iniciarFase(sala.partida!.fase)}
          aoVoltar={() => enviar('sala:voltar')}
        />
      )}

      {regras && <ComoJogar aoFechar={() => setRegras(false)} {...(estado.tela === 'home' ? { aoTreinar: () => { setRegras(false); definir({ tela: 'treino' }); } } : {})} />}

      <BloqueioConexao estado={estado.tela === 'sala' ? estado.conexao : 'CONECTADO'} aoJogarAqui={jogarAqui} aoVoltar={voltarAoInicio} />
    </div>
  );
}
