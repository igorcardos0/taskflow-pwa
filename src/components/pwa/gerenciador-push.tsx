"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { BellIcon, BellOffIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  desinscreverPushAction,
  enviarPushTesteAction,
  inscreverPushAction,
} from "@/lib/actions/push";

/** A chave VAPID vem em base64url e o navegador exige Uint8Array. */
function base64ParaUint8Array(base64: string) {
  const preenchimento = "=".repeat((4 - (base64.length % 4)) % 4);
  const normalizado = (base64 + preenchimento)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const bruto = window.atob(normalizado);
  return Uint8Array.from([...bruto].map((c) => c.charCodeAt(0)));
}

type Estado =
  | "carregando"
  | "sem-suporte"
  | "bloqueado"
  | "inscrito"
  | "nao-inscrito";

export function GerenciadorPush({ chavePublica }: { chavePublica?: string }) {
  const [estado, setEstado] = useState<Estado>("carregando");
  const [inscricao, setInscricao] = useState<PushSubscription | null>(null);
  const [pendente, startTransition] = useTransition();

  useEffect(() => {
    let ativo = true;

    async function detectar() {
      if (
        !("serviceWorker" in navigator) ||
        !("PushManager" in window) ||
        !chavePublica
      ) {
        if (ativo) setEstado("sem-suporte");
        return;
      }

      if (Notification.permission === "denied") {
        if (ativo) setEstado("bloqueado");
        return;
      }

      try {
        const registro = await navigator.serviceWorker.ready;
        const atual = await registro.pushManager.getSubscription();
        if (!ativo) return;
        setInscricao(atual);
        setEstado(atual ? "inscrito" : "nao-inscrito");
      } catch {
        if (ativo) setEstado("sem-suporte");
      }
    }

    void detectar();
    return () => {
      ativo = false;
    };
  }, [chavePublica]);

  function inscrever() {
    startTransition(async () => {
      try {
        const registro = await navigator.serviceWorker.ready;
        const nova = await registro.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64ParaUint8Array(chavePublica!),
        });

        const dados = nova.toJSON() as {
          endpoint: string;
          keys: { p256dh: string; auth: string };
        };

        const resultado = await inscreverPushAction({
          endpoint: dados.endpoint,
          keys: dados.keys,
          userAgent: navigator.userAgent.slice(0, 255),
        });

        if (!resultado.ok) {
          await nova.unsubscribe();
          toast.error(resultado.mensagem);
          return;
        }

        setInscricao(nova);
        setEstado("inscrito");
        toast.success("Notificações ativadas neste dispositivo.");
      } catch {
        // Também cai aqui quando o usuário nega a permissão no diálogo.
        setEstado(
          Notification.permission === "denied" ? "bloqueado" : "nao-inscrito",
        );
        toast.error("Não foi possível ativar as notificações.");
      }
    });
  }

  function desinscrever() {
    if (!inscricao) return;
    startTransition(async () => {
      const endpoint = inscricao.endpoint;
      await inscricao.unsubscribe();
      await desinscreverPushAction(endpoint);
      setInscricao(null);
      setEstado("nao-inscrito");
      toast.success("Notificações desativadas neste dispositivo.");
    });
  }

  function testar() {
    startTransition(async () => {
      const resultado = await enviarPushTesteAction();
      if (!resultado.ok) toast.error(resultado.mensagem);
    });
  }

  if (estado === "carregando") return null;

  if (estado === "sem-suporte") {
    return (
      <p className="text-sm text-muted-foreground">
        Este navegador não suporta notificações. No iPhone, instale o app na tela
        de início primeiro.
      </p>
    );
  }

  if (estado === "bloqueado") {
    return (
      <p className="text-sm text-muted-foreground">
        As notificações estão bloqueadas para este site. Libere nas permissões do
        navegador e recarregue a página.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {estado === "inscrito"
          ? "Você recebe um aviso quando uma task é atribuída a você."
          : "Receba um aviso quando uma task for atribuída a você."}
      </p>
      <div className="flex flex-wrap gap-2">
        {estado === "inscrito" ? (
          <>
            <Button
              variant="outline"
              size="lg"
              onClick={desinscrever}
              disabled={pendente}
            >
              <BellOffIcon />
              Desativar
            </Button>
            <Button
              variant="ghost"
              size="lg"
              onClick={testar}
              disabled={pendente}
            >
              Enviar teste
            </Button>
          </>
        ) : (
          <Button size="lg" onClick={inscrever} disabled={pendente}>
            <BellIcon />
            Ativar notificações
          </Button>
        )}
      </div>
    </div>
  );
}
