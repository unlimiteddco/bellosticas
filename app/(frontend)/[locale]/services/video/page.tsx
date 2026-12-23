import { ArrowUpRight, AudioLines, Clapperboard, Film, MonitorPlay, PencilLine, PanelsTopLeft } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ServicioJsonLd } from "@/components/seo/ServicioJsonLd";
import { ClosingBand } from "@/components/v2/home/ClosingBand";
import { FaqV2 } from "@/components/v2/home/FaqV2";
import { TestimonialsV2 } from "@/components/v2/home/TestimonialsV2";
import { PaginaServicio } from "@/components/v2/servicio/PaginaServicio";
import { ListaCasos, TarjetaCaso, ServicioHero, ServicioProceso, ServicioRejilla, ServicioRelacionados } from "@/components/v2/servicio/Secciones";
import { getProjects } from "@/lib/cms/projects";
import { Link } from "@/navigation";
import { Reproductor } from "./Reproductor";

const ns = "v2Video";
const videos = [
  { id: "digital", cliente: "Digital Green", archivo: "digital-green-v25", duracion: "00:30", escenas: [1, 7, 12, 22] },
  { id: "noal", cliente: "Noal Making", archivo: "noal-making", duracion: "03:52", escenas: [29, 85, 142, 201] },
];

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: ns });
  return { title: t("metaTitle"), description: t("metaDescription") };
}

export default async function Video({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: ns });
  const casos = await getTranslations({ locale, namespace: "v2Video.caso" });
  const proyectos = await getProjects(locale);

  return (
    <PaginaServicio locale={locale} proyectos={proyectos}>
      <ServicioJsonLd locale={locale} ns={ns} ruta="/services/video" />
      <ServicioHero locale={locale} ns={ns} ancla="videos" />
      <ListaCasos id="videos" t={casos}>
        {videos.map(({ id, cliente, archivo, duracion, escenas }, i) => (
          <TarjetaCaso
            key={id}
            indice={i}
            interactivo
            cabecera={<span className="text-[14px] font-medium">{cliente}</span>}
            titular={t(id + ".tipo")}
            descripcion={t(id + ".texto")}
            medio={
              <Reproductor
                archivo={archivo}
                duracion={duracion}
                etiqueta={t("ver", { cliente })}
                escenas={escenas.map((segundo, j) => ({ segundo, titulo: t(id + ".escenas." + j) }))}
              />
            }
          >
            <div className="flex flex-wrap gap-2">
              {(t.raw(id + ".tecnicas") as string[]).map((tag) => (
                <span className="v2-tag" key={tag}>{tag}</span>
              ))}
            </div>
            <Link className="v2-link self-start" href={{ pathname: "/intro", query: { interes: t("hero.label") + " · " + cliente } }}>
              {t("cta")} <ArrowUpRight size={14} className="text-[var(--v2-accent)]" />
            </Link>
          </TarjetaCaso>
        ))}
      </ListaCasos>
      <ServicioProceso locale={locale} ns={ns} />
      <ServicioRejilla locale={locale} ns={ns} parte="incluye" iconos={[PencilLine, PanelsTopLeft, Clapperboard, Film, AudioLines, MonitorPlay]} />
      <TestimonialsV2 />
      <ServicioRelacionados locale={locale} ns={ns} claves={["marca", "s01", "s02", "s03"]} />
      <FaqV2 ns="v2Video.faq" />
      <ClosingBand />
    </PaginaServicio>
  );
}
