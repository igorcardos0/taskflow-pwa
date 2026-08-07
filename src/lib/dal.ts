import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { decrypt, getSessionCookieValue } from "@/lib/session";
import * as api from "@/lib/api";

/** Leitura barata do cookie, sem ida à API. Serve para decisões de rota. */
export const verifySession = cache(async () => {
  const session = await decrypt(await getSessionCookieValue());
  if (!session?.userId) {
    redirect("/login");
  }
  return session;
});

/**
 * Fonte autoritativa do usuário logado: vem da API, não do token. É o que faz
 * desativar ou rebaixar alguém valer na hora — o `React.cache` garante uma
 * única chamada por request, mesmo com várias pages/layouts pedindo.
 */
export const getCurrentUser = cache(async () => {
  await verifySession();
  return api.me();
});
