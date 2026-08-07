"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { TaskCard } from "@/components/task-card";
import { isOverdue } from "@/lib/task-utils";
import type { Categoria, Status, Task, User } from "@/lib/types";

const PRIORITY_WEIGHT: Record<Task["prioridade"], number> = {
  URGENTE: 0,
  ALTA: 1,
  MEDIA: 2,
  BAIXA: 3,
};

const STATUS_FILTERS: { status: Status; label: string }[] = [
  { status: "A_FAZER", label: "Backlog" },
  { status: "EM_ANDAMENTO", label: "Em andamento" },
  { status: "EM_REVISAO", label: "Em revisão" },
  { status: "CONCLUIDO", label: "Entregues" },
];

// Abre mostrando só o que ainda está em desenvolvimento: backlog e entregues
// ficam disponíveis, mas desmarcados.
const DEFAULT_STATUSES: Status[] = ["EM_ANDAMENTO", "EM_REVISAO"];

function sortByAtrasoEPrioridade(tasks: Task[]) {
  return [...tasks].sort((a, b) => {
    const aOverdue = isOverdue(a);
    const bOverdue = isOverdue(b);
    if (aOverdue !== bOverdue) return aOverdue ? -1 : 1;

    const priorityDiff = PRIORITY_WEIGHT[a.prioridade] - PRIORITY_WEIGHT[b.prioridade];
    if (priorityDiff !== 0) return priorityDiff;

    const aTime = a.prazo ? new Date(a.prazo).getTime() : Infinity;
    const bTime = b.prazo ? new Date(b.prazo).getTime() : Infinity;
    return aTime - bTime;
  });
}

function FilterCheckbox({
  id,
  checked,
  onCheckedChange,
  children,
}: {
  id: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <Label htmlFor={id} className="cursor-pointer font-normal">
        {children}
      </Label>
    </div>
  );
}

export function DeveloperBoard({
  tasks,
  developers,
  categorias,
  currentUser,
}: {
  tasks: Task[];
  developers: User[];
  categorias: Categoria[];
  currentUser: User;
}) {
  const categoriasById = new Map(categorias.map((c) => [c.id, c]));
  const [statuses, setStatuses] = useState<Status[]>(DEFAULT_STATUSES);
  const [soUrgentes, setSoUrgentes] = useState(false);
  const [soAtrasadas, setSoAtrasadas] = useState(false);

  function toggleStatus(status: Status, checked: boolean) {
    setStatuses((current) =>
      checked ? [...current, status] : current.filter((s) => s !== status)
    );
  }

  const visibleTasks = tasks.filter((task) => {
    if (!statuses.includes(task.status)) return false;
    if (soUrgentes && task.prioridade !== "URGENTE") return false;
    if (soAtrasadas && !isOverdue(task)) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border bg-card p-3">
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Mostrar
        </span>
        {STATUS_FILTERS.map(({ status, label }) => (
          <FilterCheckbox
            key={status}
            id={`filtro-${status}`}
            checked={statuses.includes(status)}
            onCheckedChange={(checked) => toggleStatus(status, checked)}
          >
            {label}
          </FilterCheckbox>
        ))}

        <Separator orientation="vertical" className="hidden h-5 sm:block" />

        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Somente
        </span>
        <FilterCheckbox
          id="filtro-urgentes"
          checked={soUrgentes}
          onCheckedChange={setSoUrgentes}
        >
          Urgentes
        </FilterCheckbox>
        <FilterCheckbox
          id="filtro-atrasadas"
          checked={soAtrasadas}
          onCheckedChange={setSoAtrasadas}
        >
          Atrasadas
        </FilterCheckbox>
      </div>

      {developers.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nenhum desenvolvedor ativo cadastrado.
        </p>
      ) : statuses.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Marque ao menos um status para ver as tasks.
        </p>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4 md:grid md:grid-cols-[repeat(auto-fit,minmax(260px,1fr))] md:overflow-visible">
          {developers.map((dev) => {
            const devTasks = sortByAtrasoEPrioridade(
              visibleTasks.filter((t) => t.responsavelId === dev.id)
            );
            const overdueCount = devTasks.filter((t) => isOverdue(t)).length;

            return (
              <div key={dev.id} className="flex w-72 shrink-0 flex-col gap-3 md:w-auto">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold tracking-tight">
                      {dev.nome}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {devTasks.length} tasks
                    </p>
                  </div>
                  {overdueCount > 0 && (
                    <span className="shrink-0 text-xs font-medium text-red-600 dark:text-red-400">
                      {overdueCount} atrasada{overdueCount > 1 ? "s" : ""}
                    </span>
                  )}
                </div>
                <div className="flex min-h-40 flex-1 flex-col gap-2 rounded-xl border bg-muted/40 p-2">
                  {devTasks.length === 0 && (
                    <p className="p-2 text-center text-xs text-muted-foreground">
                      Sem tasks
                    </p>
                  )}
                  {devTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      responsavel={dev}
                      categoria={categoriasById.get(task.categoriaId)}
                      currentUser={currentUser}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
