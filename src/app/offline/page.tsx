import { WifiOffIcon } from "lucide-react";

/**
 * Servida pelo service worker quando uma navegação falha sem rede. Precisa ser
 * estática e não depender de dados — é justamente o caso em que a API está
 * inalcançável.
 */
export const metadata = {
  title: "Sem conexão · Lusa Task Flow",
};

export default function OfflinePage() {
  return (
    <div className="flex min-h-svh flex-1 flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <WifiOffIcon className="size-10 text-muted-foreground" />
      <div className="space-y-1">
        <h1 className="font-heading text-xl font-bold tracking-tight">
          Sem conexão
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Não deu para carregar esta tela porque o aparelho está sem internet.
          Assim que a conexão voltar, é só recarregar.
        </p>
      </div>
    </div>
  );
}
