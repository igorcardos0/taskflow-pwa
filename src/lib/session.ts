import "server-only";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { SessionPayload } from "@/lib/types";

/**
 * O token é emitido pela API (é ela que tem os usuários e o bcrypt); aqui só
 * guardamos no cookie httpOnly e verificamos a assinatura para o `proxy.ts`
 * decidir redirects sem precisar de uma ida à rede.
 *
 * Por isso o segredo tem que ser exatamente o mesmo dos dois lados.
 */
const secretKey = process.env.SESSION_SECRET;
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
  role: SessionPayload["role"];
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
      role: payload.role,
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
  cookieStore.delete(COOKIE_NAME);
}

/** Fonte do Bearer usado pelo cliente HTTP da API. */
export async function getSessionCookieValue() {
  const cookieStore = await cookies();
  return cookieStore.get(COOKIE_NAME)?.value;
}

export const SESSION_COOKIE_NAME = COOKIE_NAME;
