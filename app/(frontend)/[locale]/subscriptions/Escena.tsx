"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import s from "./partner.module.css";

/**
 * Una escena que cuenta algo por pasos: va añadiendo data-p1, data-p2… y el
 * CSS dice qué cambia en cada uno. `pasos` son los milisegundos que se queda en
 * cada paso antes del siguiente. Empieza al verse, descansa terminada un rato y
 * vuelve a empezar; fuera de la pantalla no corre. Sin JS, o si el sistema pide
 * menos movimiento, se ve terminada.
 */
export function Escena({ pasos, descanso = 5200, className = "", children }: { pasos: number[]; descanso?: number; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [paso, setPaso] = useState(pasos.length);
  // «corte»: vuelve al principio de golpe, con todo oculto. «sale»: se desvanece antes de repetir.
  const [modo, setModo] = useState<"corte" | "sale">();
  const guion = [...pasos, descanso].join();

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tiempos = guion.split(",").map(Number);
    const fin = tiempos.length - 1;
    let reloj = 0;
    let corre = false;
    const luego = (hacer: () => void, ms: number) => {
      reloj = window.setTimeout(hacer, ms);
    };
    const corta = () => {
      setPaso(0);
      setModo("corte");
    };
    const va = (n: number) => {
      setPaso(n);
      setModo(undefined);
      luego(() => (n < fin ? va(n + 1) : sale()), tiempos[n]);
    };
    const sale = () => {
      setModo("sale");
      luego(() => {
        corta();
        luego(() => va(0), 60);
      }, 420);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.3) {
          if (!corre) va(0);
          corre = true;
        } else if (!corre || !e.isIntersecting) {
          window.clearTimeout(reloj);
          corre = false;
          corta();
        }
      },
      { threshold: [0, 0.3] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(reloj);
    };
  }, [guion]);

  return (
    <div ref={ref} className={s.escena} data-modo={modo} data-paso={paso} aria-hidden>
      <div className={`${s.dentro} ${className}`} {...Object.fromEntries(Array.from({ length: paso }, (_, i) => [`data-p${i + 1}`, ""]))}>
        {children}
      </div>
    </div>
  );
}
