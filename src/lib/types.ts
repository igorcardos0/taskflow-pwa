/**
 * A frente em que a pessoa atua. "Administrador" não é cargo: é a permissão
 * `User.isAdmin`, ortogonal a este eixo — um Frontend pode ser admin sem
 * deixar de ser Frontend.
 */
export type Cargo = "FULLSTACK" | "FRONTEND" | "BACKEND";

export type Priority = "URGENTE" | "ALTA" | "MEDIA" | "BAIXA";

export type Status = "A_FAZER" | "EM_ANDAMENTO" | "EM_REVISAO" | "CONCLUIDO";

export const CARGOS: Cargo[] = ["FULLSTACK", "FRONTEND", "BACKEND"];
export const CARGO_LABEL: Record<Cargo, string> = {
  FULLSTACK: "Desenvolvedor Fullstack",
  FRONTEND: "Desenvolvedor Frontend",
  BACKEND: "Desenvolvedor Backend",
};
export const PRIORITIES: Priority[] = ["URGENTE", "ALTA", "MEDIA", "BAIXA"];
export const STATUSES: Status[] = [
  "A_FAZER",
  "EM_ANDAMENTO",
  "EM_REVISAO",
  "CONCLUIDO",
];

export interface User {
  id: string;
  nome: string;
  email: string;
  cargo: Cargo;
  /** Permissão de administração, independente do cargo. */
  isAdmin: boolean;
  ativo: boolean;
  criadoEm: string;
  /** URL absoluta da foto de perfil; `null` cai no fallback de iniciais. */
  avatarUrl: string | null;
}

/**
 * Tipo de trabalho da task (Páginas, App mobile, Sistema de pagamentos...).
 * É um eixo diferente de `Task.projeto`, que diz para qual site/frente o
 * trabalho vai.
 */
export interface Categoria {
  id: string;
  nome: string;
  descricao: string | null;
  ativo: boolean;
  criadoEm: string;
}

/**
 * Os dois status que o cronômetro mede. "A fazer" e "Concluído" não têm play:
 * ninguém *trabalha* na task ali, então o tempo deles é o do relógio de parede
 * (quanto esperou para começar, há quanto tempo está entregue).
 */
export const STATUS_CRONOMETRAVEL = ["EM_ANDAMENTO", "EM_REVISAO"] as const;
export type StatusCronometravel = (typeof STATUS_CRONOMETRAVEL)[number];

export function ehCronometravel(status: Status): status is StatusCronometravel {
  return (STATUS_CRONOMETRAVEL as readonly Status[]).includes(status);
}

/**
 * Sessão de trabalho aberta numa task. Um por task: quem trabalha nela se
 * reveza.
 *
 * Pausar não fecha a sessão — o tempo para de correr, mas a task continua
 * sendo a que a pessoa está tocando, e segue no card do menu. Quem fecha é o
 * cancelar (e a conclusão, ou qualquer mudança de status).
 */
export interface Cronometro {
  usuarioId: string;
  /** Status em que o play foi apertado — é nele que o tempo será somado. */
  status: StatusCronometravel;
  /** Instante em que voltou a correr; `null` enquanto está pausado. */
  rodandoDesde: string | null;
}

export interface Task {
  id: string;
  titulo: string;
  descricao: string | null;
  categoriaId: string;
  projeto: string;
  prioridade: Priority;
  status: Status;
  prazo: string | null;
  responsavelId: string;
  criadoPorId: string;
  criadoEm: string;
  atualizadoEm: string;

  // ── Tempo ──────────────────────────────────────────────────────────────
  /** Estimativa em minutos. Só o admin define. */
  estimativaMinutos: number | null;
  /** Quando saiu de "A fazer" pela primeira vez — fecha o tempo de espera. */
  iniciadoEm: string | null;
  /** Quando entrou em "Concluído". Volta a `null` se sair de lá. */
  concluidoEm: string | null;
  /** Segundos já cronometrados, separados por status. */
  segundosEmAndamento: number;
  segundosEmRevisao: number;
  /** Preenchido enquanto o cronômetro roda; o tempo dele ainda não entrou nos acumulados. */
  cronometro: Cronometro | null;

  /**
   * Já saiu do quadro e foi para o histórico: concluída há mais de
   * `DIAS_ATE_ARQUIVAR` dias. Somente leitura — o servidor recusa qualquer
   * escrita com 409.
   *
   * Vem calculado de lá em vez de ser derivado aqui de propósito: assim a lista
   * inteira é julgada contra o mesmo instante, e uma task na fronteira não
   * aparece arquivada num cliente e editável em outro por diferença de relógio.
   */
  arquivada: boolean;
}

export interface SessionPayload {
  userId: string;
  cargo: Cargo;
  isAdmin: boolean;
  nome: string;
  email: string;
}

// ── Cofre de acessos ────────────────────────────────────────────────────

export type TipoAcesso = "INFRA" | "SERVICO" | "SEGREDO_APP" | "NOTA_SEGURA";

export const TIPOS_ACESSO: TipoAcesso[] = [
  "INFRA",
  "SERVICO",
  "SEGREDO_APP",
  "NOTA_SEGURA",
];
export const TIPO_ACESSO_LABEL: Record<TipoAcesso, string> = {
  INFRA: "Infra",
  SERVICO: "Serviço / SaaS",
  SEGREDO_APP: "Segredo de app",
  NOTA_SEGURA: "Nota segura",
};

export type AcaoAcesso =
  | "CRIOU"
  | "EDITOU"
  | "ARQUIVOU"
  | "VISUALIZOU"
  | "COPIOU"
  | "COMPARTILHOU"
  | "REVOGOU";

export const ACAO_ACESSO_LABEL: Record<AcaoAcesso, string> = {
  CRIOU: "Criou",
  EDITOU: "Editou",
  ARQUIVOU: "Arquivou",
  VISUALIZOU: "Visualizou o segredo",
  COPIOU: "Copiou o segredo",
  COMPARTILHOU: "Compartilhou",
  REVOGOU: "Revogou o compartilhamento",
};

/**
 * Nunca carrega o segredo em si — só `GET /acessos/:id/segredo` devolve o
 * valor decifrado, e só depois do step-up (ver `confirmarSenhaVaultAction`).
 */
export interface ItemAcesso {
  id: string;
  titulo: string;
  tipo: TipoAcesso;
  projeto: string | null;
  login: string | null;
  url: string | null;
  notas: string | null;
  /** Aviso de rotação: quando passar desta data, o item pede pra trocar. */
  expiraEm: string | null;
  arquivado: boolean;
  donoId: string;
  donoNome: string;
  criadoEm: string;
  atualizadoEm: string;
  /** Dono ou admin — decide se a UI mostra editar/arquivar/compartilhar. */
  podeGerenciar: boolean;
  expirado: boolean;
}

export interface CompartilhamentoAcesso {
  id: string;
  itemId: string;
  usuarioId: string;
  usuarioNome: string;
  usuarioEmail: string;
  concedidoPorId: string;
  /** `null` = contínuo; preenchido = compartilhamento pontual. */
  expiraEm: string | null;
  criadoEm: string;
  expirado: boolean;
}

export interface AuditoriaAcesso {
  id: string;
  itemId: string;
  itemTitulo: string;
  usuarioId: string;
  usuarioNome: string;
  acao: AcaoAcesso;
  criadoEm: string;
}

export interface PaginaAuditoria {
  itens: AuditoriaAcesso[];
  total: number;
  pagina: number;
  porPagina: number;
}
