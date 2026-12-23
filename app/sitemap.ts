import type { MetadataRoute } from "next";
import { defaultLocale } from "@/i18n";
import { getPosts } from "@/lib/cms/posts";
import { getProjects } from "@/lib/cms/projects";
import { RUTAS_SOLO_ES, SITE_URL, rutaEn, type Clave } from "@/lib/seo";

/** Páginas indexables (legales, recursos, propuestas, tienda y la versión A de precios van sin indexar). */
const ROUTE_KEYS: Clave[] = [
  "/",
  "/services",
  "/services/brand-identity",
  "/services/video",
  "/services/desarrollo-web",
  "/services/ecommerce",
  "/services/seo-aeo",
  "/services/aplicaciones-web",
  "/services/automatizaciones",
  "/services/migraciones",
  "/services/white-label",
  "/pricing",
  "/work",
  "/clients",
  "/studio",
  "/proceso",
  "/blog",
  "/intro",
  "/contact",
  "/diseno-web-huesca",
  "/diseno-web-zaragoza",
  "/diseno-web-teruel",
];

/** Se rehace cada hora: los artículos nuevos del blog entran sin desplegar. */
export const revalidate = 3600;

const abs = (ruta: string) => `${SITE_URL}${ruta}`;

/**
 * Cada página bilingüe sale dos veces (español e inglés), y cada una declara
 * a la otra como alternativa, como pide Google. Las landings de ciudad solo
 * existen en español. Sin fecha de modificación en las fijas: una fecha que
 * cambia en cada visita no le dice nada a Google.
 */
function pareja(es: string, en: string, extra: Partial<MetadataRoute.Sitemap[number]> = {}): MetadataRoute.Sitemap {
  const languages = { es: abs(es), en: abs(en), "x-default": abs(es) };
  return [
    { url: abs(es), alternates: { languages }, ...extra },
    { url: abs(en), alternates: { languages }, ...extra },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fijas: MetadataRoute.Sitemap = ROUTE_KEYS.flatMap((key) => {
    const extra = {
      changeFrequency: (key === "/" || key === "/blog" ? "weekly" : "monthly") as "weekly" | "monthly",
      priority: key === "/" ? 1 : key.startsWith("/services") || key.startsWith("/diseno-web") || key === "/work" || key === "/pricing" ? 0.8 : 0.6,
    };
    if (RUTAS_SOLO_ES.includes(key)) return [{ url: abs(rutaEn(key, defaultLocale)), ...extra }];
    return pareja(rutaEn(key, "es"), rutaEn(key, "en"), extra);
  });

  // Artículos: la versión en inglés solo si está traducida (si no, el gestor
  // enseña el texto en español y su canónica es la de español).
  let articulos: MetadataRoute.Sitemap = [];
  try {
    const [es, en] = await Promise.all([getPosts("es"), getPosts("en")]);
    const tituloEn = new Map(en.map((p) => [p.slug, p.title]));
    articulos = es.flatMap((p) => {
      const extra = { lastModified: p.publishedAt ? new Date(p.publishedAt) : undefined, changeFrequency: "monthly" as const, priority: 0.6 };
      const traducido = tituloEn.has(p.slug) && tituloEn.get(p.slug) !== p.title;
      return traducido ? pareja(`/blog/${p.slug}`, `/en/blog/${p.slug}`, extra) : [{ url: abs(`/blog/${p.slug}`), ...extra }];
    });
  } catch {
    articulos = [];
  }

  // Casos de éxito: /trabajos/<slug> y /en/work/<slug>. Los «próximamente»
  // no tienen página propia todavía.
  let casos: MetadataRoute.Sitemap = [];
  try {
    const proyectos = await getProjects(defaultLocale);
    casos = proyectos
      .filter((p) => !p.comingSoon)
      .flatMap((p) =>
        pareja(rutaEn("/work/[slug]", "es", p.slug), rutaEn("/work/[slug]", "en", p.slug), {
          changeFrequency: "monthly",
          priority: 0.6,
        }),
      );
  } catch {
    casos = [];
  }

  return [...fijas, ...casos, ...articulos];
}
