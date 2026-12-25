import { getTranslations } from "next-intl/server";
import { TOOL_LOGOS } from "@/lib/tool-logos";
import { sinBarras } from "@/lib/v2/texto";

type Grupo = { name: string; tools: string[] };

/**
 * Dos tarjetas con borde, lado a lado: el portal de cliente (lo que nos
 * diferencia) y las herramientas con las que construimos. Textos de
 * clientPortal.* y proceso.stack.*.
 */
export async function CardsPair({ locale, ns }: { locale: string; ns?: string }) {
  const portal = await getTranslations({ locale, namespace: "clientPortal" });
  const stack = await getTranslations({ locale, namespace: "proceso.stack" });
  const tp = ns ? await getTranslations({ locale, namespace: `${ns}.portal` }) : portal;
  const ts = ns ? await getTranslations({ locale, namespace: `${ns}.tecnologias` }) : stack;
  const grupos = stack.raw("groups") as Grupo[];
  const herramientas = grupos.flatMap((g) => g.tools).filter((n) => TOOL_LOGOS[n]);
  // Compartir las filas alinea la captura y la tabla aunque un texto ocupe más líneas.
  const tarjeta = "flex flex-col md:row-span-2 md:grid md:grid-rows-subgrid";

  return (
    <section className="v2-frame">
      <div className="v2-rail grid grid-cols-1 md:grid-cols-2">
        <span aria-hidden data-draw className="pointer-events-none absolute left-0 right-0 top-0 h-px bg-[var(--v2-line)]" />
        {/* Portal de cliente */}
        <article className={`${tarjeta} border-b border-[var(--v2-line)] md:border-b-0 md:border-r`} data-reveal>
          <div className="flex flex-col gap-4 p-6 md:p-10">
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
          <div className="mt-auto border-t border-[var(--v2-line)]">
            <img src="/images/portal-cliente-mockup.webp" alt={portal("mockup.alt")} width={2400} height={1350} loading="lazy" className="block h-auto w-full" />
          </div>
        </article>

        {/* Herramientas */}
        <article className={tarjeta} data-reveal>
          <div className="flex flex-col gap-4 p-6 md:p-10">
            <span className="v2-label">{sinBarras(ts("label"))}</span>
            <h3 className="text-balance text-[28px] font-medium leading-[1.1] tracking-[-0.02em] md:text-[34px]">{ts("title")}</h3>
            <p className="max-w-[460px] text-[15px] leading-[1.55] text-[var(--v2-muted)]">{ts("sub")}</p>
          </div>
          <ul className="grid grid-cols-3 gap-px border-t border-[var(--v2-line)] bg-[var(--v2-line)] sm:grid-cols-5">
            {herramientas.map((n) => (
              <li
                key={n}
                className="group flex aspect-square flex-col items-center justify-center gap-2 bg-[var(--v2-bg)] text-[var(--v2-muted)] transition-colors hover:text-[var(--v2-text)] md:aspect-auto"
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
