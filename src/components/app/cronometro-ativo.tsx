"use client";

import { useTransition } from "react";
import { CheckIcon, PauseIcon, TimerIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useRelogio } from "@/components/tasks/task-cronometro";
import {
  cancelarCronometroAction,
  pararCronometroAction,
  updateTaskStatusAction,
} from "@/lib/actions/tasks";
import { formatarCronometro, formatarEstimativa } from "@/lib/task-utils";
import type { Task } from "@/lib/types";

/**
 * Card fixo no rodapé do menu com a task que está sendo cronometrada. Fica na
 * navegação de propósito: o cronômetro precisa continuar visível — e possível
 * de parar — em qualquer página, não só no board.
 */
export function CronometroAtivo({
  task,
  collapsed,
}: {
  task: Task | null;
  collapsed?: boolean;
}) {
  const [pendente, startTransition] = useTransition();
  const agora = useRelogio(task !== null);

  if (!task?.cronometro) return null;

  const decorridos =
    ((agora ?? new Date(task.cronometro.desde).getTime()) -
      new Date(task.cronometro.desde).getTime()) /
    1000;
  const acumulado =
    task.cronometro.status === "EM_ANDAMENTO"
      ? task.segundosEmAndamento
      : task.segundosEmRevisao;

  function executar(
    acao: () => Promise<{ ok: true } | { ok: false; mensagem: string }>,
    sucesso: string,
  ) {
    startTransition(async () => {
      const resultado = await acao();
      if (resultado.ok) toast.success(sucesso);
      else toast.error(resultado.mensagem);
    });
  }

  function pausar() {
    executar(() => pararCronometroAction(task!.id), "Tempo registrado.");
  }

  function concluir() {
    // Concluir também para o cronômetro, do lado do servidor: o tempo desta
    // sessão entra no acumulado antes de a task mudar de status.
    executar(
      () => updateTaskStatusAction(task!.id, "CONCLUIDO"),
      "Task concluída.",
    );
  }

  function cancelar() {
    if (
      !confirm(
        "Cancelar o cronômetro? O tempo desta sessão será descartado — para guardá-lo, use o pausar.",
      )
    ) {
      return;
    }
    executar(() => cancelarCronometroAction(task!.id), "Cronômetro cancelado.");
  }

  const contador = formatarCronometro(acumulado + decorridos);
  const estimativa = formatarEstimativa(task.estimativaMinutos);

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-1.5 rounded-lg border border-brand/40 bg-brand/5 p-2">
        <TimerIcon className="size-4 animate-pulse text-brand" />
        <span className="font-mono text-[0.65rem] tabular-nums text-brand">
          {contador}
        </span>
        <Button
          variant="default"
          size="icon-sm"
          onClick={pausar}
          disabled={pendente}
          title={`Pausar — ${task.titulo}`}
        >
          <PauseIcon />
          <span className="sr-only">Pausar cronômetro</span>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-2 rounded-xl border border-brand/40 bg-brand/5 p-3">
      <div className="flex items-center gap-1.5">
        <TimerIcon className="size-3.5 shrink-0 animate-pulse text-brand" />
        <span className="text-[0.7rem] font-medium tracking-wide text-brand uppercase">
          Em execução
        </span>
      </div>

      <p className="line-clamp-2 text-sm leading-snug font-medium" title={task.titulo}>
        {task.titulo}
      </p>
      <p className="truncate text-xs text-muted-foreground">{task.projeto}</p>

      <p className="font-mono text-xl tabular-nums text-brand">
        {contador}
        {estimativa && (
          <span className="ml-1 font-sans text-xs text-muted-foreground">
            de {estimativa}
          </span>
        )}
      </p>

      <div className="flex items-center gap-1.5">
        <Button
          variant="default"
          size="sm"
          className="flex-1"
          onClick={pausar}
          disabled={pendente}
        >
          <PauseIcon />
          Pausar
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={concluir}
          disabled={pendente}
          title="Concluir task"
        >
          <CheckIcon />
          <span className="sr-only">Concluir task</span>
        </Button>
        <Button
          variant="destructive"
          size="icon-sm"
          onClick={cancelar}
          disabled={pendente}
          title="Cancelar — descarta o tempo desta sessão"
        >
          <XIcon />
          <span className="sr-only">Cancelar cronômetro</span>
        </Button>
      </div>
    </div>
  );
}
