import "server-only";
import { redirect } from "next/navigation";
import { ApiError } from "@/lib/api/errors";
import {
  assinarTokenDemo,
  assinarTokenVaultDemo,
  decrypt,
  decryptVaultToken,
  deleteSession,
  getSessionCookieValue,
} from "@/lib/session";
import { ehCronometravel } from "@/lib/types";
import type {
  AcaoAcesso,
  Cargo,
  Categoria,
  CompartilhamentoAcesso,
  ItemAcesso,
  PaginaAuditoria,
  Priority,
  Status,
  Task,
  User,
} from "@/lib/types";
import {
  carregarEstado,
  LIMITE_AUDITORIA,
  salvarEstado,
  type CompartilhamentoDemo,
  type EstadoDemo,
  type ItemAcessoDemo,
  type TaskArmazenada,
  type UsuarioDemo,
} from "@/lib/api/demo-estado";
import { TASKS_HISTORICO_DEMO } from "@/lib/api/demo-dados";
import { DIAS_ATE_ARQUIVAR } from "@/lib/task-utils";
import type {
  CategoriaComContagem,
  DadosItemAcesso,
  FiltrosAuditoria,
  FiltrosHistorico,
  InscricaoPush,
  PaginaHistorico,
  RespostaConfirmacaoSenha,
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
    cargo: usuario.cargo,
    isAdmin: usuario.isAdmin,
    ativo: usuario.ativo,
    criadoEm: usuario.criadoEm,
    avatarUrl: usuario.avatarUrl,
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
      cargo: sessao.cargo,
      isAdmin: sessao.isAdmin,
      ativo: true,
      criadoEm: new Date().toISOString(),
      avatarUrl: null,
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
    cargo: usuario.cargo,
    isAdmin: usuario.isAdmin,
    nome: usuario.nome,
    email: usuario.email,
    tv: 0,
  });

  // A senha acabou de ser conferida — já emite o step-up do cofre junto,
  // como a API real faz.
  const { vaultToken, expiraEm: vaultExpiraEm } = await assinarTokenVaultDemo(
    usuario.id,
  );

  // Grava já no login: assim o sandbox nasce junto com a sessão, e quem entrar
  // depois de um deploy novo não fica com um cookie de estado órfão.
  await salvarEstado(estado);

  return {
    accessToken,
    expiraEm,
    vaultToken,
    vaultExpiraEm,
    usuario: publico(usuario),
  };
}

export async function me(): Promise<User> {
  const { atual } = await contexto();
  return publico(atual);
}

/** Step-up pra revelar um segredo do cofre — não troca a sessão principal. */
export async function confirmarSenhaVault(
  senha: string,
): Promise<RespostaConfirmacaoSenha> {
  const { atual } = await contexto();
  if (atual.senha !== senha) {
    throw deCampo(400, "SENHA_INCORRETA", "senha", "Senha incorreta.");
  }
  return assinarTokenVaultDemo(atual.id);
}

// ── Usuários ─────────────────────────────────────────────────────────────

export async function listUsers(): Promise<User[]> {
  const estado = await carregarEstado();
  return estado.usuarios.map(publico).sort(porNome);
}

export async function listUsuariosVisiveis(): Promise<User[]> {
  const { estado, atual } = await contexto();
  if (atual.isAdmin) return estado.usuarios.map(publico).sort(porNome);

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
  cargo: Cargo;
  isAdmin: boolean;
}): Promise<User> {
  const estado = await carregarEstado();
  garantirEmailLivre(estado, input.email);

  const usuario: UsuarioDemo = {
    id: gerarId("user"),
    nome: input.nome,
    email: input.email,
    senha: input.senha,
    cargo: input.cargo,
    isAdmin: input.isAdmin,
    ativo: true,
    criadoEm: new Date().toISOString(),
    avatarUrl: null,
  };
  estado.usuarios.push(usuario);
  await salvarEstado(estado);

  return publico(usuario);
}

export async function updateUser(
  id: string,
  input: {
    nome?: string;
    email?: string;
    cargo?: Cargo;
    isAdmin?: boolean;
    senha?: string;
  },
): Promise<User> {
  const estado = await carregarEstado();
  const usuario = estado.usuarios.find((u) => u.id === id);
  if (!usuario) throw usuarioNaoEncontrado();
  if (input.email) garantirEmailLivre(estado, input.email, id);

  if (input.nome !== undefined) usuario.nome = input.nome;
  if (input.email !== undefined) usuario.email = input.email;
  if (input.cargo !== undefined) usuario.cargo = input.cargo;
  if (input.isAdmin !== undefined) usuario.isAdmin = input.isAdmin;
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

/**
 * O upload de verdade grava em disco pela API; o sandbox não tem onde guardar
 * um arquivo (o estado inteiro vive num cookie de ~4KB — ver `demo-estado.ts`).
 * Mesmo tratamento do `enviarPushTeste`: falha explicando o motivo, em vez de
 * fingir que funcionou.
 */
export async function uploadAvatar(): Promise<User> {
  throw new ApiError(
    503,
    "AVATAR_INDISPONIVEL",
    "Foto de perfil depende do backend, que ainda está em desenvolvimento.",
  );
}

export async function removeAvatar(): Promise<void> {
  throw new ApiError(
    503,
    "AVATAR_INDISPONIVEL",
    "Foto de perfil depende do backend, que ainda está em desenvolvimento.",
  );
}

export async function uploadUserAvatar(): Promise<User> {
  throw new ApiError(
    503,
    "AVATAR_INDISPONIVEL",
    "Foto de perfil depende do backend, que ainda está em desenvolvimento.",
  );
}

export async function removeUserAvatar(): Promise<void> {
  throw new ApiError(
    503,
    "AVATAR_INDISPONIVEL",
    "Foto de perfil depende do backend, que ainda está em desenvolvimento.",
  );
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

const MS_POR_DIA = 24 * 60 * 60 * 1000;

/** Instante antes do qual uma task concluída já está no histórico. */
function corteDeArquivamento(agora = Date.now()) {
  return agora - DIAS_ATE_ARQUIVAR * MS_POR_DIA;
}

/**
 * Acrescenta o `arquivada` calculado, como o `montarTask` da API faz. O corte
 * vem de fora para a lista inteira ser julgada contra o mesmo instante.
 */
function comArquivada(task: TaskArmazenada, corte = corteDeArquivamento()): Task {
  return {
    ...task,
    arquivada:
      task.status === "CONCLUIDO" &&
      task.concluidoEm !== null &&
      new Date(task.concluidoEm).getTime() < corte,
  };
}

/**
 * O histórico da demonstração, hidratado a partir da constante estática.
 *
 * Não sai do cookie: tasks arquivadas são imutáveis, então não precisam do
 * estado mutável — e não gastam o orçamento de bytes que as edições de quem
 * está testando precisam.
 */
function historicoDemo(): Task[] {
  return TASKS_HISTORICO_DEMO.map(
    ({ prazoEmDias, criadoHaDias, concluidoHaDias, ...resto }) => ({
      ...resto,
      prazo: emDias(prazoEmDias),
      criadoEm: emDias(-criadoHaDias),
      atualizadoEm: emDias(-concluidoHaDias),
      criadoPorId: "user_admin",
      iniciadoEm: emDias(-criadoHaDias + 1),
      concluidoEm: emDias(-concluidoHaDias),
      cronometro: null,
      arquivada: true,
    }),
  );
}

function emDias(dias: number) {
  const data = new Date();
  data.setDate(data.getDate() + dias);
  return data.toISOString();
}

/**
 * O quadro é uma janela móvel de 7 dias na coluna "Concluído". O histórico
 * estático nunca aparece aqui — mesmo com `incluirArquivadas`, que existe só
 * para o dashboard não perder a contagem real de concluídas do estado vivo.
 */
export async function listTasks(opcoes?: {
  incluirArquivadas?: boolean;
}): Promise<Task[]> {
  const { estado, atual } = await contexto();
  const corte = corteDeArquivamento();
  return estado.tasks
    .filter((t) => atual.isAdmin || t.responsavelId === atual.id)
    .map((t) => comArquivada(t, corte))
    .filter((t) => opcoes?.incluirArquivadas || !t.arquivada)
    .sort(maisNovaPrimeiro);
}

/** Só o que já saiu do quadro. Somente leitura, por definição. */
export async function listHistorico(
  filtros: FiltrosHistorico = {},
): Promise<PaginaHistorico> {
  const { estado, atual } = await contexto();
  const corte = corteDeArquivamento();

  // O estático mais o que foi concluído há mais de 7 dias durante a sessão.
  const arquivadas = [
    ...historicoDemo(),
    ...estado.tasks.map((t) => comArquivada(t, corte)).filter((t) => t.arquivada),
  ];

  const busca = filtros.busca?.trim().toLowerCase();
  const de = filtros.de ? new Date(filtros.de).getTime() : null;
  const ate = filtros.ate ? new Date(filtros.ate).getTime() : null;

  const filtradas = arquivadas
    .filter((t) => atual.isAdmin || t.responsavelId === atual.id)
    .filter(
      (t) =>
        !atual.isAdmin ||
        !filtros.responsavelId ||
        t.responsavelId === filtros.responsavelId,
    )
    .filter((t) => !busca || t.titulo.toLowerCase().includes(busca))
    .filter((t) => !filtros.prioridade || t.prioridade === filtros.prioridade)
    .filter((t) => !filtros.categoriaId || t.categoriaId === filtros.categoriaId)
    .filter((t) => !filtros.projeto || t.projeto === filtros.projeto)
    .filter((t) => {
      const concluida = new Date(t.concluidoEm!).getTime();
      return (de === null || concluida >= de) && (ate === null || concluida <= ate);
    })
    // A mais recentemente concluída primeiro.
    .sort((a, b) => b.concluidoEm!.localeCompare(a.concluidoEm!));

  const pagina = filtros.pagina ?? 1;
  const porPagina = filtros.porPagina ?? 20;
  const inicio = (pagina - 1) * porPagina;

  return {
    itens: filtradas.slice(inicio, inicio + porPagina),
    total: filtradas.length,
    pagina,
    porPagina,
  };
}

export async function findTaskById(id: string): Promise<Task> {
  const { estado, atual } = await contexto();
  const corte = corteDeArquivamento();
  const task =
    estado.tasks.map((t) => comArquivada(t, corte)).find((t) => t.id === id) ??
    // O detalhe da task no histórico precisa abrir: o que ela perde é a
    // escrita, não a leitura.
    historicoDemo().find((t) => t.id === id);
  // Fora do escopo responde 404, não 403: não revela que a task existe.
  if (!task) throw naoEncontrada();
  if (!atual.isAdmin && task.responsavelId !== atual.id) {
    throw naoEncontrada();
  }
  return task;
}

/**
 * O histórico é somente leitura, e é o servidor que garante isso — não a UI.
 * Todo caminho de escrita passa por aqui, como no `TasksService` da API.
 */
function garantirNaoArquivada(task: TaskArmazenada) {
  if (
    task.status === "CONCLUIDO" &&
    task.concluidoEm !== null &&
    new Date(task.concluidoEm).getTime() < corteDeArquivamento()
  ) {
    throw new ApiError(
      409,
      "TASK_ARQUIVADA",
      "Essa task está no histórico e não pode mais ser alterada.",
    );
  }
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
  if (!responsavel || !responsavel.ativo) {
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
  estimativaMinutos: number | null;
}): Promise<Task> {
  const { estado, atual } = await contexto();
  validarCategoria(estado, input.categoriaId);
  validarResponsavel(estado, input.responsavelId);

  const agora = new Date().toISOString();
  const task: TaskArmazenada = {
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
    estimativaMinutos: input.estimativaMinutos,
    // Nasce em "A fazer", então o relógio de espera já começa a correr.
    iniciadoEm: null,
    concluidoEm: null,
    segundosEmAndamento: 0,
    segundosEmRevisao: 0,
    cronometro: null,
  };
  estado.tasks.push(task);
  await salvarEstado(estado);

  return comArquivada(task);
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
    estimativaMinutos?: number | null;
  },
): Promise<Task> {
  const estado = await carregarEstado();
  const task = estado.tasks.find((t) => t.id === id);
  if (!task) throw naoEncontrada();
  garantirNaoArquivada(task);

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
  if (input.estimativaMinutos !== undefined) {
    task.estimativaMinutos = input.estimativaMinutos;
  }
  task.atualizadoEm = new Date().toISOString();
  await salvarEstado(estado);

  return comArquivada(task);
}

export async function updateTaskStatus(
  id: string,
  status: Status,
): Promise<Task> {
  const { estado, atual } = await contexto();
  const task = estado.tasks.find((t) => t.id === id);
  if (!task) throw naoEncontrada();

  // Admin move qualquer uma; developer só as próprias.
  if (!atual.isAdmin && task.responsavelId !== atual.id) {
    throw new ApiError(
      403,
      "NAO_E_SUA_TASK",
      "Você só pode alterar o status das suas próprias tasks.",
    );
  }
  garantirNaoArquivada(task);

  const agora = new Date();

  // O cronômetro não atravessa a mudança de status: fechar aqui é o que
  // impede o tempo de revisão de entrar como tempo de desenvolvimento.
  encerrarCronometro(task, agora);

  // Saiu de "A fazer" pela primeira vez: fecha o tempo de espera. Só a
  // primeira, senão um vai-e-volta apagaria o que a task já esperou.
  if (task.iniciadoEm === null && status !== "A_FAZER") {
    task.iniciadoEm = agora.toISOString();
  }
  // Reabrir uma task concluída zera o "entregue há" — ela não está mais.
  task.concluidoEm =
    status === "CONCLUIDO" ? (task.concluidoEm ?? agora.toISOString()) : null;

  task.status = status;
  task.atualizadoEm = agora.toISOString();
  await salvarEstado(estado);

  return comArquivada(task);
}

// ── Cronômetro ───────────────────────────────────────────────────────────

/**
 * Soma o tempo em curso no balde do status em que o play foi apertado. Não
 * mexe na sessão: quem decide se ela fica aberta (pausa) ou fecha (cancelar,
 * conclusão, mudança de status) é o chamador.
 */
function acumularTempo(task: TaskArmazenada, agora: Date) {
  if (!task.cronometro?.rodandoDesde) return;

  const segundos = Math.max(
    0,
    Math.round(
      (agora.getTime() - new Date(task.cronometro.rodandoDesde).getTime()) /
        1000,
    ),
  );
  if (task.cronometro.status === "EM_ANDAMENTO") {
    task.segundosEmAndamento += segundos;
  } else {
    task.segundosEmRevisao += segundos;
  }
  task.cronometro.rodandoDesde = null;
}

/** Soma o que estava correndo e fecha a sessão. */
function encerrarCronometro(task: TaskArmazenada, agora: Date) {
  acumularTempo(task, agora);
  task.cronometro = null;
}

/** Mesma regra do status: o admin opera qualquer task, o dev só as dele. */
function garantirQuePodeCronometrar(task: TaskArmazenada, atual: UsuarioDemo) {
  if (!atual.isAdmin && task.responsavelId !== atual.id) {
    throw new ApiError(
      403,
      "NAO_E_SUA_TASK",
      "Você só pode cronometrar as suas próprias tasks.",
    );
  }
}

export async function iniciarCronometro(id: string): Promise<Task> {
  const { estado, atual } = await contexto();
  const task = estado.tasks.find((t) => t.id === id);
  if (!task) throw naoEncontrada();
  garantirQuePodeCronometrar(task, atual);

  if (!ehCronometravel(task.status)) {
    throw new ApiError(
      422,
      "STATUS_SEM_CRONOMETRO",
      "O cronômetro só roda com a task em andamento ou em revisão.",
    );
  }
  if (task.cronometro?.rodandoDesde) {
    const dono = estado.usuarios.find((u) => u.id === task.cronometro?.usuarioId);
    throw new ApiError(
      409,
      "CRONOMETRO_JA_RODANDO",
      dono && dono.id !== atual.id
        ? `${dono.nome} já está com o cronômetro dessa task ligado.`
        : "O cronômetro dessa task já está rodando.",
    );
  }

  // Uma task por vez: ligar aqui fecha a sessão que a pessoa tinha aberta em
  // outra, guardando o tempo dela. Sem isso o card do menu teria que escolher
  // arbitrariamente qual mostrar.
  const agora = new Date();
  for (const outra of estado.tasks) {
    if (outra.id !== task.id && outra.cronometro?.usuarioId === atual.id) {
      encerrarCronometro(outra, agora);
    }
  }

  task.cronometro = {
    // Quem retoma passa a ser o dono da sessão: é quem está trabalhando agora.
    usuarioId: atual.id,
    // O balde acompanha o status atual — retomar depois de mover a task para
    // revisão soma no lugar certo.
    status: task.status,
    rodandoDesde: agora.toISOString(),
  };
  await salvarEstado(estado);

  return comArquivada(task);
}

/**
 * Fecha a sessão e joga fora o tempo que ainda não tinha sido somado — é o
 * desfazer de um play apertado por engano, ou esquecido ligado. Se já estava
 * pausada, não há o que descartar: só tira a task do card do menu.
 */
export async function cancelarCronometro(id: string): Promise<Task> {
  const { estado, atual } = await contexto();
  const task = estado.tasks.find((t) => t.id === id);
  if (!task) throw naoEncontrada();
  garantirQuePodeCronometrar(task, atual);

  task.cronometro = null;
  await salvarEstado(estado);

  return comArquivada(task);
}

/** A task que o usuário está tocando agora — rodando ou pausada. */
export async function cronometroAtivo(): Promise<Task | null> {
  const { estado, atual } = await contexto();
  const task = estado.tasks.find((t) => t.cronometro?.usuarioId === atual.id);
  return task ? comArquivada(task) : null;
}

export async function pararCronometro(id: string): Promise<Task> {
  const { estado, atual } = await contexto();
  const task = estado.tasks.find((t) => t.id === id);
  if (!task) throw naoEncontrada();
  garantirQuePodeCronometrar(task, atual);

  if (!task.cronometro?.rodandoDesde) {
    throw new ApiError(
      409,
      "CRONOMETRO_PARADO",
      "O cronômetro dessa task não está rodando.",
    );
  }

  // Só pausa: a sessão continua aberta, e a task segue no card do menu.
  acumularTempo(task, new Date());
  await salvarEstado(estado);

  return comArquivada(task);
}

export async function deleteTask(id: string): Promise<void> {
  const estado = await carregarEstado();
  const indice = estado.tasks.findIndex((t) => t.id === id);
  if (indice < 0) throw naoEncontrada();
  garantirNaoArquivada(estado.tasks[indice]);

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

// ── Cofre de acessos ─────────────────────────────────────────────────────
// Mesmas regras do `AcessosService` da API: admin vê tudo; qualquer outro só
// o que é dono ou o que foi compartilhado (e ainda não expirou) com ele.
// `segredo` fica em texto puro no estado — o sandbox já guarda a senha dos
// usuários assim, e não há banco de verdade para um dump revelar.

function montarItemAcesso(
  item: ItemAcessoDemo,
  usuario: UsuarioDemo,
  usuariosById: Map<string, UsuarioDemo>,
): ItemAcesso {
  return {
    id: item.id,
    titulo: item.titulo,
    tipo: item.tipo,
    projeto: item.projeto,
    login: item.login,
    url: item.url,
    notas: item.notas,
    expiraEm: item.expiraEm,
    arquivado: item.arquivado,
    donoId: item.donoId,
    donoNome: usuariosById.get(item.donoId)?.nome ?? "—",
    criadoEm: item.criadoEm,
    atualizadoEm: item.atualizadoEm,
    podeGerenciar: usuario.isAdmin || item.donoId === usuario.id,
    expirado:
      item.expiraEm !== null && new Date(item.expiraEm).getTime() < Date.now(),
  };
}

function montarCompartilhamento(
  compartilhamento: CompartilhamentoDemo,
  usuariosById: Map<string, UsuarioDemo>,
): CompartilhamentoAcesso {
  const usuario = usuariosById.get(compartilhamento.usuarioId);
  return {
    id: compartilhamento.id,
    itemId: compartilhamento.itemId,
    usuarioId: compartilhamento.usuarioId,
    usuarioNome: usuario?.nome ?? "—",
    usuarioEmail: usuario?.email ?? "",
    concedidoPorId: compartilhamento.concedidoPorId,
    expiraEm: compartilhamento.expiraEm,
    criadoEm: compartilhamento.criadoEm,
    expirado:
      compartilhamento.expiraEm !== null &&
      new Date(compartilhamento.expiraEm).getTime() < Date.now(),
  };
}

function itemVisivel(
  item: ItemAcessoDemo,
  usuario: UsuarioDemo,
  estado: EstadoDemo,
) {
  if (usuario.isAdmin || item.donoId === usuario.id) return true;
  const compartilhamento = estado.compartilhamentos.find(
    (c) => c.itemId === item.id && c.usuarioId === usuario.id,
  );
  if (!compartilhamento) return false;
  return (
    compartilhamento.expiraEm === null ||
    new Date(compartilhamento.expiraEm).getTime() > Date.now()
  );
}

/** Mesma regra do status da task: admin gerencia tudo, dono gerencia o seu. */
function garantirPodeGerenciar(item: ItemAcessoDemo, usuario: UsuarioDemo) {
  if (usuario.isAdmin || item.donoId === usuario.id) return;
  throw new ApiError(
    403,
    "SEM_PERMISSAO",
    "Só o dono ou um administrador pode gerenciar este item.",
  );
}

function itemNaoEncontrado() {
  return new ApiError(404, "ITEM_NAO_ENCONTRADO", "Item não encontrado.");
}

/**
 * Cada revelação de segredo grava uma linha; sem limite, uma sessão de teste
 * mais longa estouraria o orçamento de bytes do cookie — mantém só as mais
 * recentes.
 */
function registrarAuditoria(
  estado: EstadoDemo,
  itemId: string,
  usuarioId: string,
  acao: AcaoAcesso,
) {
  estado.auditorias.push({
    id: gerarId("aud"),
    itemId,
    usuarioId,
    acao,
    criadoEm: new Date().toISOString(),
  });
  if (estado.auditorias.length > LIMITE_AUDITORIA) {
    estado.auditorias.splice(0, estado.auditorias.length - LIMITE_AUDITORIA);
  }
}

export async function listAcessos(opcoes?: {
  arquivados?: boolean;
}): Promise<ItemAcesso[]> {
  const { estado, atual } = await contexto();
  const usuariosById = new Map(estado.usuarios.map((u) => [u.id, u]));
  const arquivados = opcoes?.arquivados === true;

  return estado.itensAcesso
    .filter((item) => item.arquivado === arquivados)
    .filter((item) => itemVisivel(item, atual, estado))
    .map((item) => montarItemAcesso(item, atual, usuariosById))
    .sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
}

export async function getAcesso(id: string): Promise<ItemAcesso> {
  const { estado, atual } = await contexto();
  const item = estado.itensAcesso.find((i) => i.id === id);
  if (!item || !itemVisivel(item, atual, estado)) throw itemNaoEncontrado();

  const usuariosById = new Map(estado.usuarios.map((u) => [u.id, u]));
  return montarItemAcesso(item, atual, usuariosById);
}

export async function createAcesso(
  input: DadosItemAcesso & { segredo: string },
): Promise<ItemAcesso> {
  const { estado, atual } = await contexto();
  const agora = new Date().toISOString();

  const item: ItemAcessoDemo = {
    id: gerarId("item"),
    titulo: input.titulo,
    tipo: input.tipo,
    projeto: input.projeto,
    login: input.login,
    url: input.url,
    notas: input.notas,
    segredo: input.segredo,
    expiraEm: input.expiraEm,
    arquivado: false,
    donoId: atual.id,
    criadoEm: agora,
    atualizadoEm: agora,
  };
  estado.itensAcesso.push(item);
  registrarAuditoria(estado, item.id, atual.id, "CRIOU");
  await salvarEstado(estado);

  const usuariosById = new Map(estado.usuarios.map((u) => [u.id, u]));
  return montarItemAcesso(item, atual, usuariosById);
}

export async function updateAcesso(
  id: string,
  input: Partial<DadosItemAcesso>,
): Promise<ItemAcesso> {
  const { estado, atual } = await contexto();
  const item = estado.itensAcesso.find((i) => i.id === id);
  if (!item) throw itemNaoEncontrado();
  garantirPodeGerenciar(item, atual);

  if (input.titulo !== undefined) item.titulo = input.titulo;
  if (input.tipo !== undefined) item.tipo = input.tipo;
  if (input.projeto !== undefined) item.projeto = input.projeto;
  if (input.login !== undefined) item.login = input.login;
  if (input.url !== undefined) item.url = input.url;
  if (input.notas !== undefined) item.notas = input.notas;
  if (input.segredo !== undefined) item.segredo = input.segredo;
  if (input.expiraEm !== undefined) item.expiraEm = input.expiraEm;
  item.atualizadoEm = new Date().toISOString();

  registrarAuditoria(estado, id, atual.id, "EDITOU");
  await salvarEstado(estado);

  const usuariosById = new Map(estado.usuarios.map((u) => [u.id, u]));
  return montarItemAcesso(item, atual, usuariosById);
}

export async function arquivarAcesso(id: string): Promise<void> {
  const { estado, atual } = await contexto();
  const item = estado.itensAcesso.find((i) => i.id === id);
  if (!item) throw itemNaoEncontrado();
  garantirPodeGerenciar(item, atual);

  item.arquivado = true;
  registrarAuditoria(estado, id, atual.id, "ARQUIVOU");
  await salvarEstado(estado);
}

/**
 * O único ponto que devolve o segredo em texto puro. Exige um `vaultToken`
 * válido (emitido por `confirmarSenhaVault`) pro usuário atual — mesma regra
 * do `VaultStepUpGuard` da API real.
 */
export async function revelarSegredo(
  id: string,
  finalidade: "visualizar" | "copiar",
  vaultToken: string,
): Promise<{ segredo: string }> {
  const { estado, atual } = await contexto();
  const item = estado.itensAcesso.find((i) => i.id === id);
  if (!item || !itemVisivel(item, atual, estado)) throw itemNaoEncontrado();

  const confirmadoPor = await decryptVaultToken(vaultToken);
  if (confirmadoPor !== atual.id) {
    throw new ApiError(
      401,
      "CONFIRMACAO_NECESSARIA",
      "Confirme sua senha para revelar este segredo.",
    );
  }

  registrarAuditoria(
    estado,
    id,
    atual.id,
    finalidade === "copiar" ? "COPIOU" : "VISUALIZOU",
  );
  await salvarEstado(estado);
  return { segredo: item.segredo };
}

export async function listCompartilhamentos(
  itemId: string,
): Promise<CompartilhamentoAcesso[]> {
  const { estado, atual } = await contexto();
  const item = estado.itensAcesso.find((i) => i.id === itemId);
  if (!item) throw itemNaoEncontrado();
  garantirPodeGerenciar(item, atual);

  const usuariosById = new Map(estado.usuarios.map((u) => [u.id, u]));
  return estado.compartilhamentos
    .filter((c) => c.itemId === itemId)
    .map((c) => montarCompartilhamento(c, usuariosById))
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
}

/** Compartilhar de novo com quem já tem acesso só atualiza o prazo. */
export async function compartilharAcesso(
  itemId: string,
  input: { usuarioId: string; expiraEm: string | null },
): Promise<CompartilhamentoAcesso> {
  const { estado, atual } = await contexto();
  const item = estado.itensAcesso.find((i) => i.id === itemId);
  if (!item) throw itemNaoEncontrado();
  garantirPodeGerenciar(item, atual);

  if (input.usuarioId === item.donoId) {
    throw deCampo(422, "JA_E_DONO", "usuarioId", "O dono já enxerga este item.");
  }
  const alvo = estado.usuarios.find((u) => u.id === input.usuarioId);
  if (!alvo || !alvo.ativo) {
    throw deCampo(
      422,
      "USUARIO_INVALIDO",
      "usuarioId",
      "Selecione um usuário ativo.",
    );
  }

  let compartilhamento = estado.compartilhamentos.find(
    (c) => c.itemId === itemId && c.usuarioId === input.usuarioId,
  );
  if (compartilhamento) {
    compartilhamento.expiraEm = input.expiraEm;
    compartilhamento.concedidoPorId = atual.id;
  } else {
    compartilhamento = {
      id: gerarId("shr"),
      itemId,
      usuarioId: input.usuarioId,
      concedidoPorId: atual.id,
      expiraEm: input.expiraEm,
      criadoEm: new Date().toISOString(),
    };
    estado.compartilhamentos.push(compartilhamento);
  }

  registrarAuditoria(estado, itemId, atual.id, "COMPARTILHOU");
  await salvarEstado(estado);

  const usuariosById = new Map(estado.usuarios.map((u) => [u.id, u]));
  return montarCompartilhamento(compartilhamento, usuariosById);
}

export async function revogarCompartilhamento(
  itemId: string,
  compartilhamentoId: string,
): Promise<void> {
  const { estado, atual } = await contexto();
  const item = estado.itensAcesso.find((i) => i.id === itemId);
  if (!item) throw itemNaoEncontrado();
  garantirPodeGerenciar(item, atual);

  const indice = estado.compartilhamentos.findIndex(
    (c) => c.id === compartilhamentoId && c.itemId === itemId,
  );
  if (indice < 0) {
    throw new ApiError(
      404,
      "COMPARTILHAMENTO_NAO_ENCONTRADO",
      "Compartilhamento não encontrado.",
    );
  }

  estado.compartilhamentos.splice(indice, 1);
  registrarAuditoria(estado, itemId, atual.id, "REVOGOU");
  await salvarEstado(estado);
}

/**
 * Sem `itemId`, só admin enxerga (é o feed completo do cofre). Com `itemId`,
 * o dono também vê — é o "quem acessou o meu item".
 */
export async function listAuditoria(
  filtros: FiltrosAuditoria = {},
): Promise<PaginaAuditoria> {
  const { estado, atual } = await contexto();

  if (!atual.isAdmin) {
    if (!filtros.itemId) {
      throw new ApiError(
        403,
        "SEM_PERMISSAO",
        "Apenas administradores podem ver a auditoria completa.",
      );
    }
    const item = estado.itensAcesso.find((i) => i.id === filtros.itemId);
    if (!item) throw itemNaoEncontrado();
    garantirPodeGerenciar(item, atual);
  }

  const usuariosById = new Map(estado.usuarios.map((u) => [u.id, u]));
  const itensById = new Map(estado.itensAcesso.map((i) => [i.id, i]));
  const filtradas = estado.auditorias
    .filter((a) => !filtros.itemId || a.itemId === filtros.itemId)
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));

  const pagina = filtros.pagina ?? 1;
  const porPagina = filtros.porPagina ?? 30;
  const inicio = (pagina - 1) * porPagina;

  return {
    itens: filtradas.slice(inicio, inicio + porPagina).map((a) => ({
      id: a.id,
      itemId: a.itemId,
      itemTitulo: itensById.get(a.itemId)?.titulo ?? "—",
      usuarioId: a.usuarioId,
      usuarioNome: usuariosById.get(a.usuarioId)?.nome ?? "—",
      acao: a.acao,
      criadoEm: a.criadoEm,
    })),
    total: filtradas.length,
    pagina,
    porPagina,
  };
}
