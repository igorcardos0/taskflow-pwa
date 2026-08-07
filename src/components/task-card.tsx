import { Card, CardContent } from "@/components/ui/card";
import { CategoriaBadge } from "@/components/categoria-badge";
import { PriorityBadge } from "@/components/priority-badge";
import { TaskDetailTrigger } from "@/components/tasks/task-detail-provider";
import { CronometroBotao } from "@/components/tasks/task-cronometro";
import { UserAvatar } from "@/components/user-avatar";
import { isOverdue } from "@/lib/task-utils";
import { cn } from "@/lib/utils";
import type { Categoria, Task, User } from "@/lib/types";

function formatPrazo(prazo: string | null) {
  if (!prazo) return null;
  return new Date(prazo).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  });
}

export function TaskCard({
  task,
  responsavel,
  categoria,
  currentUser,
  className,
}: {
  task: Task;
  responsavel: User | undefined;
  categoria?: Categoria;
  /** Sem usuário não há play — é o caso do card fantasma do arraste. */
  currentUser?: User;
  className?: string;
}) {
  const overdue = isOverdue(task);
  const prazoLabel = formatPrazo(task.prazo);

  return (
    <Card
      className={cn(
        "gap-2 py-3 transition-colors hover:ring-brand/50",
        overdue && "ring-red-500/40 dark:ring-red-500/30",
        className
      )}
    >
      <CardContent className="space-y-2 px-3">
        <div className="flex items-start justify-between gap-2">
          <TaskDetailTrigger
            taskId={task.id}
            className="text-left text-sm font-medium leading-snug hover:underline"
          >
            {task.titulo}
          </TaskDetailTrigger>
        </div>
        <p className="truncate text-xs text-muted-foreground">{task.projeto}</p>
        {categoria && <CategoriaBadge nome={categoria.nome} />}
        <div className="flex items-center justify-between pt-1">
          <PriorityBadge priority={task.prioridade} />
          {responsavel && <UserAvatar nome={responsavel.nome} />}
        </div>
        {currentUser && (
          <CronometroBotao task={task} currentUser={currentUser} />
        )}
        {prazoLabel && (
          <p
            className={cn(
              "text-xs font-medium",
              overdue ? "text-red-600 dark:text-red-400" : "text-muted-foreground"
            )}
          >
            {overdue ? "Atrasada · " : "Prazo: "}
            {prazoLabel}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
