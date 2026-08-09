"use server";

import { z } from "zod";
import * as api from "@/lib/api";
import { ApiError, mensagemDe, toFormState } from "@/lib/api/errors";
import { createVaultToken, getVaultTokenCookieValue } from "@/lib/session";

const SenhaSchema = z.object({
  senha: z.string().min(1, { message: "Informe a senha." }),
});

export interface ConfirmarSenhaVaultState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
}

/**
 * Step-up: confirma a senha de novo e guarda o token de curta duração que
 * `revelarSegredoAction` exige. A sessão principal não muda — só ganha esse
 * segundo cookie, que expira sozinho (ver `VAULT_STEPUP_EXPIRES_IN`).
 */
export async function confirmarSenhaVaultAction(
  _prevState: ConfirmarSenhaVaultState,
  formData: FormData
): Promise<ConfirmarSenhaVaultState> {
  const parsed = SenhaSchema.safeParse({ senha: formData.get("senha") });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors };
  }

  try {
    const { vaultToken, expiraEm } = await api.confirmarSenhaVault(parsed.data.senha);
    await createVaultToken(vaultToken, expiraEm);
  } catch (erro) {
    return toFormState(erro);
  }

  return { success: true };
}

export type ResultadoRevelar =
  | { ok: true; segredo: string }
  | { ok: false; requerConfirmacao: true }
  | { ok: false; requerConfirmacao: false; mensagem: string };

/**
 * `finalidade` só decide o verbo gravado na auditoria ("visualizou" ou
 * "copiou") — quem chama já sabe se foi um clique em "mostrar" ou em "copiar".
 */
export async function revelarSegredoAction(
  itemId: string,
  finalidade: "visualizar" | "copiar"
): Promise<ResultadoRevelar> {
  const vaultToken = await getVaultTokenCookieValue();
  if (!vaultToken) return { ok: false, requerConfirmacao: true };

  try {
    const { segredo } = await api.revelarSegredo(itemId, finalidade, vaultToken);
    return { ok: true, segredo };
  } catch (erro) {
    if (erro instanceof ApiError && erro.codigo === "CONFIRMACAO_NECESSARIA") {
      return { ok: false, requerConfirmacao: true };
    }
    return { ok: false, requerConfirmacao: false, mensagem: mensagemDe(erro) };
  }
}
