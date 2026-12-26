import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/navigation";
import { getPosts } from "@/lib/cms/posts";
import { DetalleMigracion } from "@/components/v2/migraciones/DetalleMigracion";
import { getProjects } from "@/lib/cms/projects";
import { clavesMigracion } from "@/lib/v2/rutas-migracion";
import { PaginaServicio, casosDe } from "@/components/v2/servicio/PaginaServicio";
import { ServicioCasos } from "@/components/v2/servicio/Secciones";
import { GraficaRuta, GuiasMigracion, Rutas, fichas } from "@/components/v2/migraciones/Rutas";
import { FaqV2 } from "@/components/v2/home/FaqV2";
import { ClosingBand } from "@/components/v2/home/ClosingBand";
import { ServicioJsonLd } from "@/components/seo/ServicioJsonLd";
import es from "@/messages/migraciones/es.json";
import en from "@/messages/migraciones/en.json";

type Props = { params: Promise<{ locale: string; ruta: string }> };
const NS = "v2Migraciones.rutas";

function resolver(slug: string) {
  const clave = clavesMigracion.find(k => fichas[k].id === slug);
  if (!clave) notFound();
  return { clave, ns: `${NS}.${slug}`, ...fichas[clave] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, ruta } = await params;
  const t = await getTranslations({ locale, namespace: resolver(ruta).ns });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function Migracion({ params }: Props) {
  const { locale, ruta } = await params;
  setRequestLocale(locale);
  const { clave, ns, id, origen, destino, guia } = resolver(ruta);
  const datos = locale === "es" ? es : en;
  const ficha = datos[id];
  const [proyectos, t, posts] = await Promise.all([
    getProjects(locale),
    getTranslations({ locale, namespace: "v2Migraciones" }),
    locale === "es" ? getPosts(locale) : undefined,
  ]);
  const f = await getTranslations({ locale, namespace: `${NS}.ficha` });
  const reserva = { pathname: "/intro" as const, query: { interes: t(`rutas.${id}.hero.label`) } };
  const casos = id === "wordpress-a-nextjs" ? await casosDe(locale, proyectos, [
    { slug: "voluntariado-aragon", testimonio: { clave: "t2", cara: "/caras/adela-face.webp" } },
  ]) : [];

  return (
    <PaginaServicio locale={locale} proyectos={proyectos}>
      <ServicioJsonLd locale={locale} ns={ns} ruta={clave} />
      <section className="v2-frame">
        <div className="v2-rail grid items-center gap-9 px-6 py-12 md:px-10 lg:grid-cols-[1.14fr_1fr] lg:gap-14 lg:py-20">
          <div className="v2-hero-in v2-hero-lcp flex flex-col items-start gap-6">
            <Link href="/services/migraciones" className="v2-link v2-label">
              <ArrowLeft size={14} /> {t("rutas.volver")}
            </Link>
            <h1 className="v2-h1 v2-h1--doc text-balance">
              {f("titulo")} {origen}{" "}
              <em className="v2-cursiva text-[var(--v2-accent)]">
                <span className="whitespace-nowrap">{f("enlace")} {destino}</span>{" "}
                <span className="whitespace-nowrap">{f("gestor")}</span>
              </em>
            </h1>
            <p className="max-w-[530px] text-pretty text-[17px] leading-[1.55] text-[var(--v2-muted)] lg:text-[18px]">{ficha.lead}</p>
            <div className="flex w-full flex-col gap-3 sm:flex-row">
              <Link href={reserva} className="v2-btn v2-btn--primary">{f("contacto")}</Link>
              <a href={"advice" in ficha ? "#decision" : "#alcance"} className="v2-btn v2-btn--ghost">
                {"advice" in ficha ? ficha.advice : f("alcance")}
              </a>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[560px]">
            <GraficaRuta ruta={clave} ejemplo={ficha.example} />
          </div>
        </div>
      </section>
      <DetalleMigracion
        key={id}
        caso={<ServicioCasos id="ejemplo" locale={locale} ns={ns} casos={casos} />}
        ruta={clave}
        ficha={ficha}
        shared={datos.shared}
        reserva={reserva}
        precio={t("formatos.items.0.price")}
        conGuia={Boolean(posts?.some(p => p.slug === guia))}
      />
      <GuiasMigracion locale={locale} ruta={id} posts={posts} />
      <FaqV2 ns={`${ns}.faq`} encabezados hrefIntro={reserva} />
      <Rutas locale={locale} actual={clave} />
      <ClosingBand />
    </PaginaServicio>
  );
}
