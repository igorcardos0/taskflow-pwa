import { NextResponse } from "next/server";
import { deleteSession } from "@/lib/session";

/**
 * Ponto único de limpeza de sessão fora de uma Server Action.
 *
 * `cookies().delete()` só é permitido em Server Action ou Route Handler — e
 * `apiFetch` também precisa derrubar a sessão ao ver um 401 durante a
 * renderização de um Server Component (layout, page), onde mutar cookie não é
 * permitido. Por isso ele redireciona para cá em vez de apagar o cookie
 * direto: aqui a exclusão é legal, e só então seguimos para o /login.
 */
export async function GET(request: Request) {
  await deleteSession();
  return NextResponse.redirect(new URL("/login", request.url));
}
