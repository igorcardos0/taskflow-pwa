/// <reference lib="webworker" />
/**
 * Service worker do Lusa Task Flow.
 *
 * Fica em `src/lib/` (e não em `public/`) porque é assim que a documentação
 * desta versão do Next registra o SW — via
 * `new URL("../lib/service-worker.js", import.meta.url)`, deixando o bundler
 * resolver o caminho.
 *
 * Faz duas coisas: recebe as push notifications e mantém um cache mínimo do
 * app shell, para o app instalado abrir mesmo sem rede.
 */

const CACHE = "taskflow-v1";
const SHELL = ["/offline", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((chaves) =>
        Promise.all(
          chaves.filter((chave) => chave !== CACHE).map((chave) => caches.delete(chave)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

/**
 * Só navegações são interceptadas, e sempre com a rede primeiro: as telas
 * dependem de dados por usuário, então servir HTML de cache mostraria a task de
 * outra pessoa. Offline cai numa página que explica a situação.
 */
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") return;

  event.respondWith(
    fetch(event.request).catch(() =>
      caches.match("/offline").then((resposta) => resposta ?? Response.error()),
    ),
  );
});

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let dados;
  try {
    dados = event.data.json();
  } catch {
    dados = { titulo: "Lusa Task Flow", corpo: event.data.text() };
  }

  event.waitUntil(
    self.registration.showNotification(dados.titulo ?? "Lusa Task Flow", {
      body: dados.corpo,
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      vibrate: [100, 50, 100],
      data: { url: dados.url ?? "/dashboard" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const destino = event.notification.data?.url ?? "/dashboard";

  // Reaproveita uma aba já aberta em vez de abrir outra a cada notificação.
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((janelas) => {
        for (const janela of janelas) {
          if (janela.url.includes(destino) && "focus" in janela) {
            return janela.focus();
          }
        }
        const primeira = janelas[0];
        if (primeira) {
          return primeira.focus().then(() => primeira.navigate(destino));
        }
        return self.clients.openWindow(destino);
      }),
  );
});
