import "server-only";
import { getTranslations } from "next-intl/server";
import { getCMS, cmsLocale } from "./client";
import { projects as staticProjects } from "@/lib/projects";
import type { ResolvedProject } from "./types";
import { conPortada } from "@/lib/v2/videos-casos";

type MediaLike = { url?: string | null } | string | null | undefined;

/** Extract a usable URL from a Payload upload field (depth>=1) or a plain string. */
function mediaUrl(m: MediaLike): string | undefined {
  if (!m) return undefined;
  if (typeof m === "string") return m; // unpopulated relation id — skip
  return m.url ?? undefined;
}

/**
 * Projects for the active locale. Reads from Payload; if the CMS is empty or
 * unavailable, falls back to the static lib/projects.ts list with descriptions
 * resolved from the work.items.* i18n messages. Las portadas propias de la web
 * (IMAGENES_CASO) se aplican aquí, para que salgan igual en todas las páginas.
 */
export async function getProjects(locale: string): Promise<ResolvedProject[]> {
  return conPortada(await cargarProyectos(locale));
}

async function cargarProyectos(locale: string): Promise<ResolvedProject[]> {
  // Permite revisar el blog en una base local con un catálogo de proyectos antiguo.
  if (process.env.NODE_ENV === "development" && process.env.LOCAL_STATIC_PROJECTS === "true") {
    return staticFallback(locale);
  }
  const cms = await getCMS();

  if (cms) {
    try {
      const res = await cms.find({
        collection: "projects",
        locale: cmsLocale(locale),
        depth: 1,
        limit: 100,
        sort: "order",
      });

      if (res.docs.length > 0) {
        const delGestor = res.docs.map((doc): ResolvedProject => {
          const d = doc as Record<string, unknown>;
          const gallery = Array.isArray(d.gallery)
            ? (d.gallery as { image?: MediaLike }[])
                .map((g) => {
                  const src = mediaUrl(g.image);
                  return src ? { src, alt: undefined } : null;
                })
                .filter((x): x is { src: string; alt: undefined } => x !== null)
            : undefined;

          return {
            slug: String(d.slug ?? ""),
            name: String(d.name ?? ""),
            category: String(d.category ?? ""),
            year: Number(d.year ?? 0),
            client: String(d.client ?? ""),
            stack: Array.isArray(d.stack) ? (d.stack as string[]) : [],
            liveUrl: (d.liveUrl as string) || undefined,
            color: String(d.color ?? "#1D1D1B"),
            description: String(d.description ?? ""),
            logo: mediaUrl(d.logo as MediaLike),
            cover: mediaUrl(d.cover as MediaLike),
            gallery: gallery && gallery.length > 0 ? gallery : undefined,
            featured: Boolean(d.featured),
            logoScale: typeof d.logoScale === "number" ? d.logoScale : 100,
            comingSoon: Boolean(d.comingSoon),
          };
        });
        // Los casos marcados con «manda» toman el cliente y la descripción del código.
        const textos = await getTranslations({ locale, namespace: "work.items" });
        for (const d of delGestor) {
          const s = staticProjects.find((x) => x.slug === d.slug && x.manda);
          if (!s) continue;
          d.client = s.client;
          d.description = safeT(textos, s.descriptionKey) || d.description;
        }
        // Los proyectos que viven en el código van delante, si el gestor no los tiene ya.
        const fijos = (await staticFallback(locale)).filter(
          (p) => staticProjects.find((s) => s.slug === p.slug)?.siempre && !delGestor.some((d) => d.slug === p.slug),
        );
        // Y quitan del gestor la ficha que sustituyen (p. ej. el «Próximamente» de Digital Green).
        const sustituidas = new Set(
          fijos.map((p) => staticProjects.find((s) => s.slug === p.slug)?.sustituye).filter(Boolean),
        );
        return [...fijos, ...delGestor.filter((d) => !sustituidas.has(d.slug))];
      }
    } catch (err) {
      console.error("[cms] getProjects failed, using static fallback:", err);
    }
  }

  return staticFallback(locale);
}

/** Static fallback: lib/projects.ts + descriptions from work.items i18n. */
async function staticFallback(locale: string): Promise<ResolvedProject[]> {
  const t = await getTranslations({ locale, namespace: "work.items" });
  return staticProjects.map((p): ResolvedProject => ({
    slug: p.slug,
    name: p.name,
    category: p.category,
    year: p.year,
    client: p.client,
    stack: p.stack,
    liveUrl: p.liveUrl,
    color: p.color,
    description: safeT(t, p.descriptionKey),
    logo: p.logo,
    cover: p.cover,
    gallery: p.gallery,
    // Static list has no explicit featured flag — it's chosen positionally by
    // the Work components (first project with logo+cover).
    featured: undefined,
    comingSoon: p.comingSoon ?? false,
  }));
}

function safeT(
  t: Awaited<ReturnType<typeof getTranslations>>,
  key: string,
): string {
  try {
    return t(key);
  } catch {
    return "";
  }
}

/**
 * Los proyectos propios (el vestuario del Huesca) llevan de cliente
 * «Bellostas Studio»: en las tarjetas se enseña el nombre del proyecto, no el
 * nuestro repetido en cada una.
 */
export const esPropio = (p: { client?: string }) => (p.client ?? "").trim().toLowerCase() === "bellostas studio";

/** Lo que va como «quién» en las tarjetas: el cliente o, si es nuestro, el proyecto. */
export const nombreDeCliente = (p: { client?: string; name: string }) => (p.client && !esPropio(p) ? p.client : p.name);
