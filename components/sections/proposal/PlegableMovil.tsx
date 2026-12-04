"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

/**
 * «Ver más» solo en el móvil. Por debajo de 768 px el contenido se recorta a
 * `alto` px con un degradado y un botón para verlo entero; en escritorio se
 * ve todo, sin botón. Si el contenido ya cabe, no hace nada.
 *
 * Es para que la propuesta en el móvil no sea un rollo de texto: lo
 * importante se ve de un vistazo y el detalle queda a un toque.
 */
export function PlegableMovil({
  children,
  alto = 180,
  verMas,
  verMenos,
}: {
  children: ReactNode;
  alto?: number;
  verMas: string;
  verMenos: string;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [sobra, setSobra] = useState(false);

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setSobra(window.innerWidth < 768 && el.scrollHeight > alto + 40);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    window.addEventListener("resize", medir);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [alto]);

  const plegado = sobra && !abierto;

  return (
    <div>
      <div
        ref={caja}
        className="relative overflow-hidden transition-[max-height] duration-500 ease-[cubic-bezier(0.33,1,0.68,1)]"
        style={{ maxHeight: sobra ? (abierto ? caja.current?.scrollHeight ?? 4000 : alto) : undefined }}
      >
        {children}
        {plegado && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[var(--v2-bg)] to-transparent"
          />
        )}
      </div>
      {sobra && (
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          aria-expanded={abierto}
          className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--v2-text)]"
        >
          {abierto ? verMenos : verMas}
          <ChevronDown size={15} className={`transition-transform duration-300 ${abierto ? "rotate-180" : ""}`} />
        </button>
      )}
    </div>
  );
}
