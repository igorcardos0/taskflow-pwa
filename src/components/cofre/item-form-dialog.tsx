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
import { Checkbox } from "@/components/ui/checkbox";
import {
  createAcessoAction,
  updateAcessoAction,
  type ItemAcessoFormState,
} from "@/lib/actions/acessos";
import type { ItemAcesso } from "@/lib/types";

const initialState: ItemAcessoFormState = {};

function paraInputDate(iso: string | null) {
  return iso ? iso.slice(0, 10) : "";
}

export function ItemFormDialog({
  item,
  trigger,
}: {
  item?: ItemAcesso;
  trigger: React.ReactElement;
}) {
  const isEdit = Boolean(item);
  const [open, setOpen] = useState(false);
  const [avisar, setAvisar] = useState(Boolean(item?.expiraEm));
  const router = useRouter();

  const action = isEdit
    ? updateAcessoAction.bind(null, item!.id)
    : createAcessoAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending && state.success) {
      setOpen(false);
      toast.success(isEdit ? "Item atualizado." : "Item criado.");
      router.refresh();
    }
    wasPending.current = pending;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar item" : "Novo item do cofre"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Só você e quem tem acesso compartilhado enxergam este item."
              : "Você vira o dono — decide depois com quem compartilhar."}
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="titulo">Título</Label>
            <Input
              id="titulo"
              name="titulo"
              defaultValue={item?.titulo}
              placeholder="Ex.: SSH — servidor de produção"
              required
            />
            {state.fieldErrors?.titulo && (
              <p className="text-xs text-destructive">{state.fieldErrors.titulo[0]}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="url">Link</Label>
            <Input
              id="url"
              name="url"
              defaultValue={item?.url ?? ""}
              placeholder="Opcional"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="login">Login</Label>
            <Input
              id="login"
              name="login"
              defaultValue={item?.login ?? ""}
              placeholder="Opcional"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="segredo">
              {isEdit ? "Nova senha (opcional)" : "Senha"}
            </Label>
            <Input
              id="segredo"
              name="segredo"
              type="password"
              autoComplete="off"
              required={!isEdit}
              placeholder={isEdit ? "Deixe em branco para manter" : "Senha, chave, token..."}
            />
            {state.fieldErrors?.segredo && (
              <p className="text-xs text-destructive">{state.fieldErrors.segredo[0]}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="notas">Observação</Label>
            <Textarea
              id="notas"
              name="notas"
              rows={3}
              defaultValue={item?.notas ?? ""}
              placeholder="Instruções, contexto, o que mais importa saber."
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Checkbox
                id="avisar"
                checked={avisar}
                onCheckedChange={(checked) => setAvisar(checked === true)}
              />
              <Label htmlFor="avisar" className="cursor-pointer font-normal">
                Avisar quando trocar a senha
              </Label>
            </div>
            {avisar && (
              <Input
                id="expiraEm"
                name="expiraEm"
                type="date"
                defaultValue={paraInputDate(item?.expiraEm ?? null)}
              />
            )}
          </div>

          <DialogFooter>
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? "Salvando..." : isEdit ? "Salvar alterações" : "Criar item"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
