import type { Status, Task } from "@/lib/types";

// Nota: a regra de "quem cada usuário pode enxergar" saiu daqui e virou o
// endpoint `GET /usuarios/visiveis` da API. Filtrar no cliente não protegia
// nada — o servidor já tinha mandado o time inteiro para o navegador.

export function isOverdue(task: Task, referenceDate = new Date()) {
  if (!task.prazo || task.status === "CONCLUIDO") return false;
  return new Date(task.prazo).getTime() < referenceDate.getTime();
}

export function isDueToday(task: Task, referenceDate = new Date()) {
  if (!task.prazo) return false;
  const prazo = new Date(task.prazo);
  return (
    prazo.getFullYear() === referenceDate.getFullYear() &&
    prazo.getMonth() === referenceDate.getMonth() &&
    prazo.getDate() === referenceDate.getDate()
  );
}

export function isDueThisWeek(task: Task, referenceDate = new Date()) {
  if (!task.prazo) return false;
  const prazo = new Date(task.prazo).getTime();
  const start = new Date(referenceDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  return prazo >= start.getTime() && prazo <= end.getTime();
}

export function countByStatus(tasks: Task[]): Record<Status, number> {
  return {
    A_FAZER: tasks.filter((t) => t.status === "A_FAZER").length,
    EM_ANDAMENTO: tasks.filter((t) => t.status === "EM_ANDAMENTO").length,
    EM_REVISAO: tasks.filter((t) => t.status === "EM_REVISAO").length,
    CONCLUIDO: tasks.filter((t) => t.status === "CONCLUIDO").length,
  };
}
