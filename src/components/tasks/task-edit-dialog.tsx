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
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  EstimativaFields,
  separarEstimativa,
} from "@/components/tasks/estimativa-fields";
import { updateTaskAction, type TaskFormState } from "@/lib/actions/tasks";
import { PRIORITIES } from "@/lib/types";
import type { Categoria, Priority, Task, User } from "@/lib/types";

const PRIORITY_LABEL: Record<Priority, string> = {
  URGENTE: "Urgente",
  ALTA: "Alta",
  MEDIA: "Média",
  BAIXA: "Baixa",
};

const initialState: TaskFormState = {};

function toDateInputValue(iso: string | null) {
  if (!iso) return "";
  return iso.slice(0, 10);
}

/**
 * Edição usa formulário único — o passo a passo existe só na criação
 * (`TaskWizardDialog`), onde a categoria guia o preenchimento.
 */
export function TaskEditDialog({
  task,
  users,
  categorias,
  open,
  onOpenChange,
}: {
  task: Task;
  users: User[];
  categorias: Categoria[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [estimativa, setEstimativa] = useState(() =>
    separarEstimativa(task.estimativaMinutos)
  );
  const [state, formAction, pending] = useActionState(
    updateTaskAction.bind(null, task.id),
    initialState
  );

  // Categoria desativada continua listada se for a da própria task.
  const opcoes = categorias.filter((c) => c.ativo || c.id === task.categoriaId);

  // Sem `items` o Base UI mostra o valor cru no gatilho, não o rótulo.
  const categoriasById = Object.fromEntries(
    opcoes.map((c) => [c.id, c.ativo ? c.nome : `${c.nome} (desativada)`])
  );
  const usersById = Object.fromEntries(users.map((u) => [u.id, u.nome]));

  useEffect(() => {
    if (state.error) {
      toast.error(state.error);
    }
  }, [state]);

  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending && !state.error && !state.fieldErrors) {
      onOpenChange(false);
      toast.success("Task atualizada.");
      router.refresh();
    }
    wasPending.current = pending;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Editar task</DialogTitle>
          <DialogDescription>
            Atualize os campos e salve para propagar a mudança para o
            responsável.
          </DialogDescription>
        </DialogHeader>
        <form action={formAction} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="titulo">Título</Label>
            <Input id="titulo" name="titulo" defaultValue={task.titulo} required />
            {state.fieldErrors?.titulo && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.titulo[0]}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="descricao">Descrição</Label>
            <Textarea
              id="descricao"
              name="descricao"
              rows={3}
              defaultValue={task.descricao ?? ""}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="categoriaId">Categoria</Label>
            <Select
              name="categoriaId"
              items={categoriasById}
              defaultValue={task.categoriaId}
            >
              <SelectTrigger id="categoriaId" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {opcoes.map((categoria) => (
                  <SelectItem key={categoria.id} value={categoria.id}>
                    {categoria.nome}
                    {!categoria.ativo && " (desativada)"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {state.fieldErrors?.categoriaId && (
              <p className="text-xs text-destructive">
                {state.fieldErrors.categoriaId[0]}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="projeto">Projeto</Label>
              <Input
                id="projeto"
                name="projeto"
                defaultValue={task.projeto}
                required
              />
              {state.fieldErrors?.projeto && (
                <p className="text-xs text-destructive">
                  {state.fieldErrors.projeto[0]}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="prazo">Prazo</Label>
              <Input
                id="prazo"
                name="prazo"
                type="date"
                defaultValue={toDateInputValue(task.prazo)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="prioridade">Prioridade</Label>
              <Select
                name="prioridade"
                items={PRIORITY_LABEL}
                defaultValue={task.prioridade}
              >
                <SelectTrigger id="prioridade" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p}>
                      {PRIORITY_LABEL[p]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="responsavelId">Responsável</Label>
              <Select
                name="responsavelId"
                items={usersById}
                defaultValue={task.responsavelId}
              >
                <SelectTrigger id="responsavelId" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {state.fieldErrors?.responsavelId && (
                <p className="text-xs text-destructive">
                  {state.fieldErrors.responsavelId[0]}
                </p>
              )}
            </div>
          </div>

          <EstimativaFields
            horas={estimativa.horas}
            minutos={estimativa.minutos}
            onChange={(campo, valor) =>
              setEstimativa((atual) => ({
                ...atual,
                [campo === "estimativaHoras" ? "horas" : "minutos"]: valor,
              }))
            }
            fieldErrors={state.fieldErrors}
          />

          <DialogFooter>
            <Button type="submit" size="lg" disabled={pending}>
              {pending ? "Salvando..." : "Salvar alterações"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
