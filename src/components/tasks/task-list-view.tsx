"use client";

import { useMemo, useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { CategoriaBadge } from "@/components/categoria-badge";
import { PriorityBadge } from "@/components/priority-badge";
import { StatusBadge } from "@/components/status-badge";
import { TaskDetailTrigger } from "@/components/tasks/task-detail-provider";
import { TempoResumo } from "@/components/tasks/task-cronometro";
import { UserAvatar } from "@/components/user-avatar";
import { isOverdue } from "@/lib/task-utils";
import { cn } from "@/lib/utils";
import type { Categoria, Task, User } from "@/lib/types";

const PRIORITY_WEIGHT: Record<Task["prioridade"], number> = {
  URGENTE: 0,
  ALTA: 1,
  MEDIA: 2,
  BAIXA: 3,
};

type SortKey = "prioridade" | "prazo";

function formatPrazo(prazo: string | null) {
  if (!prazo) return "—";
  return new Date(prazo).toLocaleDateString("pt-BR");
}

function SortButton({
  column,
  label,
  sortKey,
  sortAsc,
  onToggle,
}: {
  column: SortKey;
  label: string;
  sortKey: SortKey;
  sortAsc: boolean;
  onToggle: (column: SortKey) => void;
}) {
  const active = sortKey === column;
  return (
    <Button
      variant="ghost"
      size="sm"
      className={cn("-ml-3 h-7 px-3", active && "text-foreground")}
      onClick={() => onToggle(column)}
    >
      {label}
      {active && <span className="ml-1 text-xs">{sortAsc ? "↑" : "↓"}</span>}
    </Button>
  );
}

export function TaskListView({
  tasks,
  users,
  categorias,
}: {
  tasks: Task[];
  users: User[];
  categorias: Categoria[];
}) {
  const [sortKey, setSortKey] = useState<SortKey>("prazo");
  const [sortAsc, setSortAsc] = useState(true);
  const usersById = new Map(users.map((u) => [u.id, u]));
  const categoriasById = new Map(categorias.map((c) => [c.id, c]));

  const sorted = useMemo(() => {
    const copy = [...tasks];
    copy.sort((a, b) => {
      let diff = 0;
      if (sortKey === "prioridade") {
        diff = PRIORITY_WEIGHT[a.prioridade] - PRIORITY_WEIGHT[b.prioridade];
      } else {
        const aTime = a.prazo ? new Date(a.prazo).getTime() : Infinity;
        const bTime = b.prazo ? new Date(b.prazo).getTime() : Infinity;
        diff = aTime - bTime;
      }
      return sortAsc ? diff : -diff;
    });
    return copy;
  }, [tasks, sortKey, sortAsc]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortAsc((asc) => !asc);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Título</TableHead>
            <TableHead>Categoria</TableHead>
            <TableHead>Projeto</TableHead>
            <TableHead>Responsável</TableHead>
            <TableHead>
              <SortButton
                column="prioridade"
                label="Prioridade"
                sortKey={sortKey}
                sortAsc={sortAsc}
                onToggle={toggleSort}
              />
            </TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Tempo</TableHead>
            <TableHead>
              <SortButton
                column="prazo"
                label="Prazo"
                sortKey={sortKey}
                sortAsc={sortAsc}
                onToggle={toggleSort}
              />
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={8} className="text-center text-muted-foreground">
                Nenhuma task encontrada.
              </TableCell>
            </TableRow>
          )}
          {sorted.map((task) => {
            const responsavel = usersById.get(task.responsavelId);
            const categoria = categoriasById.get(task.categoriaId);
            const overdue = isOverdue(task);
            return (
              <TableRow key={task.id}>
                <TableCell>
                  <TaskDetailTrigger
                    taskId={task.id}
                    className="font-medium hover:underline"
                  >
                    {task.titulo}
                  </TaskDetailTrigger>
                </TableCell>
                <TableCell>
                  {categoria ? <CategoriaBadge nome={categoria.nome} /> : "—"}
                </TableCell>
                <TableCell className="text-muted-foreground">{task.projeto}</TableCell>
                <TableCell>
                  {responsavel && (
                    <div className="flex items-center gap-2">
                      <UserAvatar nome={responsavel.nome} />
                      <span className="text-sm">{responsavel.nome}</span>
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <PriorityBadge priority={task.prioridade} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={task.status} />
                </TableCell>
                <TableCell>
                  <TempoResumo task={task} />
                </TableCell>
                <TableCell
                  className={cn(
                    "font-medium",
                    overdue ? "text-red-600 dark:text-red-400" : ""
                  )}
                >
                  {formatPrazo(task.prazo)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
