"use client";

import { useOffline } from "next/offline";
import { WifiOffIcon } from "lucide-react";

/**
 * Faixa de aviso quando a conexão cai.
 *
 * O `useOffline` é do Next 16 (precisa de `experimental.useOffline` no
 * next.config.ts): além de detectar a queda, ele reenvia navegações e server
 * actions que falharam assim que a rede volta. Retorna `false` no SSR, então a
 * faixa só aparece depois da hidratação.
 */
export function AvisoOffline() {
  const offline = useOffline();

  if (!offline) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-xs font-medium text-amber-700 dark:text-amber-400"
    >
      <WifiOffIcon className="size-3.5" />
      Sem conexão — as ações vão ser reenviadas quando a rede voltar.
    </div>
  );
}
