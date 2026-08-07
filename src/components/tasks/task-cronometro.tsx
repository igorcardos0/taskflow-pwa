"use client";

import { useSyncExternalStore, useTransition } from "react";
import { PauseIcon, PlayIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  iniciarCronometroAction,
  pararCronometroAction,
} from "@/lib/actions/tasks";
import {
  estaRodando,
  formatarCronometro,
  formatarDuracao,
  formatarEstimativa,
  podeCronometrar,
  segundosAguardando,
  segundosConcluida,
  segundosCronometrados,
  segundosTrabalhados,
} from "@/lib/task-utils";
import { ehCronometravel } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { Task, User } from "@/lib/types";

/**
 * Relógio compartilhado por todos os cronômetros da tela: um `setInterval` só,
 * independente de quantos cards estejam contando, e que nem existe enquanto
 * nenhum estiver.
 */
const relogio = {
  agora: Date.now(),
  ouvintes: new Set<() => void>(),
  intervalo: null as ReturnType<typeof setInterval> | null,

  inscrever(ouvinte: () => void) {
    this.ouvintes.add(ouvinte);
    this.intervalo ??= setInterval(() => {
      relogio.agora = Date.now();
      for (const fn of relogio.ouvintes) fn();
    }, 1000);

    return () => {
      this.ouvintes.delete(ouvinte);
      if (this.ouvintes.size === 0 && this.intervalo) {
        clearInterval(this.intervalo);
        this.intervalo = null;
      }
    };
  },
};

// Referências estáveis: um `subscribe` novo a cada render faria o React
// reinscrever (e o intervalo nascer e morrer) a cada tique.
const inscreverNoRelogio = (ouvinte: () => void) => relogio.inscrever(ouvinte);
const semTique = () => () => {};

/**
 * O `null` do lado do servidor é de propósito: o relógio de lá não bate com o
 * do navegador no milissegundo, e um número diferente entre render e hidratação
 * seria divergência. Só depois de montar é que o tempo passa a correr.
 */
export function useRelogio(ativo: boolean) {
  return useSyncExternalStore(
    ativo ? inscreverNoRelogio : semTique,
    () => relogio.agora,
    () => null,
  );
}

/** Tempo do status em que a task está agora, contando ao vivo se estiver rodando. */
function useTempoDoStatus(task: Task) {
  const agora = useRelogio(estaRodando(task));

  if (!ehCronometravel(task.status)) return null;
  // Antes da montagem usa o instante em que o cronômetro voltou a correr, o que
  // dá o acumulado sem a parte em curso — o mesmo número que o servidor
  // renderizou.
  const referencia =
    agora ??
    (task.cronometro?.rodandoDesde
      ? new Date(task.cronometro.rodandoDesde).getTime()
      : 0);
  return segundosCronometrados(task, task.status, referencia);
}

export function CronometroBotao({
  task,
  currentUser,
  className,
}: {
  task: Task;
  currentUser: User;
  className?: string;
}) {
  const [pendente, startTransition] = useTransition();
  const segundos = useTempoDoStatus(task);

  if (segundos === null) return null;

  const rodando = estaRodando(task);
  const podeOperar = podeCronometrar(task, currentUser);
  const donoDoCronometro =
    task.cronometro && task.cronometro.usuarioId !== currentUser.id;

  function alternar(evento: React.MouseEvent) {
    // O card inteiro é arrastável e o título abre o detalhe: o clique no botão
    // não pode disparar nenhum dos dois.
    evento.preventDefault();
    evento.stopPropagation();

    startTransition(async () => {
      const resultado = rodando
        ? await pararCronometroAction(task.id)
        : await iniciarCronometroAction(task.id);
      if (!resultado.ok) toast.error(resultado.mensagem);
    });
  }

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      {podeOperar && (
        <Button
          type="button"
          variant={rodando ? "default" : "outline"}
          size="icon"
          className="size-7 shrink-0"
          onClick={alternar}
          disabled={pendente}
          // Quem não iniciou também pode parar: a task é uma só, e travar isso
          // deixaria o cronômetro do colega correndo a noite toda.
          aria-label={rodando ? "Parar cronômetro" : "Iniciar cronômetro"}
          title={
            donoDoCronometro
              ? "Cronômetro iniciado por outra pessoa — você pode parar"
              : rodando
                ? "Parar cronômetro"
                : "Iniciar cronômetro"
          }
        >
          {rodando ? <PauseIcon /> : <PlayIcon />}
        </Button>
      )}
      <span
        className={cn(
          "font-mono text-xs tabular-nums",
          rodando ? "font-medium text-brand" : "text-muted-foreground",
        )}
      >
        {formatarCronometro(segundos)}
        {task.estimativaMinutos !== null && (
          <span className="text-muted-foreground">
            {" / "}
            {formatarEstimativa(task.estimativaMinutos)}
          </span>
        )}
      </span>
    </div>
  );
}

/** Linha só de leitura, para onde não cabe o botão (a visão em lista). */
export function TempoResumo({ task }: { task: Task }) {
  const rodando = estaRodando(task);
  const agora = useRelogio(rodando);
  const trabalhado = segundosTrabalhados(task, agora ?? 0);

  if (trabalhado === 0 && task.estimativaMinutos === null) {
    return <span className="text-muted-foreground">—</span>;
  }

  return (
    <span
      className={cn("font-mono text-xs tabular-nums", rodando && "text-brand")}
    >
      {formatarCronometro(trabalhado)}
      {task.estimativaMinutos !== null && (
        <span className="text-muted-foreground">
          {" / "}
          {formatarEstimativa(task.estimativaMinutos)}
        </span>
      )}
    </span>
  );
}

function LinhaTempo({
  rotulo,
  valor,
  destaque,
}: {
  rotulo: string;
  valor: string;
  destaque?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{rotulo}</span>
      <span
        className={cn(
          "font-mono tabular-nums",
          destaque ? "font-medium text-brand" : "font-medium",
        )}
      >
        {valor}
      </span>
    </div>
  );
}

/**
 * Quadro de tempos do detalhe da task. Os quatro status aparecem sempre, para
 * a leitura ser a mesma em qualquer task: dois medidos pelo play, dois pelo
 * relógio de parede.
 */
export function TemposDaTask({
  task,
  users,
  currentUser,
}: {
  task: Task;
  users: User[];
  currentUser: User;
}) {
  const rodando = estaRodando(task);
  const agora = useRelogio(rodando);
  const referencia = agora ?? new Date(task.atualizadoEm).getTime();

  const emAndamento = segundosCronometrados(task, "EM_ANDAMENTO", referencia);
  const emRevisao = segundosCronometrados(task, "EM_REVISAO", referencia);
  const trabalhado = emAndamento + emRevisao;
  const concluida = segundosConcluida(task, referencia);
  const estimativa = task.estimativaMinutos;
  const estourou = estimativa !== null && trabalhado > estimativa * 60;

  const operador = task.cronometro
    ? users.find((u) => u.id === task.cronometro?.usuarioId)
    : undefined;

  return (
    <div className="space-y-3 rounded-xl border bg-muted/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium">Tempo</h3>
        <CronometroBotao task={task} currentUser={currentUser} />
      </div>

      {task.cronometro && (
        <p className={cn("text-xs", rodando ? "text-brand" : "text-muted-foreground")}>
          {rodando ? "Cronômetro rodando" : "Cronômetro pausado"}
          {operador ? ` — ${operador.nome}` : ""}.
        </p>
      )}

      <div className="space-y-1.5">
        <LinhaTempo
          rotulo="Estimado"
          valor={formatarEstimativa(estimativa) ?? "Sem estimativa"}
        />
        <LinhaTempo
          rotulo="Aguardando (a fazer)"
          valor={formatarDuracao(segundosAguardando(task, referencia))}
        />
        <LinhaTempo
          rotulo="Em andamento"
          valor={formatarCronometro(emAndamento)}
          destaque={rodando && task.cronometro?.status === "EM_ANDAMENTO"}
        />
        <LinhaTempo
          rotulo="Em revisão"
          valor={formatarCronometro(emRevisao)}
          destaque={rodando && task.cronometro?.status === "EM_REVISAO"}
        />
        {concluida !== null && (
          <LinhaTempo
            rotulo="Concluída há"
            valor={formatarDuracao(concluida)}
          />
        )}
      </div>

      {estimativa !== null && (
        <div className="space-y-1 border-t pt-2">
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className="text-muted-foreground">Trabalhado</span>
            <span
              className={cn(
                "font-mono font-medium tabular-nums",
                estourou && "text-red-600 dark:text-red-400",
              )}
            >
              {formatarCronometro(trabalhado)} de{" "}
              {formatarEstimativa(estimativa)}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-border">
            <div
              className={cn(
                "h-full rounded-full transition-[width]",
                estourou ? "bg-red-500" : "bg-brand",
              )}
              style={{
                width: `${Math.min(100, (trabalhado / (estimativa * 60)) * 100)}%`,
              }}
            />
          </div>
          {estourou && (
            <p className="text-xs text-red-600 dark:text-red-400">
              Passou da estimativa em{" "}
              {formatarDuracao(trabalhado - estimativa * 60)}.
            </p>
          )}
        </div>
      )}

      {!ehCronometravel(task.status) && (
        <p className="text-xs text-muted-foreground">
          O cronômetro só liga com a task em andamento ou em revisão. Aqui o
          tempo corre sozinho.
        </p>
      )}
    </div>
  );
}
