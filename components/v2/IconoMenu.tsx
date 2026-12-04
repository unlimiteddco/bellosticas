/*
 * El icono del menú del móvil: una rejilla de 3×3 puntos que se convierte en
 * la X. Al abrir, los cuatro puntos de los lados se recogen hacia el centro y
 * desaparecen; los de las esquinas se quedan donde acabarán las aspas, y las
 * dos diagonales crecen desde el centro hasta tocarlos. Al cerrar, al revés.
 * Mismo tamaño y trazo que los iconos de lucide (24×24, 1,75).
 */

const ESQUINAS = [
  [5, 5],
  [19, 5],
  [5, 19],
  [19, 19],
] as const;
const LADOS = [
  [12, 5],
  [5, 12],
  [19, 12],
  [12, 19],
] as const;

const curva = "cubic-bezier(0.22, 1, 0.36, 1)";

export function IconoMenu({ abierto, size = 20 }: { abierto: boolean; size?: number }) {
  // Todo gira alrededor del centro del icono.
  const centro = { transformBox: "view-box", transformOrigin: "12px 12px" } as const;
  const t = (props: string, ms: number, retraso: number) => ({
    transition: props
      .split(",")
      .map((p) => `${p.trim()} ${ms}ms ${curva} ${retraso}ms`)
      .join(", "),
  });

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      aria-hidden
      // Un poco más oscuro que el texto: los puntos son pequeños y se veían grises.
      style={{ color: "var(--v2-icono-menu, currentColor)" }}
      className="motion-reduce:[&_*]:!transition-none"
    >
      {/* Puntos de los lados y del centro: se recogen hacia el centro. */}
      {[...LADOS, [12, 12] as const].map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={1.5}
          fill="currentColor"
          stroke="none"
          style={{
            ...centro,
            transform: abierto ? `translate(${(12 - x) * 0.6}px, ${(12 - y) * 0.6}px) scale(0)` : "none",
            opacity: abierto ? 0 : 1,
            ...t("transform, opacity", 260, abierto ? 0 : 140),
          }}
        />
      ))}
      {/* Puntos de las esquinas: se acercan a donde acaban las aspas y se funden con ellas. */}
      {ESQUINAS.map(([x, y]) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r={1.5}
          fill="currentColor"
          stroke="none"
          style={{
            transform: abierto ? `translate(${x < 12 ? 1 : -1}px, ${y < 12 ? 1 : -1}px)` : "none",
            opacity: abierto ? 0 : 1,
            transition: `transform 260ms ${curva} ${abierto ? 0 : 120}ms, opacity 120ms linear ${abierto ? 200 : 120}ms`,
          }}
        />
      ))}
      {/* Las aspas crecen desde el centro. */}
      {[
        [6, 6, 18, 18],
        [18, 6, 6, 18],
      ].map(([x1, y1, x2, y2], i) => (
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          style={{
            ...centro,
            transform: abierto ? `rotate(0deg) scale(1)` : `rotate(${i ? -45 : 45}deg) scale(0)`,
            opacity: abierto ? 1 : 0,
            ...t("transform, opacity", 320, abierto ? 80 + i * 40 : 0),
          }}
        />
      ))}
    </svg>
  );
}
