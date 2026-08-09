"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import * as api from "@/lib/api";
import { mensagemDe } from "@/lib/api/errors";
import { createSession, createVaultToken, deleteSession } from "@/lib/session";

const LoginSchema = z.object({
  email: z.email({ message: "Informe um email válido." }),
  senha: z.string().min(1, { message: "Informe a senha." }),
});

export interface LoginState {
  error?: string;
  /**
   * Sucesso. O redirect não acontece aqui: fosse no servidor, a navegação
   * chegaria junto com a resposta e cortaria a animação de entrada no primeiro
   * frame. Quem navega é o formulário, quando a animação termina.
   */
  ok?: true;
}

export async function login(
  _prevState: LoginState | undefined,
  formData: FormData
): Promise<LoginState> {
  const validated = LoginSchema.safeParse({
    email: formData.get("email"),
    senha: formData.get("senha"),
  });

  if (!validated.success) {
    return { error: validated.error.issues[0]?.message ?? "Dados inválidos." };
  }

  let sessao: api.RespostaLogin;
  try {
    // Quem valida credencial é a API: ela tem o hash, o rate limit e a
    // mensagem genérica que não deixa enumerar contas.
    sessao = await api.login(validated.data.email, validated.data.senha);
  } catch (erro) {
    return { error: mensagemDe(erro) };
  }

  await createSession(sessao.accessToken, sessao.expiraEm);
  // A senha acabou de ser digitada: aproveita e já libera o cofre por um
  // tempo, sem pedir a mesma senha de novo na sequência.
  await createVaultToken(sessao.vaultToken, sessao.vaultExpiraEm);

  return { ok: true };
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
