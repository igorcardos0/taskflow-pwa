# Integração com a API

Referência do contrato HTTP e das decisões que valem a pena conhecer antes de
mexer no backend. Base: `http://localhost:3333/api`. Swagger em `/api/docs`
(ligado por `SWAGGER_ENABLED`).

## Autenticação

A API emite o JWT (HS256, 7 dias) no login; o Next guarda no cookie httpOnly
`taskflow_session` e o reenvia como `Authorization: Bearer`.

**O token diz apenas quem é o usuário.** Papel, nome e estado são recarregados do
banco a cada requisição pelo `JwtAuthGuard`. Por isso desativar ou rebaixar
alguém vale imediatamente, em vez de esperar o token expirar.

A claim `tv` (token version) é comparada com `usuarios.token_version`. O contador
é incrementado quando a senha muda, o papel muda ou a conta é desativada — o que
invalida na hora todas as sessões daquele usuário.

## Endpoints

Legenda: **A** = só ADMIN · **✓** = qualquer autenticado · **livre** = público.

### Auth
| Método | Rota | Quem | Notas |
| --- | --- | --- | --- |
| POST | `/auth/login` | livre | 5 tentativas/min por IP+email. Retorna `{ accessToken, expiraEm, usuario }` |
| GET | `/auth/me` | ✓ | Usuário atual, direto do banco |

### Usuários
| Método | Rota | Quem | Notas |
| --- | --- | --- | --- |
| GET | `/usuarios` | A | Time inteiro |
| GET | `/usuarios/visiveis` | ✓ | Admin recebe todos; developer, só quem aparece nas próprias tasks |
| POST | `/usuarios` | A | 409 se o email já existe |
| PATCH | `/usuarios/:id` | A | Senha vazia mantém a atual |
| PATCH | `/usuarios/:id/ativo` | A | 403 ao tentar desativar a própria conta |
| PATCH | `/usuarios/me` | ✓ | Só `nome` |
| PATCH | `/usuarios/me/senha` | ✓ | 204; confere a senha atual |

### Categorias
| Método | Rota | Quem | Notas |
| --- | --- | --- | --- |
| GET | `/categorias` | ✓ | `?ativo=true`, `?comContagem=true` |
| POST | `/categorias` | A | 409 se o nome já existe |
| PATCH | `/categorias/:id` | A | |
| PATCH | `/categorias/:id/ativo` | A | |

**Não existe DELETE.** Categoria só é desativada — as tasks antigas continuam
apontando para ela, e o `onDelete: Restrict` do banco impede o contrário.

### Tasks
| Método | Rota | Quem | Notas |
| --- | --- | --- | --- |
| GET | `/tasks` | ✓ | **Developer recebe só as próprias.** **Exclui as arquivadas** salvo `incluirArquivadas=true`. Filtros: `busca`, `status`, `prioridade`, `categoriaId`, `projeto`, `responsavelId`, `prazo` (`atrasadas`/`hoje`/`semana`) |
| GET | `/tasks/cronometro-ativo` | ✓ | A task cronometrada pelo usuário, ou `null`. Declarada antes de `/tasks/:id` |
| GET | `/tasks/historico` | ✓ | Só as arquivadas, mais recente primeiro. Paginado: `{ itens, total, pagina, porPagina }`. Filtros: `busca`, `prioridade`, `categoriaId`, `projeto`, `responsavelId`, `de`, `ate` |
| GET | `/tasks/:id` | ✓ | Fora do escopo → **404** (não 403: não revela que existe). Arquivada continua legível |
| POST | `/tasks` | A | `status` e `criadoPorId` vêm do servidor |
| PATCH | `/tasks/:id` | A | |
| PATCH | `/tasks/:id/status` | ✓ | Admin move qualquer uma; developer só onde é responsável |
| POST | `/tasks/:id/cronometro/iniciar` | ✓ | Responsável ou admin. Fecha a sessão aberta em outra task |
| POST | `/tasks/:id/cronometro/parar` | ✓ | **Pausa**: soma o tempo e mantém a sessão |
| DELETE | `/tasks/:id/cronometro` | ✓ | Cancela: fecha a sessão **sem** somar. Devolve a task |
| DELETE | `/tasks/:id` | A | 204 |

Toda task vem com `categoria`, `responsavel` e `criadoPor` embutidos.

#### Arquivamento

Uma task concluída fica **7 dias** no quadro e depois é considerada arquivada:

```
arquivada ⟺ status = CONCLUIDO  e  concluidoEm < agora − 7 dias
```

Não há coluna nem job — o corte é calculado na leitura, e o campo booleano
`arquivada` vem calculado no payload para que cliente e servidor não julguem a
fronteira com relógios diferentes. **Toda escrita numa task arquivada responde
409 `TASK_ARQUIVADA`**: editar, mudar status, excluir e as três rotas de
cronômetro. É daí que vem a imutabilidade do histórico — a linha não muda de
tabela.

### Push
| Método | Rota | Quem |
| --- | --- | --- |
| GET | `/push/chave-publica` | ✓ |
| POST | `/push/inscricoes` | ✓ |
| DELETE | `/push/inscricoes` | ✓ |
| POST | `/push/teste` | ✓ |

### Health
`GET /health` (livre) → `{ status, banco }`.

## Formato de erro

```json
{
  "codigo": "CATEGORIA_DESATIVADA",
  "mensagem": "Essa categoria está desativada.",
  "campo": "categoriaId",
  "detalhes": { "categoriaId": ["Essa categoria está desativada."] },
  "status": 422,
  "caminho": "/api/tasks",
  "timestamp": "2026-08-07T19:00:00.000Z"
}
```

`detalhes` sai no mesmo formato do `zod.flatten().fieldErrors`, que é o que os
formulários do front já consomem — `src/lib/api/errors.ts` faz a tradução:
`detalhes` → `fieldErrors`, resto → `error` (toast).

| Código | Status | Mensagem |
| --- | --- | --- |
| `VALIDACAO` | 400 | Confira os campos destacados. |
| `CREDENCIAIS_INVALIDAS` | 401 | Email ou senha incorretos. |
| `NAO_AUTENTICADO` | 401 | Sessão expirada ou inválida. |
| `SEM_PERMISSAO` | 403 | Apenas administradores podem… (varia por recurso) |
| `NAO_E_SUA_TASK` | 403 | Você só pode alterar o status das suas próprias tasks. |
| `AUTO_DESATIVACAO` | 403 | Você não pode desativar sua própria conta. |
| `TASK_NAO_ENCONTRADA` | 404 | Task não encontrada. |
| `USUARIO_NAO_ENCONTRADO` | 404 | Usuário não encontrado. |
| `CATEGORIA_NAO_ENCONTRADA` | 404/422 | Categoria não encontrada. |
| `TASK_ARQUIVADA` | 409 | Essa task está no histórico e não pode mais ser alterada. |
| `CRONOMETRO_JA_RODANDO` | 409 | O cronômetro dessa task já está rodando. |
| `CRONOMETRO_PARADO` | 409 | O cronômetro dessa task não está rodando. |
| `STATUS_SEM_CRONOMETRO` | 422 | O cronômetro só roda com a task em andamento ou em revisão. |
| `EMAIL_EM_USO` | 409 | Já existe um usuário com esse email. |
| `NOME_EM_USO` | 409 | Já existe uma categoria com esse nome. |
| `CATEGORIA_DESATIVADA` | 422 | Essa categoria está desativada. |
| `RESPONSAVEL_INVALIDO` | 422 | Selecione um desenvolvedor ativo como responsável. |
| `MUITAS_TENTATIVAS` | 429 | Muitas tentativas. Espere um minuto e tente de novo. |
| `ERRO_INTERNO` | 500 | Erro inesperado. Tente novamente. |

## Modelagem

- **Collation `utf8mb4_unicode_ci`** no banco inteiro. É *case*- e
  *accent-insensitive*: `email` e `categorias.nome` ficam únicos sem distinção de
  caixa sem nenhum código, e `ORDER BY nome` sai na ordem correta em português.
  *Efeito colateral consciente*: "Páginas" e "Paginas" colidem no unique.
  A collation é fixada no `docker-compose.yml` **e** nas migrations; mudar só um
  dos lados causa "illegal mix of collations" nos joins.
- **`Task.projeto` é texto livre**, não FK. É um eixo diferente de `categoria`:
  categoria é o tipo de trabalho (Páginas, App mobile), projeto é o site/frente.
- **IDs com prefixo** (`user_`, `cat_`, `task_`), o que preserva os ids fixos do
  seed (`user_admin`, `cat_paginas`).
- **Datas** viajam como string ISO 8601 — é o que o frontend espera em todo lugar.
- **`InscricaoPush.endpointHash`**: o endpoint de push passa de 500 caracteres e
  estoura o limite de índice do InnoDB em utf8mb4, então o unique vai num
  SHA-256 `CHAR(64)`.

## Divergências deliberadas do protótipo

Comportamentos que mudaram de propósito ao sair do mock em memória:

1. **Limites de tamanho novos** — `titulo` (180), `projeto` (120), `nome` (120),
   `descricao` de task (5000). O mock não tinha limite; as colunas têm.
2. **`responsavelId` é validado**: precisa existir, estar ativo e ser DEVELOPER.
   Antes, qualquer string passava.
3. **Operações em id inexistente retornam 404.** Antes respondiam sucesso.
4. **Escopo por papel é do servidor.** Antes o servidor mandava todas as tasks e
   a página filtrava — o que não protegia nada.
5. **Rate limit no login** e comparação bcrypt sempre executada (inclusive para
   email inexistente), fechando o oráculo de tempo que permitia enumerar contas.
6. **Trocar a senha usa o id da sessão**, não o email do token. O jeito antigo
   quebrava se um admin trocasse o email do usuário.
7. **As ações imperativas do front retornam `{ ok, mensagem }`** em vez de lançar
   erro: em produção o Next substitui a mensagem de erros lançados em Server
   Actions por um digest, e o toast mostrava um texto inútil.
