import "server-only";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api/errors";
import {
  assinarTokenDemo,
  decrypt,
  deleteSession,
  getSessionCookieValue,
} from "@/lib/session";
import type { Categoria, Priority, Role, Status, Task, User } from "@/lib/types";
import {
  carregarEstado,
  salvarEstado,
  type EstadoDemo,
  type UsuarioDemo,
} from "@/lib/api/demo-estado";
import type {
  CategoriaComContagem,
  InscricaoPush,
  RespostaLogin,
} from "@/lib/api/rest";

/**
 * Backend simulado. Implementa a mesma superfície de `@/lib/api/rest` sobre o
 * estado de `demo-estado.ts`, reproduzindo as regras de papel do NestJS
 * (`api/src/*​/*.service.ts`) — o que a interface exercita aqui é o mesmo
 * comportamento que vai encontrar quando a API entrar no ar.
 *
 * Limites conhecidos, e aceitáveis para uma demonstração:
 * - o estado é por navegador e cabe num cookie: muita criação numa sessão só
 *   para de persistir (ver `LIMITE_COOKIE`);
 * - as senhas ficam em texto puro, porque não há nada real para proteger.
 */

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
async function usuarioAtual(estado: EstadoDemo) {
  const sessao = await decrypt(await getSessionCookieValue());
  if (!sessao) redirect("/login");

  const usuario = estado.usuarios.find((u) => u.id === sessao.userId);
  if (usuario?.ativo) return usuario;

  // Sessão válida para alguém que não está no estado: o cookie do sandbox se
  // perdeu (expirou, estourou o tamanho) enquanto o da sessão continuou de pé.
  // Reconstrói o usuário a partir do próprio token em vez de mandar para o
  // /login — de onde o proxy, vendo a sessão válida, devolveria para cá em
  // laço. A senha vem vazia: trocá-la exige entrar de novo.
  if (!usuario) {
    const reconstruido: UsuarioDemo = {
      id: sessao.userId,
      nome: sessao.nome,
      email: sessao.email,
      senha: "",
      role: sessao.role,
      ativo: true,
      criadoEm: new Date().toISOString(),
    };
    estado.usuarios.push(reconstruido);
    return reconstruido;
  }

  // Conta desativada durante a demonstração: mesmo desfecho que o 401 da API
  // tem em `api/client.ts` — derruba a sessão e volta para o login.
  await deleteSession();
  redirect("/login");
}

/** Estado + usuário logado, que é o par que quase toda operação precisa. */
async function contexto() {
  const estado = await carregarEstado();
  return { estado, atual: await usuarioAtual(estado) };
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
  const estado = await carregarEstado();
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

  // Grava já no login: assim o sandbox nasce junto com a sessão, e quem entrar
  // depois de um deploy novo não fica com um cookie de estado órfão.
  await salvarEstado(estado);

  return { accessToken, expiraEm, usuario: publico(usuario) };
}

export async function me(): Promise<User> {
  const { atual } = await contexto();
  return publico(atual);
}

// ── Usuários ─────────────────────────────────────────────────────────────

export async function listUsers(): Promise<User[]> {
  const estado = await carregarEstado();
  return estado.usuarios.map(publico).sort(porNome);
}

export async function listUsuariosVisiveis(): Promise<User[]> {
  const { estado, atual } = await contexto();
  if (atual.role === "ADMIN") return estado.usuarios.map(publico).sort(porNome);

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

function garantirEmailLivre(
  estado: EstadoDemo,
  email: string,
  idIgnorado?: string,
) {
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

function usuarioNaoEncontrado() {
  return new ApiError(404, "USUARIO_NAO_ENCONTRADO", "Usuário não encontrado.");
}

export async function createUser(input: {
  nome: string;
  email: string;
  senha: string;
  role: Role;
}): Promise<User> {
  const estado = await carregarEstado();
  garantirEmailLivre(estado, input.email);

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
  await salvarEstado(estado);

  return publico(usuario);
}

export async function updateUser(
  id: string,
  input: { nome?: string; email?: string; role?: Role; senha?: string },
): Promise<User> {
  const estado = await carregarEstado();
  const usuario = estado.usuarios.find((u) => u.id === id);
  if (!usuario) throw usuarioNaoEncontrado();
  if (input.email) garantirEmailLivre(estado, input.email, id);

  if (input.nome !== undefined) usuario.nome = input.nome;
  if (input.email !== undefined) usuario.email = input.email;
  if (input.role !== undefined) usuario.role = input.role;
  if (input.senha) usuario.senha = input.senha;
  await salvarEstado(estado);

  return publico(usuario);
}

export async function toggleUserAtivo(
  id: string,
  ativo: boolean,
): Promise<User> {
  const { estado, atual } = await contexto();
  if (id === atual.id && !ativo) {
    throw new ApiError(
      403,
      "AUTO_DESATIVACAO",
      "Você não pode desativar sua própria conta.",
    );
  }

  const usuario = estado.usuarios.find((u) => u.id === id);
  if (!usuario) throw usuarioNaoEncontrado();

  usuario.ativo = ativo;
  await salvarEstado(estado);

  return publico(usuario);
}

export async function updateProfile(nome: string): Promise<User> {
  const { estado, atual } = await contexto();
  atual.nome = nome;
  await salvarEstado(estado);

  return publico(atual);
}

export async function changePassword(
  senhaAtual: string,
  novaSenha: string,
): Promise<void> {
  const { estado, atual } = await contexto();
  if (atual.senha !== senhaAtual) {
    throw deCampo(
      400,
      "SENHA_ATUAL_INCORRETA",
      "senhaAtual",
      "Senha atual incorreta.",
    );
  }

  atual.senha = novaSenha;
  await salvarEstado(estado);
}

// ── Categorias ───────────────────────────────────────────────────────────

export async function listCategorias(): Promise<Categoria[]> {
  const estado = await carregarEstado();
  return [...estado.categorias].sort(porNome);
}

export async function listCategoriasComContagem(): Promise<
  CategoriaComContagem[]
> {
  const estado = await carregarEstado();
  return [...estado.categorias].sort(porNome).map((categoria) => ({
    ...categoria,
    totalTasks: estado.tasks.filter((t) => t.categoriaId === categoria.id)
      .length,
  }));
}

function garantirNomeLivre(
  estado: EstadoDemo,
  nome: string,
  idIgnorado?: string,
) {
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
  const estado = await carregarEstado();
  garantirNomeLivre(estado, input.nome);

  const categoria: Categoria = {
    id: gerarId("cat"),
    nome: input.nome,
    descricao: input.descricao || null,
    ativo: true,
    criadoEm: new Date().toISOString(),
  };
  estado.categorias.push(categoria);
  await salvarEstado(estado);

  return categoria;
}

export async function updateCategoria(
  id: string,
  input: { nome?: string; descricao?: string | null; ativo?: boolean },
): Promise<Categoria> {
  const estado = await carregarEstado();
  const categoria = estado.categorias.find((c) => c.id === id);
  if (!categoria) {
    throw new ApiError(
      404,
      "CATEGORIA_NAO_ENCONTRADA",
      "Categoria não encontrada.",
    );
  }
  if (input.nome) garantirNomeLivre(estado, input.nome, id);

  if (input.nome !== undefined) categoria.nome = input.nome;
  // `descricao: ""` limpa; `undefined` não mexe.
  if (input.descricao !== undefined) {
    categoria.descricao = input.descricao || null;
  }
  if (input.ativo !== undefined) categoria.ativo = input.ativo;
  await salvarEstado(estado);

  return categoria;
}

// ── Tasks ────────────────────────────────────────────────────────────────

const maisNovaPrimeiro = (a: Task, b: Task) =>
  b.criadoEm.localeCompare(a.criadoEm);

export async function listTasks(): Promise<Task[]> {
  const { estado, atual } = await contexto();
  return estado.tasks
    .filter((t) => atual.role === "ADMIN" || t.responsavelId === atual.id)
    .sort(maisNovaPrimeiro);
}

export async function findTaskById(id: string): Promise<Task> {
  const { estado, atual } = await contexto();
  const task = estado.tasks.find((t) => t.id === id);
  // Fora do escopo responde 404, não 403: não revela que a task existe.
  if (!task) throw naoEncontrada();
  if (atual.role !== "ADMIN" && task.responsavelId !== atual.id) {
    throw naoEncontrada();
  }
  return task;
}

function validarCategoria(
  estado: EstadoDemo,
  id: string,
  categoriaAtual?: string,
) {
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

function validarResponsavel(estado: EstadoDemo, id: string) {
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
  const { estado, atual } = await contexto();
  validarCategoria(estado, input.categoriaId);
  validarResponsavel(estado, input.responsavelId);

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
  await salvarEstado(estado);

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
  const estado = await carregarEstado();
  const task = estado.tasks.find((t) => t.id === id);
  if (!task) throw naoEncontrada();

  if (input.categoriaId) {
    validarCategoria(estado, input.categoriaId, task.categoriaId);
  }
  if (input.responsavelId) validarResponsavel(estado, input.responsavelId);

  if (input.titulo !== undefined) task.titulo = input.titulo;
  if (input.descricao !== undefined) task.descricao = input.descricao || null;
  if (input.categoriaId !== undefined) task.categoriaId = input.categoriaId;
  if (input.projeto !== undefined) task.projeto = input.projeto;
  if (input.prioridade !== undefined) task.prioridade = input.prioridade;
  if (input.prazo !== undefined) {
    task.prazo = input.prazo ? new Date(input.prazo).toISOString() : null;
  }
  if (input.responsavelId !== undefined) {
    task.responsavelId = input.responsavelId;
  }
  task.atualizadoEm = new Date().toISOString();
  await salvarEstado(estado);

  return task;
}

export async function updateTaskStatus(
  id: string,
  status: Status,
): Promise<Task> {
  const { estado, atual } = await contexto();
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
  await salvarEstado(estado);

  return task;
}

export async function deleteTask(id: string): Promise<void> {
  const estado = await carregarEstado();
  const indice = estado.tasks.findIndex((t) => t.id === id);
  if (indice < 0) throw naoEncontrada();

  estado.tasks.splice(indice, 1);
  await salvarEstado(estado);
}

// ── Push ─────────────────────────────────────────────────────────────────

export async function inscreverPush(
  inscricao: InscricaoPush,
): Promise<{ ok: boolean }> {
  const { estado } = await contexto();
  if (!estado.inscricoesPush.includes(inscricao.endpoint)) {
    estado.inscricoesPush.push(inscricao.endpoint);
    await salvarEstado(estado);
  }
  return { ok: true };
}

export async function desinscreverPush(endpoint: string): Promise<void> {
  const estado = await carregarEstado();
  estado.inscricoesPush = estado.inscricoesPush.filter((e) => e !== endpoint);
  await salvarEstado(estado);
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
