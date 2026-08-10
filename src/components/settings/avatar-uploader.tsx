"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { UserAvatar } from "@/components/user-avatar";
import {
  removeAvatarAction,
  uploadAvatarAction,
  type UserFormState,
} from "@/lib/actions/users";

const initialState: UserFormState = {};

export function AvatarUploader({
  nome,
  avatarUrl,
}: {
  nome: string;
  avatarUrl: string | null;
}) {
  const [state, formAction, pending] = useActionState(
    uploadAvatarAction,
    initialState
  );
  const [removendo, startRemocao] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.success) toast.success("Foto atualizada.");
    if (state.error) toast.error(state.error);
  }, [state]);

  function remover() {
    setConfirmOpen(false);
    startRemocao(async () => {
      const resultado = await removeAvatarAction();
      if (!resultado.ok) toast.error(resultado.mensagem);
      else toast.success("Foto removida.");
    });
  }

  return (
    <div className="flex items-center gap-4">
      <UserAvatar nome={nome} avatarUrl={avatarUrl} className="size-16" />
      <div className="flex flex-col gap-2">
        <form ref={formRef} action={formAction} className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            name="arquivo"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={() => formRef.current?.requestSubmit()}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => inputRef.current?.click()}
          >
            {pending ? "Enviando..." : "Trocar foto"}
          </Button>
          {avatarUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={removendo}
              onClick={() => setConfirmOpen(true)}
            >
              Remover
            </Button>
          )}
        </form>
        <p className="text-xs text-muted-foreground">
          JPEG, PNG ou WebP, até 2MB.
        </p>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Remover foto de perfil?"
        description="Volta a mostrar suas iniciais no lugar da foto."
        confirmLabel="Remover"
        destructive
        pending={removendo}
        onConfirm={remover}
      />
    </div>
  );
}
