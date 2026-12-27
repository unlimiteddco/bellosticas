"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import { sonarHover } from "@/lib/v2/ui-sound";
import { Clip } from "./Clip";
import s from "./partner.module.css";

export type Pieza = { src: string; video?: string };

/**
 * Tres trabajos juntitos, en abanico. Al pasar el ratón se separan y siguen un
 * poco al puntero, los de delante más que los de detrás. Donde no hay ratón se abren solos al llegar al centro de la pantalla.
 *
 * El orden es: izquierda, derecha y delante (así el de delante tapa a los otros).
 */
export function Trio({ piezas, tono = 0 }: { piezas: Pieza[]; tono?: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(hover: hover)").matches) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-abierto", e.isIntersecting), { rootMargin: "-38% 0px -38% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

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
    <div ref={ref} className={s.trio} onPointerEnter={(e) => e.pointerType === "mouse" && sonarHover(tono)} onPointerMove={sigue} onPointerLeave={suelta}>
      {piezas.map(({ src, video }) => (
        <div key={src} className={s.pieza}>
          {video ? <Clip src={video} poster={src} /> : <img src={src} alt="" width={640} height={360} loading="lazy" decoding="async" />}
        </div>
      ))}
    </div>
  );
}
