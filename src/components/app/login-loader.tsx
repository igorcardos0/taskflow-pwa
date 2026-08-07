"use client";

import { useEffect, useState } from "react";
import { BrandMark } from "@/components/app/brand";

const DURACAO_BARRA = 1000;
const DURACAO_REVELACAO = 700;
const DURACAO_PO = 1200;

/** Fases da sequência, na ordem em que rodam. */
type Fase = "barra" | "revelacao" | "po";

/**
 * Partículas do desfazer-em-pó. A trajetória é derivada do índice (e não de
 * `Math.random`) para a animação ser sempre a mesma — mais fácil de conferir a
 * olho e sem divergência entre renders.
 */
const PARTICULAS = Array.from({ length: 18 }, (_, i) => {
  const angulo = (i / 18) * Math.PI * 2;
  const raio = 60 + (i % 5) * 22;
  return {
    left: `${50 + Math.cos(angulo) * 22}%`,
    top: `${58 + Math.sin(angulo) * 20}%`,
    size: `${3 + (i % 3)}px`,
    // Sobe sempre (dy negativo): pó levantado disperso pelo ar.
    dx: `${Math.cos(angulo) * raio}px`,
    dy: `${-Math.abs(Math.sin(angulo) * raio) - 40}px`,
    dur: `${900 + (i % 4) * 220}ms`,
    delay: `${(i % 6) * 60}ms`,
  };
});

/**
 * Cobre a tela enquanto o login resolve: barra de 0 a 100%, o leão aparecendo
 * na virada e se desfazendo em pó. `onDone` dispara no fim da sequência — é
 * quem libera o resultado real da ação (erro na tela ou redirect).
 */
export function LoginLoader({ onDone }: { onDone: () => void }) {
  const [progresso, setProgresso] = useState(0);
  const [fase, setFase] = useState<Fase>("barra");

  // Barra: anima por rAF (e não por interval) para acompanhar o refresh da
  // tela e chegar nos 100% no tempo certo mesmo se um frame atrasar.
  useEffect(() => {
    let frame = 0;
    let inicio: number | null = null;

    const passo = (agora: number) => {
      inicio ??= agora;
      const fracao = Math.min((agora - inicio) / DURACAO_BARRA, 1);
      setProgresso(fracao * 100);
      if (fracao < 1) frame = requestAnimationFrame(passo);
      else setFase("revelacao");
    };

    frame = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(frame);
  }, []);

  // Revelação → pó → fim.
  useEffect(() => {
    if (fase === "revelacao") {
      const t = setTimeout(() => setFase("po"), DURACAO_REVELACAO);
      return () => clearTimeout(t);
    }
    if (fase === "po") {
      const t = setTimeout(onDone, DURACAO_PO);
      return () => clearTimeout(t);
    }
  }, [fase, onDone]);

  const mostrandoLeao = fase !== "barra";

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-8 bg-background"
      role="status"
      aria-live="polite"
      aria-label="Entrando"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(60%_100%_at_50%_0%,var(--brand)_0%,transparent_70%)] opacity-10 dark:opacity-20"
      />

      <div className="relative flex h-40 w-40 items-center justify-center">
        {mostrandoLeao && (
          <>
            <BrandMark
              mark="leao"
              className={
                fase === "po"
                  ? "h-36 animate-brand-dust"
                  : "h-36 animate-brand-reveal"
              }
            />
            {fase === "po" &&
              PARTICULAS.map((p, i) => (
                <span
                  key={i}
                  aria-hidden
                  className="animate-dust-particle absolute rounded-full bg-brand"
                  style={
                    {
                      left: p.left,
                      top: p.top,
                      width: p.size,
                      height: p.size,
                      "--dx": p.dx,
                      "--dy": p.dy,
                      "--dur": p.dur,
                      "--delay": p.delay,
                    } as React.CSSProperties
                  }
                />
              ))}
          </>
        )}
      </div>

      {/* A barra sai de cena junto com a revelação para o leão ficar sozinho. */}
      <div
        className={`relative w-80 max-w-[80vw] space-y-4 transition-opacity duration-300 ${
          mostrandoLeao ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="flex items-baseline justify-between text-xl">
          <span className="text-muted-foreground">carregando</span>
          <span className="font-semibold tabular-nums text-brand">
            {Math.round(progresso)}%
          </span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-brand-muted">
          <div
            className="h-full rounded-full bg-brand"
            style={{ width: `${progresso}%` }}
          />
        </div>
      </div>
    </div>
  );
}
