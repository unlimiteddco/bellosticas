type LenisLike = { scrollTo: (target: HTMLElement | number, opts?: { offset?: number; duration?: number }) => void };

const suave = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Lleva a una sección de la página con un desplazamiento suave, también donde
 * el navegador no anima solo (scrollIntoView con «smooth» da un salto en
 * algunos móviles). Si la página tiene Lenis, lo usa; si no, anima a mano.
 * Con «reducir movimiento», va directo.
 */
export function irASeccion(id: string, offset = -110) {
  const el = document.getElementById(id);
  if (!el) return;
  const lenis = (window as unknown as { __lenis?: LenisLike }).__lenis;
  if (lenis?.scrollTo) {
    lenis.scrollTo(el, { offset, duration: 1.1 });
    return;
  }
  const destino = Math.max(0, el.getBoundingClientRect().top + window.scrollY + offset);
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo(0, destino);
    return;
  }
  const inicio = window.scrollY;
  const distancia = destino - inicio;
  // Entre 0,5 y 1 segundo según lo lejos que esté.
  const duracion = Math.min(1000, Math.max(500, Math.abs(distancia) * 0.35));
  const t0 = performance.now();
  const paso = (ahora: number) => {
    const p = Math.min(1, (ahora - t0) / duracion);
    window.scrollTo(0, inicio + distancia * suave(p));
    if (p < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}
