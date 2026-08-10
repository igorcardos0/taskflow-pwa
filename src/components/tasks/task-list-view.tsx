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
    // "Projeto" e "Tempo" só aparecem em telas bem largas — nos demais
    // tamanhos (inclusive notebook, onde o menu lateral já toma parte da
    // largura) elas só forçariam o scroll lateral da tabela.
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table className="text-xs sm:text-sm">
        <TableHeader>
          <TableRow>
            <TableHead className="px-2.5 py-2">Título</TableHead>
            <TableHead className="px-2.5 py-2">Categoria</TableHead>
            <TableHead className="hidden px-2.5 py-2 2xl:table-cell">
              Projeto
            </TableHead>
            <TableHead className="px-2.5 py-2">Responsável</TableHead>
            <TableHead className="px-2.5 py-2">
              <SortButton
                column="prioridade"
                label="Prioridade"
                sortKey={sortKey}
                sortAsc={sortAsc}
                onToggle={toggleSort}
              />
            </TableHead>
            <TableHead className="px-2.5 py-2">Status</TableHead>
            <TableHead className="hidden px-2.5 py-2 2xl:table-cell">
              Tempo
            </TableHead>
            <TableHead className="px-2.5 py-2">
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
                <TableCell className="max-w-40 px-2.5 py-2 sm:max-w-55 lg:max-w-xs">
                  <TaskDetailTrigger
                    taskId={task.id}
                    className="block truncate font-medium hover:underline"
                  >
                    {task.titulo}
                  </TaskDetailTrigger>
                </TableCell>
                <TableCell className="px-2.5 py-2">
                  {categoria ? <CategoriaBadge nome={categoria.nome} /> : "—"}
                </TableCell>
                <TableCell className="hidden px-2.5 py-2 text-muted-foreground 2xl:table-cell">
                  {task.projeto}
                </TableCell>
                <TableCell className="max-w-35 px-2.5 py-2">
                  {responsavel && (
                    <div className="flex items-center gap-1.5 whitespace-nowrap">
                      <UserAvatar
                        nome={responsavel.nome}
                        avatarUrl={responsavel.avatarUrl}
                      />
                      <span className="truncate text-sm">
                        {responsavel.nome}
                      </span>
                    </div>
                  )}
                </TableCell>
                <TableCell className="px-2.5 py-2">
                  <PriorityBadge priority={task.prioridade} />
                </TableCell>
                <TableCell className="px-2.5 py-2">
                  <StatusBadge status={task.status} />
                </TableCell>
                <TableCell className="hidden px-2.5 py-2 2xl:table-cell">
                  <TempoResumo task={task} />
                </TableCell>
                <TableCell
                  className={cn(
                    "whitespace-nowrap px-2.5 py-2 font-medium",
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
