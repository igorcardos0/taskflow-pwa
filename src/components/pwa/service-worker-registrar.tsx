"use client";

import { useEffect } from "react";

/**
 * Registra o service worker assim que o app carrega.
 *
 * Fica no layout do grupo `(app)` de propósito: se o registro só acontecesse na
 * tela de notificações, o app não seria instalável até alguém visitar aquela
 * página.
 */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker
      .register(new URL("../../lib/service-worker.js", import.meta.url), {
        scope: "/",
        updateViaCache: "none",
      })
      .catch((erro) => {
        console.error("Falha ao registrar o service worker:", erro);
      });
  }, []);

  return null;
}
