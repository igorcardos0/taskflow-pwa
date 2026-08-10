import "server-only";
import { redirect } from "next/navigation";
import { getSessionCookieValue } from "@/lib/session";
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
  /** Token de step-up do cofre, quando a rota exige `VaultStepUpGuard`. */
  vaultToken?: string;
}

export async function apiFetch<T>(
  caminho: string,
  opcoes: OpcoesRequisicao = {},
): Promise<T> {
  const { method = "GET", body, auth = true, query, vaultToken } = opcoes;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (auth) {
    const token = await getSessionCookieValue();
    if (!token) redirect("/login");
    headers.Authorization = `Bearer ${token}`;
  }

  if (vaultToken) headers["X-Vault-Token"] = vaultToken;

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

  // Token expirado ou revogado (senha trocada, cargo/admin alterado, conta
  // desativada). O cookie não é apagado aqui: `apiFetch` também roda durante a
  // renderização de um Server Component, onde mutar cookie não é permitido —
  // `/logout` faz a limpeza num contexto onde isso é legal.
  //
  // Exceção: `CONFIRMACAO_NECESSARIA` também é um 401, mas é o
  // `VaultStepUpGuard` pedindo a senha de novo pra revelar um segredo do
  // cofre — a sessão principal continua válida, então não desloga ninguém.
  // Quem chama trata esse código (ver `revelarSegredoAction`).
  if (resposta.status === 401) {
    const corpo = (await resposta
      .clone()
      .json()
      .catch(() => null)) as { codigo?: string } | null;
    if (corpo?.codigo !== "CONFIRMACAO_NECESSARIA") {
      redirect("/logout");
    }
  }

  if (!resposta.ok) throw await ApiError.deResposta(resposta);

  if (resposta.status === 204) return undefined as T;

  // Lê como texto antes de desserializar: um handler do Nest que devolve
  // `null` ou `undefined` cai no `isNil(body) → response.send()` do adapter e
  // responde 200 com corpo VAZIO, não com `"null"`. Chamar `.json()` direto
  // estouraria um SyntaxError — e como o layout do app busca `cronometroAtivo()`
  // em toda página, isso derrubaria o app inteiro.
  const corpo = await resposta.text();
  return (corpo ? JSON.parse(corpo) : null) as T;
}

/**
 * Upload multipart — `apiFetch` sempre serializa o corpo como JSON, o que não
 * serve para um `File`. Sem `Content-Type` explícito: o `fetch` calcula o
 * boundary do `multipart/form-data` sozinho a partir do `FormData`.
 */
export async function apiUpload<T>(
  caminho: string,
  formData: FormData,
): Promise<T> {
  const token = await getSessionCookieValue();
  if (!token) redirect("/login");

  const resposta = await fetch(`${BASE}${caminho}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
    cache: "no-store",
  });

  if (resposta.status === 401) redirect("/logout");
  if (!resposta.ok) throw await ApiError.deResposta(resposta);

  const corpo = await resposta.text();
  return (corpo ? JSON.parse(corpo) : null) as T;
}
