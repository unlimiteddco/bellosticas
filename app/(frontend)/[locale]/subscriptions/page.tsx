import type { Metadata } from "next";
import { ArrowRight, Check, Star } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ServicioJsonLd } from "@/components/seo/ServicioJsonLd";
import { ClosingBand } from "@/components/v2/home/ClosingBand";
import { FaqV2 } from "@/components/v2/home/FaqV2";
import { CARAS } from "@/components/v2/home/ProofRow";
import { PaginaServicio } from "@/components/v2/servicio/PaginaServicio";
import { Cabecera, LineaArriba } from "@/components/v2/servicio/Secciones";
import { getProjects } from "@/lib/cms/projects";
import { Link } from "@/navigation";
import { Aval } from "./Aval";
import { Cercania } from "./Cercania";
import { Clientes } from "./Clientes";
import { Pasos } from "./Pasos";
import { Pelicula } from "./Pelicula";
import { Precio, type Plan } from "./Precio";
import { Servicios } from "./Servicios";
import { TableroVivo } from "./TableroVivo";
import s from "./partner.module.css";

/*
 * BePartners, la suscripción del estudio: un equipo que trabaja como parte de
 * la empresa del cliente. En la portada, clientes del estudio (que confían en
 * nosotros, no suscriptores: no decirlo) y el vídeo que lo explica (en inglés, una
 * demostración del tablero); luego el trato (las llamadas, con quién hablas), lo
 * que hacemos y cómo se pide, con escenas que lo cuentan por pasos (Escena.tsx).
 * Las tarjetas, etiquetas y botones tienen el aspecto de los del portal.
 * BePartners aún no tiene logotipo: el nombre va siempre como texto. Los textos:
 * messages → v2Suscripciones; el precio y lo que incluye salen de v2Precios, para
 * que haya una sola cifra en toda la web.
 */
const ns = "v2Suscripciones";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: ns });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function Suscripciones({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: ns });
  const tc = await getTranslations({ locale, namespace: "v2Cierre" });
  const cita = await getTranslations({ locale, namespace: "shortTestimonials.items.t1" });
  const tCerca = await getTranslations({ locale, namespace: `${ns}.cerca` });
  const tPedir = await getTranslations({ locale, namespace: `${ns}.pedir` });
  const tPasos = await getTranslations({ locale, namespace: `${ns}.pasos` });
  const tPrecio = await getTranslations({ locale, namespace: `${ns}.precio` });
  const precios = await getTranslations({ locale, namespace: "v2Precios.suscripciones" });
  const plan = (precios.raw("grupos") as { items: (Plan & { id: string })[] }[]).flatMap((g) => g.items).find((x) => x.id === "partner")!;
  const llamada = { pathname: "/intro" as const, query: { interes: plan.nombre } };

  return (
    <PaginaServicio locale={locale} proyectos={await getProjects(locale)}>
      <ServicioJsonLd locale={locale} ns={ns} ruta="/subscriptions" />
      <div className={s.pagina}>
        <section className="v2-frame">
          {/* Van en el orden en que se ven en el móvil; en ancho, Clientes se
              coloca a los lados del texto. */}
          <div className={s.portada}>
            <p className="v2-hero-in v2-label">{t("hero.label")}</p>
            <h1 className="v2-hero-in v2-hero-lcp v2-h1" style={{ animationDelay: "80ms" }}>
              <span className="block">{t("hero.line1")}</span>{" "}
              <span className="block">
                {t("hero.line2_pre")}
                <span className="whitespace-nowrap">
                  <em className="v2-cursiva text-[var(--v2-accent)]">{t("hero.line2_em")}</em>
                  {t("hero.line2_post")}
                </span>
              </span>
            </h1>
            <p className="v2-hero-in max-w-[580px] text-balance text-[17px] leading-[1.55] text-[var(--v2-muted)]" style={{ animationDelay: "160ms" }}>
              {t("hero.sub")}
            </p>
            <div className="v2-hero-in mt-1 flex w-full flex-col gap-3 sm:w-auto sm:flex-row" style={{ animationDelay: "220ms" }}>
              <Link href={llamada} className="v2-btn v2-btn--primary h-12 w-full sm:h-[46px] sm:w-auto">
                {tc("cta")}
              </Link>
              <a href="#precio" className="v2-btn v2-btn--ghost h-12 w-full sm:h-[46px] sm:w-auto">
                {t("hero.ctaPrecio")}
              </a>
            </div>
            <Link href="/clients" className={`${s.confianza} v2-hero-in`} style={{ animationDelay: "280ms" }}>
              <span className={s.caras} aria-hidden>
                {CARAS.map((src) => (
                  <img key={src} src={src} alt="" width={38} height={38} />
                ))}
              </span>
              <span>
                <strong>{t("confianza.titulo")}</strong>
                <span>
                  {t("confianza.proyectos")} <i aria-hidden>·</i> <Star size={13} fill="currentColor" strokeWidth={0} aria-hidden /> {t("confianza.google")}
                </span>
              </span>
            </Link>
          </div>
          <div className={`${s.escenario} v2-hero-in`} style={{ animationDelay: "300ms" }}>
            {/* El vídeo está en español: en inglés sigue el tablero que se mueve. */}
            {locale === "es" ? <Pelicula /> : <TableroVivo />}
            <ul className={s.datos}>
              {(t.raw("hero.datos") as string[]).map((x) => (
                <li key={x}>
                  <Check size={15} strokeWidth={2.5} aria-hidden />
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <Clientes />
        </section>

        <section className="v2-frame">
          <div className="v2-rail">
            <LineaArriba />
            <Aval locale={locale} />
          </div>
        </section>

        <section className="v2-frame">
          <div className="v2-rail">
            <LineaArriba />
            <Cabecera t={tCerca} junta />
            <Cercania locale={locale} />
          </div>
        </section>

        <section className="v2-frame">
          <div className="v2-rail">
            <LineaArriba />
            <Cabecera t={tPedir} junta />
            <Servicios />
          </div>
        </section>

        <section className="v2-frame">
          <div className="v2-rail">
            <LineaArriba />
            <Cabecera t={tPasos} junta />
            <Pasos locale={locale} />
          </div>
        </section>

        <section className="v2-frame">
          <div className="v2-rail">
            <LineaArriba />
            <figure className={s.cita} data-reveal>
              <blockquote>“{cita("quote")}”</blockquote>
              <figcaption>
                <img src="/caras/javier-flores-face.webp" alt="" width={44} height={44} loading="lazy" />
                <span>
                  <strong>{cita("name")}</strong>
                  {cita("role")} · {cita("company")}
                </span>
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="precio" className="v2-frame scroll-mt-20">
          <div className="v2-rail">
            <LineaArriba />
            <Cabecera t={tPrecio} junta />
            <div className={s.precioHueco}>
              <Precio plan={{ nombre: plan.nombre, precio: plan.precio, sufijo: plan.sufijo, compromiso: plan.compromiso, incluye: [t("cerca.llamadas.titulo"), ...plan.incluye] }} />
              <p className={s.entrar}>
                {t("tablero.entrar")}{" "}
                <a href="https://portal.bellostas.studio/portal/partner" className="v2-link">
                  {t("tablero.entrarCta")} <ArrowRight size={14} aria-hidden />
                </a>
              </p>
            </div>
          </div>
        </section>
      </div>

      <FaqV2 ns={`${ns}.faq`} hrefIntro={llamada} />
      <ClosingBand ns={`${ns}.cierre`} hrefIntro={llamada} />
    </PaginaServicio>
  );
}
