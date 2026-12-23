"use client";

import { PortadaVideo } from "@/components/v2/servicio/PortadaVideo";
import { sonarClic, sonarHover } from "@/lib/v2/ui-sound";
import { Play } from "lucide-react";
import { useRef, useState } from "react";

type Props = { archivo: string; duracion: string; etiqueta: string; escenas: { segundo: number; titulo: string }[] };

export function Reproductor({ archivo, duracion, etiqueta, escenas }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [activo, setActivo] = useState(false);
  const base = "/videos/proyectos/" + archivo;

  function reproducir(segundo: number) {
    const video = ref.current;
    if (!video) return;
    sonarClic("select");
    video.currentTime = segundo;
    setActivo(true);
    video.play().then(() => video.focus({ preventScroll: true })).catch((error) => {
      if (error.name !== "AbortError") setActivo(false);
    });
  }

  return (
    <div>
      <div className="@container/pelicula relative aspect-video overflow-hidden rounded-[8px] border border-[var(--v2-line)] bg-black">
        <video
          ref={ref}
          aria-label={etiqueta}
          className="block h-full w-full"
          poster={base + ".webp"}
          src={base + ".mp4"}
          preload="none"
          playsInline
          controls={activo}
          onPlay={(event) => {
            const actual = event.currentTarget;
            actual.closest("section")?.querySelectorAll("video").forEach((video) => {
              if (video !== actual) video.pause();
            });
          }}
          onEnded={(event) => {
            setActivo(false);
            event.currentTarget.load();
          }}
        />
        {!activo && (
          <button
            type="button"
            className="group absolute inset-0 flex items-end justify-between focus-visible:outline-2 focus-visible:-outline-offset-4"
            aria-label={etiqueta}
            onPointerEnter={(e) => e.pointerType === "mouse" && sonarHover(0)}
            onClick={() => reproducir(0)}
          >
            <PortadaVideo>{duracion}</PortadaVideo>
          </button>
        )}
      </div>
      <div className="mt-2 grid grid-cols-4 gap-1.5 sm:gap-2">
        {escenas.map(({ segundo, titulo }) => {
          const tiempo = [Math.floor(segundo / 60), segundo % 60].map(n => String(n).padStart(2, "0")).join(":");
          return (
            <button type="button" key={segundo} onClick={() => reproducir(segundo)}
              aria-label={etiqueta + " · " + tiempo + " · " + titulo}
              className="group relative min-h-11 overflow-hidden rounded-md bg-black text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v2-accent)]">
              <img src={base + "-" + segundo + ".webp"} alt="" width={384} height={216} loading="lazy"
                className="h-full w-full object-cover opacity-85 motion-safe:transition-transform motion-safe:duration-[900ms] motion-safe:ease-[var(--v2-ease)] motion-safe:group-hover:scale-[1.03]" />
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/90 to-transparent px-1.5 pt-4 pb-1 text-[11px] sm:px-2 sm:pb-2">
                <Play size={11} fill="currentColor" />
                <span className="font-mono">{tiempo}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
