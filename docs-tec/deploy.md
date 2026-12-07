# Deploy

Mesmo arranjo do tiro, do brasa e do assassino: um container, `sucata-api`, serve a página, o
cliente e o WebSocket das salas (`/api/rooms/<código>/ws`). O Caddy compartilhado da VPS faz o TLS
e repassa tudo para ele. Guia geral: `vps-infra/docs/guia-novo-projeto.md`.

| Peça | Onde |
|---|---|
| Fonte na VPS | `~/apps/sucata`, clone por deploy key somente-leitura (`Host github-sucata` no `~/.ssh/config`) |
| Stack | `docker-compose.prod.yml` (autônomo, sem base) |
| Container | `sucata-api`, só na rede `edge`, nenhuma porta no host, `USER node`, `tini` como PID 1 |
| Imagem | `ghcr.io/jpmvale/sucata:<sha curto>` (pacote privado) |
| Estado | nenhum durável: salas na memória (ADR-S03) |
| Segredos | `~/apps/sucata/.env` (modo 600): `SUCATA_SESSION_SECRET=$(openssl rand -base64 48)` |
| Roteamento | bloco `sucata.imp-software.cloud` no `vps-infra/caddy/Caddyfile` (cópia em `deploy/Caddyfile`; sem `csp_em_vigor`, o app manda a própria CSP com nonce) |
| Esteira | `ci.yml` → `deploy.yml` → `~/bin/deploy.sh sucata <sha>` por chave com forced command |
| Backup | só o `.env` e a deploy key, no backup cifrado de segredos |
| Sondas | interna (`metrica-sonda.sh sucata`) e externa (Synthetic Monitoring) |

Contrato: `GET /api/health` → `{ ok, version, protocolVersion, rooms }` e a raiz `/` em 200.

## Secrets e variáveis do repositório

| tipo | nome | valor |
|---|---|---|
| secret | `VPS_HOST` | host da VPS |
| secret | `VPS_DEPLOY_KEY` | chave privada dedicada (`~/.ssh/id_sucata_deploy`) |
| secret | `VPS_HOST_KEY` | linha do `known_hosts` da VPS (`ssh-keyscan -t ed25519`) |
| variable | `DEPLOY_ENABLED` | `true`; o `deploy.yml` exige também no disparo manual |

## Primeira publicação (passo a passo)

Na VPS (usuário `deploy`):

1. DNS: registro A `sucata` → IP da VPS no painel da Hostinger. Esperar resolver **na VPS**.
2. Deploy key de leitura: `ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519_sucata_deploy -N ''`, a
   `.pub` em GitHub → jpmvale/sucata → Settings → Deploy keys (sem escrita), e no `~/.ssh/config`:
   `Host github-sucata / HostName github.com / IdentityFile ~/.ssh/id_ed25519_sucata_deploy / IdentitiesOnly yes`.
3. `git clone git@github-sucata:jpmvale/sucata.git ~/apps/sucata` e o `.env` (tabela acima).
4. Do `vps-infra`: `bin/deploy.sh`, `caddy/Caddyfile` (validar antes), `crontab` (sonda),
   `bin/checkup-apps.conf` e `bin/backup-segredos.sh` (`.env` e deploy key). Recarregar o Caddy.

Na máquina de desenvolvimento:

5. Chave do Actions: `ssh-keygen -t ed25519 -f ~/.ssh/id_sucata_deploy -C github-actions-sucata@imp-software.cloud -N ''`,
   a `.pub` no `~/.ssh/authorized_keys` da VPS com `command="/home/deploy/bin/deploy.sh",no-agent-forwarding,no-port-forwarding,no-pty,no-X11-forwarding,no-user-rc`.
6. Secrets do repositório (tabela acima).
7. `DEPLOY_ENABLED=true` e Actions → Deploy → Run workflow. Conferir o checklist da §12 do guia.
8. Depois do primeiro acesso: `fail2ban-client reload caddy-login; fail2ban-client reload caddy-abuso`.
9. Sonda externa: `grafana/criar-sondas-externas.py` (o `sucata` em `NOVOS`).
