"use client";

import { useMemo, useState } from "react";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { KanbanBoard } from "@/components/tasks/kanban-board";
import { TaskListView } from "@/components/tasks/task-list-view";
import { DeveloperBoard } from "@/components/tasks/developer-board";
import {
  TaskFilters,
  DEFAULT_FILTERS,
  type TaskFiltersState,
} from "@/components/tasks/task-filters";
import { TaskWizardDialog } from "@/components/tasks/task-wizard-dialog";
import { TaskDetailProvider } from "@/components/tasks/task-detail-provider";
import { isDueThisWeek, isDueToday, isOverdue } from "@/lib/task-utils";
import type { Categoria, Task, User } from "@/lib/types";

type ViewMode = "kanban" | "lista" | "developer";

export function TasksBoard({
  tasks,
  users,
  categorias,
  currentUser,
}: {
  tasks: Task[];
  users: User[];
  categorias: Categoria[];
  currentUser: User;
}) {
  const [view, setView] = useState<ViewMode>("kanban");
  const [filters, setFilters] = useState<TaskFiltersState>(DEFAULT_FILTERS);

  const projetos = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.projeto))).sort(),
    [tasks]
  );

  const filtered = useMemo(() => {
    return tasks.filter((task) => {
      if (
        filters.busca &&
        !task.titulo.toLowerCase().includes(filters.busca.toLowerCase())
      ) {
        return false;
      }
      if (
        filters.responsavelId !== "todos" &&
        task.responsavelId !== filters.responsavelId
      ) {
        return false;
      }
      if (filters.prioridade !== "todas" && task.prioridade !== filters.prioridade) {
        return false;
      }
      if (filters.projeto !== "todos" && task.projeto !== filters.projeto) {
        return false;
      }
      if (
        filters.categoriaId !== "todas" &&
        task.categoriaId !== filters.categoriaId
      ) {
        return false;
      }
      if (filters.prazo === "atrasadas" && !isOverdue(task)) return false;
      if (filters.prazo === "hoje" && !isDueToday(task)) return false;
      if (filters.prazo === "semana" && !isDueThisWeek(task)) return false;
      return true;
    });
  }, [tasks, filters]);

  const visibleUsers = users.filter((u) => u.role === "DEVELOPER");

  return (
    <TaskDetailProvider
      tasks={tasks}
      users={users}
      categorias={categorias}
      currentUser={currentUser}
    >
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs value={view} onValueChange={(v) => setView(v as ViewMode)}>
            <TabsList>
              <TabsTrigger value="kanban">Kanban</TabsTrigger>
              <TabsTrigger value="lista">Lista</TabsTrigger>
              {currentUser.role === "ADMIN" && (
                <TabsTrigger value="developer">Por desenvolvedor</TabsTrigger>
              )}
            </TabsList>
          </Tabs>

          {currentUser.role === "ADMIN" && (
            <TaskWizardDialog
              users={visibleUsers}
              categorias={categorias}
              trigger={
                <Button size="lg">
                  <PlusIcon />
                  Nova task
                </Button>
              }
            />
          )}
        </div>

        <TaskFilters
          filters={filters}
          onChange={setFilters}
          users={visibleUsers}
          projetos={projetos}
          categorias={categorias}
          showResponsavel={currentUser.role === "ADMIN"}
        />

        {view === "kanban" && (
          <KanbanBoard
            tasks={filtered}
            users={users}
            categorias={categorias}
            currentUser={currentUser}
          />
        )}
        {view === "lista" && (
          <TaskListView
            tasks={filtered}
            users={users}
            categorias={categorias}
          />
        )}
        {view === "developer" && (
          <DeveloperBoard
            tasks={filtered}
            developers={visibleUsers}
            categorias={categorias}
            currentUser={currentUser}
          />
        )}
      </div>
    </TaskDetailProvider>
  );
}
