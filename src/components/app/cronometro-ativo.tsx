"use client";

import { useState, useTransition } from "react";
import { CheckIcon, PauseIcon, PlayIcon, TimerIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useRelogio } from "@/components/tasks/task-cronometro";
import {
  cancelarCronometroAction,
  iniciarCronometroAction,
  pararCronometroAction,
  updateTaskStatusAction,
} from "@/lib/actions/tasks";
import {
  estaRodando,
  formatarCronometro,
  formatarEstimativa,
  segundosCronometrados,
} from "@/lib/task-utils";
import { cn } from "@/lib/utils";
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
  const [confirmFecharOpen, setConfirmFecharOpen] = useState(false);
  const rodando = task !== null && estaRodando(task);
  const agora = useRelogio(rodando);

  if (!task?.cronometro) return null;

  const segundos = segundosCronometrados(
    task,
    task.cronometro.status,
    agora ?? 0,
  );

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

  function alternar() {
    if (rodando) {
      // Pausar não fecha a sessão: o card fica, só muda de cor.
      executar(() => pararCronometroAction(task!.id), "Tempo registrado.");
    } else {
      executar(() => iniciarCronometroAction(task!.id), "Cronômetro retomado.");
    }
  }

  function concluir() {
    // Concluir também para o cronômetro, do lado do servidor: o tempo desta
    // sessão entra no acumulado antes de a task mudar de status.
    executar(
      () => updateTaskStatusAction(task!.id, "CONCLUIDO"),
      "Task concluída.",
    );
  }

  function fechar() {
    // Pausado já teve o tempo somado, então não há o que avisar. Rodando, sim:
    // o que ainda não entrou no acumulado vai embora — por isso só esse caso
    // pede confirmação.
    if (rodando) {
      setConfirmFecharOpen(true);
      return;
    }
    executar(() => cancelarCronometroAction(task!.id), "Task fechada do menu.");
  }

  function confirmarFechar() {
    setConfirmFecharOpen(false);
    executar(() => cancelarCronometroAction(task!.id), "Cronômetro cancelado.");
  }

  const contador = formatarCronometro(segundos);
  const estimativa = formatarEstimativa(task.estimativaMinutos);

  // A cor é o que diz o estado: marca da casa correndo, cinza pausado.
  const moldura = rodando
    ? "border-brand/40 bg-brand/5"
    : "border-border bg-muted/60";
  const acento = rodando ? "text-brand" : "text-muted-foreground";

  if (collapsed) {
    return (
      <div
        className={cn(
          "flex flex-col items-center gap-1.5 rounded-lg border p-2",
          moldura,
        )}
      >
        <TimerIcon className={cn("size-4", acento, rodando && "animate-pulse")} />
        <span className={cn("font-mono text-[0.65rem] tabular-nums", acento)}>
          {contador}
        </span>
        <Button
          variant={rodando ? "default" : "outline"}
          size="icon-sm"
          onClick={alternar}
          disabled={pendente}
          title={`${rodando ? "Pausar" : "Retomar"} — ${task.titulo}`}
        >
          {rodando ? <PauseIcon /> : <PlayIcon />}
          <span className="sr-only">
            {rodando ? "Pausar cronômetro" : "Retomar cronômetro"}
          </span>
        </Button>
      </div>
    );
  }

  return (
    <div className={cn("space-y-2 rounded-xl border p-3", moldura)}>
      <div className="flex items-center gap-1.5">
        <TimerIcon
          className={cn("size-3.5 shrink-0", acento, rodando && "animate-pulse")}
        />
        <span
          className={cn(
            "text-[0.7rem] font-medium tracking-wide uppercase",
            acento,
          )}
        >
          {rodando ? "Em execução" : "Pausada"}
        </span>
      </div>

      <p className="line-clamp-2 text-sm leading-snug font-medium" title={task.titulo}>
        {task.titulo}
      </p>
      <p className="truncate text-xs text-muted-foreground">{task.projeto}</p>

      <p className={cn("font-mono text-xl tabular-nums", acento)}>
        {contador}
        {estimativa && (
          <span className="ml-1 font-sans text-xs text-muted-foreground">
            de {estimativa}
          </span>
        )}
      </p>

      <div className="flex items-center gap-1.5">
        <Button
          variant={rodando ? "default" : "outline"}
          size="sm"
          className="flex-1"
          onClick={alternar}
          disabled={pendente}
        >
          {rodando ? <PauseIcon /> : <PlayIcon />}
          {rodando ? "Pausar" : "Retomar"}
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
          onClick={fechar}
          disabled={pendente}
          title={
            rodando
              ? "Cancelar — descarta o tempo desde o último play"
              : "Fechar — tira a task do menu"
          }
        >
          <XIcon />
          <span className="sr-only">
            {rodando ? "Cancelar cronômetro" : "Fechar"}
          </span>
        </Button>
      </div>

      <ConfirmDialog
        open={confirmFecharOpen}
        onOpenChange={setConfirmFecharOpen}
        title="Cancelar o cronômetro?"
        description="O tempo desde o último play será descartado — para guardá-lo, use o pausar."
        confirmLabel="Cancelar cronômetro"
        cancelLabel="Voltar"
        destructive
        pending={pendente}
        onConfirm={confirmarFechar}
      />
    </div>
  );
}
