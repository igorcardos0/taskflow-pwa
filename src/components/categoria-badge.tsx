import { TagIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** Categoria usa o acento da marca — é o eixo que abre a criação da task. */
export function CategoriaBadge({
  nome,
  className,
}: {
  nome: string;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "border-brand/40 bg-brand/10 font-medium text-brand-strong",
        className
      )}
    >
      <TagIcon />
      {nome}
    </Badge>
  );
}
