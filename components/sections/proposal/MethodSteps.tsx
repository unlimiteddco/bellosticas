"use client";

import { motion, useReducedMotion, type PanInfo } from "framer-motion";
import { useState } from "react";

type Paso = { title: string; body: string };

/**
 * Las reglas de «Cómo se trabaja», de una en una y con el estilo del resto de
 * la propuesta: fondo claro, líneas finas, número en mono rojo (como en «Fase
 * a fase») y dos flechas cuadradas para ir atrás y adelante. Arriba, tres
 * líneas que se rellenan dicen en qué paso estás.
 *
 * Las tres reglas se apilan en la misma celda de la rejilla: la altura es la
 * de la más larga y nada salta al cambiar. En el móvil también se pasa
 * deslizando.
 */
export function MethodSteps({
  pasos,
  anterior,
  siguiente,
}: {
  pasos: Paso[];
  anterior: string;
  siguiente: string;
}) {
  const [activo, setActivo] = useState(0);
  const reduce = useReducedMotion();
  const total = pasos.length;
  const ir = (n: number) => setActivo(Math.max(0, Math.min(total - 1, n)));

  const alSoltar = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -50) ir(activo + 1);
    else if (info.offset.x > 50) ir(activo - 1);
  };

  return (
    <div
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") ir(activo + 1);
        if (e.key === "ArrowLeft") ir(activo - 1);
      }}
    >
      {/* En qué paso estás: tres líneas que se rellenan, y las flechas. */}
      <div className="flex items-center gap-6">
        <div className="grid flex-1 grid-cols-3 gap-2" role="tablist">
          {pasos.map((p, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === activo}
              aria-label={p.title}
              onClick={() => ir(i)}
              className="py-3"
            >
              <span className="relative block h-[2px] overflow-hidden bg-[var(--v2-line)]">
                <motion.span
                  className="absolute inset-y-0 left-0 bg-[var(--v2-text)]"
                  initial={false}
                  animate={{ width: i <= activo ? "100%" : "0%" }}
                  transition={{ duration: reduce ? 0 : 0.5, ease: [0.33, 1, 0.68, 1] }}
                />
              </span>
            </button>
          ))}
        </div>
        <div className="flex shrink-0 gap-2">
          <Flecha atras label={anterior} disabled={activo === 0} onClick={() => ir(activo - 1)} />
          <Flecha label={siguiente} disabled={activo === total - 1} onClick={() => ir(activo + 1)} />
        </div>
      </div>

      {/* La regla: número, título y una frase. */}
      <motion.div
        className="mt-8 grid touch-pan-y md:mt-10"
        aria-live="polite"
        drag={reduce ? false : "x"}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.12}
        dragSnapToOrigin
        onDragEnd={alSoltar}
      >
        {pasos.map((p, i) => (
          <motion.div
            key={i}
            className="[grid-area:1/1] grid grid-cols-[44px_1fr] md:grid-cols-[64px_1fr]"
            initial={false}
            animate={{
              opacity: i === activo ? 1 : 0,
              // La que se va sale por la izquierda; las que faltan esperan a la derecha.
              x: reduce || i === activo ? 0 : i < activo ? -24 : 24,
            }}
            transition={{ duration: reduce ? 0 : 0.4, ease: [0.33, 1, 0.68, 1] }}
            style={{ pointerEvents: i === activo ? "auto" : "none" }}
            aria-hidden={i !== activo}
          >
            <span className="pt-[8px] font-mono text-[12px] text-[var(--v2-accent)]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0">
              <h3 className="text-[24px] font-medium leading-[1.15] tracking-[-0.02em] md:text-[30px]">{p.title}</h3>
              <p className="mt-3 max-w-[560px] text-[15px] leading-[1.6] text-[var(--v2-muted)] md:text-[16px]">
                {p.body}
              </p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}

function Flecha({
  atras = false,
  label,
  disabled,
  onClick,
}: {
  atras?: boolean;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="group grid h-10 w-10 place-items-center rounded-[6px] border border-[var(--v2-line)] text-[var(--v2-text)] transition-colors duration-200 enabled:hover:border-[var(--v2-text)] enabled:hover:bg-[var(--v2-text)] enabled:hover:text-[var(--v2-bg)] disabled:opacity-35"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden
        className={`transition-transform duration-300 ${atras ? "rotate-180 group-enabled:group-hover:-translate-x-0.5" : "group-enabled:group-hover:translate-x-0.5"}`}
      >
        <path d="M2.5 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
