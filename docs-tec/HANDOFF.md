# HANDOFF

## Estado

- Jogável de ponta a ponta: sala com link, escolha ou sorteio de robôs, 6 fases com
  liberação progressiva, briefing tutorial por fase e por papel, rádio com as restrições de
  cada robô, sinais, revisão no fim, treino sozinho.
- Módulos: Fios, Glifos, Sintonia, Pulso.
- Testes: motor (inclusive "jogando certo, toda fase desarma" em 40 sementes por fase e
  "nenhum papel recebe o que não percebe"), sala, servidor de ponta a ponta.
- Ainda não publicado: falta o primeiro deploy (ver `docs-tec/deploy.md`).

## Próximos passos

1. Jogar com gente de verdade e ajustar tempos e limites de falha por fase.
2. Primeiro deploy na VPS.
3. Módulos novos, um por vez, cada um como RN em `docs/regras.md` (ideias: labirinto em que
   Breu anda às cegas; código Morse em luz).
4. Sons (o chiado do rádio, o estalo do fio) e vibração no celular a cada falha.

## Como verificar

```bash
npm install && npm run typecheck && npm test
npm run build:client && npm start   # http://localhost:3000, abra 3 abas
```
