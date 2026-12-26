import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getProjects } from "@/lib/cms/projects";
import { VIDEO_CASO } from "@/lib/v2/videos-casos";
import { LogoCells } from "@/components/v2/home/LogoCells";
import { TestimonialsV2 } from "@/components/v2/home/TestimonialsV2";
import { FaqV2 } from "@/components/v2/home/FaqV2";
import { ServicioJsonLd } from "@/components/seo/ServicioJsonLd";
import { ClosingBand } from "@/components/v2/home/ClosingBand";
import { PaginaServicio, casosDe } from "@/components/v2/servicio/PaginaServicio";
import { GuiasMigracion, Rutas } from "@/components/v2/migraciones/Rutas";
import {
  ServicioAntesDespues, ServicioCasos, ServicioFormatos, ServicioHero,
  ServicioProceso, ServicioRelacionados,
} from "@/components/v2/servicio/Secciones";

const NS = "v2Migraciones";
type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: NS });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function MigracionesV2({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const proyectos = await getProjects(locale);
  const casos = await casosDe(locale, proyectos, [
    { slug: "voluntariado-aragon", testimonio: { clave: "t2", cara: "/caras/adela-face.webp" } },
    { slug: "teleadhesivo", video: VIDEO_CASO.teleadhesivo, testimonio: { clave: "t6", cara: "/caras/cara-teleadhesivo.jpg" } },
  ]);
  const reserva = { pathname: "/intro" as const, query: { interes: (await getTranslations({locale,namespace:NS}))("hero.label") } };

  return (
    <PaginaServicio locale={locale} proyectos={proyectos}>
      <ServicioJsonLd locale={locale} ns={NS} ruta="/services/migraciones" />
      <ServicioHero locale={locale} ns={NS} ancla="rutas" />
      <Rutas locale={locale} />
      <LogoCells />
      <ServicioCasos locale={locale} ns={NS} casos={casos} />
      <ServicioProceso locale={locale} ns={NS} />
      <ServicioAntesDespues locale={locale} ns={NS} antes="/clientes/fada-antes.jpg" despues="/clientes/fada-despues.jpg" />
      <ServicioFormatos locale={locale} ns={NS} opcion="migraciones" />
      <TestimonialsV2 />
      <GuiasMigracion locale={locale} />
      <ServicioRelacionados locale={locale} ns={NS} claves={["seo", "s01", "s02", "s04"]} hrefIntro={reserva} />
      <FaqV2 ns={`${NS}.faq`} encabezados hrefIntro={reserva} />
      <ClosingBand />
    </PaginaServicio>
  );
}
