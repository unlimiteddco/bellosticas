"use client";

import { ChevronsLeftRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";

const posiciones = [
  { etiqueta: "antes", valor: 100 },
  { etiqueta: "comparar", valor: 50 },
  { etiqueta: "despues", valor: 0 },
] as const;

export function ComparadorVoluntariado() {
  const t = useTranslations("v2Casos.casos.voluntariado-aragon.galeria.cambio");
  const [antes, setAntes] = useState(50);
  const [animar, setAnimar] = useState(false);

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label={t("titulo")} className="flex flex-wrap gap-2">
        {posiciones.map(({ etiqueta, valor }) => (
          <button
            key={etiqueta}
            type="button"
            aria-pressed={antes === valor}
            onClick={() => {
              setAnimar(true);
              setAntes(valor);
            }}
            className="min-h-11 rounded-[6px] border border-[var(--v2-line)] px-2.5 text-[13px] font-medium transition-colors hover:border-[var(--v2-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v2-accent)] aria-pressed:border-[var(--v2-text)] aria-pressed:bg-[var(--v2-text)] aria-pressed:text-[var(--v2-bg)] md:px-4 md:text-[14px]"
          >
            {t(etiqueta)}
          </button>
        ))}
      </div>
      <div className="relative isolate overflow-hidden rounded-[8px] border border-[var(--v2-line)] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--v2-accent)]">
        <img
          src="/clientes/voluntariado-aragon/mockup-despues.webp"
          alt={t("altDespues")}
          width={1920}
          height={1560}
          loading="lazy"
          draggable={false}
          className="block h-auto w-full"
        />
        <img
          src="/clientes/voluntariado-aragon/mockup-antes.webp"
          alt={t("altAntes")}
          width={1920}
          height={1560}
          loading="lazy"
          draggable={false}
          className={`absolute inset-0 w-full ${animar ? "motion-safe:transition-[clip-path] motion-safe:duration-500 motion-safe:ease-in-out" : ""}`}
          style={{ clipPath: `inset(0 ${100 - antes}% 0 0)` }}
        />
        <div
          aria-hidden
          className={`absolute inset-y-0 flex w-0.5 -translate-x-1/2 items-center justify-center bg-white shadow-[0_0_6px_#0006] ${animar ? "motion-safe:transition-[left,opacity] motion-safe:duration-500 motion-safe:ease-in-out" : ""}`}
          style={{ left: `${antes}%`, opacity: antes === 0 || antes === 100 ? 0 : 1 }}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#791d34] shadow-lg ring-1 ring-black/10 md:size-12">
            <ChevronsLeftRight size={22} />
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={antes}
          aria-label={t("control")}
          aria-valuetext={t("porcentaje", { antes, despues: 100 - antes })}
          onChange={(e) => {
            setAnimar(false);
            setAntes(e.currentTarget.valueAsNumber);
          }}
          className="absolute inset-0 m-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
    </div>
  );
}
