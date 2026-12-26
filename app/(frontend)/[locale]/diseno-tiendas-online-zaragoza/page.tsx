import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Boxes, CreditCard, MapPin, PackageCheck, Store, Truck } from "lucide-react";
import { getProjects } from "@/lib/cms/projects";
import { VIDEO_CASO } from "@/lib/v2/videos-casos";
import { ORG_ID, SITE_URL, preguntasJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { ClosingBand } from "@/components/v2/home/ClosingBand";
import { FaqV2 } from "@/components/v2/home/FaqV2";
import { LogoCells } from "@/components/v2/home/LogoCells";
import { TestimonialsV2 } from "@/components/v2/home/TestimonialsV2";
import { PaginaServicio, casosDe } from "@/components/v2/servicio/PaginaServicio";
import {
  ServicioCasos, ServicioFormatos, ServicioHero, ServicioProceso, ServicioRejilla,
} from "@/components/v2/servicio/Secciones";

const NS = "v2TiendaZaragoza";
const url = `${SITE_URL}/diseno-tiendas-online-zaragoza`;
export const metadata: Metadata = {
  title: "Diseño de tiendas online en Zaragoza",
  description: "Diseñamos tiendas para comercios y distribuidores de Zaragoza. Catálogo, recogida en tienda, envíos y gestión de pedidos. Casos y precios.",
  robots: { index: false, follow: false },
};

// Propuesta sin enlaces entrantes ni alta en sitemap hasta validar el enfoque.
export default async function TiendaZaragoza({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (process.env.NODE_ENV !== "development" || locale !== "es") notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: NS });
  const proyectos = await getProjects(locale);
  const casos = await casosDe(locale, proyectos, [
    { slug: "obra-partner", video: VIDEO_CASO["obra-partner"] },
    { slug: "teleadhesivo", video: VIDEO_CASO.teleadhesivo },
    { slug: "noal-design" },
  ]);
  const servicio = {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${url}#servicio`,
    name: metadata.title,
    description: metadata.description,
    serviceType: "Diseño y desarrollo de tiendas online",
    url,
    provider: { "@id": ORG_ID },
    areaServed: { "@type": "City", name: "Zaragoza" },
  };
  const faq = preguntasJsonLd(Object.values(t.raw("faq.items")));
  return (
    <PaginaServicio locale={locale} proyectos={proyectos}>
      <JsonLd datos={[servicio, faq && { ...faq, about: { "@id": servicio["@id"] }, inLanguage: locale }]} />
      <ServicioHero locale={locale} ns={NS} />
      <LogoCells />
      <ServicioCasos locale={locale} ns={NS} casos={casos} />
      <ServicioRejilla locale={locale} ns={NS} parte="pedido" linea iconos={[Store, Boxes, MapPin, Truck, CreditCard, PackageCheck]} />
      <ServicioProceso locale={locale} ns={NS} />
      <TestimonialsV2 />
      <ServicioFormatos locale={locale} ns="v2Ecommerce" opcion="ecommerce" />
      <FaqV2 ns={`${NS}.faq`} encabezados hrefIntro={{ pathname: "/intro", query: { interes: t("hero.label") } }} />
      <ClosingBand />
    </PaginaServicio>
  );
}
