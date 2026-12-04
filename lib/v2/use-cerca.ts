"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Dice si un bloque ya se ha acercado a la pantalla (una vez que sí, se queda
 * en sí). Sirve para no pedir imágenes y vídeos de abajo mientras carga el
 * hero: el `loading="lazy"` del navegador los pide igualmente si están a
 * menos de ~2.500 px, y en el móvil se comían el ancho de banda del titular.
 */
export function useCerca<T extends Element>(margen = "600px 0px") {
  const ref = useRef<T>(null);
  const [cerca, setCerca] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setCerca(true);
        io.disconnect();
      },
      { rootMargin: margen },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [margen]);
  return [ref, cerca] as const;
}
