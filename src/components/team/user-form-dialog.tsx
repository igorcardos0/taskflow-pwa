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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createUserAction,
  updateUserAction,
  type UserFormState,
} from "@/lib/actions/users";
import { CARGO_LABEL, CARGOS } from "@/lib/types";
import type { User } from "@/lib/types";

const initialState: UserFormState = {};

export function UserFormDialog({
  user,
  trigger,
}: {
  user?: User;
  trigger: React.ReactElement;
}) {
  const isEdit = Boolean(user);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const action = isEdit ? updateUserAction.bind(null, user!.id) : createUserAction;
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending && state.success) {
      setOpen(false);
      toast.success(isEdit ? "Usuário atualizado." : "Usuário criado.");
      router.refresh();
    }
    wasPending.current = pending;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar usuário" : "Novo usuário"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Atualize os dados do usuário."
              : "Crie uma conta de acesso para um novo membro da equipe."}
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nome">Nome</Label>
            <Input id="nome" name="nome" defaultValue={user?.nome} required />
            {state.fieldErrors?.nome && (
              <p className="text-xs text-destructive">{state.fieldErrors.nome[0]}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              defaultValue={user?.email}
              required
            />
            {state.fieldErrors?.email && (
              <p className="text-xs text-destructive">{state.fieldErrors.email[0]}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="senha">{isEdit ? "Nova senha (opcional)" : "Senha"}</Label>
            <Input
              id="senha"
              name="senha"
              type="password"
              required={!isEdit}
              placeholder={isEdit ? "Deixe em branco para manter" : undefined}
            />
            {state.fieldErrors?.senha && (
              <p className="text-xs text-destructive">{state.fieldErrors.senha[0]}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="cargo">Cargo</Label>
            <Select
              name="cargo"
              items={CARGO_LABEL}
              defaultValue={user?.cargo ?? "FULLSTACK"}
            >
              <SelectTrigger id="cargo" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CARGOS.map((cargo) => (
                  <SelectItem key={cargo} value={cargo}>
                    {CARGO_LABEL[cargo]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Checkbox
              id="isAdmin"
              name="isAdmin"
              defaultChecked={user?.isAdmin ?? false}
            />
            <Label htmlFor="isAdmin" className="cursor-pointer font-normal">
              É administrador
            </Label>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Salvando..." : isEdit ? "Salvar alterações" : "Criar usuário"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
