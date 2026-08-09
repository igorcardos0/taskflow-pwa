import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ACAO_ACESSO_LABEL } from "@/lib/types";
import type { AuditoriaAcesso } from "@/lib/types";

function formatarData(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const ACAO_SENSIVEL = new Set(["VISUALIZOU", "COPIOU"]);

export function AuditoriaTable({ itens }: { itens: AuditoriaAcesso[] }) {
  if (itens.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
        Nada registrado ainda.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <Table className="text-xs sm:text-sm">
        <TableHeader>
          <TableRow>
            <TableHead className="px-2.5 py-2">Quando</TableHead>
            <TableHead className="px-2.5 py-2">Quem</TableHead>
            <TableHead className="px-2.5 py-2">Ação</TableHead>
            <TableHead className="px-2.5 py-2">Item</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((linha) => (
            <TableRow key={linha.id}>
              <TableCell className="whitespace-nowrap px-2.5 py-2 text-muted-foreground">
                {formatarData(linha.criadoEm)}
              </TableCell>
              <TableCell className="px-2.5 py-2">{linha.usuarioNome}</TableCell>
              <TableCell className="px-2.5 py-2">
                <Badge variant={ACAO_SENSIVEL.has(linha.acao) ? "default" : "outline"}>
                  {ACAO_ACESSO_LABEL[linha.acao]}
                </Badge>
              </TableCell>
              <TableCell className="max-w-55 truncate px-2.5 py-2">
                {linha.itemTitulo}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
