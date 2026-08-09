import Link from "next/link";
import { getCurrentUser } from "@/lib/dal";
import { listCategorias, listHistorico, listUsuariosVisiveis } from "@/lib/api";
import { PageHeader } from "@/components/app/page-header";
import { HistoricoTable } from "@/components/historico/historico-table";
import { Button } from "@/components/ui/button";
import { DIAS_ATE_ARQUIVAR } from "@/lib/task-utils";

const POR_PAGINA = 20;

/**
 * O arquivo das tasks entregues. Somente leitura: não há action nenhuma nesta
 * página, e o servidor recusa qualquer escrita numa task arquivada com 409.
 *
 * O recorte por papel vem da API — o developer recebe só o próprio histórico.
 */
export default async function HistoricoPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const { pagina: paginaParam } = await searchParams;
  const pagina = Math.max(1, Number(paginaParam) || 1);

  const [user, historico, users, categorias] = await Promise.all([
    getCurrentUser(),
    listHistorico({ pagina, porPagina: POR_PAGINA }),
    listUsuariosVisiveis(),
    listCategorias(),
  ]);

  const ultimaPagina = Math.max(1, Math.ceil(historico.total / POR_PAGINA));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Histórico"
        description={
          user.isAdmin
            ? `Tasks entregues da equipe. Uma task concluída fica ${DIAS_ATE_ARQUIVAR} dias no quadro e depois vem para cá, onde não pode mais ser alterada.`
            : `Suas tasks entregues. Uma task concluída fica ${DIAS_ATE_ARQUIVAR} dias no quadro e depois vem para cá, onde não pode mais ser alterada.`
        }
      />

      <HistoricoTable
        tasks={historico.itens}
        users={users}
        categorias={categorias}
      />

      {historico.total > 0 && (
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {historico.total} {historico.total === 1 ? "task" : "tasks"} no
            histórico · página {pagina} de {ultimaPagina}
          </p>
          {ultimaPagina > 1 && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagina <= 1}
                nativeButton={false}
                render={<Link href={`/historico?pagina=${pagina - 1}`} />}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagina >= ultimaPagina}
                nativeButton={false}
                render={<Link href={`/historico?pagina=${pagina + 1}`} />}
              >
                Próxima
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
