"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import * as api from "@/lib/api";
import { mensagemDe, toFormState } from "@/lib/api/errors";
import { PRIORITIES, STATUSES } from "@/lib/types";
import type { ResultadoAcao } from "@/lib/actions/tipos";

const TaskInputSchema = z.object({
  titulo: z.string().trim().min(3, { message: "O título precisa ter ao menos 3 caracteres." }),
  descricao: z.string().trim().optional(),
  categoriaId: z.string().trim().min(1, { message: "Selecione uma categoria." }),
  projeto: z.string().trim().min(1, { message: "Informe o projeto." }),
  prioridade: z.enum(PRIORITIES, { message: "Selecione uma prioridade." }),
  prazo: z.string().trim().optional(),
  responsavelId: z.string().trim().min(1, { message: "Selecione um responsável." }),
  // O formulário manda horas e minutos separados; a API recebe um total.
  estimativaHoras: z.coerce
    .number({ message: "Use números na estimativa." })
    .int()
    .min(0)
    .max(999, { message: "Estimativa muito alta." })
    .optional(),
  estimativaMinutos: z.coerce
    .number({ message: "Use números na estimativa." })
    .int()
    .min(0)
    .max(59, { message: "Os minutos vão até 59." })
    .optional(),
});

const StatusSchema = z.enum(STATUSES);

export interface TaskFormState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

function toIsoOrNull(dateStr: string | undefined) {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Campo numérico opcional: vazio vira `undefined`, não `0`. */
function numeroOuIndefinido(valor: FormDataEntryValue | null) {
  const texto = typeof valor === "string" ? valor.trim() : "";
  return texto === "" ? undefined : texto;
}

/** Lê os campos da task do FormData — create e update usam os mesmos. */
function lerCampos(formData: FormData) {
  return TaskInputSchema.safeParse({
    titulo: formData.get("titulo"),
    descricao: formData.get("descricao") ?? undefined,
    categoriaId: formData.get("categoriaId"),
    projeto: formData.get("projeto"),
    prioridade: formData.get("prioridade"),
    prazo: formData.get("prazo") ?? undefined,
    responsavelId: formData.get("responsavelId"),
    estimativaHoras: numeroOuIndefinido(formData.get("estimativaHoras")),
    estimativaMinutos: numeroOuIndefinido(formData.get("estimativaMinutos")),
  });
}

/** Horas + minutos viram um total; nada preenchido vira "sem estimativa". */
function totalDaEstimativa(dados: {
  estimativaHoras?: number;
  estimativaMinutos?: number;
}) {
  const total = (dados.estimativaHoras ?? 0) * 60 + (dados.estimativaMinutos ?? 0);
  return total > 0 ? total : null;
}

function revalidarTasks() {
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
  // Concluir uma task não a manda para o histórico na hora, mas mexe na conta
  // de quem já está lá — e a lista precisa refletir isso.
  revalidatePath("/historico");
  // O card do cronômetro vive no layout e aparece em toda página: sem
  // revalidar o layout, pausar a partir de /settings não sumiria com ele.
  revalidatePath("/", "layout");
}

export async function createTaskAction(
  _prevState: TaskFormState,
  formData: FormData
): Promise<TaskFormState> {
  // A validação de forma continua aqui (feedback imediato); a de negócio —
  // papel, categoria ativa, responsável válido — é da API.
  const parsed = lerCampos(formData);
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    await api.createTask({
      titulo: parsed.data.titulo,
      descricao: parsed.data.descricao || null,
      categoriaId: parsed.data.categoriaId,
      projeto: parsed.data.projeto,
      prioridade: parsed.data.prioridade,
      prazo: toIsoOrNull(parsed.data.prazo),
      responsavelId: parsed.data.responsavelId,
      estimativaMinutos: totalDaEstimativa(parsed.data),
    });
  } catch (erro) {
    return toFormState(erro);
  }

  revalidarTasks();
  return {};
}

export async function updateTaskAction(
  taskId: string,
  _prevState: TaskFormState,
  formData: FormData
): Promise<TaskFormState> {
  const parsed = lerCampos(formData);
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    await api.updateTask(taskId, {
      titulo: parsed.data.titulo,
      descricao: parsed.data.descricao || null,
      categoriaId: parsed.data.categoriaId,
      projeto: parsed.data.projeto,
      prioridade: parsed.data.prioridade,
      prazo: toIsoOrNull(parsed.data.prazo),
      responsavelId: parsed.data.responsavelId,
      estimativaMinutos: totalDaEstimativa(parsed.data),
    });
  } catch (erro) {
    return toFormState(erro);
  }

  revalidarTasks();
  return {};
}

/**
 * Retorna resultado em vez de lançar: em produção o Next substitui a mensagem
 * de um erro lançado por um digest genérico, e o toast do board mostraria
 * "Server Components render error" no lugar da regra de negócio.
 */
export async function updateTaskStatusAction(
  taskId: string,
  status: string
): Promise<ResultadoAcao> {
  const parsedStatus = StatusSchema.safeParse(status);
  if (!parsedStatus.success) {
    return { ok: false, mensagem: "Status inválido." };
  }

  try {
    await api.updateTaskStatus(taskId, parsedStatus.data);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidarTasks();
  return { ok: true };
}

/**
 * Play e pause. Como o cronômetro roda no cliente a partir de
 * `cronometro.rodandoDesde`, o que importa aqui é só marcar o instante — a
 * contagem visível não depende de mais nenhuma ida ao servidor.
 */
export async function iniciarCronometroAction(
  taskId: string
): Promise<ResultadoAcao> {
  try {
    await api.iniciarCronometro(taskId);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidarTasks();
  return { ok: true };
}

export async function pararCronometroAction(
  taskId: string
): Promise<ResultadoAcao> {
  try {
    await api.pararCronometro(taskId);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidarTasks();
  return { ok: true };
}

/** Fecha a sessão e descarta o tempo em curso — o parar apenas pausa. */
export async function cancelarCronometroAction(
  taskId: string
): Promise<ResultadoAcao> {
  try {
    await api.cancelarCronometro(taskId);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidarTasks();
  return { ok: true };
}

export async function deleteTaskAction(taskId: string): Promise<ResultadoAcao> {
  try {
    await api.deleteTask(taskId);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidarTasks();
  return { ok: true };
}
