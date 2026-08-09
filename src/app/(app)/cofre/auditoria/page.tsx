import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/dal";
import { listAuditoria } from "@/lib/api";
import { PageHeader } from "@/components/app/page-header";
import { AuditoriaTable } from "@/components/cofre/auditoria-table";
import { Button } from "@/components/ui/button";

const POR_PAGINA = 30;

export default async function AuditoriaCofrePage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user.isAdmin) {
    redirect("/dashboard");
  }

  const { pagina: paginaParam } = await searchParams;
  const pagina = Math.max(1, Number(paginaParam) || 1);

  const auditoria = await listAuditoria({ pagina, porPagina: POR_PAGINA });
  const ultimaPagina = Math.max(1, Math.ceil(auditoria.total / POR_PAGINA));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Auditoria do cofre"
        description="Quem viu, copiou, criou, editou ou compartilhou cada item — mais recente primeiro."
      />

      <AuditoriaTable itens={auditoria.itens} />

      {auditoria.total > 0 && (
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {auditoria.total} {auditoria.total === 1 ? "registro" : "registros"} · página{" "}
            {pagina} de {ultimaPagina}
          </p>
          {ultimaPagina > 1 && (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagina <= 1}
                nativeButton={false}
                render={<Link href={`/cofre/auditoria?pagina=${pagina - 1}`} />}
              >
                Anterior
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagina >= ultimaPagina}
                nativeButton={false}
                render={<Link href={`/cofre/auditoria?pagina=${pagina + 1}`} />}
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
