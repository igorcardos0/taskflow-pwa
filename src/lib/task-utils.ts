import type { Status, StatusCronometravel, Task, User } from "@/lib/types";
import { ehCronometravel } from "@/lib/types";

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

// ── Tempo ────────────────────────────────────────────────────────────────

const MINUTO = 60;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;

/**
 * Quanto tempo uma task concluída fica no quadro antes de virar histórico.
 * Espelha `DIAS_ATE_ARQUIVAR` de `api/src/tasks/tasks.mapper.ts` — a decisão
 * mora lá; aqui o valor só formata o aviso de "sai em X dias".
 */
export const DIAS_ATE_ARQUIVAR = 7;

/**
 * Duração legível. A precisão cai conforme a grandeza cresce: segundos só
 * importam no cronômetro correndo, dias não precisam de minutos.
 */
export function formatarDuracao(segundos: number) {
  const total = Math.max(0, Math.floor(segundos));

  if (total >= DIA) {
    const dias = Math.floor(total / DIA);
    const horas = Math.floor((total % DIA) / HORA);
    return horas ? `${dias}d ${horas}h` : `${dias}d`;
  }
  if (total >= HORA) {
    const horas = Math.floor(total / HORA);
    const minutos = Math.floor((total % HORA) / MINUTO);
    return minutos ? `${horas}h ${minutos}min` : `${horas}h`;
  }
  if (total >= MINUTO) {
    const minutos = Math.floor(total / MINUTO);
    const resto = total % MINUTO;
    return resto ? `${minutos}min ${resto}s` : `${minutos}min`;
  }
  return `${total}s`;
}

/**
 * Formato de cronômetro: `00:45:12`, contando de zero para cima. Diferente do
 * `formatarDuracao`, aqui os segundos nunca somem — é o que faz o número
 * visivelmente andar enquanto o play está ligado.
 */
export function formatarCronometro(segundos: number) {
  const total = Math.max(0, Math.floor(segundos));
  const horas = Math.floor(total / HORA);
  const minutos = Math.floor((total % HORA) / MINUTO);
  const resto = total % MINUTO;
  const doisDigitos = (n: number) => String(n).padStart(2, "0");
  return `${doisDigitos(horas)}:${doisDigitos(minutos)}:${doisDigitos(resto)}`;
}

/** Estimativa em minutos → "4h 30min". */
export function formatarEstimativa(minutos: number | null) {
  return minutos === null ? null : formatarDuracao(minutos * MINUTO);
}

function decorridos(desde: string, agora: number) {
  return Math.max(0, (agora - new Date(desde).getTime()) / 1000);
}

/**
 * Segundos cronometrados num status, já somando o cronômetro que estiver
 * correndo agora. `agora` vem de fora para o componente poder recalcular a cada
 * segundo sem que a função precise ler o relógio.
 */
export function segundosCronometrados(
  task: Task,
  status: StatusCronometravel,
  agora = Date.now(),
) {
  const acumulado =
    status === "EM_ANDAMENTO" ? task.segundosEmAndamento : task.segundosEmRevisao;
  const correndo =
    task.cronometro?.status === status && task.cronometro.rodandoDesde
      ? decorridos(task.cronometro.rodandoDesde, agora)
      : 0;
  return acumulado + correndo;
}

/** Rodando de verdade — uma sessão pausada tem cronômetro, mas parado. */
export function estaRodando(task: Task) {
  return task.cronometro?.rodandoDesde != null;
}

/** Total trabalhado na task, é o que se compara com a estimativa. */
export function segundosTrabalhados(task: Task, agora = Date.now()) {
  return (
    segundosCronometrados(task, "EM_ANDAMENTO", agora) +
    segundosCronometrados(task, "EM_REVISAO", agora)
  );
}

/**
 * Tempo em "A fazer": do momento em que a task nasceu até sair de lá pela
 * primeira vez — e, se ainda não saiu, até agora. Sem play nenhum.
 */
export function segundosAguardando(task: Task, agora = Date.now()) {
  const fim = task.iniciadoEm ? new Date(task.iniciadoEm).getTime() : agora;
  return Math.max(0, (fim - new Date(task.criadoEm).getTime()) / 1000);
}

/** Há quanto tempo está concluída. `null` enquanto não estiver. */
export function segundosConcluida(task: Task, agora = Date.now()) {
  if (!task.concluidoEm) return null;
  return decorridos(task.concluidoEm, agora);
}

/**
 * Quantos dias a task concluída ainda passa no quadro antes de ir para o
 * histórico. `null` se não está concluída ou se já foi.
 *
 * Serve só para o aviso no card: quem decide de fato se a task está arquivada é
 * o campo `arquivada`, que vem do servidor. Aqui uma diferença de relógio custa
 * um "1 dia" exibido no lugar de "2", e nada mais.
 */
export function diasRestantesNoQuadro(task: Task, agora = Date.now()) {
  const concluida = segundosConcluida(task, agora);
  if (concluida === null || task.arquivada) return null;
  return Math.max(1, Math.ceil(DIAS_ATE_ARQUIVAR - concluida / DIA));
}

/**
 * Tempo de relógio da task: de quando nasceu até quando foi concluída. Inclui
 * o que ficou parada na fila — é o par do `segundosTrabalhados`, que só conta
 * o que passou no cronômetro.
 */
export function segundosAteConcluir(task: Task) {
  if (!task.concluidoEm) return null;
  return Math.max(
    0,
    (new Date(task.concluidoEm).getTime() - new Date(task.criadoEm).getTime()) /
      1000,
  );
}

/**
 * Quem pode apertar o play: quem executa a task (o responsável) e o admin, que
 * também põe a mão na massa. O servidor repete a regra.
 */
export function podeCronometrar(task: Task, usuario: User) {
  if (!ehCronometravel(task.status)) return false;
  return usuario.isAdmin || task.responsavelId === usuario.id;
}

export function countByStatus(tasks: Task[]): Record<Status, number> {
  return {
    A_FAZER: tasks.filter((t) => t.status === "A_FAZER").length,
    EM_ANDAMENTO: tasks.filter((t) => t.status === "EM_ANDAMENTO").length,
    EM_REVISAO: tasks.filter((t) => t.status === "EM_REVISAO").length,
    CONCLUIDO: tasks.filter((t) => t.status === "CONCLUIDO").length,
  };
}
