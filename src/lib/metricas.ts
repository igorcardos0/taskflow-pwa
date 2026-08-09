import type { Task } from "@/lib/types";

/**
 * As contas do dashboard.
 *
 * Funções puras, com `agora` injetável como no `task-utils.ts` — é o que
 * permite ao servidor e ao cliente chegarem ao mesmo número, e o que faria
 * qualquer teste futuro não depender do relógio da máquina.
 *
 * Recebem o conjunto de tasks já resolvido pela página, incluindo as
 * arquivadas: o gráfico de velocidade só existe porque o histórico existe.
 */

const MS_POR_DIA = 24 * 60 * 60 * 1000;
const SEMANA = 7;

function concluidasEntre(tasks: Task[], inicio: number, fim: number) {
  return tasks.filter((task) => {
    if (!task.concluidoEm) return false;
    const quando = new Date(task.concluidoEm).getTime();
    return quando >= inicio && quando < fim;
  });
}

export interface SemanaDeEntregas {
  /** Início da janela de 7 dias, em ISO — serve de chave e de rótulo. */
  inicio: string;
  concluidas: number;
}

/**
 * Entregas por semana, da mais antiga para a mais recente, para o gráfico.
 *
 * As janelas são de 7 dias contados para trás a partir de agora, não semanas de
 * calendário: assim a última barra é sempre "os últimos 7 dias" e bate com o
 * número do card de velocidade, em vez de ser uma semana pela metade.
 */
export function entregasPorSemana(
  tasks: Task[],
  semanas = 8,
  agora = Date.now(),
): SemanaDeEntregas[] {
  const umaSemana = SEMANA * MS_POR_DIA;

  return Array.from({ length: semanas }, (_, i) => {
    const fim = agora - (semanas - 1 - i) * umaSemana;
    const inicio = fim - umaSemana;
    return {
      inicio: new Date(inicio).toISOString(),
      concluidas: concluidasEntre(tasks, inicio, fim).length,
    };
  });
}
