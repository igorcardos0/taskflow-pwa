"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { TaskDetailDialog } from "@/components/tasks/task-detail-dialog";
import { cn } from "@/lib/utils";
import type { Categoria, Task, User } from "@/lib/types";

interface TaskDetailContextValue {
  openTask: (taskId: string) => void;
}

const TaskDetailContext = createContext<TaskDetailContextValue | null>(null);

export function useTaskDetail() {
  const context = useContext(TaskDetailContext);
  if (!context) {
    throw new Error("useTaskDetail precisa ficar dentro de <TaskDetailProvider>.");
  }
  return context;
}

/**
 * Mantém um único popup de detalhes para toda a tela — os cards e as linhas da
 * lista só precisam informar qual task abrir.
 */
export function TaskDetailProvider({
  tasks,
  users,
  categorias,
  currentUser,
  children,
}: {
  tasks: Task[];
  users: User[];
  categorias: Categoria[];
  currentUser: User;
  children: React.ReactNode;
}) {
  const [taskId, setTaskId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const openTask = useCallback((id: string) => {
    setTaskId(id);
    setOpen(true);
  }, []);
  const value = useMemo(() => ({ openTask }), [openTask]);

  // Sempre a partir da lista atual: assim o popup reflete edições feitas por ele
  // mesmo, e some se a task for excluída. O id continua guardado ao fechar para
  // a animação de saída rodar com o conteúdo ainda montado.
  const task = taskId ? tasks.find((t) => t.id === taskId) ?? null : null;

  return (
    <TaskDetailContext.Provider value={value}>
      {children}
      <TaskDetailDialog
        task={task}
        users={users}
        categorias={categorias}
        currentUser={currentUser}
        open={open && task !== null}
        onOpenChange={setOpen}
      />
    </TaskDetailContext.Provider>
  );
}

export function TaskDetailTrigger({
  taskId,
  className,
  children,
}: {
  taskId: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { openTask } = useTaskDetail();

  return (
    <button
      type="button"
      onClick={() => openTask(taskId)}
      className={cn("cursor-pointer text-left", className)}
    >
      {children}
    </button>
  );
}
