"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { CategoriaFormDialog } from "@/components/categorias/categoria-form-dialog";
import { toggleCategoriaAtivaAction } from "@/lib/actions/categorias";
import type { Categoria } from "@/lib/types";

export function CategoriasTable({
  categorias,
  tasksPorCategoria,
}: {
  categorias: Categoria[];
  tasksPorCategoria: Record<string, number>;
}) {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  function handleToggle(categoriaId: string, ativo: boolean) {
    startTransition(async () => {
      const resultado = await toggleCategoriaAtivaAction(categoriaId, ativo);
      if (!resultado.ok) {
        toast.error(resultado.mensagem);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="overflow-x-auto rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Categoria</TableHead>
            <TableHead>Descrição</TableHead>
            <TableHead>Tasks</TableHead>
            <TableHead>Disponível</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {categorias.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground">
                Nenhuma categoria cadastrada.
              </TableCell>
            </TableRow>
          )}
          {categorias.map((categoria) => (
            <TableRow key={categoria.id}>
              <TableCell className="font-medium">{categoria.nome}</TableCell>
              <TableCell className="text-muted-foreground">
                {categoria.descricao ?? "—"}
              </TableCell>
              <TableCell className="tabular-nums">
                {tasksPorCategoria[categoria.id] ?? 0}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Switch
                    checked={categoria.ativo}
                    disabled={isPending}
                    onCheckedChange={(checked) =>
                      handleToggle(categoria.id, checked)
                    }
                  />
                  <span className="text-sm text-muted-foreground">
                    {categoria.ativo ? "Ativa" : "Inativa"}
                  </span>
                </div>
              </TableCell>
              <TableCell className="text-right">
                <CategoriaFormDialog
                  categoria={categoria}
                  trigger={
                    <Button variant="outline" size="sm">
                      Editar
                    </Button>
                  }
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
