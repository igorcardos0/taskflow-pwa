"use client";

import { useState, useTransition } from "react";
import { CopyIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmarSenhaDialog } from "@/components/cofre/confirmar-senha-dialog";
import { revelarSegredoAction, type ResultadoRevelar } from "@/lib/actions/vault";

type Finalidade = "visualizar" | "copiar";

/** Some sozinho depois de um tempo — ninguém deixa um segredo na tela. */
const TEMPO_VISIVEL_MS = 15_000;
/** Sobrescreve o clipboard depois de um tempo, se ninguém colou antes disso. */
const TEMPO_LIMPAR_CLIPBOARD_MS = 20_000;

export function RevelarSegredo({ itemId }: { itemId: string }) {
  const [segredo, setSegredo] = useState<string | null>(null);
  const [finalidadePendente, setFinalidadePendente] = useState<Finalidade | null>(null);
  const [confirmarAberto, setConfirmarAberto] = useState(false);
  const [carregando, startTransition] = useTransition();

  function tratarResultado(finalidade: Finalidade, resultado: ResultadoRevelar) {
    if (resultado.ok) {
      aplicar(finalidade, resultado.segredo);
      return;
    }
    if (resultado.requerConfirmacao) {
      setFinalidadePendente(finalidade);
      setConfirmarAberto(true);
      return;
    }
    toast.error(resultado.mensagem);
  }

  function executar(finalidade: Finalidade) {
    startTransition(async () => {
      tratarResultado(finalidade, await revelarSegredoAction(itemId, finalidade));
    });
  }

  function aplicar(finalidade: Finalidade, valor: string) {
    if (finalidade === "copiar") {
      navigator.clipboard
        .writeText(valor)
        .then(() => {
          toast.success("Copiado. Cole em algum lugar seguro.");
          setTimeout(() => {
            navigator.clipboard.writeText("").catch(() => {});
          }, TEMPO_LIMPAR_CLIPBOARD_MS);
        })
        .catch(() => toast.error("Não foi possível copiar."));
      return;
    }
    setSegredo(valor);
    setTimeout(() => setSegredo(null), TEMPO_VISIVEL_MS);
  }

  return (
    <>
      <div className="flex items-center gap-1.5">
        <span className="min-w-0 flex-1 truncate rounded-md bg-muted px-2.5 py-1.5 font-mono text-xs">
          {segredo ?? "••••••••••••"}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={carregando}
          onClick={() => (segredo ? setSegredo(null) : executar("visualizar"))}
        >
          {segredo ? <EyeOffIcon /> : <EyeIcon />}
          <span className="sr-only">{segredo ? "Ocultar" : "Mostrar"}</span>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={carregando}
          onClick={() => executar("copiar")}
        >
          <CopyIcon />
          <span className="sr-only">Copiar</span>
        </Button>
      </div>

      <ConfirmarSenhaDialog
        open={confirmarAberto}
        onOpenChange={setConfirmarAberto}
        onConfirmado={() => {
          setConfirmarAberto(false);
          if (finalidadePendente) executar(finalidadePendente);
        }}
      />
    </>
  );
}
