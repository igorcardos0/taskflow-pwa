"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ArchiveIcon, ExternalLinkIcon, PencilIcon, UsersIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { UserAvatar } from "@/components/user-avatar";
import { RevelarSegredo } from "@/components/cofre/revelar-segredo";
import { ItemFormDialog } from "@/components/cofre/item-form-dialog";
import { CompartilharDialog } from "@/components/cofre/compartilhar-dialog";
import { arquivarAcessoAction } from "@/lib/actions/acessos";
import type { ItemAcesso, User } from "@/lib/types";

function formatarData(iso: string) {
  return new Date(iso).toLocaleDateString("pt-BR");
}

export function ItemAcessoCard({
  item,
  users,
}: {
  item: ItemAcesso;
  users: User[];
}) {
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);

  function arquivar() {
    setConfirmOpen(false);
    startTransition(async () => {
      const resultado = await arquivarAcessoAction(item.id);
      if (!resultado.ok) toast.error(resultado.mensagem);
    });
  }

  return (
    <Card className={item.expirado ? "ring-orange-500/40 dark:ring-orange-500/30" : undefined}>
      <CardContent className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 truncate font-medium leading-snug">{item.titulo}</p>
          {item.expirado && (
            <span className="shrink-0 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700 dark:bg-orange-500/15 dark:text-orange-400">
              Trocar senha
            </span>
          )}
        </div>

        {item.login && (
          <p className="text-sm">
            <span className="text-muted-foreground">Login: </span>
            {item.login}
          </p>
        )}

        {item.url && (
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 text-sm text-primary hover:underline"
          >
            <ExternalLinkIcon className="size-3.5" />
            <span className="truncate">{item.url}</span>
          </a>
        )}

        <RevelarSegredo itemId={item.id} />

        {item.notas && (
          <p className="text-xs whitespace-pre-wrap text-muted-foreground">{item.notas}</p>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
            <UserAvatar nome={item.donoNome} className="size-5" />
            <span className="truncate">{item.donoNome}</span>
            {item.expiraEm && (
              <span className="shrink-0">· trocar em {formatarData(item.expiraEm)}</span>
            )}
          </div>

          {item.podeGerenciar && (
            <div className="flex shrink-0 items-center gap-1">
              <CompartilharDialog
                itemId={item.id}
                donoId={item.donoId}
                users={users}
                trigger={
                  <Button type="button" variant="ghost" size="icon-sm">
                    <UsersIcon />
                    <span className="sr-only">Compartilhar</span>
                  </Button>
                }
              />
              <ItemFormDialog
                item={item}
                trigger={
                  <Button type="button" variant="ghost" size="icon-sm">
                    <PencilIcon />
                    <span className="sr-only">Editar</span>
                  </Button>
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={pending}
                onClick={() => setConfirmOpen(true)}
              >
                <ArchiveIcon />
                <span className="sr-only">Arquivar</span>
              </Button>
            </div>
          )}
        </div>
      </CardContent>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Arquivar "${item.titulo}"?`}
        description="Ele some da lista, mas continua no histórico de auditoria."
        confirmLabel="Arquivar"
        destructive
        pending={pending}
        onConfirm={arquivar}
      />
    </Card>
  );
}
