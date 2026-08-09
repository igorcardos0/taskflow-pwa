import { isOverdue, segundosAteConcluir, segundosTrabalhados } from "@/lib/task-utils";
import type { Task } from "@/lib/types";

/**
 * As contas do dashboard.
 *
 * Funções puras, com `agora` injetável como no `task-utils.ts` — é o que
 * permite ao servidor e ao cliente chegarem ao mesmo número, e o que faria
 * qualquer teste futuro não depender do relógio da máquina.
 *
 * Todas recebem o conjunto de tasks já resolvido pela página, incluindo as
 * arquivadas: velocidade e tempo médio só existem porque o histórico existe.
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

export interface Velocidade {
  /** Tasks concluídas nos últimos 7 dias. */
  atual: number;
  /** Nos 7 dias anteriores a esses — a base da comparação. */
  anterior: number;
  /** `atual − anterior`. Positivo é aceleração. */
  delta: number;
}

/**
 * Ritmo de entrega da semana contra o da semana passada.
 *
 * É a métrica que os cinco cards de status não dão: eles medem estoque (quantas
 * tasks estão em cada lugar), não vazão.
 */
export function velocidade(tasks: Task[], agora = Date.now()): Velocidade {
  const umaSemana = SEMANA * MS_POR_DIA;
  const atual = concluidasEntre(tasks, agora - umaSemana, agora).length;
  const anterior = concluidasEntre(
    tasks,
    agora - 2 * umaSemana,
    agora - umaSemana,
  ).length;
  return { atual, anterior, delta: atual - anterior };
}

/**
 * Tempo médio de relógio entre criar e concluir, nas tasks entregues no
 * período. `null` se nenhuma foi entregue — média de conjunto vazio é zero, e
 * zero aqui leria como "instantâneo".
 */
export function tempoMedioDeConclusao(
  tasks: Task[],
  dias = 30,
  agora = Date.now(),
) {
  const entregues = concluidasEntre(tasks, agora - dias * MS_POR_DIA, agora);
  const duracoes = entregues
    .map(segundosAteConcluir)
    .filter((s): s is number => s !== null);

  if (duracoes.length === 0) return null;
  return duracoes.reduce((soma, s) => soma + s, 0) / duracoes.length;
}

/**
 * A fração das tasks abertas que ainda está dentro do prazo, de 0 a 1. `null`
 * quando não há nada aberto — 100% de nada não é saúde, é ausência de dados.
 *
 * Só conta o que está em aberto de propósito: uma task entregue com atraso já
 * foi resolvida, e mantê-la penalizando o número para sempre faria o indicador
 * nunca mais subir.
 */
export function healthScore(tasks: Task[], agora = new Date()) {
  const abertas = tasks.filter((t) => t.status !== "CONCLUIDO");
  if (abertas.length === 0) return null;

  const noPrazo = abertas.filter((t) => !isOverdue(t, agora)).length;
  return noPrazo / abertas.length;
}

function mediana(valores: number[]) {
  const ordenados = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordenados.length / 2);
  return ordenados.length % 2 === 0
    ? (ordenados[meio - 1] + ordenados[meio]) / 2
    : ordenados[meio];
}

/**
 * Quanto o tempo trabalhado ficou acima (>1) ou abaixo (<1) do estimado, nas
 * tasks concluídas que tinham estimativa. `null` se nenhuma tinha.
 *
 * Mediana e não média: uma única task que estourou dez vezes a estimativa
 * puxaria a média para um número que não descreve nenhuma semana real.
 */
export function aderenciaAEstimativa(tasks: Task[]) {
  const razoes = tasks
    .filter((t) => t.status === "CONCLUIDO" && t.estimativaMinutos)
    .map((t) => segundosTrabalhados(t) / (t.estimativaMinutos! * 60))
    .filter((r) => Number.isFinite(r) && r > 0);

  return razoes.length === 0 ? null : mediana(razoes);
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
