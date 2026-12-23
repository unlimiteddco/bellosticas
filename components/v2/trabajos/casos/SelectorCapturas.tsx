"use client";

import { useId, useState, type ReactNode } from "react";

const colores: Record<string, string> = {
  havana: "#e5ac9e",
  abedul: "#bb8252",
  amalfi: "#797979",
  vaquero: "#466484",
  rosa: "#dba0ae",
  mostaza: "#c99226",
};

type Props = {
  titulo: string;
  opciones: { id: string; etiqueta: string }[];
  children: ReactNode[];
};

export function SelectorCapturas({ titulo, opciones, children }: Props) {
  const grupo = useId();
  const [actual, elegir] = useState(0);

  return (
    <div className="flex flex-col gap-4">
      <fieldset className="flex flex-wrap gap-2">
        <legend className="sr-only">{titulo}</legend>
        {opciones.map(({ id, etiqueta }, i) => (
          <label key={id} className="cursor-pointer">
            <input
              className="peer sr-only"
              type="radio"
              name={grupo}
              value={id}
              checked={actual === i}
              onChange={() => elegir(i)}
            />
            <span className="inline-flex min-h-11 items-center gap-1.5 rounded-[6px] border border-[var(--v2-line)] px-2.5 text-[13px] font-medium transition-colors hover:border-[var(--v2-text)] peer-checked:border-[var(--v2-text)] peer-checked:bg-[var(--v2-text)] peer-checked:text-[var(--v2-bg)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--v2-accent)] md:gap-2 md:px-4 md:text-[14px]">
              {colores[id] && (
                <span aria-hidden className="size-3 rounded-full ring-1 ring-black/10" style={{ backgroundColor: colores[id] }} />
              )}
              {etiqueta}
            </span>
          </label>
        ))}
      </fieldset>
      <div className="isolate grid" aria-live="polite">
        {children.map((captura, i) => (
          <div
            key={opciones[i].id}
            aria-hidden={actual !== i}
            className={`col-start-1 row-start-1 mix-blend-plus-lighter transition-opacity duration-500 ease-in-out motion-reduce:transition-none ${actual === i ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {captura}
          </div>
        ))}
      </div>
    </div>
  );
}
