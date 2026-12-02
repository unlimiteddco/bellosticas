"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { TestimonialLightbox, type LightboxVideo } from "@/components/sections/TestimonialLightbox";
import { TESTIMONIAL_MEDIA } from "@/lib/testimonial-media";
import { sonarClic, sonarHover } from "@/lib/v2/ui-sound";
import type { VideoCliente } from "@/components/v2/clientes/VideosClientes";

export type FraseCliente = {
  key: string;
  name: string;
  role: string;
  company: string;
  quote: string;
  cara?: string;
};

/**
 * Los vídeos y las frases de clientes en un solo muro, como las tarjetas de la
 * home: rejilla de líneas finas, los vídeos ocupan dos filas y las frases
 * escritas rellenan los huecos. El orden (vídeo, frase, vídeo, frase, frase,
 * vídeo…) deja los vídeos en tablero en 3 columnas.
 */
export function MuroClientes({
  videos,
  frases,
  etiqueta,
}: {
  videos: VideoCliente[];
  frases: FraseCliente[];
  etiqueta: string;
}) {
  const [abierto, setAbierto] = useState<LightboxVideo | null>(null);

  // Intercala: V T V T T V T T T … (el resto de frases al final).
  const patron = ["v", "t", "v", "t", "t", "v", "t", "t", "t"];
  const vs = [...videos];
  const ts = [...frases];
  const celdas: ({ tipo: "v"; v: VideoCliente } | { tipo: "t"; f: FraseCliente })[] = [];
  for (const p of patron) {
    if (p === "v" && vs.length) celdas.push({ tipo: "v", v: vs.shift()! });
    else if (p === "t" && ts.length) celdas.push({ tipo: "t", f: ts.shift()! });
  }
  vs.forEach((v) => celdas.push({ tipo: "v", v }));
  ts.forEach((f) => celdas.push({ tipo: "t", f }));

  return (
    <>
      <div className="grid grid-flow-row-dense grid-cols-1 gap-px border-t border-[var(--v2-line)] bg-[var(--v2-line)] md:grid-cols-2 lg:grid-cols-3 md:auto-rows-[minmax(260px,auto)]">
        {celdas.map((c, i) => {
          if (c.tipo === "v") {
            const v = c.v;
            const media = TESTIMONIAL_MEDIA[v.id];
            return (
              <button
                key={v.id}
                type="button"
                onPointerEnter={(e) => e.pointerType === "mouse" && sonarHover(i)}
                onClick={() => {
                  sonarClic("open");
                  setAbierto({
                    videoSrc: media.video,
                    posterSrc: media.poster,
                    name: v.name,
                    role: v.role,
                    company: v.company,
                    chapters: media.chapters,
                  });
                }}
                aria-label={`${etiqueta} · ${v.name}`}
                className="group relative block aspect-[4/5] overflow-hidden bg-[var(--v2-band)] text-left md:row-span-2 md:aspect-auto md:min-h-[520px]"
                data-reveal
              >
                <img
                  src={media.cardPoster ?? media.poster}
                  alt=""
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover object-[50%_22%] transition-transform duration-[900ms] ease-[var(--v2-ease)] group-hover:scale-[1.03]"
                />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                <span className="absolute left-6 top-6 inline-flex items-center gap-1.5 bg-black/55 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-white md:left-8 md:top-8">
                  <Play size={10} fill="currentColor" /> {etiqueta}
                </span>
                {/* Play en el centro: se rellena de rojo al pasar el ratón. */}
                <span
                  aria-hidden
                  className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[var(--v2-band)] transition-[background-color,color,transform] duration-300 group-hover:scale-105 group-hover:bg-[var(--v2-accent)] group-hover:text-white"
                >
                  <Play size={20} fill="currentColor" className="ml-0.5" />
                </span>
                <span className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-6 text-white md:p-8">
                  <span className="text-[20px] font-medium leading-[1.3] tracking-[-0.01em] md:text-[22px]">
                    “{v.quote}”
                  </span>
                  <span className="border-t border-white/20 pt-4 text-[13px] text-white/75">
                    <strong className="font-medium text-white">{v.name}</strong> · {v.role} · {v.company}
                  </span>
                </span>
              </button>
            );
          }
          const f = c.f;
          return (
            <figure
              key={f.key}
              className="flex flex-col justify-between gap-8 bg-[var(--v2-bg)] p-6 md:p-8"
              data-reveal
            >
              <span className="v2-label">{f.company}</span>
              <blockquote className="text-[19px] leading-[1.4] tracking-[-0.01em] md:text-[20px]">“{f.quote}”</blockquote>
              <figcaption className="flex items-center gap-3">
                {f.cara ? (
                  <img src={f.cara} alt="" width={36} height={36} loading="lazy" className="h-9 w-9 rounded-full object-cover" />
                ) : (
                  <span
                    aria-hidden
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--v2-hover)] text-[13px] font-medium"
                  >
                    {f.name
                      .split(" ")
                      .map((x) => x[0])
                      .slice(0, 2)
                      .join("")}
                  </span>
                )}
                <span className="flex flex-col">
                  <span className="text-[14px] font-medium">{f.name}</span>
                  <span className="text-[12.5px] text-[var(--v2-muted)]">
                    {f.role} · {f.company}
                  </span>
                </span>
              </figcaption>
            </figure>
          );
        })}
      </div>
      <TestimonialLightbox video={abierto} onClose={() => setAbierto(null)} />
    </>
  );
}
