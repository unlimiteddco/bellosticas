"use client";

import type { PointerEvent } from "react";
import { Clip } from "./Clip";
import s from "./partner.module.css";

export type Pieza = { src: string; video?: string };

/**
 * Tres trabajos en abanico que siguen un poco al ratón, el de delante más que
 * los de detrás. Van en este orden: izquierda, derecha y delante (así el de
 * delante tapa a los otros). Con `sale`, se recogen para dejar paso a los siguientes.
 */
export function Trio({ piezas, sale }: { piezas: Pieza[]; sale?: boolean }) {
  // La posición del ratón dentro del hueco, de -1 a 1; el CSS hace el resto.
  function sigue(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    e.currentTarget.style.setProperty("--y", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  }
  function suelta(e: PointerEvent<HTMLDivElement>) {
    e.currentTarget.style.removeProperty("--x");
    e.currentTarget.style.removeProperty("--y");
  }

  return (
    <div className={s.trio} data-sale={sale || undefined} onPointerMove={sigue} onPointerLeave={suelta}>
      {piezas.map(({ src, video }) => (
        <div key={src} className={s.pieza}>
          {video ? <Clip src={video} poster={src} /> : <img src={src} alt="" width={640} height={360} loading="lazy" decoding="async" />}
        </div>
      ))}
    </div>
  );
}
