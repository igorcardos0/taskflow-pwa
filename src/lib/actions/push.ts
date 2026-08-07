"use server";

import * as api from "@/lib/api";
import { mensagemDe } from "@/lib/api/errors";
import type { ResultadoAcao } from "@/lib/actions/tipos";

/**
 * O navegador cria a inscrição, mas quem a envia para a API é o servidor do
 * Next — mesmo caminho de todo o resto (o token nunca sai do cookie httpOnly).
 */
export async function inscreverPushAction(
  inscricao: api.InscricaoPush
): Promise<ResultadoAcao> {
  try {
    await api.inscreverPush(inscricao);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }
  return { ok: true };
}

export async function desinscreverPushAction(
  endpoint: string
): Promise<ResultadoAcao> {
  try {
    await api.desinscreverPush(endpoint);
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }
  return { ok: true };
}

export async function enviarPushTesteAction(): Promise<ResultadoAcao> {
  try {
    const { enviadas } = await api.enviarPushTeste();
    if (enviadas === 0) {
      return {
        ok: false,
        mensagem: "Nenhum dispositivo inscrito recebeu a notificação.",
      };
    }
  } catch (erro) {
    return { ok: false, mensagem: mensagemDe(erro) };
  }
  return { ok: true };
}
