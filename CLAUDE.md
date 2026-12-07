# Sucata — guia para o Claude Code

Cooperativo de informação assimétrica: três robôs com defeito (Breu sem câmera, Chiado sem
receptor, Lacre sem alto-falante) desarmam um núcleo, cada um no seu aparelho.
Regras em [`docs/regras.md`](docs/regras.md) (RN-*); decisões técnicas em
[`docs-tec/decisoes-tecnicas.md`](docs-tec/decisoes-tecnicas.md) (ADR-S*).
Infra e operação seguem o guia `vps-infra/docs/guia-novo-projeto.md`, como o OmiBomba.

## Como trabalhar aqui

1. **Gerenciador de pacotes:** `npm` (workspaces), como o OmiBomba, o Dominó e o FDP.
2. **Idioma:** documentação, código de domínio, commits e conversa em pt-BR.
3. **Commits:** `tipo: frase` curta em português, com corpo dizendo o porquê.
4. **O motor é puro:** `packages/rules` não lê relógio nem sorteia sozinho (o CI confere).
5. **O servidor é a autoridade e recorta por papel:** toda informação nova do núcleo entra
   em `visao.ts` decidindo quem a recebe, com teste de que os outros não a recebem.
6. **Manual e motor andam juntos:** regra nova de módulo muda `modulos/*.ts` e `manual.ts`
   no mesmo commit, com teste.
7. **Original:** arte, nomes e personagens são próprios. Não copiar jogo existente.
8. **Antes de commitar:** `npm run typecheck && npm test`.
9. **Produção:** push em `main` com CI verde publica sozinho (depois do primeiro deploy).

## Estado atual

Leia [`docs-tec/HANDOFF.md`](docs-tec/HANDOFF.md).
