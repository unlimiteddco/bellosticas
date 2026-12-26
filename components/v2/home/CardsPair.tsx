import { getTranslations } from "next-intl/server";
import { TOOL_LOGOS } from "@/lib/tool-logos";
import { sinBarras } from "@/lib/v2/texto";

type Grupo = { name: string; tools: string[] };

/**
 * Portal y herramientas. En la portada comparten bordes y en las páginas
 * locales usamos la composición abierta del bloque de proceso.
 */
export async function CardsPair({ locale, ns, abierta = false }: { locale: string; ns?: string; abierta?: boolean }) {
  const portal = await getTranslations({ locale, namespace: "clientPortal" });
  const stack = await getTranslations({ locale, namespace: "proceso.stack" });
  const tp = ns ? await getTranslations({ locale, namespace: `${ns}.portal` }) : portal;
  const ts = ns ? await getTranslations({ locale, namespace: `${ns}.tecnologias` }) : stack;
  const grupos = stack.raw("groups") as Grupo[];
  const herramientas = grupos.flatMap((g) => g.tools).filter((n) => TOOL_LOGOS[n]);
  // Compartir las filas alinea la captura y la tabla aunque un texto ocupe más líneas.
  const columnas = abierta ? "v2-local-columnas lg:gap-y-0" : "grid grid-cols-1 md:grid-cols-2";
  const tarjeta = abierta
    ? "flex flex-col lg:row-span-2 lg:grid lg:grid-rows-subgrid"
    : "flex flex-col md:row-span-2 md:grid md:grid-rows-subgrid";
  const texto = `flex flex-col gap-4 ${abierta ? "pb-8 lg:pb-10" : "p-6 md:p-10"}`;

  return (
    <section className="v2-frame">
      <div className={`v2-rail ${columnas}`}>
        <span aria-hidden data-draw className="pointer-events-none absolute left-0 right-0 top-0 h-px bg-[var(--v2-line)]" />
        {/* Portal de cliente */}
        <article className={`${tarjeta} ${abierta ? "" : "border-b border-[var(--v2-line)] md:border-b-0 md:border-r"}`} data-reveal>
          <div className={texto}>
            <span className="v2-label">{sinBarras(tp("label"))}</span>
            <h3 className="text-balance text-[28px] font-medium leading-[1.1] tracking-[-0.02em] md:text-[34px]">
              {tp("title_part1")}
              <em className="v2-cursiva text-[var(--v2-accent)]">{tp("title_emphasis")}</em>
              {tp("title_part2")}
            </h3>
            <p className="max-w-[460px] text-[15px] leading-[1.55] text-[var(--v2-muted)]">{tp("sub")}</p>
          </div>
          {/* El portal de verdad (con un cliente inventado), en el mismo
              mockup sobre degradado que los casos. */}
          <div className={abierta ? "mt-auto overflow-hidden rounded-[8px]" : "mt-auto border-t border-[var(--v2-line)]"}>
            <img src="/images/portal-cliente-mockup.webp" alt={portal("mockup.alt")} width={2400} height={1350} loading="lazy" className="block h-auto w-full" />
          </div>
        </article>

        {/* Herramientas */}
        <article className={tarjeta} data-reveal>
          <div className={texto}>
            <span className="v2-label">{sinBarras(ts("label"))}</span>
            <h3 className="text-balance text-[28px] font-medium leading-[1.1] tracking-[-0.02em] md:text-[34px]">{ts("title")}</h3>
            <p className="max-w-[460px] text-[15px] leading-[1.55] text-[var(--v2-muted)]">{ts("sub")}</p>
          </div>
          <ul className={`grid grid-cols-3 sm:grid-cols-5 ${abierta ? "rounded-[8px] bg-[var(--v2-bg-2)] px-1 py-3" : "gap-px border-t border-[var(--v2-line)] bg-[var(--v2-line)]"}`}>
            {herramientas.map((n) => (
              <li
                key={n}
                className={`group flex flex-col items-center justify-center gap-2 text-[var(--v2-muted)] transition-colors hover:text-[var(--v2-text)] ${abierta ? "min-h-20 lg:min-h-0" : "aspect-square bg-[var(--v2-bg)] md:aspect-auto"}`}
              >
                <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor" aria-hidden>
                  <path d={TOOL_LOGOS[n]} />
                </svg>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] md:max-lg:text-[9px]">{n}</span>
              </li>
            ))}
          </ul>
        </article>
      </div>
    </section>
  );
}
