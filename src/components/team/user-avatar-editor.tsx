"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CameraIcon, XIcon } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { UserAvatar } from "@/components/user-avatar";
import {
  removeUserAvatarAction,
  uploadUserAvatarAction,
} from "@/lib/actions/users";

/**
 * Avatar clicável na tabela do time — só para admin, que é quem renderiza
 * essa tela. Clique na foto troca; o "x" no canto remove.
 */
export function UserAvatarEditor({
  userId,
  nome,
  avatarUrl,
}: {
  userId: string;
  nome: string;
  avatarUrl: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  function enviar(arquivo: File) {
    const formData = new FormData();
    formData.set("arquivo", arquivo);
    startTransition(async () => {
      const resultado = await uploadUserAvatarAction(userId, formData);
      if (!resultado.ok) {
        toast.error(resultado.mensagem);
        return;
      }
      toast.success("Foto atualizada.");
      router.refresh();
    });
  }

  function remover() {
    setConfirmOpen(false);
    startTransition(async () => {
      const resultado = await removeUserAvatarAction(userId);
      if (!resultado.ok) {
        toast.error(resultado.mensagem);
        return;
      }
      toast.success("Foto removida.");
      router.refresh();
    });
  }

  return (
    <span className="relative inline-flex shrink-0">
      <button
        type="button"
        className="group/avatar-edit relative block rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        disabled={pending}
        onClick={() => inputRef.current?.click()}
        title={`Trocar a foto de ${nome}`}
      >
        <UserAvatar nome={nome} avatarUrl={avatarUrl} />
        <span className="absolute inset-0 hidden items-center justify-center rounded-full bg-black/50 group-hover/avatar-edit:flex">
          <CameraIcon className="size-3.5 text-white" />
        </span>
      </button>

      {avatarUrl && (
        <button
          type="button"
          className="absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full bg-destructive text-destructive-foreground ring-2 ring-background disabled:opacity-50"
          disabled={pending}
          onClick={() => setConfirmOpen(true)}
          title={`Remover a foto de ${nome}`}
        >
          <XIcon className="size-2.5" />
        </button>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(evento) => {
          const arquivo = evento.target.files?.[0];
          evento.target.value = "";
          if (arquivo) enviar(arquivo);
        }}
      />

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={`Remover a foto de ${nome}?`}
        description="Volta a mostrar as iniciais no lugar da foto."
        confirmLabel="Remover"
        destructive
        pending={pending}
        onConfirm={remover}
      />
    </span>
  );
}
