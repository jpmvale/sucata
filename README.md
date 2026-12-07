# Sucata

Cooperativo de informação assimétrica no navegador, uma pessoa por aparelho. Um núcleo
instável vai explodir no ferro-velho, e três robôs com defeito precisam desarmá-lo:

- **Breu** (câmera queimada) é o único que mexe no núcleo, mas vê tudo em silhueta.
- **Chiado** (receptor queimado) vê o núcleo inteiro e escreve no rádio, mas não lê o rádio.
- **Lacre** (alto-falante queimado) tem o Manual de Desarme e lê o rádio, mas só responde com sinais.

O servidor manda a cada pessoa só o que o robô dela percebe: a limitação é de verdade, não
de honra. Regras completas em [`docs/regras.md`](docs/regras.md).

Irmão do [OmiBomba](https://github.com/jpmvale/omi-bomba), do Dominó e do FDP: mesma
arquitetura de sala, convite e publicação na VPS.

## O que tem

- Sala com código de 5 letras e link `/j/{código}` que chega no WhatsApp como cartão.
- Escolha de robô (ou sorteio pelo anfitrião).
- **6 fases** em campanha: cada uma soma módulos, encurta a margem de falhas e pede mais
  etapas de conversa. Desarmar uma fase libera a próxima.
- **4 módulos**: Fios, Glifos, Sintonia e Pulso, cada um com o seu caminho
  Chiado → Lacre → Breu.
- **Briefing antes de cada fase**: o tutorial do módulo novo do ponto de vista do seu robô,
  com o que os outros fazem, e um rádio livre para combinar a estratégia.
- **Como se joga**: gaveta com os papéis, a conversa e cada módulo.
- **Treino sozinho**: o motor roda no navegador e as abas trocam de robô, para aprender as
  três telas antes de chamar os amigos.
- Revisão no fim: o núcleo inteiro revelado para todos.
- Reconexão sozinha e retomada pelo link.

## Desenvolvimento

Requer Node 22+ (a imagem de produção usa o 24).

```bash
npm install
npm run build:client   # obrigatório antes do primeiro `npm start`
npm start              # http://localhost:3000
npm test
npm run typecheck
```

Para mexer na interface com recarga automática, rode `npm run dev:client` (porta 5173)
junto com `npm run dev`. Abra três abas (ou janelas anônimas) para ter os três robôs.

## Arquitetura

```
packages/rules/      motor: fases, módulos, visão por papel, manual — puro e determinístico
packages/protocol/   contrato cliente ↔ servidor + validação (zod, só no servidor)
packages/room/       sala: papéis, fases liberadas, briefing, rádio e sinais
server/              HTTP (Hono) + WebSocket (ws) num processo só
app/                 cliente Vite + React
```

- **O servidor é a única autoridade** e recorta o retrato por papel (`visaoPara`). Nenhuma
  resposta (ordem dos glifos, frequência, sequência do pulso) sai do servidor.
- As salas vivem na memória do processo ([ADR-S03](docs-tec/decisoes-tecnicas.md)).

Decisões em [`docs-tec/decisoes-tecnicas.md`](docs-tec/decisoes-tecnicas.md), publicação em
[`docs-tec/deploy.md`](docs-tec/deploy.md), estado atual em
[`docs-tec/HANDOFF.md`](docs-tec/HANDOFF.md).

## Licença

MIT.
