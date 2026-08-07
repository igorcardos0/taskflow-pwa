import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * As duas artes da marca. Cada uma tem versão preta (fundo claro) e dourada
 * (fundo escuro) — a troca é por CSS (variante `dark:`), não por estado, para
 * não piscar na hidratação. Os PNGs de `public/icons/` não servem aqui: têm o
 * fundo escuro chapado por serem ícones de PWA.
 */
const MARKS = {
  leao: {
    light: "/marca/leao-preto.png",
    dark: "/marca/leao-dourado.png",
    width: 256,
    height: 301,
  },
  selo: {
    light: "/marca/selo-preto.png",
    dark: "/marca/selo-dourado.png",
    width: 512,
    height: 512,
  },
} as const;

export type Mark = keyof typeof MARKS;

/**
 * Só a arte, sem o nome do produto. A altura acompanha a fonte do container
 * (`1.6em` por padrão) — passe `className` com outra altura para sobrescrever.
 */
export function BrandMark({
  mark = "leao",
  className,
  priority = true,
}: {
  mark?: Mark;
  className?: string;
  priority?: boolean;
}) {
  const { light, dark, width, height } = MARKS[mark];
  const size = cn("h-[1.6em] w-auto", className);

  return (
    <>
      <Image
        src={light}
        alt=""
        width={width}
        height={height}
        priority={priority}
        className={cn(size, "dark:hidden")}
      />
      <Image
        src={dark}
        alt=""
        width={width}
        height={height}
        priority={priority}
        className={cn(size, "hidden dark:block")}
      />
    </>
  );
}

/**
 * Marca do produto. O ícone acompanha a fonte do container, então o tamanho se
 * ajusta com `text-*` em vez de uma prop própria.
 */
export function Brand({
  className,
  mark = "leao",
}: {
  className?: string;
  mark?: Mark;
}) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <BrandMark mark={mark} />
      <span className="text-base font-semibold tracking-tight">
        Lusa Task Flow
      </span>
    </span>
  );
}
