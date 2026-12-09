import { LOGOTIPO, SIMBOLO } from "./formas";

/** Un texto partido en palabras con máscara, para que suba palabra a palabra. */
export function Palabras({ texto, marca = "data-dg-p" }: { texto: string; marca?: "data-dg-p" | "data-dg-palabra" }) {
  const palabras = texto.split(" ");
  return (
    <>
      {palabras.map((p, i) => (
        <span key={i}>
          <span className="dg-p" {...{ [marca]: "" }}>
            <span>{p}</span>
          </span>
          {i < palabras.length - 1 ? " " : null}
        </span>
      ))}
    </>
  );
}

/**
 * La portada del caso: sobre sus guías (caja, ejes, aristas y los círculos de
 * la D y la G, los de la lámina de construcción) se dibujan el símbolo DG y el
 * logotipo, trazo a trazo y al ritmo del scroll. Sobre el blanco de la marca.
 */
export function PortadaDG({ alt }: { alt: string }) {
  const [, , w, h] = SIMBOLO.viewBox.split(" ").map(Number);
  const pad = 22;
  const guias = {
    v: [9.88, 43.96, 58.26, 92.34],
    h: [9.87, 36.07],
    circulos: [
      [29.9, 21.9, 14.2],
      [29.9, 21.9, 24.2],
      [72.3, 24.05, 14.2],
      [72.3, 24.05, 24.2],
    ],
  };
  const [, , lw, lh] = LOGOTIPO.viewBox.split(" ").map(Number);
  const anchoTexto = w * 2.95 * 0.62;
  const s = anchoTexto / lw;
  const hueco = h * 0.62;
  const alto = h + hueco + lh * s;
  return (
    <div
      data-dg-portada
      className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-[var(--v2-line)] bg-[#F4F9F4] md:aspect-[16/9]"
      role="img"
      aria-label={alt}
    >
      {/* retícula de fondo, muy suave */}
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.5]"
        style={{
          backgroundImage: "linear-gradient(rgb(0 80 56 / 6%) 1px, transparent 1px), linear-gradient(90deg, rgb(0 80 56 / 6%) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          backgroundPosition: "center",
        }}
      />
      <svg
        className="absolute left-1/2 top-1/2 w-[40%] -translate-x-1/2 -translate-y-1/2 overflow-visible md:w-[46%]"
        viewBox={`${-pad} ${-pad} ${w + pad * 2} ${alto + pad * 2}`}
        aria-hidden
      >
        <g>
          <rect className="dg-guia" x={0} y={0} width={w} height={h} />
          <line className="dg-guia dg-guia--eje" x1={w / 2} y1={-pad} x2={w / 2} y2={h + pad} />
          <line className="dg-guia dg-guia--eje" x1={-pad} y1={h / 2} x2={w + pad} y2={h / 2} />
          {guias.v.map((x) => (
            <line key={`v${x}`} className="dg-guia" x1={x} y1={-pad * 0.6} x2={x} y2={h + pad * 0.6} />
          ))}
          {guias.h.map((y) => (
            <line key={`h${y}`} className="dg-guia" x1={-pad * 0.6} y1={y} x2={w + pad * 0.6} y2={y} />
          ))}
          {guias.circulos.map(([cx, cy, r]) => (
            <circle key={`${cx}-${r}`} className="dg-guia" cx={cx} cy={cy} r={r} />
          ))}
        </g>
        {/* El símbolo: primero el trazo, luego el verde */}
        {SIMBOLO.paths.map((d) => (
          <path key={d} className="dg-relleno" d={d} fill="#1A9A5B" />
        ))}
        {SIMBOLO.paths.map((d) => (
          <path key={`t${d}`} className="dg-trazo" d={d} />
        ))}
        {/* El logotipo, letra a letra con la misma idea; el grupo de fuera lo coloca */}
        <g transform={`translate(${(w - anchoTexto) / 2} ${h + hueco}) scale(${s})`}>
          {LOGOTIPO.paths.map((d) => (
            <path key={d} className="dg-relleno dg-relleno--texto" d={d} fill="#1E1E1E" />
          ))}
          {LOGOTIPO.paths.map((d) => (
            <path key={`t${d}`} className="dg-trazo dg-trazo--texto" d={d} />
          ))}
        </g>
      </svg>
      <span aria-hidden className="absolute bottom-3 left-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#005038]/60 md:bottom-5 md:left-6">
        D + G · 180°
      </span>
      <span aria-hidden className="absolute bottom-3 right-4 font-mono text-[10.5px] uppercase tracking-[0.14em] text-[#005038]/60 md:bottom-5 md:right-6">
        #1A9A5B
      </span>
    </div>
  );
}

/** El logo nuevo (horizontal, verde y antracita), para dibujarse al aparecer. */
export function LogoDibujado({ alt }: { alt: string }) {
  const [, , w, h] = SIMBOLO.viewBox.split(" ").map(Number);
  const [, , lw, lh] = LOGOTIPO.viewBox.split(" ").map(Number);
  const alto = h * 0.568;
  const s = alto / lh;
  const hueco = h * 0.556;
  const total = w + hueco + lw * s;
  return (
    <svg data-dg-dibuja viewBox={`0 0 ${total} ${h}`} role="img" aria-label={alt} className="w-[78%] overflow-visible">
      {SIMBOLO.paths.map((d) => (
        <path key={d} className="dg-relleno" d={d} fill="#1A9A5B" />
      ))}
      {SIMBOLO.paths.map((d) => (
        <path key={`t${d}`} className="dg-trazo" d={d} style={{ stroke: "#1A9A5B" }} />
      ))}
      <g transform={`translate(${w + hueco} ${(h - alto) / 2}) scale(${s})`}>
        <g data-dg-logotipo fill="#1E1E1E">
          {LOGOTIPO.paths.map((d) => (
            <path key={d} d={d} />
          ))}
        </g>
      </g>
    </svg>
  );
}

/**
 * Un vídeo de mockup (la web nueva o el portal dentro de la pantalla de la
 * foto). Mudo y en bucle; AnimacionesDG lo reproduce solo cuando se ve.
 */
export function VideoDG({ src, poster, alt, className = "" }: { src: string; poster: string; alt: string; className?: string }) {
  return (
    <video
      data-dg-video
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={alt}
      className={`dg-video ${className}`}
      style={{ backgroundImage: `url(${poster})` }}
    />
  );
}
