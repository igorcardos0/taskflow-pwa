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
}

export interface SessionPayload {
  userId: string;
  role: Role;
  nome: string;
  email: string;
}
