"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  confirmarSenhaVaultAction,
  type ConfirmarSenhaVaultState,
} from "@/lib/actions/vault";

const initialState: ConfirmarSenhaVaultState = {};

/**
 * Step-up antes de revelar um segredo do cofre. Genérico de propósito — não
 * sabe qual item ou qual finalidade motivou o pedido; `RevelarSegredo` só
 * reexecuta a ação original quando `onConfirmado` dispara.
 */
export function ConfirmarSenhaDialog({
  open,
  onOpenChange,
  onConfirmado,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirmado: () => void;
}) {
  const [state, formAction, pending] = useActionState(
    confirmarSenhaVaultAction,
    initialState
  );

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending && state.success) {
      onConfirmado();
    }
    wasPending.current = pending;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Confirme sua senha</DialogTitle>
          <DialogDescription>
            Por segurança, revelar um segredo do cofre pede a senha de novo —
            vale por alguns minutos.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="senha-vault">Senha</Label>
            <Input
              id="senha-vault"
              name="senha"
              type="password"
              autoComplete="current-password"
              required
              autoFocus
            />
            {state.fieldErrors?.senha && (
              <p className="text-xs text-destructive">{state.fieldErrors.senha[0]}</p>
            )}
            {state.error && (
              <p className="text-xs text-destructive">{state.error}</p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Confirmando..." : "Confirmar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
