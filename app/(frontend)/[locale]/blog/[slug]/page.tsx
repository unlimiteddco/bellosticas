import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getProjects } from "@/lib/cms/projects";
import { descripcionPost, getAllPostSlugs, getPostBySlug, getPosts, postTraducido } from "@/lib/cms/posts";
import type { Locale } from "@/i18n";
import { SITE_URL, ogImagen, openGraphPagina } from "@/lib/seo";
import { ArticuloBlog } from "@/components/v2/blog/ArticuloBlog";

export async function generateStaticParams() {
  const slugs = await getAllPostSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  const [post, traducido] = await Promise.all([getPostBySlug(slug, locale), postTraducido(slug)]);
  if (!post) return {};
  // Sin traducir, /en/blog/<slug> enseña el texto en español: la canónica es
  // la de español y no se anuncia versión en inglés.
  const es = `${SITE_URL}/blog/${slug}`;
  const en = `${SITE_URL}/en/blog/${slug}`;
  const canonical = locale === "es" || !traducido ? es : en;
  const description = descripcionPost(post);
  return {
    title: post.seo?.metaTitle || `${post.title} · Bellostas Studio`,
    description,
    alternates: traducido ? { canonical, languages: { es, en, "x-default": es } } : { canonical },
    openGraph: {
      ...(await openGraphPagina(locale as Locale, {
        url: canonical,
        // Sin portada: la imagen del estudio en el idioma del texto.
        imagen: post.coverImage ?? (traducido ? undefined : ogImagen()),
        alt: post.title,
        type: "article",
        publishedTime: post.publishedAt,
        authors: post.author ? [post.author] : undefined,
      })),
      title: post.title,
      description: post.excerpt?.trim() || description,
    },
  };
}

export default async function PostV2({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const [post, todos, proyectos] = await Promise.all([getPostBySlug(slug, locale), getPosts(locale), getProjects(locale)]);
  if (!post) notFound();

  return <ArticuloBlog locale={locale} post={post} todos={todos} proyectos={proyectos} />;
}
