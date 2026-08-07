"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Estimativa em horas + minutos. A API recebe um total em minutos (a conta é
 * feita na server action) — na tela, dois campos evitam a ambiguidade de "1,5"
 * significar uma hora e meia ou uma hora e cinco.
 *
 * Só o admin vê estes campos: eles moram nos formulários de criar e editar,
 * ambos restritos a ele.
 */
export function EstimativaFields({
  horas,
  minutos,
  onChange,
  fieldErrors,
}: {
  horas: string;
  minutos: string;
  onChange: (campo: "estimativaHoras" | "estimativaMinutos", valor: string) => void;
  fieldErrors?: Record<string, string[]>;
}) {
  const erro =
    fieldErrors?.estimativaHoras?.[0] ?? fieldErrors?.estimativaMinutos?.[0];

  return (
    <div className="space-y-2">
      <Label htmlFor="estimativaHoras">Tempo estimado</Label>
      <div className="flex items-center gap-2">
        <Input
          id="estimativaHoras"
          name="estimativaHoras"
          type="number"
          inputMode="numeric"
          min={0}
          max={999}
          placeholder="0"
          className="w-20"
          value={horas}
          onChange={(e) => onChange("estimativaHoras", e.target.value)}
        />
        <span className="text-sm text-muted-foreground">h</span>
        <Input
          id="estimativaMinutos"
          name="estimativaMinutos"
          type="number"
          inputMode="numeric"
          min={0}
          max={59}
          step={5}
          placeholder="0"
          className="w-20"
          value={minutos}
          onChange={(e) => onChange("estimativaMinutos", e.target.value)}
        />
        <span className="text-sm text-muted-foreground">min</span>
      </div>
      {erro ? (
        <p className="text-xs text-destructive">{erro}</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Deixe em branco para a task ficar sem estimativa.
        </p>
      )}
    </div>
  );
}

/** Total em minutos → o par de campos. `null` vira dois campos vazios. */
export function separarEstimativa(minutosTotais: number | null) {
  if (minutosTotais === null || minutosTotais <= 0) {
    return { horas: "", minutos: "" };
  }
  return {
    horas: String(Math.floor(minutosTotais / 60)),
    minutos: String(minutosTotais % 60),
  };
}
