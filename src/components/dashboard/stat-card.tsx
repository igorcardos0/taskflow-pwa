import type { LucideIcon } from "lucide-react";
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
}: {
  label: string;
  value: number;
  hint?: string;
  icon?: LucideIcon;
  tone?: "default" | "warning" | "danger";
}) {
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
            tone === "warning" && "text-orange-600 dark:text-orange-400",
            tone === "danger" && "text-red-600 dark:text-red-400"
          )}
        >
          {value}
        </p>
        {hint && (
          <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
        )}
      </CardContent>
    </Card>
  );
}
