import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CategoriaBadge } from "@/components/categoria-badge";
import { PriorityBadge } from "@/components/priority-badge";
import { UserAvatar } from "@/components/user-avatar";
import {
  formatarDuracao,
  formatarEstimativa,
  segundosAteConcluir,
  segundosTrabalhados,
} from "@/lib/task-utils";
import { cn } from "@/lib/utils";
import type { Categoria, Task, User } from "@/lib/types";

function formatarData(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

/**
 * Quanto o realizado ficou acima ou abaixo do estimado. `null` quando a task
 * não tinha estimativa — a maioria das antigas não tem, e inventar 100% ali
 * mentiria na média.
 */
function aderencia(task: Task) {
  if (!task.estimativaMinutos) return null;
  return segundosTrabalhados(task) / (task.estimativaMinutos * 60);
}

export function HistoricoTable({
  tasks,
  users,
  categorias,
}: {
  tasks: Task[];
  users: User[];
  categorias: Categoria[];
}) {
  if (tasks.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
        Nada no histórico ainda. Tasks concluídas aparecem aqui sete dias depois
        de entregues.
      </p>
    );
  }

  const usersById = new Map(users.map((u) => [u.id, u]));
  const categoriasById = new Map(categorias.map((c) => [c.id, c]));

  return (
    // A tabela é larga: rola dentro do próprio contêiner em vez de empurrar a
    // página inteira para o lado no celular. "Criada" e "Do início ao fim" só
    // aparecem em telas bem largas — nos demais tamanhos (inclusive notebook,
    // onde o menu lateral já toma parte da largura) elas só forçariam o scroll
    // lateral sem acrescentar o que "Concluída" e "Trabalhado" já dizem.
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table className="text-xs">
        <TableHeader>
          <TableRow>
            <TableHead className="px-2 py-1.5">Task</TableHead>
            <TableHead className="px-2 py-1.5">Responsável</TableHead>
            <TableHead className="px-2 py-1.5">Prioridade</TableHead>
            <TableHead className="hidden px-2 py-1.5 2xl:table-cell">
              Criada
            </TableHead>
            <TableHead className="px-2 py-1.5">Concluída</TableHead>
            <TableHead className="hidden px-2 py-1.5 text-right 2xl:table-cell">
              Início-fim
            </TableHead>
            <TableHead className="px-2 py-1.5 text-right">
              Trabalhado
            </TableHead>
            <TableHead className="px-2 py-1.5 text-right">
              Estimativa
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task) => {
            const responsavel = usersById.get(task.responsavelId);
            const categoria = categoriasById.get(task.categoriaId);
            const relogio = segundosAteConcluir(task);
            const razao = aderencia(task);

            return (
              <TableRow key={task.id}>
                <TableCell className="max-w-32 px-2 py-1.5 sm:max-w-40 lg:max-w-48">
                  <div className="space-y-0.5">
                    <p className="truncate font-medium leading-snug">
                      {task.titulo}
                    </p>
                    <p className="truncate text-[0.7rem] text-muted-foreground">
                      {task.projeto}
                    </p>
                    {categoria && <CategoriaBadge nome={categoria.nome} />}
                  </div>
                </TableCell>
                <TableCell className="max-w-28 px-2 py-1.5">
                  {responsavel && (
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <UserAvatar
                        nome={responsavel.nome}
                        avatarUrl={responsavel.avatarUrl}
                        className="size-6"
                      />
                      <span className="truncate">{responsavel.nome}</span>
                    </span>
                  )}
                </TableCell>
                <TableCell className="px-2 py-1.5">
                  <PriorityBadge priority={task.prioridade} />
                </TableCell>
                <TableCell className="hidden whitespace-nowrap px-2 py-1.5 text-muted-foreground 2xl:table-cell">
                  {formatarData(task.criadoEm)}
                </TableCell>
                <TableCell className="whitespace-nowrap px-2 py-1.5">
                  {formatarData(task.concluidoEm)}
                </TableCell>
                {/* Relógio de parede: inclui o que ficou parada na fila. */}
                <TableCell className="hidden whitespace-nowrap px-2 py-1.5 text-right tabular-nums text-muted-foreground 2xl:table-cell">
                  {relogio === null ? "—" : formatarDuracao(relogio)}
                </TableCell>
                {/* Só o que passou pelo cronômetro — é o par comparável com a estimativa. */}
                <TableCell className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums">
                  {formatarDuracao(segundosTrabalhados(task))}
                </TableCell>
                <TableCell className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums">
                  {task.estimativaMinutos ? (
                    <span className="space-x-1">
                      <span className="text-muted-foreground">
                        {formatarEstimativa(task.estimativaMinutos)}
                      </span>
                      {razao !== null && (
                        <span
                          className={cn(
                            "text-[0.7rem] font-medium",
                            razao > 1.1
                              ? "text-red-600 dark:text-red-400"
                              : "text-emerald-600 dark:text-emerald-400",
                          )}
                        >
                          {Math.round(razao * 100)}%
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
