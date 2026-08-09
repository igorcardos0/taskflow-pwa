import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { decrypt, SESSION_COOKIE_NAME } from "@/lib/session";

const PUBLIC_ROUTES = ["/login"];
// Sem sessão exigida, mas também sem o redirect de "já logado" do /login: é
// ele quem apaga o cookie (algo que só um Route Handler pode fazer, não o
// proxy nem a renderização de uma page) antes de mandar para /login — jogar
// quem tem sessão de volta para /dashboard cortaria essa limpeza no meio.
const SEMPRE_LIVRES = ["/logout"];
const ADMIN_ONLY_ROUTES = ["/team", "/categorias", "/cofre/auditoria"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (SEMPRE_LIVRES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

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
    !session.isAdmin &&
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
