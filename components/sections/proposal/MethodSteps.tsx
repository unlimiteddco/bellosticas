"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";

type Paso = { title: string; body: string };

/**
 * Las reglas de «Cómo se trabaja», de una en una.
 *
 * Tres columnas iguales quedaban altas y apretadas en cuanto una regla tenía
 * más texto (la de las rondas de ajustes). Aquí cada regla tiene todo el
 * ancho y la flecha lleva a la siguiente: se lee como un proceso, paso a paso.
 *
 * Las tres reglas se apilan en la misma celda de la rejilla: la altura es la
 * de la más larga y el panel no salta al cambiar de una a otra.
 */
export function MethodSteps({
  pasos,
  siguiente,
  volver,
}: {
  pasos: Paso[];
  siguiente: string;
  volver: string;
}) {
  const [activo, setActivo] = useState(0);
  const reduce = useReducedMotion();
  const ultimo = activo === pasos.length - 1;

  const ir = (n: number) => {
    if (n === activo) return;
    setActivo(n);
  };

  return (
    <div className="rounded-2xl bg-[var(--color-text)] text-[var(--color-bg)] p-7 md:p-10">
      {/* Los tres pasos: número y título corto, con la línea que se va llenando. */}
      <div className="grid grid-cols-3 gap-3 md:gap-5" role="tablist">
        {pasos.map((p, i) => (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === activo}
            aria-label={p.title}
            onClick={() => ir(i)}
            className="group text-left"
          >
            <span className="relative block h-px w-full bg-[var(--color-bg)]/15 overflow-hidden">
              <motion.span
                className="absolute inset-y-0 left-0 bg-[var(--v2-accent,#c2263a)]"
                initial={false}
                animate={{ width: i <= activo ? "100%" : "0%" }}
                transition={{ duration: reduce ? 0 : 0.5, ease: [0.33, 1, 0.68, 1] }}
              />
            </span>
            <span
              className={`mt-3 block font-display italic text-[22px] leading-none transition-colors duration-300 ${
                i === activo ? "text-[var(--v2-accent,#c2263a)]" : "text-[var(--color-bg)]/30 group-hover:text-[var(--color-bg)]/60"
              }`}
            >
              {String(i + 1).padStart(2, "0")}
            </span>
          </button>
        ))}
      </div>

      {/* La regla activa, a todo el ancho, y la flecha a la siguiente. */}
      <div className="mt-7 flex flex-col gap-6 md:mt-10 md:flex-row md:items-end md:gap-10">
        <div className="grid min-w-0 flex-1" aria-live="polite">
          {pasos.map((p, i) => (
            <motion.div
              key={i}
              className="[grid-area:1/1]"
              initial={false}
              animate={{
                opacity: i === activo ? 1 : 0,
                // La que se va sale por la izquierda; las que faltan esperan a la derecha.
                x: reduce || i === activo ? 0 : i < activo ? -28 : 28,
              }}
              transition={{ duration: reduce ? 0 : 0.45, ease: [0.33, 1, 0.68, 1] }}
              style={{ pointerEvents: i === activo ? "auto" : "none" }}
              aria-hidden={i !== activo}
            >
              <h3 className="max-w-[560px] font-body text-[22px] leading-[1.25] tracking-[-0.01em] md:text-[26px]">
                {p.title}
              </h3>
              <p className="mt-4 max-w-[620px] font-body text-[14px] leading-[1.65] text-[var(--color-bg)]/65 md:text-[15px]">
                {p.body}
              </p>
            </motion.div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => ir(ultimo ? 0 : activo + 1)}
          aria-label={ultimo ? volver : siguiente}
          className="group relative grid h-14 w-14 shrink-0 self-end place-items-center rounded-full border border-[var(--color-bg)]/20 transition-colors duration-300 hover:border-[var(--v2-accent,#c2263a)] hover:bg-[var(--v2-accent,#c2263a)] md:h-16 md:w-16"
        >
          <motion.svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden
            animate={reduce ? undefined : ultimo ? { rotate: 180, x: 0 } : { rotate: 0, x: [0, 5, 0] }}
            transition={
              ultimo
                ? { duration: 0.4 }
                : { x: { duration: 1.6, repeat: Infinity, ease: "easeInOut" }, rotate: { duration: 0.4 } }
            }
          >
            <path d="M3 10h13M11 5l5 5-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </motion.svg>
        </button>
      </div>
    </div>
  );
}
