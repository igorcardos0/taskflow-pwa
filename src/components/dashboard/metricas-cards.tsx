import { GaugeIcon, HeartPulseIcon, TargetIcon, TimerIcon } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";
import { formatarDuracao } from "@/lib/task-utils";
import {
  aderenciaAEstimativa,
  healthScore,
  tempoMedioDeConclusao,
  velocidade,
} from "@/lib/metricas";
import type { Task } from "@/lib/types";

/**
 * As quatro métricas de ritmo, ao lado dos cards de estoque.
 *
 * `tasks` é o quadro (health score olha o que está em aberto agora);
 * `comHistorico` inclui o arquivo, porque velocidade, tempo médio e aderência
 * só existem se as tasks entregues continuarem contáveis depois de saírem da
 * listagem.
 */
export function MetricasCards({
  tasks,
  comHistorico,
}: {
  tasks: Task[];
  comHistorico: Task[];
}) {
  const ritmo = velocidade(comHistorico);
  const tempoMedio = tempoMedioDeConclusao(comHistorico);
  const saude = healthScore(tasks);
  const aderencia = aderenciaAEstimativa(comHistorico);

  return (
    <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <StatCard
        label="Velocidade"
        value={ritmo.atual}
        icon={GaugeIcon}
        hint="concluídas nos últimos 7 dias"
        trend={{ delta: ritmo.delta, label: "vs. semana anterior" }}
      />
      <StatCard
        label="Tempo médio de conclusão"
        value={tempoMedio === null ? "—" : formatarDuracao(tempoMedio)}
        icon={TimerIcon}
        hint="da criação à entrega, últimos 30 dias"
      />
      <StatCard
        label="Health score"
        value={saude === null ? "—" : `${Math.round(saude * 100)}%`}
        icon={HeartPulseIcon}
        hint="das tasks abertas estão no prazo"
        // Abaixo de 70% já há mais atraso do que uma equipe absorve sem
        // repriorizar; abaixo de 90% vale olhar.
        tone={
          saude === null || saude >= 0.9
            ? "success"
            : saude >= 0.7
              ? "warning"
              : "danger"
        }
      />
      <StatCard
        label="Aderência à estimativa"
        value={aderencia === null ? "—" : `${Math.round(aderencia * 100)}%`}
        icon={TargetIcon}
        hint="do tempo estimado, na mediana"
        // Só o estouro é problema: entregar abaixo da estimativa não é falha.
        tone={
          aderencia === null || aderencia <= 1.1
            ? "default"
            : aderencia <= 1.5
              ? "warning"
              : "danger"
        }
      />
    </div>
  );
}
