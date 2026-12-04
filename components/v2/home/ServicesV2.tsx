"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/navigation";
import { services } from "@/lib/services";
import { MEDIA } from "@/components/sections/Services";
import { sonarClic, sonarHover } from "@/lib/v2/ui-sound";
import { posterDe } from "@/lib/v2/videos-casos";
import { sinBarras } from "@/lib/v2/texto";
import { useCerca } from "@/lib/v2/use-cerca";

type Destino = React.ComponentProps<typeof Link>["href"];

/**
 * Servicios en acordeón numerado, separados por líneas. Los textos, bullets y
 * piezas visuales son los de la home actual (services.*, MEDIA); aquí solo
 * cambia la forma. Uno abierto a la vez; el alto se anima con la rejilla
 * 0fr → 1fr, que no necesita medir nada.
 */
// Los servicios que ya tienen su página en la V2; el resto, a la de siempre.
const V2: Record<string, Destino> = {
  "desarrollo-web": "/services/desarrollo-web",
  ecommerce: "/services/ecommerce",
  "aplicaciones-web": "/services/aplicaciones-web",
  automatizaciones: "/services/automatizaciones",
  migraciones: "/services/migraciones",
  "white-label": "/services/white-label",
};

export function ServicesV2() {
  const t = useTranslations("services");
  const [abierto, setAbierto] = useState(0);
  const filasRef = useRef<(HTMLLIElement | null)[]>([]);
  // Ni el vídeo ni las imágenes de los servicios se piden hasta que la sección
  // se acerca a la pantalla: está lejos del hero y se comía el ancho de banda
  // de la carga.
  const [seccionRef, cerca] = useCerca<HTMLElement>();

  const filas = [
    {
      clave: "marca",
      titulo: t("acc.brand.title"),
      descripcion: t("acc.brand.description"),
      puntos: t.raw("acc.brand.bullets") as string[],
      // La única con página propia en la V2 (de momento solo existe aquí).
      href: "/services/brand-identity" as Destino | null,
    },
    ...services.map((s) => ({
      clave: s.titleKey as string,
      titulo: t(`items.${s.titleKey}.title`),
      descripcion: t(`items.${s.titleKey}.description`),
      puntos: t.raw(`acc.bullets.${s.titleKey}`) as string[],
      // Las que ya tienen página en la V2 llevan a ella; el resto, a la de siempre.
      href: (V2[s.slug] ?? (s.hasPage ? `/services/${s.slug}` : null)) as Destino | null,
    })),
  ];

  // En el móvil, al abrir un servicio la página baja (o sube) hasta él, para
  // que se lea desde el título y no haya que buscarlo. Se calcula dónde quedará
  // cuando acabe la animación: si el que estaba abierto queda por encima, se
  // cierra a la vez y hay que descontar lo que medía. El desplazamiento va a la
  // par que la apertura, sin esperar a que termine.
  // En el móvil, al abrir un servicio la página baja (o sube) hasta su fila.
  // No vale el scroll suave del navegador: el panel que se cierra encima
  // cambia de altura durante 450 ms, el destino se mueve mientras tanto y el
  // anclaje de scroll del navegador corrige a la vez, y se peleaban (el salto
  // raro). Aquí se recalcula en cada fotograma dónde acabará la fila y se
  // apaga el anclaje mientras dura.
  const animRef = useRef(0);
  const llevarA = (i: number) => {
    if (!window.matchMedia("(max-width: 767px)").matches) return;
    const fila = filasRef.current[i];
    if (!fila) return;
    const cab = document.querySelector<HTMLElement>(".v2-header");
    const destino = () => {
      // Sin contar el desplazamiento de la entrada (data-reveal), que en las
      // filas aún no reveladas mueve la caja unos píxeles.
      const entrada = new DOMMatrix(getComputedStyle(fila).transform).m42;
      // Bajo la cabecera fija (y la franja de aviso, si la hay).
      const tapa = cab ? (parseFloat(getComputedStyle(cab).top) || 0) + cab.offsetHeight : 0;
      // Lo que aún le queda por cerrarse al panel de arriba: se descuenta ya,
      // para ir derechos a donde quedará la fila y no pasarse y volver.
      const porCerrar = filasRef.current
        .slice(0, i)
        .reduce((suma, li) => suma + (li?.querySelector("[id^='v2-serv-']")?.getBoundingClientRect().height ?? 0), 0);
      return Math.max(0, fila.getBoundingClientRect().top - entrada + window.scrollY - tapa - porCerrar);
    };
    cancelAnimationFrame(animRef.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Sin animación: se espera a que el panel de arriba termine de cerrarse.
      window.setTimeout(() => window.scrollTo({ top: destino(), behavior: "auto" }), 470);
      return;
    }
    const raiz = document.documentElement;
    raiz.style.overflowAnchor = "none";
    const desde = window.scrollY;
    const t0 = performance.now();
    const DURA = 600;
    const curva = (x: number) => 1 - Math.pow(1 - x, 3);
    // Si la persona toca o rueda, se le deja el control.
    const soltar = () => {
      cancelAnimationFrame(animRef.current);
      raiz.style.overflowAnchor = "";
      window.removeEventListener("touchstart", soltar);
      window.removeEventListener("wheel", soltar);
    };
    window.addEventListener("touchstart", soltar, { passive: true });
    window.addEventListener("wheel", soltar, { passive: true });
    const paso = (ahora: number) => {
      const x = Math.min(1, (ahora - t0) / DURA);
      window.scrollTo({ top: desde + (destino() - desde) * curva(x), behavior: "instant" });
      if (x < 1) animRef.current = requestAnimationFrame(paso);
      else soltar();
    };
    animRef.current = requestAnimationFrame(paso);
  };
  useEffect(() => () => cancelAnimationFrame(animRef.current), []);

  return (
    <section id="servicios" ref={seccionRef} className="v2-frame scroll-mt-20">
      <div className="v2-rail">
        <span aria-hidden data-draw className="pointer-events-none absolute left-0 right-0 top-0 h-px bg-[var(--v2-line)]" />
        <div className="mx-auto flex max-w-[720px] flex-col items-center gap-5 px-6 py-20 text-center lg:py-24">
          <span className="v2-label" data-reveal>
            {sinBarras(t("label"))}
          </span>
          <h2 className="v2-h2" data-reveal>
            {t("title_part1")}
            <em className="v2-cursiva text-[var(--v2-accent)]">{t("title_emphasis")}</em>
            {t("title_part2")}
          </h2>
          <p className="max-w-[520px] text-[16px] leading-[1.55] text-[var(--v2-muted)]" data-reveal>
            {t("sub")}
          </p>
        </div>

        <ul className="border-t border-[var(--v2-line)]">
          {filas.map((f, i) => {
            const on = abierto === i;
            const media = MEDIA[f.clave];
            return (
              <li
                key={f.clave}
                ref={(el) => {
                  filasRef.current[i] = el;
                }}
                className="border-b border-[var(--v2-line)]"
                data-reveal
              >
                <button
                  type="button"
                  aria-expanded={on}
                  aria-controls={`v2-serv-${f.clave}`}
                  onPointerEnter={(e) => e.pointerType === "mouse" && sonarHover(i)}
                  onClick={() => {
                    sonarClic(on ? "close" : "open", i);
                    if (!on) llevarA(i);
                    setAbierto(on ? -1 : i);
                  }}
                  className="group flex w-full items-center gap-5 px-6 py-6 text-left md:gap-10 md:px-10 md:py-7"
                >
                  <span
                    className={`w-10 shrink-0 font-mono text-[15px] transition-colors md:w-16 md:text-[17px] ${
                      on ? "text-[var(--v2-accent)]" : "text-[var(--v2-muted)] group-hover:text-[var(--v2-accent)]"
                    }`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className="flex-1 text-[24px] font-medium leading-[1.1] tracking-[-0.02em] md:text-[38px]">{f.titulo}</span>
                  <span
                    aria-hidden
                    className={`relative h-5 w-5 shrink-0 transition-transform duration-500 ease-[var(--v2-ease)] ${on ? "rotate-45" : "group-hover:rotate-90"}`}
                  >
                    <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[var(--v2-accent)]" />
                    <span className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[var(--v2-accent)]" />
                  </span>
                </button>

                <div
                  id={`v2-serv-${f.clave}`}
                  className="grid transition-[grid-template-rows] duration-[450ms] ease-[var(--v2-ease)]"
                  style={{ gridTemplateRows: on ? "1fr" : "0fr" }}
                >
                  <div className="overflow-hidden" inert={!on}>
                    <div
                      className={`grid grid-cols-1 gap-8 px-6 pb-10 transition-[opacity,transform] duration-500 md:grid-cols-12 md:px-10 ${
                        on ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"
                      }`}
                    >
                      <div className="md:col-span-6 md:col-start-1">
                        <div className="relative aspect-[16/10] overflow-hidden border border-[var(--v2-line)] bg-[var(--v2-bg-2)]">
                          {media?.video ? (
                            <video
                              src={on && cerca ? media.video : undefined}
                              poster={cerca ? posterDe(media.video) : undefined}
                              autoPlay
                              muted
                              loop
                              playsInline
                              className="absolute inset-0 h-full w-full object-cover"
                            />
                          ) : media?.img ? (
                            <img src={cerca ? media.img : undefined} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                          ) : null}
                        </div>
                      </div>
                      <div className="flex flex-col gap-6 md:col-span-5 md:col-start-8">
                        <p className="text-[17px] leading-[1.55]">{f.descripcion}</p>
                        <ul className="flex flex-col">
                          {f.puntos.map((x) => (
                            <li key={x} className="flex items-center gap-3 border-t border-[var(--v2-line)] py-2.5 text-[14.5px] text-[var(--v2-muted)]">
                              <span className="h-1 w-1 shrink-0 bg-[var(--v2-accent)]" />
                              {x}
                            </li>
                          ))}
                        </ul>
                        {f.href && (
                          <Link href={f.href} className="v2-link mt-auto self-start" onClick={() => sonarClic("select")}>
                            {t("acc.link")} <ArrowUpRight size={14} className="text-[var(--v2-accent)]" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
