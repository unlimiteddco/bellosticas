"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Info } from "lucide-react";

/**
 * Un botón discreto de «información» que despliega la letra pequeña.
 *
 * Para textos que hay que tener a mano pero que casi nadie lee (cómo y cuándo
 * se paga): el detalle legal ya está en el contrato, así que en la propuesta
 * se queda a un toque en vez de ocupar pantalla.
 */
export function InfoPlegable({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const id = useId();
  const reducir = useReducedMotion();

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-controls={id}
        className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[var(--v2-text)] transition-colors hover:text-[var(--v2-accent)]"
      >
        <Info size={16} strokeWidth={1.75} className="text-[var(--v2-accent)]" />
        {etiqueta}
      </button>
      <AnimatePresence initial={false}>
        {abierto && (
          <motion.div
            id={id}
            initial={reducir ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reducir ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.33, 1, 0.68, 1] }}
            className="overflow-hidden"
          >
            <div className="mt-3 flex max-w-[620px] flex-col gap-2 border-l border-[var(--v2-line)] pl-4 text-[13px] leading-[1.6] text-[var(--v2-muted)]">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
