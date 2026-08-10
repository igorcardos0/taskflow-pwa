import { Card, CardContent } from "@/components/ui/card";
import { CategoriaBadge } from "@/components/categoria-badge";
import { PriorityBadge } from "@/components/priority-badge";
import { useTaskDetail } from "@/components/tasks/task-detail-provider";
import { CronometroBotao } from "@/components/tasks/task-cronometro";
import { UserAvatar } from "@/components/user-avatar";
import { diasRestantesNoQuadro, isOverdue } from "@/lib/task-utils";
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
  const diasNoQuadro = diasRestantesNoQuadro(task);
  const { openTask } = useTaskDetail();

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => openTask(task.id)}
      onKeyDown={(evento) => {
        if (evento.key !== "Enter" && evento.key !== " ") return;
        evento.preventDefault();
        openTask(task.id);
      }}
      className={cn(
        "relative cursor-pointer gap-2 py-3 transition-colors hover:ring-brand/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        overdue && "ring-red-500/40 dark:ring-red-500/30",
        className
      )}
    >
      {responsavel && (
        <UserAvatar
          nome={responsavel.nome}
          avatarUrl={responsavel.avatarUrl}
          className="absolute right-2 bottom-2 size-10"
        />
      )}
      <CardContent className="space-y-2 px-3">
        <div className="flex items-start justify-between gap-2">
          <p className="text-left text-sm font-medium leading-snug">
            {task.titulo}
          </p>
        </div>
        <p className="truncate text-xs text-muted-foreground">{task.projeto}</p>
        {categoria && <CategoriaBadge nome={categoria.nome} />}
        <div className="pt-1">
          <PriorityBadge priority={task.prioridade} />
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
        {diasNoQuadro !== null && (
          // Avisa que o card vai sair daqui, para a task não sumir sem
          // explicação de um dia para o outro.
          <p className="text-xs text-muted-foreground">
            {diasNoQuadro === 1
              ? "Vai para o histórico amanhã"
              : `Vai para o histórico em ${diasNoQuadro} dias`}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
