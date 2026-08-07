export type Role = "ADMIN" | "DEVELOPER";

export type Priority = "URGENTE" | "ALTA" | "MEDIA" | "BAIXA";

export type Status = "A_FAZER" | "EM_ANDAMENTO" | "EM_REVISAO" | "CONCLUIDO";

export const ROLES: Role[] = ["ADMIN", "DEVELOPER"];
export const ROLE_LABEL: Record<Role, string> = {
  ADMIN: "Administrador",
  DEVELOPER: "Desenvolvedor",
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
  role: Role;
  ativo: boolean;
  criadoEm: string;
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
}

export interface SessionPayload {
  userId: string;
  role: Role;
  nome: string;
  email: string;
}
