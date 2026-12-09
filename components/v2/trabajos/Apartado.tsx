import { LineaArriba } from "@/components/v2/servicio/Secciones";

/** Un apartado numerado del caso: el título a la izquierda (se queda a la vista), el contenido a la derecha. */
export function Apartado({ n, titulo, children }: { n: string; titulo: string; children: React.ReactNode }) {
  return (
    <section className="v2-frame">
      <div className="v2-rail grid grid-cols-1 lg:grid-cols-12">
        <LineaArriba />
        <div className="border-b border-[var(--v2-line)] px-6 py-8 md:px-10 lg:col-span-4 lg:border-b-0 lg:border-r lg:py-16">
          <div className="flex items-baseline gap-3 lg:sticky lg:top-28" data-reveal>
            <span className="font-mono text-[11px] text-[var(--v2-accent)]">{n}</span>
            <h2 className="text-[26px] font-medium tracking-[-0.025em] md:text-[30px]">{titulo}</h2>
          </div>
        </div>
        <div className="flex flex-col gap-8 px-6 py-8 md:px-10 lg:col-span-8 lg:py-16" data-reveal>
          {children}
        </div>
      </div>
    </section>
  );
}
