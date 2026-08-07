import "server-only";
import { apiFetch } from "@/lib/api/client";
import type {
  Categoria,
  Priority,
  Role,
  Status,
  Task,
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
  role: Role;
}) {
  return apiFetch<User>("/usuarios", { method: "POST", body: input });
}

export function updateUser(
  id: string,
  input: { nome?: string; email?: string; role?: Role; senha?: string },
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

export function listTasks() {
  return apiFetch<Task[]>("/tasks");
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
