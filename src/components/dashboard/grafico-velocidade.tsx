import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SemanaDeEntregas } from "@/lib/metricas";

/**
 * Entregas por semana, em barras.
 *
 * Feito com divs e `height: %` em vez de uma biblioteca de gráficos: o projeto
 * não tem nenhuma instalada, e trazer uma inteira para desenhar oito retângulos
 * custaria mais no bundle do que o gráfico vale. O mesmo padrão já é usado na
 * barra de progresso da estimativa em `task-cronometro.tsx`.
 */
export function GraficoVelocidade({
  semanas,
}: {
  semanas: SemanaDeEntregas[];
}) {
  // Piso 1 para não dividir por zero numa equipe que ainda não entregou nada.
  const maximo = Math.max(1, ...semanas.map((s) => s.concluidas));
  const total = semanas.reduce((soma, s) => soma + s.concluidas, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">
          Entregas por semana
        </CardTitle>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            Nenhuma task concluída nas últimas {semanas.length} semanas.
          </p>
        ) : (
          <div
            className="flex h-40 items-end gap-2"
            role="img"
            aria-label={`Entregas por semana nas últimas ${semanas.length} semanas: ${semanas
              .map((s) => s.concluidas)
              .join(", ")}.`}
          >
            {semanas.map((semana, i) => {
              const ultima = i === semanas.length - 1;
              return (
                <div
                  key={semana.inicio}
                  className="flex flex-1 flex-col items-center gap-1.5"
                >
                  <span className="text-xs font-medium tabular-nums text-muted-foreground">
                    {semana.concluidas}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      // A última barra é "os últimos 7 dias" — o mesmo número do
                      // card de velocidade — então ganha o destaque da marca.
                      className={
                        ultima
                          ? "w-full rounded-t-sm bg-brand"
                          : "w-full rounded-t-sm bg-brand-muted"
                      }
                      style={{
                        height: `${Math.max(2, (semana.concluidas / maximo) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-[0.65rem] text-muted-foreground">
                    {ultima ? "agora" : `${semanas.length - 1 - i}s`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
