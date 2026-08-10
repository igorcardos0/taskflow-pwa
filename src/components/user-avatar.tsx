import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

function initials(nome: string) {
  const parts = nome.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : "";
  return (first + last).toUpperCase();
}

export function UserAvatar({
  nome,
  avatarUrl,
  className,
  tone = "muted",
}: {
  nome: string;
  /** `null`/ausente cai no fallback de iniciais. */
  avatarUrl?: string | null;
  className?: string;
  /** `primary` destaca o avatar do usuário logado no topo da tela. */
  tone?: "muted" | "primary";
}) {
  return (
    <Avatar className={cn("size-7", className)}>
      {avatarUrl && <AvatarImage src={avatarUrl} alt={nome} />}
      <AvatarFallback
        className={cn(
          "text-xs font-semibold",
          tone === "primary" && "bg-primary text-primary-foreground"
        )}
      >
        {initials(nome)}
      </AvatarFallback>
    </Avatar>
  );
}
