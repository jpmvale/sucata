# Decisões técnicas

## ADR-S01 · Mesma arquitetura do OmiBomba

npm workspaces, motor puro em `packages/rules`, protocolo com zod só no servidor, sala em
funções puras, Hono + ws num processo, cliente Vite + React servido pelo mesmo processo.
Motivo: o mesmo jeito de criar sala, convidar, publicar e operar dos outros jogos.

## ADR-S02 · Retrato por pessoa, recortado pelo papel

O OmiBomba manda o mesmo retrato para a sala inteira. Aqui cada socket recebe
`viewFor(sala, jogador)`, que chama `visaoPara(partida, papel)`. A deficiência de cada robô
é aplicada no servidor: o navegador de Breu nunca recebe uma cor, o de Chiado nunca recebe o
texto do rádio dos outros durante a partida. Testes conferem as duas coisas.

## ADR-S03 · Salas só em memória, sem Redis

Partidas duram minutos e a sala é recriada em segundos pelo mesmo link. Um deploy no meio
derruba as salas vivas. Se isso incomodar, o caminho é o `packages/store` do OmiBomba.

## ADR-S04 · Sem tempo real a 20 passos/s

Nada no núcleo se move sozinho: o servidor manda o retrato a cada mudança, e o relógio da
partida é desenhado no cliente a partir de `prazoEm` e do `agora` do servidor. O relógio do
processo bate a cada 200 ms só para explodir quem estourou o prazo.

## ADR-S05 · Treino roda o motor no navegador

O motor é puro e não tem segredo a proteger num aparelho só, então o treino importa
`@sucata/rules` direto e troca de robô por abas. Na partida em rede, o cliente nunca decide
regra.
