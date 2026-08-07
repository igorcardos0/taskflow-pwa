import "server-only";
import { redirect } from "next/navigation";
import { deleteSession, getSessionCookieValue } from "@/lib/session";
import { ApiError } from "@/lib/api/errors";

/**
 * Cliente HTTP da API NestJS.
 *
 * Roda **sempre no servidor do Next** (o `server-only` acima garante isso): o
 * navegador nunca fala com a API direto, e o token nunca sai do cookie httpOnly.
 * É o padrão BFF descrito no README.
 */
const BASE = process.env.API_URL ?? "http://localhost:3333/api";

interface OpcoesRequisicao {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  body?: unknown;
  /** `false` só para o login, que acontece antes de existir sessão. */
  auth?: boolean;
  query?: Record<string, string | undefined>;
}

export async function apiFetch<T>(
  caminho: string,
  opcoes: OpcoesRequisicao = {},
): Promise<T> {
  const { method = "GET", body, auth = true, query } = opcoes;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (auth) {
    const token = await getSessionCookieValue();
    if (!token) redirect("/login");
    headers.Authorization = `Bearer ${token}`;
  }

  const url = new URL(`${BASE}${caminho}`);
  for (const [chave, valor] of Object.entries(query ?? {})) {
    if (valor !== undefined && valor !== "") url.searchParams.set(chave, valor);
  }

  const resposta = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    // Toda leitura carrega um Bearer por usuário: cache compartilhado não faz
    // sentido aqui. O cache de render do Next continua valendo (revalidatePath).
    cache: "no-store",
  });

  // Token expirado ou revogado (senha trocada, papel alterado, conta desativada).
  if (resposta.status === 401) {
    await deleteSession();
    redirect("/login");
  }

  if (!resposta.ok) throw await ApiError.deResposta(resposta);

  if (resposta.status === 204) return undefined as T;
  return (await resposta.json()) as T;
}
