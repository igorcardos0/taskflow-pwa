"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CategoriaBadge } from "@/components/categoria-badge";
import { PriorityBadge } from "@/components/priority-badge";
import { StatusBadge, STATUS_LABEL } from "@/components/status-badge";
import { UserAvatar } from "@/components/user-avatar";
import { TaskEditDialog } from "@/components/tasks/task-edit-dialog";
import { TemposDaTask } from "@/components/tasks/task-cronometro";
import { deleteTaskAction, updateTaskStatusAction } from "@/lib/actions/tasks";
import { STATUSES } from "@/lib/types";
import type { Categoria, Task, User } from "@/lib/types";

function formatDateTime(iso: string | null) {
  if (!iso) return "Sem prazo";
  return new Date(iso).toLocaleString("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
  });
}

export function TaskDetailDialog({
  task,
  users,
  categorias,
  currentUser,
  open,
  onOpenChange,
}: {
  task: Task | null;
  users: User[];
  categorias: Categoria[];
  currentUser: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [isPending, startTransition] = useTransition();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!task) return null;

  const categoria = categorias.find((c) => c.id === task.categoriaId);
  const usersById = new Map(users.map((u) => [u.id, u]));
  const responsavel = usersById.get(task.responsavelId);
  const criadoPor = usersById.get(task.criadoPorId);
  const developers = users;

  // Task no histórico não se altera — o servidor recusa com 409, e aqui os
  // controles somem para o botão não prometer o que não vai acontecer.
  const podeEscrever = !task.arquivada;
  const podeAdministrar = currentUser.isAdmin && podeEscrever;
  const canEditStatus =
    podeEscrever &&
    (currentUser.isAdmin || task.responsavelId === currentUser.id);

  function handleStatusChange(status: string | null) {
    if (!status || !task) return;
    startTransition(async () => {
      const resultado = await updateTaskStatusAction(task.id, status);
      if (resultado.ok) toast.success("Status atualizado.");
      else toast.error(resultado.mensagem);
    });
  }

  function handleDelete() {
    if (!task) return;
    startTransition(async () => {
      const resultado = await deleteTaskAction(task.id);
      if (!resultado.ok) {
        toast.error(resultado.mensagem);
        return;
      }
      setDeleteOpen(false);
      toast.success("Task excluída.");
      onOpenChange(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="pr-8 text-base">{task.titulo}</DialogTitle>
          <DialogDescription>{task.projeto}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <PriorityBadge priority={task.prioridade} />
            <StatusBadge status={task.status} />
            {categoria && <CategoriaBadge nome={categoria.nome} />}
          </div>

          {task.arquivada && (
            <p className="rounded-md border border-border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
              Essa task está no histórico e não pode mais ser alterada.
            </p>
          )}

          {task.descricao && (
            <p className="text-sm leading-relaxed text-foreground/90">
              {task.descricao}
            </p>
          )}

          <Separator />

          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-muted-foreground">Responsável</dt>
              <dd className="mt-1 flex items-center gap-2 font-medium">
                {responsavel && (
                  <>
                    <UserAvatar
                      nome={responsavel.nome}
                      avatarUrl={responsavel.avatarUrl}
                    />
                    {responsavel.nome}
                  </>
                )}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Prazo</dt>
              <dd className="mt-1 font-medium">{formatDateTime(task.prazo)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Criado por</dt>
              <dd className="mt-1 font-medium">{criadoPor?.nome ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Criado em</dt>
              <dd className="mt-1 font-medium">{formatDateTime(task.criadoEm)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">Última atualização</dt>
              <dd className="mt-1 font-medium">
                {formatDateTime(task.atualizadoEm)}
              </dd>
            </div>
          </dl>

          <TemposDaTask task={task} users={users} currentUser={currentUser} />

          {canEditStatus && (
            <>
              <Separator />
              <div className="space-y-1.5">
                <Label htmlFor="status-select">Status</Label>
                <Select
                  items={STATUS_LABEL}
                  value={task.status}
                  onValueChange={handleStatusChange}
                  disabled={isPending}
                >
                  <SelectTrigger id="status-select" className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </>
          )}
        </div>

        {podeAdministrar && (
          <DialogFooter className="sm:justify-end">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              Editar
            </Button>
            <Button
              variant="destructive"
              onClick={() => setDeleteOpen(true)}
              disabled={isPending}
            >
              Excluir
            </Button>
            <TaskEditDialog
              task={task}
              users={developers}
              categorias={categorias}
              open={editOpen}
              onOpenChange={setEditOpen}
            />
          </DialogFooter>
        )}
      </DialogContent>
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Excluir esta task?"
        description="Essa ação não pode ser desfeita."
        confirmLabel="Excluir"
        destructive
        pending={isPending}
        onConfirm={handleDelete}
      />
    </Dialog>
  );
}
