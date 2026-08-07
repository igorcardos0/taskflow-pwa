import "server-only";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api/errors";
import {
  assinarTokenDemo,
  decrypt,
  getSessionCookieValue,
} from "@/lib/session";
import type { Categoria, Priority, Role, Status, Task, User } from "@/lib/types";
import {
  CATEGORIAS_DEMO,
  TASKS_DEMO,
  USUARIOS_DEMO,
} from "@/lib/api/demo-dados";
import type {
  CategoriaComContagem,
  InscricaoPush,
  RespostaLogin,
} from "@/lib/api/rest";

/**
 * Backend simulado. Implementa a mesma superfície de `@/lib/api/rest`, mas com
 * os dados em memória e as regras de papel reproduzidas do NestJS
 * (`api/src/**\/*.service.ts`) — o que a interface exercita aqui é o mesmo
 * comportamento que ela vai encontrar quando a API entrar no ar.
 *
 * Limites conhecidos, e aceitáveis para uma demonstração:
 * - o estado vive no processo do servidor; reiniciar (ou um novo contêiner, em
 *   hospedagem serverless) devolve tudo ao estado inicial;
 * - as senhas ficam em texto puro, porque não há nada real para proteger.
 */

interface UsuarioDemo extends User {
  senha: string;
}

interface Estado {
  usuarios: UsuarioDemo[];
  categorias: Categoria[];
  tasks: Task[];
  inscricoesPush: string[];
}

function emDias(dias: number) {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return data.toISOString();
}

function estadoInicial(): Estado {
  const agora = new Date().toISOString();
  return {
    usuarios: USUARIOS_DEMO.map((usuario) => ({
      ...usuario,
      ativo: true,
      criadoEm: agora,
    })),
    categorias: CATEGORIAS_DEMO.map((categoria) => ({
      ...categoria,
      ativo: true,
      criadoEm: agora,
    })),
    tasks: TASKS_DEMO.map(({ prazoEmDias, criadoHaDias, ...resto }) => ({
      ...resto,
      prazo: emDias(prazoEmDias),
      criadoEm: emDias(-criadoHaDias),
      atualizadoEm: emDias(-criadoHaDias),
      criadoPorId: "user_admin",
    })),
    inscricoesPush: [],
  };
}

/**
 * No `globalThis` para o hot reload do dev não zerar o que foi criado durante a
 * navegação — cada recompilação traz um módulo novo, mas o objeto continua o
 * mesmo.
 */
const global = globalThis as typeof globalThis & { __taskflowDemo?: Estado };
const estado = (global.__taskflowDemo ??= estadoInicial());

let sequencia = 0;
function gerarId(prefixo: string) {
  sequencia += 1;
  return `${prefixo}_${Date.now().toString(36)}${sequencia.toString(36)}`;
}

/** Mesma projeção do `usuarioPublicoSelect` da API: a senha nunca sai daqui. */
function publico(usuario: UsuarioDemo): User {
  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    role: usuario.role,
    ativo: usuario.ativo,
    criadoEm: usuario.criadoEm,
  };
}

function porNome<T extends { nome: string }>(a: T, b: T) {
  return a.nome.localeCompare(b.nome, "pt-BR");
}

/** Quem está logado, na mesma leitura de cookie que o cliente HTTP real faz. */
async function usuarioAtual() {
  const sessao = await decrypt(await getSessionCookieValue());
  if (!sessao) redirect("/login");

  const usuario = estado.usuarios.find((u) => u.id === sessao.userId);
  // Só acontece se o servidor reiniciou e perdeu o estado com o cookie ainda
  // válido. Recomeçar pelo login é o caminho previsível.
  if (!usuario || !usuario.ativo) redirect("/login");

  return usuario;
}

function naoEncontrada() {
  return new ApiError(404, "TASK_NAO_ENCONTRADA", "Task não encontrada.");
}

function deCampo(status: number, codigo: string, campo: string, mensagem: string) {
  return new ApiError(status, codigo, mensagem, campo, { [campo]: [mensagem] });
}

// ── Sessão ───────────────────────────────────────────────────────────────

export async function login(
  email: string,
  senha: string,
): Promise<RespostaLogin> {
  const usuario = estado.usuarios.find(
    (u) => u.email.toLowerCase() === email.toLowerCase(),
  );

  // Mensagem única para inexistente, inativo e senha errada — como na API.
  if (!usuario || !usuario.ativo || usuario.senha !== senha) {
    throw new ApiError(
      401,
      "CREDENCIAIS_INVALIDAS",
      "Email ou senha incorretos.",
    );
  }

  const { accessToken, expiraEm } = await assinarTokenDemo({
    sub: usuario.id,
    role: usuario.role,
    nome: usuario.nome,
    email: usuario.email,
    tv: 0,
  });

  return { accessToken, expiraEm, usuario: publico(usuario) };
}

export async function me(): Promise<User> {
  return publico(await usuarioAtual());
}

// ── Usuários ─────────────────────────────────────────────────────────────

export async function listUsers(): Promise<User[]> {
  return estado.usuarios.map(publico).sort(porNome);
}

export async function listUsuariosVisiveis(): Promise<User[]> {
  const atual = await usuarioAtual();
  if (atual.role === "ADMIN") return listUsers();

  // Developer enxerga só quem aparece nas próprias tasks, mais ele mesmo.
  const ids = new Set<string>([atual.id]);
  for (const task of estado.tasks) {
    if (task.responsavelId !== atual.id) continue;
    ids.add(task.responsavelId);
    ids.add(task.criadoPorId);
  }

  return estado.usuarios
    .filter((u) => ids.has(u.id))
    .map(publico)
    .sort(porNome);
}

function garantirEmailLivre(email: string, idIgnorado?: string) {
  const existente = estado.usuarios.find(
    (u) => u.email.toLowerCase() === email.toLowerCase(),
  );
  if (existente && existente.id !== idIgnorado) {
    throw deCampo(
      409,
      "EMAIL_EM_USO",
      "email",
      "Já existe um usuário com esse email.",
    );
  }
}

export async function createUser(input: {
  nome: string;
  email: string;
  senha: string;
  role: Role;
}): Promise<User> {
  garantirEmailLivre(input.email);

  const usuario: UsuarioDemo = {
    id: gerarId("user"),
    nome: input.nome,
    email: input.email,
    senha: input.senha,
    role: input.role,
    ativo: true,
    criadoEm: new Date().toISOString(),
  };
  estado.usuarios.push(usuario);
  return publico(usuario);
}

export async function updateUser(
  id: string,
  input: { nome?: string; email?: string; role?: Role; senha?: string },
): Promise<User> {
  const usuario = estado.usuarios.find((u) => u.id === id);
  if (!usuario) {
    throw new ApiError(404, "USUARIO_NAO_ENCONTRADO", "Usuário não encontrado.");
  }
  if (input.email) garantirEmailLivre(input.email, id);

  if (input.nome !== undefined) usuario.nome = input.nome;
  if (input.email !== undefined) usuario.email = input.email;
  if (input.role !== undefined) usuario.role = input.role;
  if (input.senha) usuario.senha = input.senha;

  return publico(usuario);
}

export async function toggleUserAtivo(
  id: string,
  ativo: boolean,
): Promise<User> {
  const atual = await usuarioAtual();
  if (id === atual.id && !ativo) {
    throw new ApiError(
      403,
      "AUTO_DESATIVACAO",
      "Você não pode desativar sua própria conta.",
    );
  }

  const usuario = estado.usuarios.find((u) => u.id === id);
  if (!usuario) {
    throw new ApiError(404, "USUARIO_NAO_ENCONTRADO", "Usuário não encontrado.");
  }

  usuario.ativo = ativo;
  return publico(usuario);
}

export async function updateProfile(nome: string): Promise<User> {
  const usuario = await usuarioAtual();
  usuario.nome = nome;
  return publico(usuario);
}

export async function changePassword(
  senhaAtual: string,
  novaSenha: string,
): Promise<void> {
  const usuario = await usuarioAtual();
  if (usuario.senha !== senhaAtual) {
    throw deCampo(
      400,
      "SENHA_ATUAL_INCORRETA",
      "senhaAtual",
      "Senha atual incorreta.",
    );
  }
  usuario.senha = novaSenha;
}

// ── Categorias ───────────────────────────────────────────────────────────

export async function listCategorias(): Promise<Categoria[]> {
  return [...estado.categorias].sort(porNome);
}

export async function listCategoriasComContagem(): Promise<
  CategoriaComContagem[]
> {
  return [...estado.categorias].sort(porNome).map((categoria) => ({
    ...categoria,
    totalTasks: estado.tasks.filter((t) => t.categoriaId === categoria.id).length,
  }));
}

function garantirNomeLivre(nome: string, idIgnorado?: string) {
  const existente = estado.categorias.find(
    (c) => c.nome.toLowerCase() === nome.toLowerCase(),
  );
  if (existente && existente.id !== idIgnorado) {
    throw deCampo(
      409,
      "NOME_EM_USO",
      "nome",
      "Já existe uma categoria com esse nome.",
    );
  }
}

export async function createCategoria(input: {
  nome: string;
  descricao: string | null;
}): Promise<Categoria> {
  garantirNomeLivre(input.nome);

  const categoria: Categoria = {
    id: gerarId("cat"),
    nome: input.nome,
    descricao: input.descricao || null,
    ativo: true,
    criadoEm: new Date().toISOString(),
  };
  estado.categorias.push(categoria);
  return categoria;
}

export async function updateCategoria(
  id: string,
  input: { nome?: string; descricao?: string | null; ativo?: boolean },
): Promise<Categoria> {
  const categoria = estado.categorias.find((c) => c.id === id);
  if (!categoria) {
    throw new ApiError(
      404,
      "CATEGORIA_NAO_ENCONTRADA",
      "Categoria não encontrada.",
    );
  }
  if (input.nome) garantirNomeLivre(input.nome, id);

  if (input.nome !== undefined) categoria.nome = input.nome;
  // `descricao: ""` limpa; `undefined` não mexe.
  if (input.descricao !== undefined) categoria.descricao = input.descricao || null;
  if (input.ativo !== undefined) categoria.ativo = input.ativo;

  return categoria;
}

// ── Tasks ────────────────────────────────────────────────────────────────

const maisNovaPrimeiro = (a: Task, b: Task) =>
  b.criadoEm.localeCompare(a.criadoEm);

export async function listTasks(): Promise<Task[]> {
  const atual = await usuarioAtual();
  return estado.tasks
    .filter((t) => atual.role === "ADMIN" || t.responsavelId === atual.id)
    .sort(maisNovaPrimeiro);
}

export async function findTaskById(id: string): Promise<Task> {
  const atual = await usuarioAtual();
  const task = estado.tasks.find((t) => t.id === id);
  // Fora do escopo responde 404, não 403: não revela que a task existe.
  if (!task) throw naoEncontrada();
  if (atual.role !== "ADMIN" && task.responsavelId !== atual.id) {
    throw naoEncontrada();
  }
  return task;
}

function validarCategoria(id: string, categoriaAtual?: string) {
  const categoria = estado.categorias.find((c) => c.id === id);
  if (!categoria) {
    throw deCampo(
      422,
      "CATEGORIA_NAO_ENCONTRADA",
      "categoriaId",
      "Categoria não encontrada.",
    );
  }
  // Categoria desativada continua valendo para a task que já a usava.
  if (!categoria.ativo && categoria.id !== categoriaAtual) {
    throw deCampo(
      422,
      "CATEGORIA_DESATIVADA",
      "categoriaId",
      "Essa categoria está desativada.",
    );
  }
}

function validarResponsavel(id: string) {
  const responsavel = estado.usuarios.find((u) => u.id === id);
  if (!responsavel || !responsavel.ativo || responsavel.role !== "DEVELOPER") {
    throw deCampo(
      422,
      "RESPONSAVEL_INVALIDO",
      "responsavelId",
      "Selecione um desenvolvedor ativo como responsável.",
    );
  }
}

export async function createTask(input: {
  titulo: string;
  descricao: string | null;
  categoriaId: string;
  projeto: string;
  prioridade: Priority;
  prazo: string | null;
  responsavelId: string;
}): Promise<Task> {
  const atual = await usuarioAtual();
  validarCategoria(input.categoriaId);
  validarResponsavel(input.responsavelId);

  const agora = new Date().toISOString();
  const task: Task = {
    id: gerarId("task"),
    titulo: input.titulo,
    descricao: input.descricao || null,
    categoriaId: input.categoriaId,
    projeto: input.projeto,
    prioridade: input.prioridade,
    status: "A_FAZER",
    prazo: input.prazo ? new Date(input.prazo).toISOString() : null,
    responsavelId: input.responsavelId,
    // Sempre da sessão, nunca do corpo da requisição.
    criadoPorId: atual.id,
    criadoEm: agora,
    atualizadoEm: agora,
  };
  estado.tasks.push(task);
  return task;
}

export async function updateTask(
  id: string,
  input: {
    titulo?: string;
    descricao?: string | null;
    categoriaId?: string;
    projeto?: string;
    prioridade?: Priority;
    prazo?: string | null;
    responsavelId?: string;
  },
): Promise<Task> {
  const task = estado.tasks.find((t) => t.id === id);
  if (!task) throw naoEncontrada();

  if (input.categoriaId) validarCategoria(input.categoriaId, task.categoriaId);
  if (input.responsavelId) validarResponsavel(input.responsavelId);

  if (input.titulo !== undefined) task.titulo = input.titulo;
  if (input.descricao !== undefined) task.descricao = input.descricao || null;
  if (input.categoriaId !== undefined) task.categoriaId = input.categoriaId;
  if (input.projeto !== undefined) task.projeto = input.projeto;
  if (input.prioridade !== undefined) task.prioridade = input.prioridade;
  if (input.prazo !== undefined) {
    task.prazo = input.prazo ? new Date(input.prazo).toISOString() : null;
  }
  if (input.responsavelId !== undefined) task.responsavelId = input.responsavelId;
  task.atualizadoEm = new Date().toISOString();

  return task;
}

export async function updateTaskStatus(
  id: string,
  status: Status,
): Promise<Task> {
  const atual = await usuarioAtual();
  const task = estado.tasks.find((t) => t.id === id);
  if (!task) throw naoEncontrada();

  // Admin move qualquer uma; developer só as próprias.
  if (atual.role !== "ADMIN" && task.responsavelId !== atual.id) {
    throw new ApiError(
      403,
      "NAO_E_SUA_TASK",
      "Você só pode alterar o status das suas próprias tasks.",
    );
  }

  task.status = status;
  task.atualizadoEm = new Date().toISOString();
  return task;
}

export async function deleteTask(id: string): Promise<void> {
  const indice = estado.tasks.findIndex((t) => t.id === id);
  if (indice < 0) throw naoEncontrada();
  estado.tasks.splice(indice, 1);
}

// ── Push ─────────────────────────────────────────────────────────────────

export async function inscreverPush(
  inscricao: InscricaoPush,
): Promise<{ ok: boolean }> {
  await usuarioAtual();
  if (!estado.inscricoesPush.includes(inscricao.endpoint)) {
    estado.inscricoesPush.push(inscricao.endpoint);
  }
  return { ok: true };
}

export async function desinscreverPush(endpoint: string): Promise<void> {
  estado.inscricoesPush = estado.inscricoesPush.filter((e) => e !== endpoint);
}

/**
 * Sem VAPID não há como disparar de verdade: quem entrega a notificação é o
 * servidor de push do navegador, e ele exige a chave privada que mora na API.
 */
export async function enviarPushTeste(): Promise<{
  enviadas: number;
  falhas: number;
}> {
  throw new ApiError(
    503,
    "PUSH_INDISPONIVEL",
    "As notificações push dependem do backend, que ainda está em desenvolvimento.",
  );
}
