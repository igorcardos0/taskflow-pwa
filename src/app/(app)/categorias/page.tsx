import { redirect } from "next/navigation";
import { PlusIcon } from "lucide-react";
import { getCurrentUser } from "@/lib/dal";
import { listCategoriasComContagem } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/page-header";
import { CategoriasTable } from "@/components/categorias/categorias-table";
import { CategoriaFormDialog } from "@/components/categorias/categoria-form-dialog";

export default async function CategoriasPage() {
  const user = await getCurrentUser();
  if (user.role !== "ADMIN") {
    redirect("/dashboard");
  }

  // A contagem por categoria vem agregada do banco, em vez de listar todas as
  // tasks só para contar no servidor de render.
  const categorias = await listCategoriasComContagem();

  const tasksPorCategoria = Object.fromEntries(
    categorias.map((categoria) => [categoria.id, categoria.totalTasks])
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Categorias"
        description="Os tipos de trabalho que aparecem na primeira etapa da nova task."
      >
        <CategoriaFormDialog
          trigger={
            <Button size="lg">
              <PlusIcon />
              Nova categoria
            </Button>
          }
        />
      </PageHeader>
      <CategoriasTable
        categorias={categorias}
        tasksPorCategoria={tasksPorCategoria}
      />
    </div>
  );
}
