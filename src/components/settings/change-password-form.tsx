"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { changePasswordAction, type UserFormState } from "@/lib/actions/users";

const initialState: UserFormState = {};

export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(
    changePasswordAction,
    initialState
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      toast.success("Senha alterada com sucesso.");
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="senhaAtual">Senha atual</Label>
        <Input id="senhaAtual" name="senhaAtual" type="password" required />
        {state.fieldErrors?.senhaAtual && (
          <p className="text-xs text-destructive">{state.fieldErrors.senhaAtual[0]}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="novaSenha">Nova senha</Label>
        <Input id="novaSenha" name="novaSenha" type="password" required />
        {state.fieldErrors?.novaSenha && (
          <p className="text-xs text-destructive">{state.fieldErrors.novaSenha[0]}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirmarSenha">Confirmar nova senha</Label>
        <Input id="confirmarSenha" name="confirmarSenha" type="password" required />
        {state.fieldErrors?.confirmarSenha && (
          <p className="text-xs text-destructive">
            {state.fieldErrors.confirmarSenha[0]}
          </p>
        )}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Alterando..." : "Alterar senha"}
      </Button>
    </form>
  );
}
