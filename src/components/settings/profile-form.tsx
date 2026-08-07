"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateProfileAction, type UserFormState } from "@/lib/actions/users";

const initialState: UserFormState = {};

export function ProfileForm({ nome, email }: { nome: string; email: string }) {
  const [state, formAction, pending] = useActionState(
    updateProfileAction,
    initialState
  );

  useEffect(() => {
    if (state.success) toast.success("Perfil atualizado.");
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="nome">Nome</Label>
        <Input id="nome" name="nome" defaultValue={nome} required />
        {state.fieldErrors?.nome && (
          <p className="text-xs text-destructive">{state.fieldErrors.nome[0]}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={email} disabled />
        <p className="text-xs text-muted-foreground">
          O email não pode ser alterado por aqui. Peça a um admin.
        </p>
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Salvando..." : "Salvar"}
      </Button>
    </form>
  );
}
