# Lusa Task Flow

Gestão de tarefas para os sites de arrecadação da LUSA.

Duas peças no mesmo repositório:

| Pasta | O que é |
| --- | --- |
| raiz (`src/`) | Frontend Next.js 16 (App Router, React 19). É também um **PWA instalável**. |
| `api/` | Backend NestJS 11 + Prisma + MySQL 8. Projeto independente, com `package.json` e `tsconfig` próprios. |

O navegador fala **só com o Next**. Quem conversa com a API é o servidor do Next,
repassando o mesmo JWT que está no cookie `httpOnly` (padrão BFF). Assim o token
nunca fica exposto a JavaScript e não há CORS com credenciais no caminho.

```
Browser ──cookie httpOnly──> Next (server actions / RSC)
                               │  Authorization: Bearer <mesmo JWT>
                               ▼
                        NestJS API ──> MySQL
```

## Pré-requisitos

- Node.js 20+ (testado no 24)
- Docker, para o MySQL de desenvolvimento

## Modo demonstração (sem backend)

Enquanto a API está em desenvolvimento, o front sobe sozinho: `npm install &&
npm run dev` e pronto — nada de Docker, MySQL ou `.env`.

`NEXT_PUBLIC_DEMO_MODE` vem ligado por padrão e faz `@/lib/api` responder pelo
backend simulado (`src/lib/api/demo.ts`), com os mesmos dados do seed e as
mesmas regras de papel do NestJS.

O estado fica num cookie comprimido (`src/lib/api/demo-estado.ts`), não na
memória do processo — em hospedagem serverless cada requisição pode cair numa
instância diferente, e um objeto em módulo faria as alterações sumirem de forma
aleatória. Como efeito, o sandbox é **por navegador**: duas pessoas testando ao
mesmo tempo não atrapalham uma à outra. Limpar os cookies volta ao estado
inicial.

O que não funciona no modo demonstração: push notifications (dependem da chave
VAPID privada, que mora na API).

## Tempo das tasks

Cada task tem uma estimativa (só o admin define, nos formulários de criar e
editar) e quatro tempos, medidos de dois jeitos diferentes:

| Status | Como conta |
| --- | --- |
| A fazer | Sozinho, do momento em que a task nasce até sair de lá pela primeira vez |
| Em andamento | Cronômetro: só corre com o play ligado |
| Em revisão | Cronômetro: só corre com o play ligado |
| Concluído | Sozinho, desde a entrega ("concluída há...") |

O play aparece no card e no detalhe, para o responsável e para o admin, e só
com a task em andamento ou em revisão — nos outros dois status não há nada para
cronometrar. É um cronômetro por task: quem trabalha nela se reveza, e qualquer
um dos dois pode parar o que o outro deixou ligado. Mudar o status para o
cronômetro antes de mudar, senão o tempo de revisão entraria como tempo de
desenvolvimento.

Os dois endpoints que isso exige (`POST /tasks/:id/cronometro/iniciar` e
`/parar`) **ainda não existem na API** — estão declarados em
`src/lib/api/rest.ts`, com as regras que o servidor precisa repetir, e
implementados de verdade no modo demonstração.

### Deploy só do front na Vercel

Importe o repositório e faça deploy — **sem nenhuma variável de ambiente**. O
preset do Next já cobre build e runtime, e o modo demonstração dispensa
`SESSION_SECRET` (usa um segredo fixo, já que não há dado real a proteger) e
`API_URL`. A pasta `api/` não vai junto: ela está no `.gitignore` deste
repositório.

Quando a API entrar no ar, é só definir `NEXT_PUBLIC_DEMO_MODE=false`,
`SESSION_SECRET` e `API_URL` no projeto da Vercel — nenhum código muda.

Para desligar o modo demonstração localmente, `NEXT_PUBLIC_DEMO_MODE=false` no
`.env` e a seção abaixo.

## Subindo o projeto (com a API)

```bash
# 1. Dependências
npm install
npm run api:install

# 2. Configuração — o MESMO SESSION_SECRET nos dois arquivos
cp .env.example .env
cp api/.env.example api/.env
openssl rand -base64 48        # cole o resultado em SESSION_SECRET nos DOIS

# 3. Banco (MySQL 8 em container) + schema + dados iniciais
npm run db:up
npm run db:migrate             # = prisma migrate deploy
npm run db:seed

# 4. Dois terminais
npm run api:dev                # API   → http://localhost:3333/api  (docs em /api/docs)
npm run dev                    # Front → http://localhost:3000
```

### Contas de teste

| Email | Senha | Papel |
| --- | --- | --- |
| `admin@taskflow.local` | `admin123` | Administrador |
| `dev1@taskflow.local` | `dev123` | Desenvolvedor |
| `dev2@taskflow.local` | `dev123` | Desenvolvedor |

### Por que `migrate deploy` e não `migrate dev`

O usuário `taskflow` do `api/docker-compose.yml` só tem `GRANT ALL ON taskflow.*`,
e o `prisma migrate dev` precisa criar um shadow database para conferir o schema —
o que dá `P3014`. Por isso `db:migrate` roda `migrate deploy`, que aplica os
arquivos de migration direto.

Para gerar o SQL de uma alteração no `schema.prisma`, use
`npm --prefix api run prisma:diff`, cole a saída num
`api/prisma/migrations/<timestamp>_<nome>/migration.sql` e rode `db:migrate`.
Se preferir o fluxo normal do `migrate dev`, libere o shadow db como root:

```sql
GRANT ALL PRIVILEGES ON `prisma_migrate_shadow_db%`.* TO 'taskflow'@'%';
```

## Push notifications

```bash
npx web-push generate-vapid-keys
```

- `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT` em `api/.env`
- a **mesma** chave pública em `NEXT_PUBLIC_VAPID_PUBLIC_KEY` no `.env` da raiz

Sem essas variáveis a API sobe normalmente — só o push fica desligado. O opt-in
fica em **Configurações → Notificações**.

## Testando o PWA

Instalação e push exigem HTTPS (ou `localhost`):

```bash
npm run dev:https              # https://localhost:3000 com certificado local
```

Depois, no DevTools → Application: o manifest não pode acusar erro de
instalabilidade e o service worker precisa estar "activated". No iPhone, push só
funciona com o app instalado na tela de início (iOS 16.4+).

Para regerar os ícones a partir do kit de marca (`docs/marca/`):

```bash
npm run icons:gen
```

## Colocando em produção

O que muda é o `api/.env`:

1. `DATABASE_URL` apontando para o MySQL do servidor.
2. `SESSION_SECRET` novo e igual ao do `.env` do front.
3. `CORS_ORIGIN` com o domínio real; `SWAGGER_ENABLED=false`.
4. `npm --prefix api run prisma:deploy` aplica as migrations (não use
   `prisma:migrate`, que é de desenvolvimento).
5. `npm --prefix api run build && npm --prefix api run start:prod`.

O seed é opcional em produção: ele cria as contas de exemplo. Rode uma vez para
ter o primeiro admin e **troque a senha em seguida**.

Detalhes do contrato HTTP, códigos de erro e decisões de modelagem estão em
[docs/integracao-api.md](docs/integracao-api.md).
