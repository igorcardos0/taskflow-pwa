import Link from "next/link";
import {
  ArrowRightIcon,
  CalendarDaysIcon,
  CalendarIcon,
  CircleAlertIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PriorityBadge } from "@/components/priority-badge";
import { StatCard } from "@/components/dashboard/stat-card";
import { MetricasCards } from "@/components/dashboard/metricas-cards";
import { GraficoVelocidade } from "@/components/dashboard/grafico-velocidade";
import {
  TaskDetailProvider,
  TaskDetailTrigger,
} from "@/components/tasks/task-detail-provider";
import { isDueThisWeek, isDueToday, isOverdue } from "@/lib/task-utils";
import { entregasPorSemana } from "@/lib/metricas";
import type { Categoria, Task, User } from "@/lib/types";

function formatPrazo(prazo: string | null) {
  if (!prazo) return "Sem prazo";
  return new Date(prazo).toLocaleDateString("pt-BR");
}

export function DeveloperDashboard({
  tasks,
  comHistorico,
  users,
  categorias,
  currentUser,
}: {
  /** As tasks no quadro — as contagens de prazo saem daqui. */
  tasks: Task[];
  /** Com o arquivo recente: é o que as métricas de ritmo precisam. */
  comHistorico: Task[];
  users: User[];
  categorias: Categoria[];
  currentUser: User;
}) {
  const abertas = tasks.filter((t) => t.status !== "CONCLUIDO");
  const hoje = abertas.filter((t) => isDueToday(t));
  const atrasadas = abertas.filter((t) => isOverdue(t));
  const semana = abertas.filter((t) => isDueThisWeek(t));

  const destaque = [...atrasadas, ...hoje].slice(0, 5);

  return (
    <TaskDetailProvider
      tasks={tasks}
      users={users}
      categorias={categorias}
      currentUser={currentUser}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard label="Hoje" value={hoje.length} icon={CalendarIcon} />
          <StatCard
            label="Atrasadas"
            value={atrasadas.length}
            icon={CircleAlertIcon}
            tone={atrasadas.length > 0 ? "danger" : "default"}
          />
          <StatCard
            label="Essa semana"
            value={semana.length}
            icon={CalendarDaysIcon}
          />
        </div>

        {/* As mesmas métricas do admin, já escopadas nas próprias tasks: o
            recorte por papel é feito pela API, não aqui. */}
        <MetricasCards tasks={tasks} comHistorico={comHistorico} />

        <GraficoVelocidade semanas={entregasPorSemana(comHistorico)} />

        <Card>
          <CardHeader>
            <CardTitle>Prioridades imediatas</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {destaque.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Nenhuma task atrasada ou para hoje. 🎉
              </p>
            )}
            {destaque.map((task) => (
              <TaskDetailTrigger
                key={task.id}
                taskId={task.id}
                className="flex w-full items-center justify-between gap-3 rounded-lg border bg-background/40 p-3 text-sm transition-colors hover:border-brand/50 hover:bg-muted/50"
              >
                <span className="min-w-0 text-left">
                  <span className="block truncate font-medium">
                    {task.titulo}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {task.projeto} · prazo {formatPrazo(task.prazo)}
                  </span>
                </span>
                <PriorityBadge priority={task.prioridade} />
              </TaskDetailTrigger>
            ))}
          </CardContent>
        </Card>

        <Link
          href="/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 transition-colors hover:underline"
        >
          Ver minhas tasks
          <ArrowRightIcon className="size-4" />
        </Link>
      </div>
    </TaskDetailProvider>
  );
}
