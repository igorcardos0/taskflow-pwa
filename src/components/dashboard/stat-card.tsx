import { TrendingDownIcon, TrendingUpIcon, type LucideIcon } from "lucide-react";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  trend,
}: {
  label: string;
  /**
   * Aceita string além de número porque as métricas de tempo e de percentual
   * chegam já formatadas ("2h 30min", "83%") — formatar aqui dentro exigiria
   * que o card soubesse a unidade de cada uma.
   */
  value: number | string;
  hint?: string;
  icon?: LucideIcon;
  tone?: "default" | "success" | "warning" | "danger";
  /**
   * Variação contra o período anterior. `0` conta como estável e ganha o
   * tratamento neutro — só o sinal, sem seta, para não sugerir movimento onde
   * não houve.
   */
  trend?: { delta: number; label: string };
}) {
  const subindo = trend !== undefined && trend.delta > 0;
  const descendo = trend !== undefined && trend.delta < 0;
  const SetaTendencia = subindo ? TrendingUpIcon : TrendingDownIcon;

  return (
    <Card className="gap-3 transition-colors hover:ring-brand/40">
      <CardHeader>
        <CardTitle className="text-[0.8rem] font-medium text-muted-foreground">
          {label}
        </CardTitle>
        {Icon && (
          <CardAction>
            <Icon className="size-4 text-muted-foreground/70" />
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <p
          className={cn(
            "font-heading text-3xl font-bold tracking-tight tabular-nums",
            tone === "success" && "text-emerald-600 dark:text-emerald-400",
            tone === "warning" && "text-orange-600 dark:text-orange-400",
            tone === "danger" && "text-red-600 dark:text-red-400"
          )}
        >
          {value}
        </p>
        {trend && (
          <p
            className={cn(
              "mt-1.5 flex items-center gap-1 text-xs font-medium",
              subindo && "text-emerald-600 dark:text-emerald-400",
              descendo && "text-red-600 dark:text-red-400",
              !subindo && !descendo && "text-muted-foreground"
            )}
          >
            {(subindo || descendo) && (
              <SetaTendencia className="size-3.5 shrink-0" />
            )}
            {trend.delta > 0 && "+"}
            {trend.delta} {trend.label}
          </p>
        )}
        {hint && (
          <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
        )}
      </CardContent>
    </Card>
  );
}
