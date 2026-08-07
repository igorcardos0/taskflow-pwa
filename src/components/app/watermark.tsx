import { cn } from "@/lib/utils";

/**
 * Selo da marca em marca d'água, preso no canto inferior direito da viewport.
 *
 * O desenho entra por `mask-image`, não por `<img>`: a máscara usa só o canal
 * alfa do PNG e a cor vem de `bg-brand`, então um arquivo só serve aos dois
 * temas — sem o par preto/dourado que o `BrandMark` precisa manter.
 *
 * Os PNGs de `public/icons/` não servem: são ícones de PWA, com o fundo escuro
 * chapado por exigência do formato. Como máscara, o quadrado opaco viraria a
 * marca d'água inteira em vez do selo.
 *
 * Sangra para fora da tela pelos dois lados para o selo ficar cortado no canto,
 * que é o que o faz ler como fundo e não como um logo solto sobre a página.
 */
export function Watermark({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none fixed -right-24 -bottom-24 -z-10 h-[32rem] w-[32rem]",
        "bg-brand opacity-[0.06] dark:opacity-[0.09]",
        "[mask-image:url('/marca/selo-dourado.png')] [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]",
        className,
      )}
    />
  );
}
