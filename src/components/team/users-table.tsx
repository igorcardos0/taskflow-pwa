"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { UserAvatarEditor } from "@/components/team/user-avatar-editor";
import { UserFormDialog } from "@/components/team/user-form-dialog";
import { toggleUserActiveAction } from "@/lib/actions/users";
import { CARGO_LABEL } from "@/lib/types";
import type { User } from "@/lib/types";

export function UsersTable({
  users,
  currentUserId,
}: {
  users: User[];
  currentUserId: string;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleToggle(userId: string, ativo: boolean) {
    startTransition(async () => {
      const resultado = await toggleUserActiveAction(userId, ativo);
      if (!resultado.ok) {
        toast.error(resultado.mensagem);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nome</TableHead>
            <TableHead>Email</TableHead>
            <TableHead>Cargo</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow key={user.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  <UserAvatarEditor
                    userId={user.id}
                    nome={user.nome}
                    avatarUrl={user.avatarUrl}
                  />
                  <span className="font-medium">{user.nome}</span>
                </div>
              </TableCell>
              <TableCell className="text-muted-foreground">{user.email}</TableCell>
              <TableCell>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline">{CARGO_LABEL[user.cargo]}</Badge>
                  {user.isAdmin && <Badge>Admin</Badge>}
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={user.ativo}
                    disabled={isPending || user.id === currentUserId}
                    onCheckedChange={(checked) => handleToggle(user.id, checked)}
                  />
                  <span className="text-sm text-muted-foreground">
                    {user.ativo ? "Ativo" : "Inativo"}
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-right">
                <UserFormDialog
                  user={user}
                  trigger={
                    <Button variant="outline" size="sm">
                      Editar
                    </Button>
                  }
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
