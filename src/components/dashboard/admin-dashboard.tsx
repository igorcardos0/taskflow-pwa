import Link from "next/link";
import {
  ActivityIcon,
  ArrowRightIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  EyeIcon,
  ListTodoIcon,
  type LucideIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { UserAvatar } from "@/components/user-avatar";
import { StatCard } from "@/components/dashboard/stat-card";
import { MetricasCards } from "@/components/dashboard/metricas-cards";
import { GraficoVelocidade } from "@/components/dashboard/grafico-velocidade";
import { STATUS_LABEL } from "@/components/status-badge";
import { countByStatus, isOverdue, DIAS_ATE_ARQUIVAR } from "@/lib/task-utils";
import { entregasPorSemana } from "@/lib/metricas";
import type { Status, Task, User } from "@/lib/types";

const STATUS_ICON: Record<Status, LucideIcon> = {
  A_FAZER: ListTodoIcon,
  EM_ANDAMENTO: ActivityIcon,
  EM_REVISAO: EyeIcon,
  CONCLUIDO: CircleCheckIcon,
};

export function AdminDashboard({
  tasks,
  comHistorico,
  users,
}: {
  /** O quadro: as contagens de estoque saem daqui. */
  tasks: Task[];
  /** O quadro mais o arquivo recente: é o que as métricas de ritmo precisam. */
  comHistorico: Task[];
  users: User[];
}) {
  const statusCounts = countByStatus(tasks);
  const overdueCount = tasks.filter((t) => isOverdue(t)).length;

  const developers = users.filter((u) => u.ativo);
  const workload = developers
    .map((dev) => ({
      dev,
      count: tasks.filter(
        (t) => t.responsavelId === dev.id && t.status !== "CONCLUIDO"
      ).length,
    }))
    .sort((a, b) => b.count - a.count);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        {(Object.keys(statusCounts) as Array<keyof typeof statusCounts>).map(
          (status) => (
            <StatCard
              key={status}
              label={STATUS_LABEL[status]}
              value={statusCounts[status]}
              icon={STATUS_ICON[status]}
              // A coluna "Concluído" é uma janela móvel: o que passa dos 7 dias
              // sai do quadro. Dizer isso aqui evita que o número pareça o
              // total de tudo o que a equipe já entregou.
              hint={
                status === "CONCLUIDO"
                  ? `últimos ${DIAS_ATE_ARQUIVAR} dias`
                  : undefined
              }
            />
          )
        )}
        <StatCard
          label="Atrasadas"
          value={overdueCount}
          icon={CircleAlertIcon}
          tone={overdueCount > 0 ? "danger" : "default"}
        />
      </div>

      <MetricasCards tasks={tasks} comHistorico={comHistorico} />

      <GraficoVelocidade semanas={entregasPorSemana(comHistorico)} />

      <Card>
        <CardHeader>
          <CardTitle>Carga de trabalho por desenvolvedor</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {workload.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhum desenvolvedor ativo cadastrado.
            </p>
          )}
          {workload.map(({ dev, count }) => (
            <div
              key={dev.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-transparent px-2 py-2 transition-colors hover:border-border hover:bg-muted/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar nome={dev.nome} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{dev.nome}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {dev.email}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs font-semibold tabular-nums">
                {count} {count === 1 ? "task aberta" : "tasks abertas"}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Link
        href="/tasks"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 transition-colors hover:underline"
      >
        Ver todas as tasks
        <ArrowRightIcon className="size-4" />
      </Link>
    </div>
  );
}
