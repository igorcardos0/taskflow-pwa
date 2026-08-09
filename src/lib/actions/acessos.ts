"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import * as api from "@/lib/api";
import { mensagemDe, toFormState } from "@/lib/api/errors";
import type { CompartilhamentoAcesso, TipoAcesso } from "@/lib/types";
import type { ResultadoAcao } from "@/lib/actions/tipos";

/**
 * A UI não distingue tipos — todo item entra como "segredo de app", que é o
 * mais genérico. O eixo `tipo` continua existindo no modelo (a API exige um
 * valor), só não vira decisão do usuário.
 */
const TIPO_ACESSO_PADRAO: TipoAcesso = "SEGREDO_APP";

const ItemAcessoSchema = z.object({
  titulo: z.string().trim().min(2, { message: "O título precisa ter ao menos 2 caracteres." }),
  login: z.string().trim().optional(),
  url: z.string().trim().optional(),
  notas: z.string().trim().optional(),
  segredo: z.string().min(1, { message: "Informe o segredo a guardar." }).optional(),
  expiraEm: z.string().trim().optional(),
});

export interface ItemAcessoFormState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
}

function toIsoOrNull(dateStr: string | undefined) {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function revalidateCofre() {
  revalidatePath("/cofre");
  revalidatePath("/cofre/auditoria");
}

export async function createAcessoAction(
  _prevState: ItemAcessoFormState,
  formData: FormData
): Promise<ItemAcessoFormState> {
  const parsed = ItemAcessoSchema.safeParse({
    titulo: formData.get("titulo"),
    login: formData.get("login") ?? undefined,
    url: formData.get("url") ?? undefined,
    notas: formData.get("notas") ?? undefined,
    segredo: formData.get("segredo") ?? undefined,
    expiraEm: formData.get("expiraEm") ?? undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }
  if (!parsed.data.segredo) {
    return { fieldErrors: { segredo: ["Informe o segredo a guardar."] } };
  }

  try {
    await api.createAcesso({
      titulo: parsed.data.titulo,
      tipo: TIPO_ACESSO_PADRAO,
      projeto: null,
      login: parsed.data.login || null,
      url: parsed.data.url || null,
      notas: parsed.data.notas || null,
      segredo: parsed.data.segredo,
      expiraEm: toIsoOrNull(parsed.data.expiraEm),
    });
  } catch (erro) {
    return toFormState(erro);
  }

  revalidateCofre();
  return { success: true };
}

export async function updateAcessoAction(
  itemId: string,
  _prevState: ItemAcessoFormState,
  formData: FormData
): Promise<ItemAcessoFormState> {
  const parsed = ItemAcessoSchema.safeParse({
    titulo: formData.get("titulo"),
    login: formData.get("login") ?? undefined,
    url: formData.get("url") ?? undefined,
    notas: formData.get("notas") ?? undefined,
    // Vazio significa "manter o segredo atual" — só troca se algo for digitado.
    segredo: formData.get("segredo") || undefined,
    expiraEm: formData.get("expiraEm") ?? undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    await api.updateAcesso(itemId, {
      titulo: parsed.data.titulo,
      login: parsed.data.login || null,
      url: parsed.data.url || null,
      notas: parsed.data.notas || null,
      ...(parsed.data.segredo ? { segredo: parsed.data.segredo } : {}),
      expiraEm: toIsoOrNull(parsed.data.expiraEm),
    });
  } catch (erro) {
    return toFormState(erro);
  }

  revalidateCofre();
  return { success: true };
}

export async function arquivarAcessoAction(itemId: string): Promise<ResultadoAcao> {
  try {
    await api.arquivarAcesso(itemId);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidateCofre();
  return { ok: true };
}

const CompartilharSchema = z.object({
  usuarioId: z.string().trim().min(1, { message: "Selecione um usuário." }),
  expiraEm: z.string().trim().optional(),
});

export interface CompartilharFormState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
}

export async function compartilharAcessoAction(
  itemId: string,
  _prevState: CompartilharFormState,
  formData: FormData
): Promise<CompartilharFormState> {
  const parsed = CompartilharSchema.safeParse({
    usuarioId: formData.get("usuarioId"),
    expiraEm: formData.get("expiraEm") ?? undefined,
  });

  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    await api.compartilharAcesso(itemId, {
      usuarioId: parsed.data.usuarioId,
      expiraEm: toIsoOrNull(parsed.data.expiraEm),
    });
  } catch (erro) {
    return toFormState(erro);
  }

  revalidatePath("/cofre");
  return { success: true };
}

/**
 * Leitura via action, não via page: quem gerencia compartilhamento é um
 * diálogo cliente aberto a partir do card do item, sem rota própria.
 */
export async function listCompartilhamentosAction(
  itemId: string
): Promise<CompartilhamentoAcesso[] | null> {
  try {
    return await api.listCompartilhamentos(itemId);
  } catch {
    return null;
  }
}

export async function revogarCompartilhamentoAction(
  itemId: string,
  compartilhamentoId: string
): Promise<ResultadoAcao> {
  try {
    await api.revogarCompartilhamento(itemId, compartilhamentoId);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }

  revalidatePath("/cofre");
  return { ok: true };
}
