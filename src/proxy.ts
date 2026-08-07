import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decrypt, SESSION_COOKIE_NAME } from "@/lib/session";

const PUBLIC_ROUTES = ["/login"];
const ADMIN_ONLY_ROUTES = ["/team", "/categorias"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname.startsWith(route));
  const session = await decrypt(request.cookies.get(SESSION_COOKIE_NAME)?.value);

  if (!isPublicRoute && !session?.userId) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  if (isPublicRoute && session?.userId) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (
    session?.userId &&
    session.role !== "ADMIN" &&
    ADMIN_ONLY_ROUTES.some((route) => pathname.startsWith(route))
  ) {
    const dashboardUrl = new URL("/dashboard", request.url);
    dashboardUrl.searchParams.set("acesso", "negado");
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

export const config = {
  // Arquivos de public/ (logo, ícones) ficam de fora: senão o redirect de sessão
  // quebra a imagem na tela de login, que é justamente pública.
  //
  // O manifest e o service worker também: o navegador busca os dois SEM cookie
  // (`credentials: omit`), então o proxy responderia o HTML do /login no lugar
  // deles — e aí o app nunca é oferecido para instalação.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
