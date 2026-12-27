"use client";

import { useEffect, useRef } from "react";

/**
 * Un trabajo en movimiento: en bucle y sin sonido, solo mientras se ve. No se
 * descarga hasta entonces, y si el sistema pide menos movimiento se queda en su
 * primera imagen.
 */
export function Clip({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()), { threshold: 0.25 });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return <video ref={ref} src={src} poster={poster} muted loop playsInline preload="none" aria-hidden tabIndex={-1} />;
}
