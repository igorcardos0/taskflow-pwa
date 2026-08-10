import "server-only";
import { apiFetch, apiUpload } from "@/lib/api/client";
import type {
  Cargo,
  Categoria,
  CompartilhamentoAcesso,
  ItemAcesso,
  PaginaAuditoria,
  Priority,
  Status,
  Task,
  TipoAcesso,
  User,
} from "@/lib/types";

/**
 * Acesso a dados da aplicação. Substitui o antigo `src/lib/db.ts` (mock em
 * memória) mantendo os mesmos nomes de função, então as server actions e as
 * pages continuam lendo igual.
 *
 * Duas mudanças de semântica importantes:
 * - `listTasks()` já vem escopada pelo papel do usuário (o developer recebe só
 *   as próprias). O filtro que ficava nas pages saiu.
 * - As funções de escrita não retornam mais `null` para id inexistente: a API
 *   responde 404 e o cliente lança `ApiError`.
 */

// ── Sessão ───────────────────────────────────────────────────────────────

export interface RespostaLogin {
  accessToken: string;
  expiraEm: string;
  /** Step-up do cofre já emitido no login — a senha acabou de ser digitada. */
  vaultToken: string;
  vaultExpiraEm: string;
  usuario: User;
}

export function login(email: string, senha: string) {
  return apiFetch<RespostaLogin>("/auth/login", {
    method: "POST",
    body: { email, senha },
    auth: false,
  });
}

export function me() {
  return apiFetch<User>("/auth/me");
}

export interface RespostaConfirmacaoSenha {
  vaultToken: string;
  expiraEm: string;
}

/** Step-up pra revelar um segredo do cofre — não troca a sessão principal. */
export function confirmarSenhaVault(senha: string) {
  return apiFetch<RespostaConfirmacaoSenha>("/auth/confirmar-senha", {
    method: "POST",
    body: { senha },
  });
}

// ── Usuários ─────────────────────────────────────────────────────────────

export function listUsers() {
  return apiFetch<User[]>("/usuarios");
}

/** Aplica no servidor a regra de quem cada papel pode enxergar. */
export function listUsuariosVisiveis() {
  return apiFetch<User[]>("/usuarios/visiveis");
}

export function createUser(input: {
  nome: string;
  email: string;
  senha: string;
  cargo: Cargo;
  isAdmin: boolean;
}) {
  return apiFetch<User>("/usuarios", { method: "POST", body: input });
}

export function updateUser(
  id: string,
  input: {
    nome?: string;
    email?: string;
    cargo?: Cargo;
    isAdmin?: boolean;
    senha?: string;
  },
) {
  return apiFetch<User>(`/usuarios/${id}`, { method: "PATCH", body: input });
}

export function toggleUserAtivo(id: string, ativo: boolean) {
  return apiFetch<User>(`/usuarios/${id}/ativo`, {
    method: "PATCH",
    body: { ativo },
  });
}

export function updateProfile(nome: string) {
  return apiFetch<User>("/usuarios/me", { method: "PATCH", body: { nome } });
}

export function uploadAvatar(formData: FormData) {
  return apiUpload<User>("/usuarios/me/avatar", formData);
}

export function removeAvatar() {
  return apiFetch<void>("/usuarios/me/avatar", { method: "DELETE" });
}

/** Admin trocando a foto de outro usuário — mesmas regras do upload próprio. */
export function uploadUserAvatar(id: string, formData: FormData) {
  return apiUpload<User>(`/usuarios/${id}/avatar`, formData);
}

export function removeUserAvatar(id: string) {
  return apiFetch<void>(`/usuarios/${id}/avatar`, { method: "DELETE" });
}

export function changePassword(senhaAtual: string, novaSenha: string) {
  return apiFetch<void>("/usuarios/me/senha", {
    method: "PATCH",
    body: { senhaAtual, novaSenha },
  });
}

// ── Categorias ───────────────────────────────────────────────────────────

export function listCategorias() {
  return apiFetch<Categoria[]>("/categorias");
}

export interface CategoriaComContagem extends Categoria {
  totalTasks: number;
}

export function listCategoriasComContagem() {
  return apiFetch<CategoriaComContagem[]>("/categorias", {
    query: { comContagem: "true" },
  });
}

export function createCategoria(input: {
  nome: string;
  descricao: string | null;
}) {
  return apiFetch<Categoria>("/categorias", { method: "POST", body: input });
}

export function updateCategoria(
  id: string,
  input: { nome?: string; descricao?: string | null; ativo?: boolean },
) {
  return apiFetch<Categoria>(`/categorias/${id}`, {
    method: "PATCH",
    body: input,
  });
}

// ── Tasks ────────────────────────────────────────────────────────────────

/**
 * O quadro é uma janela móvel de 7 dias na coluna "Concluído": o que passou
 * disso sai daqui e vai para `listHistorico`.
 *
 * `incluirArquivadas` é o escape hatch para quem precisa do total de verdade —
 * o dashboard, cujo card "Concluído" viraria essa janela sem ninguém pedir.
 */
export function listTasks(opcoes?: { incluirArquivadas?: boolean }) {
  return apiFetch<Task[]>("/tasks", {
    query: { incluirArquivadas: opcoes?.incluirArquivadas ? "true" : undefined },
  });
}

export interface FiltrosHistorico {
  busca?: string;
  prioridade?: Priority;
  categoriaId?: string;
  projeto?: string;
  responsavelId?: string;
  /** Recorte por data de conclusão, em ISO. */
  de?: string;
  ate?: string;
  pagina?: number;
  porPagina?: number;
}

export interface PaginaHistorico {
  itens: Task[];
  total: number;
  pagina: number;
  porPagina: number;
}

/**
 * As tasks que já saíram do quadro. Somente leitura — o servidor recusa
 * qualquer escrita nelas com 409 `TASK_ARQUIVADA`.
 */
export function listHistorico(filtros: FiltrosHistorico = {}) {
  return apiFetch<PaginaHistorico>("/tasks/historico", {
    query: {
      busca: filtros.busca,
      prioridade: filtros.prioridade,
      categoriaId: filtros.categoriaId,
      projeto: filtros.projeto,
      responsavelId: filtros.responsavelId,
      de: filtros.de,
      ate: filtros.ate,
      pagina: filtros.pagina?.toString(),
      porPagina: filtros.porPagina?.toString(),
    },
  });
}

export function findTaskById(id: string) {
  return apiFetch<Task>(`/tasks/${id}`);
}

export function createTask(input: {
  titulo: string;
  descricao: string | null;
  categoriaId: string;
  projeto: string;
  prioridade: Priority;
  prazo: string | null;
  responsavelId: string;
  estimativaMinutos: number | null;
}) {
  return apiFetch<Task>("/tasks", { method: "POST", body: input });
}

export function updateTask(
  id: string,
  input: {
    titulo?: string;
    descricao?: string | null;
    categoriaId?: string;
    projeto?: string;
    prioridade?: Priority;
    prazo?: string | null;
    responsavelId?: string;
    estimativaMinutos?: number | null;
  },
) {
  return apiFetch<Task>(`/tasks/${id}`, { method: "PATCH", body: input });
}

/**
 * Cronômetro da task. Estes endpoints ainda não existem na API — são o
 * contrato que ela precisa expor (o modo demonstração já os implementa em
 * `api/demo.ts`, com as regras que o servidor deve repetir):
 *
 * - só o responsável e o admin podem operar;
 * - só rodam com a task em `EM_ANDAMENTO` ou `EM_REVISAO`;
 * - um cronômetro por task, e uma task por pessoa: iniciar fecha a sessão que
 *   ela tivesse aberta em outra;
 * - parar é *pausar*: soma o tempo no balde do status em que o play foi
 *   apertado e zera `rodandoDesde`, mas mantém a sessão (é ela que segura a
 *   task no card do menu). Quem fecha é o cancelar;
 * - mudar de status com o cronômetro rodando soma o tempo e fecha a sessão,
 *   senão o tempo de revisão entraria como tempo de desenvolvimento.
 */
export function iniciarCronometro(id: string) {
  return apiFetch<Task>(`/tasks/${id}/cronometro/iniciar`, { method: "POST" });
}

export function pararCronometro(id: string) {
  return apiFetch<Task>(`/tasks/${id}/cronometro/parar`, { method: "POST" });
}

/** Fecha a sessão e descarta o que não tinha sido somado; parar é que soma. */
export function cancelarCronometro(id: string) {
  return apiFetch<Task>(`/tasks/${id}/cronometro`, { method: "DELETE" });
}

/**
 * A task que o usuário logado está tocando agora — rodando ou pausada —, ou
 * `null`. Endpoint próprio porque o card do menu aparece em toda página:
 * carregar o board inteiro só para saber isso seria caro.
 */
export function cronometroAtivo() {
  return apiFetch<Task | null>("/tasks/cronometro-ativo");
}

export function updateTaskStatus(id: string, status: Status) {
  return apiFetch<Task>(`/tasks/${id}/status`, {
    method: "PATCH",
    body: { status },
  });
}

export function deleteTask(id: string) {
  return apiFetch<void>(`/tasks/${id}`, { method: "DELETE" });
}

// ── Push ─────────────────────────────────────────────────────────────────

export interface InscricaoPush {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  userAgent?: string;
}

export function inscreverPush(inscricao: InscricaoPush) {
  return apiFetch<{ ok: boolean }>("/push/inscricoes", {
    method: "POST",
    body: inscricao,
  });
}

export function desinscreverPush(endpoint: string) {
  return apiFetch<void>("/push/inscricoes", {
    method: "DELETE",
    body: { endpoint },
  });
}

export function enviarPushTeste(mensagem?: string) {
  return apiFetch<{ enviadas: number; falhas: number }>("/push/teste", {
    method: "POST",
    body: { mensagem },
  });
}

// ── Cofre de acessos ─────────────────────────────────────────────────────

export function listAcessos(opcoes?: { arquivados?: boolean }) {
  return apiFetch<ItemAcesso[]>("/acessos", {
    query: { arquivados: opcoes?.arquivados ? "true" : undefined },
  });
}

export function getAcesso(id: string) {
  return apiFetch<ItemAcesso>(`/acessos/${id}`);
}

export interface DadosItemAcesso {
  titulo: string;
  tipo: TipoAcesso;
  projeto: string | null;
  login: string | null;
  url: string | null;
  notas: string | null;
  /** Ausente em `updateAcesso` mantém o segredo atual. */
  segredo?: string;
  expiraEm: string | null;
}

export function createAcesso(input: DadosItemAcesso & { segredo: string }) {
  return apiFetch<ItemAcesso>("/acessos", { method: "POST", body: input });
}

export function updateAcesso(id: string, input: Partial<DadosItemAcesso>) {
  return apiFetch<ItemAcesso>(`/acessos/${id}`, {
    method: "PATCH",
    body: input,
  });
}

export function arquivarAcesso(id: string) {
  return apiFetch<void>(`/acessos/${id}/arquivar`, { method: "PATCH" });
}

/** Exige `vaultToken` — sem ele a API responde `CONFIRMACAO_NECESSARIA`. */
export function revelarSegredo(
  id: string,
  finalidade: "visualizar" | "copiar",
  vaultToken: string,
) {
  return apiFetch<{ segredo: string }>(`/acessos/${id}/segredo`, {
    query: { finalidade },
    vaultToken,
  });
}

export function listCompartilhamentos(itemId: string) {
  return apiFetch<CompartilhamentoAcesso[]>(
    `/acessos/${itemId}/compartilhamentos`,
  );
}

export function compartilharAcesso(
  itemId: string,
  input: { usuarioId: string; expiraEm: string | null },
) {
  return apiFetch<CompartilhamentoAcesso>(
    `/acessos/${itemId}/compartilhamentos`,
    { method: "POST", body: input },
  );
}

export function revogarCompartilhamento(
  itemId: string,
  compartilhamentoId: string,
) {
  return apiFetch<void>(
    `/acessos/${itemId}/compartilhamentos/${compartilhamentoId}`,
    { method: "DELETE" },
  );
}

export interface FiltrosAuditoria {
  itemId?: string;
  pagina?: number;
  porPagina?: number;
}

/** Sem `itemId`, só admin enxerga — é o feed completo do cofre. */
export function listAuditoria(filtros: FiltrosAuditoria = {}) {
  return apiFetch<PaginaAuditoria>("/acessos/auditoria", {
    query: {
      itemId: filtros.itemId,
      pagina: filtros.pagina?.toString(),
      porPagina: filtros.porPagina?.toString(),
    },
  });
}
