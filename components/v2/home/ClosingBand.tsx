"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/navigation";
import { sonarClic } from "@/lib/v2/ui-sound";
import { huecosLibres, mesDeInicio } from "@/lib/booking";
import { projects } from "@/lib/projects";

/**
 * Cierre antes del footer. En portada y en BePartners va sin tarjeta y la tira
 * llega hasta las dos líneas laterales. El resto de páginas conserva la tarjeta.
 */

// Los casos con portada que ya se pueden enseñar. Digital Green va detrás de
// Borrell Piñol para que no quede al lado de FlyLead (decisión de Antonio).
const CASOS = (() => {
  const lista = projects.filter((p) => p.cover && !p.comingSoon);
  const dg = lista.findIndex((p) => p.slug === "digital-green");
  if (dg < 0) return lista;
  const [caso] = lista.splice(dg, 1);
  const tras = lista.findIndex((p) => p.slug === "borrell-pinol");
  lista.splice(tras < 0 ? Math.floor(lista.length / 2) : tras + 1, 0, caso);
  return lista;
})();

export function ClosingBand({
  ns = "v2Cierre",
  hrefIntro = "/intro",
  integrado = false,
  junta = false,
}: {
  ns?: string;
  hrefIntro?: React.ComponentProps<typeof Link>["href"];
  integrado?: boolean;
  /** Integrado, con el mismo aire que las secciones de BePartners. */
  junta?: boolean;
}) {
  const intro = useTranslations(ns);
  const t = useTranslations("v2Cierre");
  const tv = useTranslations("v2");
  const locale = useLocale();

  return (
    <section id={integrado ? "hablemos" : undefined} className="v2-frame scroll-mt-24">
      <div className="v2-rail">
        <span aria-hidden data-draw className="pointer-events-none absolute left-0 right-0 top-0 h-px bg-[var(--v2-line)]" />
        <div className={integrado ? (junta ? "pb-14 lg:pb-16" : "pb-14 md:pb-20") : "px-3 py-14 md:px-8 md:py-20"}>
          <div className={integrado ? "cierre-integrado" : "cierre-tarjeta"}>
            <div className={`relative z-[1] flex flex-col items-center gap-7 px-6 text-center ${junta ? "pt-14 lg:pt-16" : "pt-16 md:pt-24"}`}>
              <h2
                className="max-w-[900px] text-[clamp(34px,8.5vw,44px)] font-medium leading-[1.04] tracking-[-0.04em] sm:text-[48px] lg:text-[56px]"
                data-reveal
              >
                {intro("title_part1")}
                {/* La cursiva y el punto, siempre juntos. */}
                <span className="whitespace-nowrap">
                  <em className="v2-cursiva text-[var(--cierre-acento)]">{intro("title_emphasis")}</em>
                  {intro("title_part2")}
                </span>
              </h2>
              <p className="max-w-[460px] text-[17px] leading-[1.55] text-[var(--cierre-tenue)]" data-reveal>
                {intro("sub")}
              </p>

              {/* Los mismos botones que el hero: sin flecha, a todo el ancho en el móvil. */}
              <div className="mt-1 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center" data-reveal>
                <Link href={hrefIntro} className="v2-btn v2-btn--primary h-12 w-full sm:h-[46px] sm:w-auto" onClick={() => sonarClic("select")}>
                  {t("cta")}
                </Link>
                <Link href="/contact" className="v2-btn v2-btn--ghost h-12 w-full sm:h-[46px] sm:w-auto">
                  {t("ctaSecundario")}
                </Link>
              </div>

              <span className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--cierre-tenue)]" data-reveal>
                <span className="booking-dot" aria-hidden />
                {tv("heroLabel", { mes: mesDeInicio(locale), n: huecosLibres() })}
              </span>
            </div>

            {/* La tira de casos: pasa sola, se para al pasar el ratón. */}
            {CASOS.length > 0 && (
              <div className={`cierre-tira relative z-[1] ${junta ? "mt-12 lg:mt-14" : "mt-14 md:mt-20"}`} aria-label={t("casosLabel")}>
                <div className="cierre-tira-pista">
                  {[...CASOS, ...CASOS].map((p, i) => (
                    <Link
                      key={`${p.slug}-${i}`}
                      href={{ pathname: "/work/[slug]", params: { slug: p.slug } }}
                      className="cierre-caso"
                      aria-hidden={i >= CASOS.length ? true : undefined}
                      tabIndex={i >= CASOS.length ? -1 : undefined}
                    >
                      {/* Sin alt: el nombre ya va escrito al lado, dentro del mismo enlace. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.cover} alt="" loading="lazy" draggable={false} />
                      <span className="cierre-caso-nombre">{p.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
