"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UserAvatar } from "@/components/user-avatar";
import {
  compartilharAcessoAction,
  listCompartilhamentosAction,
  revogarCompartilhamentoAction,
  type CompartilharFormState,
} from "@/lib/actions/acessos";
import type { CompartilhamentoAcesso, User } from "@/lib/types";

const initialState: CompartilharFormState = {};

function formatarData(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString("pt-BR");
}

export function CompartilharDialog({
  itemId,
  donoId,
  users,
  trigger,
}: {
  itemId: string;
  donoId: string;
  users: User[];
  trigger: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  const [compartilhamentos, setCompartilhamentos] = useState<
    CompartilhamentoAcesso[] | null
  >(null);
  const [carregando, startTransition] = useTransition();

  const disponiveis = users.filter((u) => u.id !== donoId && u.ativo);
  const [state, formAction, pending] = useActionState(
    compartilharAcessoAction.bind(null, itemId),
    initialState
  );

  function carregar() {
    startTransition(async () => {
      setCompartilhamentos(await listCompartilhamentosAction(itemId));
    });
  }

  useEffect(() => {
    if (open) carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending && state.success) {
      toast.success("Compartilhado.");
      carregar();
    }
    wasPending.current = pending;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  async function revogar(compartilhamentoId: string) {
    const resultado = await revogarCompartilhamentoAction(itemId, compartilhamentoId);
    if (!resultado.ok) {
      toast.error(resultado.mensagem);
      return;
    }
    carregar();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Compartilhar item</DialogTitle>
          <DialogDescription>
            Quem está na lista enxerga e revela o segredo. Prazo opcional —
            sem ele, o acesso é contínuo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {carregando && compartilhamentos === null && (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          )}
          {compartilhamentos !== null && compartilhamentos.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Ninguém além de você tem acesso ainda.
            </p>
          )}
          {compartilhamentos?.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
            >
              <div className="flex min-w-0 items-center gap-2">
                <UserAvatar nome={c.usuarioNome} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{c.usuarioNome}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {c.expiraEm
                      ? `${c.expirado ? "Expirou em" : "Até"} ${formatarData(c.expiraEm)}`
                      : "Contínuo"}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => revogar(c.id)}
              >
                Revogar
              </Button>
            </div>
          ))}
        </div>

        <form action={formAction} className="space-y-3 border-t pt-4">
          <div className="space-y-2">
            <Label htmlFor="usuarioId">Compartilhar com</Label>
            <Select
              name="usuarioId"
              items={Object.fromEntries(disponiveis.map((u) => [u.id, u.nome]))}
            >
              <SelectTrigger id="usuarioId" className="w-full">
                <SelectValue placeholder="Selecione um usuário" />
              </SelectTrigger>
              <SelectContent>
                {disponiveis.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {state.fieldErrors?.usuarioId && (
              <p className="text-xs text-destructive">{state.fieldErrors.usuarioId[0]}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="expiraEm">Até (opcional)</Label>
            <Input id="expiraEm" name="expiraEm" type="date" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Compartilhando..." : "Compartilhar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
