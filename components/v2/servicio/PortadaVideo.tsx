import { Play } from "lucide-react";

/** Controles sobre la miniatura, compartidos por testimonios y vídeos de proyecto. */
export function PortadaVideo({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <span
        aria-hidden
        className="absolute left-1/2 top-1/2 flex size-20 @max-[540px]/pelicula:size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-black motion-safe:transition-[background-color,color,transform] duration-300 motion-safe:group-hover:scale-105 group-hover:bg-[var(--v2-accent)] group-hover:text-white"
      >
        <Play size={24} fill="currentColor" className="ml-1 @max-[540px]/pelicula:ml-0.5 @max-[540px]/pelicula:size-4" />
      </span>
      <span className="absolute bottom-5 left-5 @max-[540px]/pelicula:bottom-3 @max-[540px]/pelicula:left-3 inline-flex items-center gap-1.5 bg-black/55 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-white">
        <Play size={10} fill="currentColor" /> {children}
      </span>
    </>
  );
}
