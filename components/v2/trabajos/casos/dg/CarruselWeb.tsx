"use client";

import { Children, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { sonarClic, sonarHover } from "@/lib/v2/ui-sound";

/**
 * Las capturas de la web, de una en una: cada diapositiva es una página en el
 * ordenador con su versión de móvil apoyada abajo a la derecha. Pasan solas
 * cada pocos segundos (se paran con el ratón encima, al tocarlas, fuera de
 * pantalla o con «reducir movimiento»); en el móvil se pasan con el dedo.
 * Las diapositivas llegan ya pintadas desde el servidor (children).
 */
const CADA = 5500;

export function CarruselWeb({ rutas, anterior, siguiente, children }: { rutas: string[]; anterior: string; siguiente: string; children: React.ReactNode }) {
  const pista = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);
  const quieto = useRef(false);
  const total = Children.count(children);

  const ir = (i: number) => {
    const p = pista.current;
    if (!p) return;
    const n = (i + total) % total;
    p.scrollTo({ left: n * p.clientWidth, behavior: "smooth" });
  };

  // La diapositiva visible, según el desplazamiento (también al pasar con el dedo).
  const alMover = () => {
    const p = pista.current;
    if (p) setActual(Math.round(p.scrollLeft / p.clientWidth));
  };

  // Pasa sola, solo mientras se ve y nadie la está tocando.
  useEffect(() => {
    const p = pista.current;
    if (!p || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 });
    io.observe(p);
    const t = window.setInterval(() => {
      if (!visible || quieto.current || document.hidden) return;
      const n = Math.round(p.scrollLeft / p.clientWidth) + 1;
      p.scrollTo({ left: (n % total) * p.clientWidth, behavior: "smooth" });
    }, CADA);
    return () => {
      io.disconnect();
      window.clearInterval(t);
    };
  }, [total]);

  const parar = () => (quieto.current = true);
  const seguir = () => (quieto.current = false);

  return (
    <div className="flex flex-col gap-4" onPointerEnter={parar} onPointerLeave={seguir} onFocus={parar} onBlur={seguir} onTouchStart={parar}>
      <div
        ref={pista}
        onScroll={alMover}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-[10px] bg-[#E9F0EA] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        aria-roledescription="carrusel"
      >
        {Children.map(children, (c, i) => (
          <div className="w-full shrink-0 snap-start snap-always p-4 sm:p-8" aria-hidden={i !== actual} inert={i !== actual}>
            {c}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="whitespace-nowrap font-mono text-[11px] tabular-nums text-[var(--v2-muted)]">
            {String(actual + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
          <span className="flex gap-1.5" aria-hidden>
            {rutas.map((r, i) => (
              <span key={r} className={`h-1 rounded-full transition-all duration-500 ${i === actual ? "w-6 bg-[#1A9A5B]" : "w-2 bg-[var(--v2-line-strong)]"}`} />
            ))}
          </span>
          {/* La ruta ya se lee en la barra del navegador: aquí solo para lectores de pantalla. */}
          <span className="sr-only" aria-live="polite">
            {rutas[actual]}
          </span>
        </div>
        <div className="flex shrink-0 gap-2">
          {([-1, 1] as const).map((d) => (
            <button
              key={d}
              type="button"
              aria-label={d < 0 ? anterior : siguiente}
              onPointerEnter={(e) => e.pointerType === "mouse" && sonarHover(d)}
              onClick={() => {
                sonarClic("select", d);
                ir(actual + d);
              }}
              className="inline-flex h-10 w-10 items-center justify-center border border-[var(--v2-line)] transition-colors hover:border-[var(--v2-line-strong)] hover:bg-[var(--v2-hover)]"
            >
              {d < 0 ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
