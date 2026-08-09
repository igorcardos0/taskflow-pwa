import "server-only";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { SessionPayload } from "@/lib/types";
import { MODO_DEMO } from "@/lib/demo";

/**
 * No modo demonstração quem assina o token é o próprio Next (não há API), e os
 * dados são descartáveis — então um segredo fixo evita exigir configuração de
 * quem só quer abrir o app. Fora do demo continua sem fallback.
 */
const SEGREDO_DEMO = "taskflow-demo-sem-backend-nao-usar-em-producao";

/**
 * O token é emitido pela API (é ela que tem os usuários e o bcrypt); aqui só
 * guardamos no cookie httpOnly e verificamos a assinatura para o `proxy.ts`
 * decidir redirects sem precisar de uma ida à rede.
 *
 * Por isso o segredo tem que ser exatamente o mesmo dos dois lados.
 */
const secretKey = process.env.SESSION_SECRET ?? (MODO_DEMO ? SEGREDO_DEMO : undefined);
if (!secretKey) {
  // Sem fallback: um segredo padrão em produção deixaria qualquer um assinar
  // uma sessão válida.
  throw new Error(
    "SESSION_SECRET não configurado. Copie .env.example para .env e use o mesmo valor de api/.env.",
  );
}
const encodedKey = new TextEncoder().encode(secretKey);
const COOKIE_NAME = "taskflow_session";

/** Claims que a API emite (ver `api/src/common/guards/jwt-auth.guard.ts`). */
interface PayloadToken {
  sub: string;
  cargo: SessionPayload["cargo"];
  isAdmin: boolean;
  nome: string;
  email: string;
  tv: number;
}

export async function decrypt(
  session: string | undefined,
): Promise<SessionPayload | null> {
  if (!session) return null;
  try {
    const { payload } = await jwtVerify<PayloadToken>(session, encodedKey, {
      algorithms: ["HS256"],
    });
    return {
      userId: payload.sub,
      cargo: payload.cargo,
      isAdmin: payload.isAdmin,
      nome: payload.nome,
      email: payload.email,
    };
  } catch {
    return null;
  }
}

/**
 * Grava o token que a API devolveu. A expiração vem de lá também: assim o
 * cookie e o JWT morrem no mesmo instante.
 */
export async function createSession(token: string, expiraEm: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: new Date(expiraEm),
    sameSite: "lax",
    path: "/",
  });
}

export async function deleteSession() {
  const cookieStore = await cookies();
  try {
    cookieStore.delete(COOKIE_NAME);
  } catch {
    // `cookies().delete()` só funciona em Server Action ou Route Handler. O
    // `apiFetch` também chama isto ao ver um 401 durante a renderização de um
    // Server Component (ex.: o layout buscando o usuário atual) — nesse caso
    // o cookie velho fica pra próxima escrita, e o `redirect("/login")` que
    // vem em seguida já resolve o problema imediato.
  }
}

/** Fonte do Bearer usado pelo cliente HTTP da API. */
export async function getSessionCookieValue() {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value;
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;

// ── Step-up do cofre ─────────────────────────────────────────────────────
// Segundo cookie, mais curto, emitido por `POST /auth/confirmar-senha`
// (ou o equivalente do modo demo). Provar a sessão principal não basta pra
// revelar um segredo — precisa confirmar a senha de novo, e essa confirmação
// vale por pouco tempo.

const VAULT_COOKIE_NAME = "taskflow_vault_token";

interface PayloadVaultToken {
  sub: string;
  finalidade: "cofre";
}

export async function createVaultToken(token: string, expiraEm: string) {
  const cookieStore = await cookies();
  cookieStore.set(VAULT_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    expires: new Date(expiraEm),
    sameSite: "lax",
    path: "/",
  });
}

export async function getVaultTokenCookieValue() {
  const cookieStore = await cookies();
  return cookieStore.get(VAULT_COOKIE_NAME)?.value;
}

export async function deleteVaultToken() {
  const cookieStore = await cookies();
  try {
    cookieStore.delete(VAULT_COOKIE_NAME);
  } catch {
    // Mesmo caso do `deleteSession`: só é legal em Server Action ou Route
    // Handler. Aqui todo chamador já está num desses contextos, mas o
    // try/catch fica por segurança.
  }
}

/** Só o modo demonstração verifica isto aqui — a API real confere no `VaultStepUpGuard`. */
export async function decryptVaultToken(
  token: string | undefined,
): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify<PayloadVaultToken>(token, encodedKey, {
      algorithms: ["HS256"],
    });
    return payload.finalidade === "cofre" ? payload.sub : null;
  } catch {
    return null;
  }
}

/** Emite o token de step-up do cofre. Só o modo demonstração usa isso. */
export async function assinarTokenVaultDemo(usuarioId: string) {
  const expiraEm = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const vaultToken = await new SignJWT({
    sub: usuarioId,
    finalidade: "cofre",
  } satisfies PayloadVaultToken)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiraEm)
    .sign(encodedKey);
  return { vaultToken, expiraEm: expiraEm.toISOString() };
}

/**
 * Emite um token no mesmo formato da API. Só o modo demonstração usa isso —
 * com a API no ar, assinar do lado do Next seria duplicar a fonte de verdade.
 */
export async function assinarTokenDemo(payload: PayloadToken) {
  const expiraEm = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const accessToken = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiraEm)
    .sign(encodedKey);
  return { accessToken, expiraEm: expiraEm.toISOString() };
}
