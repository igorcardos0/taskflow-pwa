"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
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
import { Textarea } from "@/components/ui/textarea";
import {
  createCategoriaAction,
  updateCategoriaAction,
  type CategoriaFormState,
} from "@/lib/actions/categorias";
import type { Categoria } from "@/lib/types";

const initialState: CategoriaFormState = {};

export function CategoriaFormDialog({
  categoria,
  trigger,
}: {
  categoria?: Categoria;
  trigger: React.ReactElement;
}) {
  const isEdit = Boolean(categoria);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const action = isEdit
    ? updateCategoriaAction.bind(null, categoria!.id)
    : createCategoriaAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending && state.success) {
      setOpen(false);
      toast.success(isEdit ? "Categoria atualizada." : "Categoria criada.");
      router.refresh();
    }
    wasPending.current = pending;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Editar categoria" : "Nova categoria"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "As tasks já criadas continuam nessa categoria."
              : "Categorias agrupam as tasks por tipo de trabalho."}
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nome">Nome</Label>
            <Input
              id="nome"
              name="nome"
              defaultValue={categoria?.nome}
              placeholder="Ex.: Sistema de pagamentos"
              required
            />
            {state.fieldErrors?.nome && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.nome[0]}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="descricao">Descrição</Label>
            <Textarea
              id="descricao"
              name="descricao"
              rows={3}
              defaultValue={categoria?.descricao ?? ""}
              placeholder="O que entra nessa categoria."
            />
            {state.fieldErrors?.descricao && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.descricao[0]}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="submit" size="lg" disabled={pending}>
              {pending
                ? "Salvando..."
                : isEdit
                  ? "Salvar alterações"
                  : "Criar categoria"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
