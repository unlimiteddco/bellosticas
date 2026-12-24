import { VIDEO_CASO } from "@/lib/v2/videos-casos";
import type { Metadata } from "next";
import {
  Accessibility,
  BarChart3,
  Code2,
  FileText,
  Gauge,
  LayoutTemplate,
  MousePointerClick,
  PenTool,
  Search,
  Smartphone,
  SquarePen,
  Undo2,
} from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getProjects } from "@/lib/cms/projects";
import { LogoCells } from "@/components/v2/home/LogoCells";
import { TestimonialsV2 } from "@/components/v2/home/TestimonialsV2";
import { FaqV2 } from "@/components/v2/home/FaqV2";
import { ServicioJsonLd } from "@/components/seo/ServicioJsonLd";
import { ClosingBand } from "@/components/v2/home/ClosingBand";
import { PaginaServicio, casosDe } from "@/components/v2/servicio/PaginaServicio";
import {
  ServicioCasos,
  ServicioCifras,
  ServicioFormatos,
  ServicioHero,
  ServicioProceso,
  ServicioRejilla,
  ServicioRelacionados,
  ServicioTecnologias,
} from "@/components/v2/servicio/Secciones";

/*
 * Webs corporativas, página de servicio de la V2 (inspirada en la de diseño
 * web de DesignMe). Mismo slug que la de la V1 (/services/desarrollo-web) para
 * que, cuando la V2 la sustituya, Google no pierda la dirección. Textos en messages → v2Webs (las preguntas, las de la V1).
 */
const NS = "v2Webs";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: NS });
  return {
    title: `${t("metaTitle")}`,
    description: t("metaDescription"),
  };
}

/** Las landings de ciudad (solo en español), enlazadas desde aquí. */
const CIUDADES = [
  { nombre: "Huesca", href: "/diseno-web-huesca" as const },
  { nombre: "Zaragoza", href: "/diseno-web-zaragoza" as const },
  { nombre: "Teruel", href: "/diseno-web-teruel" as const },
];

export default async function WebsCorporativasV2({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const tl = await getTranslations({ locale, namespace: "v2Local.common" });
  const proyectos = await getProjects(locale);
  // Dos webs reales con lo que dijo su cliente, y la de Digital Green con su vídeo de marca.
  const casos = await casosDe(locale, proyectos, [
    { slug: "fada", imagen: "/clientes/fada-mockup-portada.webp", testimonio: { clave: "t3", cara: "/caras/themis-face.webp" } },
    { slug: "voluntariado-aragon", testimonio: { clave: "t2", cara: "/caras/adela-face.webp" } },
    { slug: "digital-green", video: VIDEO_CASO["digital-green"] },
  ]);

  return (
    <PaginaServicio locale={locale} proyectos={proyectos}>
      <ServicioJsonLd locale={locale} ns={NS} ruta="/services/desarrollo-web" />
      <ServicioHero locale={locale} ns={NS} />
      <LogoCells />
      <ServicioCifras locale={locale} ns={NS} />
      <ServicioCasos locale={locale} ns={NS} casos={casos} />
      <ServicioProceso locale={locale} ns={NS} />
      <ServicioRejilla locale={locale} ns={NS} parte="checks" iconos={[Gauge, Smartphone, Search, Undo2, Accessibility, BarChart3]} />
      <ServicioRejilla locale={locale} ns={NS} parte="incluye" linea iconos={[LayoutTemplate, PenTool, Code2, SquarePen, Search, MousePointerClick]} />
      <ServicioTecnologias locale={locale} ns={NS} />
      <ServicioFormatos locale={locale} ns={NS} />
      <TestimonialsV2 />
      <ServicioRelacionados
        locale={locale}
        ns={NS}
        claves={["marca", "seo", "s02", "s03"]}
        ciudades={locale === "es" ? { titulo: tl("otrasCiudades"), enlaces: CIUDADES } : undefined}
      />
      <FaqV2 ns={`${NS}.faq`} />
      <ClosingBand />
    </PaginaServicio>
  );
}
