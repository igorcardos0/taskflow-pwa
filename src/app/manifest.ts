import type { MetadataRoute } from "next";

/**
 * Web App Manifest. Precisa ficar na raiz de `app/` e é servido em
 * `/manifest.webmanifest` — que está explicitamente liberado no matcher do
 * `proxy.ts`, senão o navegador (que busca sem cookie) receberia o HTML do
 * login e nunca ofereceria a instalação.
 *
 * As cores são hex: `oklch()` do globals.css não é aceito de forma confiável.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/dashboard",
    name: "Lusa Task Flow",
    short_name: "Task Flow",
    description: "Gestão de tarefas para os sites de arrecadação da LUSA",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    lang: "pt-BR",
    dir: "ltr",
    background_color: "#070d14",
    theme_color: "#070d14",
    categories: ["productivity", "business"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      { name: "Minhas tasks", url: "/tasks" },
      { name: "Dashboard", url: "/dashboard" },
    ],
  };
}
