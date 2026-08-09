"use client";

import { useOptimistic, useTransition } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { useState } from "react";
import { toast } from "sonner";
import { TaskCard } from "@/components/task-card";
import { STATUS_LABEL } from "@/components/status-badge";
import { updateTaskStatusAction } from "@/lib/actions/tasks";
import { STATUSES } from "@/lib/types";
import type { Categoria, Status, Task, User } from "@/lib/types";
import { cn } from "@/lib/utils";

function canDrag(task: Task, currentUser: User) {
  // Arrastar é mudar de status, e o servidor recusa isso numa task do
  // histórico — sem esta guarda o card se moveria e voltaria sozinho.
  if (task.arquivada) return false;
  return currentUser.isAdmin || task.responsavelId === currentUser.id;
}

function DraggableCard({
  task,
  responsavel,
  categoria,
  draggable,
  currentUser,
}: {
  task: Task;
  responsavel: User | undefined;
  categoria: Categoria | undefined;
  draggable: boolean;
  currentUser: User;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: task.id,
    disabled: !draggable,
  });

  return (
    <div
      ref={setNodeRef}
      {...(draggable ? { ...listeners, ...attributes } : {})}
      className={cn(
        isDragging && "opacity-40",
        draggable ? "cursor-grab active:cursor-grabbing" : "cursor-default opacity-90"
      )}
    >
      <TaskCard
        task={task}
        responsavel={responsavel}
        categoria={categoria}
        currentUser={currentUser}
      />
    </div>
  );
}

function Column({
  status,
  tasks,
  usersById,
  categoriasById,
  currentUser,
}: {
  status: Status;
  tasks: Task[];
  usersById: Map<string, User>;
  categoriasById: Map<string, Categoria>;
  currentUser: User;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div className="flex w-72 shrink-0 flex-col gap-3 md:w-auto">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-semibold tracking-tight">
          {STATUS_LABEL[status]}
        </h3>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground">
          {tasks.length}
        </span>
      </div>
      <div
        ref={setNodeRef}
        className={cn(
          "flex min-h-40 flex-1 flex-col gap-2 rounded-xl border p-2 transition-colors",
          isOver ? "border-brand bg-brand/10" : "border-border bg-muted/40"
        )}
      >
        {tasks.map((task) => (
          <DraggableCard
            key={task.id}
            task={task}
            responsavel={usersById.get(task.responsavelId)}
            categoria={categoriasById.get(task.categoriaId)}
            draggable={canDrag(task, currentUser)}
            currentUser={currentUser}
          />
        ))}
      </div>
    </div>
  );
}

export function KanbanBoard({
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
  const [optimisticTasks, setOptimisticStatus] = useOptimistic(
    tasks,
    (state, { taskId, status }: { taskId: string; status: Status }) =>
      state.map((t) => (t.id === taskId ? { ...t, status } : t))
  );
  const [, startTransition] = useTransition();
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const usersById = new Map(users.map((u) => [u.id, u]));
  const categoriasById = new Map(categorias.map((c) => [c.id, c]));
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  function handleDragStart(event: DragStartEvent) {
    const task = optimisticTasks.find((t) => t.id === event.active.id);
    setActiveTask(task ?? null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;

    const taskId = String(active.id);
    const newStatus = over.id as Status;
    const task = optimisticTasks.find((t) => t.id === taskId);
    if (!task || task.status === newStatus) return;

    startTransition(async () => {
      setOptimisticStatus({ taskId, status: newStatus });
      const resultado = await updateTaskStatusAction(taskId, newStatus);
      if (!resultado.ok) toast.error(resultado.mensagem);
    });
  }

  return (
    <DndContext
      sensors={sensors}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex gap-4 overflow-x-auto pb-4 md:grid md:grid-cols-4 md:overflow-visible">
        {STATUSES.map((status) => (
          <Column
            key={status}
            status={status}
            tasks={optimisticTasks.filter((t) => t.status === status)}
            usersById={usersById}
            categoriasById={categoriasById}
            currentUser={currentUser}
          />
        ))}
      </div>
      <DragOverlay>
        {activeTask && (
          <TaskCard
            task={activeTask}
            responsavel={usersById.get(activeTask.responsavelId)}
            categoria={categoriasById.get(activeTask.categoriaId)}
            className="shadow-lg"
          />
        )}
      </DragOverlay>
    </DndContext>
  );
}
