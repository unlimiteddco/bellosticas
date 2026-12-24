import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locales, type Locale } from "@/i18n";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getProjects } from "@/lib/cms/projects";
import { V2Root } from "@/components/v2/V2Root";
import { AnnouncementV2 } from "@/components/v2/Announcement";
import { Header } from "@/components/v2/Header";
import { FooterV2 } from "@/components/v2/Footer";
import { Hero } from "@/components/v2/home/Hero";
import type { CasoReel } from "@/components/v2/home/CaseReel";
import { ClientesHover } from "@/components/v2/home/ClientesHover"; // BORRADOR (antes: LogoCells)
import { ServicesV2 } from "@/components/v2/home/ServicesV2";
import { CardsPair } from "@/components/v2/home/CardsPair";
import { CasesV2 } from "@/components/v2/home/CasesV2";
import { TestimonialsV2 } from "@/components/v2/home/TestimonialsV2";
import { StudioNote } from "@/components/v2/home/StudioNote";
import { FaqV2 } from "@/components/v2/home/FaqV2";
import { ClosingBand } from "@/components/v2/home/ClosingBand";
import { PORTADA_MOVIL, VIDEO_CASO, VIDEO_PORTADA_DG } from "@/lib/v2/videos-casos";
import { preguntasJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";

/*
 * La home. El título, la descripción y la imagen para compartir son los
 * generales de la web (generateMetadata del layout de idioma). Los datos del
 * estudio y de la web (JSON-LD) también van en el layout.
 */

/** Qué casos pasa el reproductor del hero, y con qué vídeo si lo tienen. */
const REEL: { slug: string; video?: string; duracionMs?: number }[] = [
  { slug: "digital-green", video: VIDEO_PORTADA_DG, duracionMs: 6500 }, // versión con la paleta encajada al recorte 16:11 del hero
  { slug: "teleadhesivo", video: VIDEO_CASO.teleadhesivo },
  { slug: "borrell-pinol" },
];

export default async function V2Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  // Una dirección de un solo tramo que no es un idioma (/favicon.ico,
  // /apple-touch-icon.png…) cae aquí: 404 antes de pintar nada, que el hero
  // formatea el mes con el idioma y con uno que no existe revienta.
  if (!locales.includes(locale as Locale)) notFound();
  setRequestLocale(locale);
  const proyectos = await getProjects(locale);
  // Las preguntas de la home, también como datos estructurados.
  const tf = await getTranslations({ locale, namespace: "faq" });
  const preguntas = ["q1", "q2", "q3", "q4", "q5", "q6"]
    .filter((k) => tf.has(`items.${k}.question`))
    .map((k) => ({ question: tf(`items.${k}.question`), answer: tf(`items.${k}.answer`) }));

  const trabajosMenu = proyectos.map((p) => ({
    slug: p.slug,
    name: p.name,
    category: p.category,
    color: p.color,
    cover: p.cover,
    logo: p.logo,
    comingSoon: p.comingSoon,
  }));

  const casos: CasoReel[] = REEL.flatMap((r): CasoReel[] => {
    const p = proyectos.find((x) => x.slug === r.slug);
    if (!p || (!r.video && !p.cover)) return [];
    return [
      {
        slug: p.slug,
        nombre: p.name,
        etiquetas: p.category,
        color: p.color,
        video: r.video,
        duracionMs: r.duracionMs,
        imagen: p.cover,
        imagenMovil: PORTADA_MOVIL[p.slug],
      },
    ];
  });

  return (
    <V2Root>
      <JsonLd datos={[preguntasJsonLd(preguntas)]} />
      <AnnouncementV2 locale={locale} />
      <Header trabajos={trabajosMenu} />
      <main id="top">
        <Hero locale={locale} casos={casos} />
        {/* Primero los logos, de un vistazo, como base del hero; luego los
            testimonios, que piden pararse a leer. */}
        <ClientesHover />
        <TestimonialsV2 />
        <ServicesV2 />
        <CardsPair locale={locale} />
        <CasesV2 locale={locale} proyectos={proyectos} />
        <StudioNote locale={locale} />
        <FaqV2 />
        <ClosingBand />
      </main>
      <FooterV2 locale={locale} />
    </V2Root>
  );
}
