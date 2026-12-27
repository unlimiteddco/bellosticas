import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { ArrowRight, Check, Clapperboard, Mic, MousePointer2, Palette, PanelsTopLeft, Presentation, Tickets } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ServicioJsonLd } from "@/components/seo/ServicioJsonLd";
import { ClosingBand } from "@/components/v2/home/ClosingBand";
import { FaqV2 } from "@/components/v2/home/FaqV2";
import { PaginaServicio } from "@/components/v2/servicio/PaginaServicio";
import { Cabecera, LineaArriba } from "@/components/v2/servicio/Secciones";
import { getProjects } from "@/lib/cms/projects";
import { Link } from "@/navigation";
import { Precio, type Plan } from "./Precio";
import { TableroVivo } from "./TableroVivo";
import s from "./partner.module.css";

/*
 * La suscripción (Partner creativo) contada con su propio tablero: la portada
 * es una demostración que se mueve, y las tarjetas, etiquetas y botones son los
 * mismos que el cliente ve luego en su portal. Los textos están en messages →
 * v2Suscripciones; el precio y lo que incluye salen de v2Precios, para que haya
 * una sola cifra en toda la web.
 */
const ns = "v2Suscripciones";

// Trabajos reales del estudio, con el nombre del cliente.
const TRABAJOS = [
  { id: "web", cliente: "FlyLead", tipo: "web", Icono: PanelsTopLeft },
  { id: "video", cliente: "Gotten Gym", tipo: "video", Icono: Clapperboard },
  { id: "valla", cliente: "FlyLead", tipo: "diseno", Icono: Palette },
  { id: "evento", cliente: "Digital Green", tipo: "evento", Icono: Tickets },
  { id: "dossier", cliente: "Digital Green", tipo: "presentacion", Icono: Presentation },
];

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
  const cita = await getTranslations({ locale, namespace: "shortTestimonials.items.t3" });
  const tPedir = await getTranslations({ locale, namespace: `${ns}.pedir` });
  const tPasos = await getTranslations({ locale, namespace: `${ns}.pasos` });
  const tPrecio = await getTranslations({ locale, namespace: `${ns}.precio` });
  const precios = await getTranslations({ locale, namespace: "v2Precios.suscripciones" });
  const plan = (precios.raw("grupos") as { items: (Plan & { id: string })[] }[]).flatMap((g) => g.items).find((x) => x.id === "partner")!;
  const llamada = { pathname: "/intro" as const, query: { interes: plan.nombre } };
  const peticion = (clave: string) => t(`tablero.peticiones.${clave}`);

  return (
    <PaginaServicio locale={locale} proyectos={await getProjects(locale)}>
      <ServicioJsonLd locale={locale} ns={ns} ruta="/subscriptions" />
      <div className={s.pagina}>
        <section className="v2-frame">
          <div className={s.portada}>
            <span className="v2-label v2-hero-in flex items-center gap-2.5">
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--v2-accent)]" />
              {t("hero.label")}
            </span>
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
            <p className="v2-hero-in max-w-[540px] text-[17px] leading-[1.55] text-[var(--v2-muted)]" style={{ animationDelay: "160ms" }}>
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
          </div>
          <div className={`${s.escenario} v2-hero-in`} style={{ animationDelay: "300ms" }}>
            <TableroVivo />
            <ul className={s.datos}>
              {(t.raw("hero.datos") as string[]).map((x) => (
                <li key={x}>
                  <Check size={15} strokeWidth={2.5} aria-hidden />
                  {x}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="v2-frame">
          <div className="v2-rail">
            <LineaArriba />
            <Cabecera t={tPasos} />
            <ol className={s.pasos}>
              <li className={s.paso} data-reveal>
                <div className={s.escena} aria-hidden>
                  <div className={s.voz}>
                    <p>
                      {t("pasos.pide.dictado").split(" ").map((p, i) => (
                        <span key={i} style={{ "--i": i } as CSSProperties}>
                          {p}{" "}
                        </span>
                      ))}
                    </p>
                    <div className={s.vozPie}>
                      <span className={s.micro}>
                        <Mic size={17} />
                      </span>
                      <span className={s.ondas}>
                        {Array.from({ length: 22 }, (_, i) => (
                          <i key={i} style={{ "--i": i, "--a": 0.35 + (((i * 7) % 11) / 11) * 0.65 } as CSSProperties} />
                        ))}
                      </span>
                      <small>{t("pasos.pide.escuchando")}</small>
                    </div>
                  </div>
                </div>
                <Paso n={1} titulo={t("pasos.pide.titulo")} texto={t("pasos.pide.texto")} />
              </li>
              <li className={s.paso} data-reveal>
                <div className={s.escena} aria-hidden>
                  <div className={s.orden}>
                    {[1, 2, 3].map((n) => (
                      <b key={n} className={s.puesto}>
                        {n}
                      </b>
                    ))}
                    {(["dossier", "gorra", "video"] as const).map((clave, i) => (
                      <span key={clave} className={s.ordenFila} style={{ "--i": i } as CSSProperties}>
                        {peticion(clave)}
                      </span>
                    ))}
                    <span className={s.ordenRaton}>
                      <MousePointer2 size={20} fill="currentColor" stroke="#fff" strokeWidth={1.6} />
                      <b>{t("tablero.tu")}</b>
                    </span>
                  </div>
                </div>
                <Paso n={2} titulo={t("pasos.ordena.titulo")} texto={t("pasos.ordena.texto")} />
              </li>
              <li className={s.paso} data-reveal>
                <div className={s.escena} aria-hidden>
                  <div className={s.revisa}>
                    <img src="/suscripciones/portada-mini.webp" alt="" width={480} height={304} loading="lazy" />
                    <strong>{peticion("portada")}</strong>
                    <div className={s.revisaPie}>
                      <span>{t("pasos.recibe.cambios")}</span>
                      <span className={s.aprobar}>
                        <i>{t("pasos.recibe.aprobar")}</i>
                        <i>
                          <Check size={15} strokeWidth={3} />
                          {t("pasos.recibe.aprobada")}
                        </i>
                      </span>
                    </div>
                    <span className={s.revisaRaton}>
                      <MousePointer2 size={20} fill="currentColor" stroke="#fff" strokeWidth={1.6} />
                      <b>{t("tablero.tu")}</b>
                    </span>
                  </div>
                </div>
                <Paso n={3} titulo={t("pasos.recibe.titulo")} texto={t("pasos.recibe.texto")} />
              </li>
            </ol>
          </div>
        </section>

        <section className="v2-frame">
          <div className="v2-rail">
            <LineaArriba />
            <Cabecera t={tPedir} />
            <ul className={s.trabajos}>
              {TRABAJOS.map(({ id, cliente, tipo, Icono }) => (
                <li key={id} className={s.trabajo} data-reveal>
                  <span className={s.arte}>
                    <img src={`/suscripciones/${id}.webp`} alt="" width={1200} height={760} loading="lazy" />
                  </span>
                  <span className={s.trabajoPie}>
                    <span className={s.tipo} data-tipo={tipo} aria-hidden>
                      <Icono size={16} />
                    </span>
                    <strong>{t(`pedir.items.${id}`)}</strong>
                    <small>{cliente}</small>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="v2-frame">
          <div className="v2-rail">
            <LineaArriba />
            <figure className={s.cita} data-reveal>
              <blockquote>“{cita("quote")}”</blockquote>
              <figcaption>
                <img src="/caras/themis-face.webp" alt="" width={44} height={44} loading="lazy" />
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
            <Cabecera t={tPrecio} />
            <div className={s.precioHueco}>
              <Precio plan={{ nombre: plan.nombre, precio: plan.precio, sufijo: plan.sufijo, compromiso: plan.compromiso, incluye: plan.incluye }} />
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

function Paso({ n, titulo, texto }: { n: number; titulo: string; texto: string }) {
  return (
    <div className={s.pasoTexto}>
      <span className={s.numero} aria-hidden>
        {n}
      </span>
      <h3>{titulo}</h3>
      <p>{texto}</p>
    </div>
  );
}
