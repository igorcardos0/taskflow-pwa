"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import * as api from "@/lib/api";
import { mensagemDe, toFormState } from "@/lib/api/errors";
import type { ResultadoAcao } from "@/lib/actions/tipos";

const CategoriaSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, { message: "O nome precisa ter ao menos 2 caracteres." })
    .max(40, { message: "Use no máximo 40 caracteres." }),
  descricao: z
    .string()
    .trim()
    .max(140, { message: "Use no máximo 140 caracteres." })
    .optional(),
});

export interface CategoriaFormState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
}

/** Todas as telas que a categoria alcança precisam revalidar juntas. */
function revalidateCategorias() {
  revalidatePath("/categorias");
  revalidatePath("/tasks");
  revalidatePath("/dashboard");
}

export async function createCategoriaAction(
  _prevState: CategoriaFormState,
  formData: FormData
): Promise<CategoriaFormState> {
  const parsed = CategoriaSchema.safeParse({
    nome: formData.get("nome"),
    descricao: formData.get("descricao") ?? undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    await api.createCategoria({
      nome: parsed.data.nome,
      descricao: parsed.data.descricao || null,
    });
  } catch (erro) {
    return toFormState(erro);
  }

  revalidateCategorias();
  return { success: true };
}

export async function updateCategoriaAction(
  categoriaId: string,
  _prevState: CategoriaFormState,
  formData: FormData
): Promise<CategoriaFormState> {
  const parsed = CategoriaSchema.safeParse({
    nome: formData.get("nome"),
    descricao: formData.get("descricao") ?? undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    await api.updateCategoria(categoriaId, {
      nome: parsed.data.nome,
      descricao: parsed.data.descricao || null,
    });
  } catch (erro) {
    return toFormState(erro);
  }

  revalidateCategorias();
  return { success: true };
}

/**
 * Categoria não é excluída: tasks antigas continuam apontando para ela.
 * Desativar só a tira das opções de novas tasks.
 */
export async function toggleCategoriaAtivaAction(
  categoriaId: string,
  ativo: boolean
): Promise<ResultadoAcao> {
  try {
    await api.updateCategoria(categoriaId, { ativo });
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidateCategorias();
  return { ok: true };
}
