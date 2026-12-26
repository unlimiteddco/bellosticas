import "server-only";
import { cache } from "react";
import { getCMS, cmsLocale, isCMSEnabled } from "./client";
import type { ResolvedPost, ResolvedPostSummary } from "./types";
import { getStaticPosts, getStaticPostBySlug, getStaticPostSlugs } from "@/lib/posts";

type MediaLike = { url?: string | null } | string | null | undefined;

/** La descripción del HTML y la de BlogPosting deben coincidir. */
export function descripcionPost(post: ResolvedPost): string {
  return post.seo?.metaDescription?.trim() || post.excerpt?.trim() || post.title.trim();
}

function mediaUrl(m: MediaLike): string | undefined {
  if (!m || typeof m === "string") return undefined;
  // En desarrollo Media escribe en public/media. Evitamos arrancar otra
  // instancia de la API de Payload solo para leer las portadas del disco.
  if (process.env.NODE_ENV === "development" && !process.env.R2_BUCKET &&
      m.url?.startsWith("/payload-api/media/file/")) {
    return m.url.replace("/payload-api/media/file/", "/media/");
  }
  return m.url ?? undefined;
}

export function toSummary(d: Record<string, unknown>): ResolvedPostSummary {
  const cover = d.coverImage as { url?: string | null; sizes?: { card?: MediaLike } } | undefined;
  return {
    slug: String(d.slug ?? ""),
    title: String(d.title ?? ""),
    excerpt: (d.excerpt as string) || undefined,
    coverImage: mediaUrl(cover),
    coverCard: mediaUrl(cover?.sizes?.card),
    author: (d.author as string) || undefined,
    tags: Array.isArray(d.tags) ? (d.tags as string[]) : undefined,
    publishedAt: (d.publishedAt as string) || undefined,
  };
}

/** Published posts, newest first. Empty array if the CMS is unavailable. */
export async function getPosts(locale: string): Promise<ResolvedPostSummary[]> {
  const cms = await getCMS();
  if (!cms) return getStaticPosts();
  try {
    const res = await cms.find({
      collection: "posts",
      locale: cmsLocale(locale),
      where: { _status: { equals: "published" } },
      // Listado y lecturas relacionadas. El cuerpo Lexical solo hace falta al abrir la ficha.
      select: {
        slug: true, title: true, excerpt: true, coverImage: true,
        author: true, tags: true, publishedAt: true,
      },
      depth: 1,
      limit: 100,
      sort: "-publishedAt",
    });
    return res.docs.map((d) => toSummary(d as Record<string, unknown>));
  } catch (err) {
    console.error("[cms] getPosts failed:", err);
    return [];
  }
}

/** Metadatos y página comparten la lectura durante esta petición. */
export const getPostBySlug = cache(async function getPostBySlug(
  slug: string,
  locale: string,
): Promise<ResolvedPost | null> {
  const cms = await getCMS();
  if (!cms) return getStaticPostBySlug(slug);
  try {
    const res = await cms.find({
      collection: "posts",
      locale: cmsLocale(locale),
      where: {
        and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }],
      },
      depth: 1,
      limit: 1,
    });
    if (res.docs.length === 0) return null;
    const d = res.docs[0] as Record<string, unknown>;
    return {
      ...toSummary(d),
      content: d.content,
      seo: {
        metaTitle: ((d.seo as Record<string, unknown>)?.metaTitle as string) || undefined,
        metaDescription:
          ((d.seo as Record<string, unknown>)?.metaDescription as string) || undefined,
      },
    };
  } catch (err) {
    console.error("[cms] getPostBySlug failed:", err);
    return null;
  }
});

/**
 * ¿Tiene el artículo versión en inglés? El gestor devuelve el texto en español
 * cuando falta la traducción, así que se compara el título de los dos idiomas.
 */
export const postTraducido = cache(async function postTraducido(slug: string): Promise<boolean> {
  const cms = await getCMS();
  if (!cms) return false;
  try {
    const { docs } = await cms.find({
      collection: "posts",
      locale: "all",
      where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
      select: { title: true },
      depth: 0,
      limit: 1,
    });
    const title = docs[0]?.title as { es?: string; en?: string } | undefined;
    return Boolean(title?.es && title.en && title.en !== title.es);
  } catch (err) {
    console.error("[cms] postTraducido failed:", err);
    return false;
  }
});

/** All published slugs — for generateStaticParams / sitemap. */
export async function getAllPostSlugs(): Promise<string[]> {
  const cms = await getCMS();
  if (!cms) return getStaticPostSlugs();
  try {
    const res = await cms.find({
      collection: "posts",
      where: { _status: { equals: "published" } },
      select: { slug: true },
      pagination: false,
      depth: 0,
    });
    return res.docs.map((d) => String((d as Record<string, unknown>).slug ?? "")).filter(Boolean);
  } catch {
    return [];
  }
}

/** Una consulta ligera para las dos lenguas, sin el límite del listado del blog. */
export async function getSitemapPosts() {
  const cms = await getCMS();
  if (!cms) {
    if (isCMSEnabled() && process.env.NODE_ENV === "production") throw new Error("CMS unavailable for sitemap");
    return getStaticPosts().map(({ slug, publishedAt }) => ({ slug, publishedAt, traducido: false }));
  }
  const { docs } = await cms.find({
    collection: "posts",
    locale: "all",
    where: { _status: { equals: "published" } },
    select: { slug: true, title: true, publishedAt: true },
    depth: 0,
    pagination: false,
  });
  return docs.flatMap((doc) => {
    const { slug, publishedAt, title } = doc as unknown as {
      slug: string;
      publishedAt?: string;
      title: { es?: string; en?: string };
    };
    if (!slug || !title?.es) return [];
    return [{ slug, publishedAt, traducido: Boolean(title.en && title.en !== title.es) }];
  });
}
