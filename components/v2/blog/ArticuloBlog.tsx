import { GUIA_ASTRO, GUIAS_MIGRACION } from "@/lib/v2/guias-migracion";
import { rutaWordPressAstro } from "@/lib/v2/rutas-migracion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import NextLink from "next/link";
import { getTranslations } from "next-intl/server";
import { Link } from "@/navigation";
import type { Locale } from "@/i18n";
import { ORG_ID, SITE_URL, migasJsonLd, ogImagen, preguntasJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { fechaPost } from "@/lib/v2/fechas";
import { ReadingProgress } from "@/components/sections/blog/ReadingProgress";
import { SafeRichText } from "@/components/sections/blog/SafeRichText";
import { FaqV2 } from "@/components/v2/home/FaqV2";
import { ClosingBand } from "@/components/v2/home/ClosingBand";
import { PaginaServicio } from "@/components/v2/servicio/PaginaServicio";
import { LineaArriba } from "@/components/v2/servicio/Secciones";
import { PortadaPost, TarjetaPost } from "@/components/v2/blog/ListaBlog";
import { CompartirPost, IndicePost, ResumirPost } from "@/components/v2/blog/HerramientasPost";
import type { ResolvedPost, ResolvedPostSummary, ResolvedProject } from "@/lib/cms/types";
import { postTraducido } from "@/lib/cms/posts";

/** Minutos de lectura a partir de las palabras del texto (Lexical), a 200 por minuto. */
function minutosDe(content: unknown): number {
  let palabras = 0;
  const recorrer = (n: unknown) => {
    if (!n || typeof n !== "object") return;
    const o = n as Record<string, unknown>;
    if (typeof o.text === "string") palabras += o.text.trim().split(/\s+/).filter(Boolean).length;
    if (Array.isArray(o.children)) o.children.forEach(recorrer);
    if (o.root) recorrer(o.root);
  };
  recorrer(content);
  return Math.max(1, Math.round(palabras / 200));
}

/** Una sola plantilla para el artículo publicado y la revisión privada del CMS. */
export async function ArticuloBlog({ locale, post, todos, proyectos, borradorId }: {
  locale: string;
  post: ResolvedPost;
  todos: ResolvedPostSummary[];
  proyectos: ResolvedProject[];
  borradorId?: number;
}) {
  const { slug } = post;
  const t = await getTranslations({ locale, namespace: "v2Blog" });
  const intro = await getTranslations({ locale, namespace: "introPage" });

  // El gestor puede mostrar el original en una URL inglesa sin traducción.
  const idioma = locale === "en" && (await postTraducido(slug)) ? "en" : "es";
  const url = `${SITE_URL}${idioma === "es" ? "" : "/en"}/blog/${slug}`;
  const esGuiaAstro = slug === GUIA_ASTRO && locale === "es";
  const preguntas = esGuiaAstro ? Object.values(t.raw("faqAstro.items") as Record<string, { question: string; answer: string }>) : [];

  // Relacionados: primero los que comparten etiqueta.
  const etiquetas = new Set(post.tags ?? []);
  const lecturas = esGuiaAstro ? ["redisenar-web-o-migrar-wordpress", "mapa-redirecciones-cambio-url", "gestor-contenidos-prueba-entrega-web"] : [];
  const afinidad = (p: ResolvedPostSummary) => {
    const orden = lecturas.indexOf(p.slug);
    return orden >= 0 ? etiquetas.size + lecturas.length - orden : (p.tags ?? []).filter(x => etiquetas.has(x)).length;
  };
  const relacionados = todos
    .filter((p) => p.slug !== slug)
    .sort((a, b) => afinidad(b) - afinidad(a))
    .slice(0, 3)
    .map((p) => ({ ...p, fecha: fechaPost(p.publishedAt, locale) }));

  const articulo = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seo?.metaDescription || post.excerpt,
    image: post.coverImage ? [post.coverImage.startsWith("http") ? post.coverImage : `${SITE_URL}${post.coverImage}`] : [ogImagen()],
    datePublished: post.publishedAt,
    author: post.author ? { "@type": "Person", name: post.author } : { "@id": ORG_ID },
    publisher: { "@id": ORG_ID },
    mainEntityOfPage: url,
    inLanguage: idioma === "es" ? "es-ES" : "en",
    keywords: post.tags?.join(", "),
  };

  return (
    <PaginaServicio locale={locale} proyectos={proyectos}>
      {!borradorId && (
        <JsonLd
          datos={[
            articulo,
            preguntasJsonLd(preguntas),
            migasJsonLd(locale as Locale, [
              { nombre: "Blog", ruta: locale === "es" ? "/blog" : `/${locale}/blog` },
              { nombre: post.title, ruta: url },
            ]),
          ]}
        />
      )}
      <ReadingProgress targetId="articulo" />

      {/* ── Cabecera ── */}
      <section className="v2-frame">
        <div className="flex flex-col gap-7 px-5 pb-12 pt-10 md:px-0 lg:pb-14 lg:pt-14">
          {borradorId ? (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-[14px]">
              <NextLink href="/preview/blog" prefetch={false} className="v2-link"><ArrowLeft size={14} /> Borradores</NextLink>
              <span className="v2-label text-[var(--v2-accent)]">Vista previa privada</span>
              <a href={`/admin/collections/posts/${borradorId}`} className="v2-link">Editar en Payload <ArrowRight size={14} /></a>
            </div>
          ) : (
            <Link href="/blog" className="v2-link v2-hero-in self-start text-[14px] text-[var(--v2-muted)] hover:text-[var(--v2-text)]">
              <ArrowLeft size={14} /> {t("volver")}
            </Link>
          )}
          {post.tags && post.tags.length > 0 && (
            <div className="v2-hero-in flex flex-wrap gap-2" style={{ animationDelay: "60ms" }}>
              {post.tags.slice(0, 4).map((x) => (
                <span key={x} className="rounded-[4px] bg-[var(--v2-hover)] px-2.5 py-1 text-[12.5px] text-[var(--v2-muted)]">
                  {x}
                </span>
              ))}
            </div>
          )}
          <h1
            className="v2-hero-in v2-hero-lcp v2-h1 v2-h1--doc max-w-[980px]"
            style={{ animationDelay: "120ms" }}
          >
            {post.title}
          </h1>
          {post.excerpt && (
            <p className="v2-hero-in max-w-[680px] text-[17px] leading-[1.6] text-[var(--v2-muted)] lg:max-w-[1060px] lg:text-balance lg:text-[19px]" style={{ animationDelay: "180ms" }}>
              {post.excerpt}
            </p>
          )}
          <div className="v2-hero-in v2-label flex flex-wrap items-center gap-x-3 gap-y-1" style={{ animationDelay: "240ms" }}>
            {post.author && (
              <span>
                {t("por")} {post.author}
              </span>
            )}
            {post.publishedAt && (
              <>
                <span aria-hidden>·</span>
                <span>{fechaPost(post.publishedAt, locale, true)}</span>
              </>
            )}
            <span aria-hidden>·</span>
            <span className="text-[var(--v2-accent)]">{t("min", { n: minutosDe(post.content) })}</span>
          </div>
        </div>
        {post.coverImage && (
          <div className="v2-hero-in px-5 pb-6 md:px-0" style={{ animationDelay: "300ms" }}>
            <PortadaPost post={{ ...post, fecha: "" }} className="aspect-[16/9] rounded-[8px] border border-[var(--v2-line)] lg:aspect-[21/9]" />
          </div>
        )}
      </section>

      {/* ── Artículo: índice y llamada a un lado, texto al otro ── */}
      <section className="v2-frame">
        <div className="v2-rail grid grid-cols-1 lg:grid-cols-12">
          <LineaArriba />
          <aside className="order-2 border-t border-[var(--v2-line)] p-6 md:p-10 lg:order-1 lg:col-span-4 lg:border-r lg:border-t-0 xl:col-span-3 xl:max-[85rem]:px-8">
            <div className="post-lateral flex flex-col gap-7">
              <IndicePost />
              {!borradorId && (
                <div className="post-herramientas flex flex-col gap-5">
                  <CompartirPost url={url} titulo={post.title} />
                  <ResumirPost />
                </div>
              )}
              <div className="v2-oscuro flex flex-col gap-3 rounded-[8px] border border-[var(--v2-line)] p-5">
                <div className="mb-1 flex items-center gap-2.5">
                  <Image src="/images/antonio-bellostas.webp" alt="" width={40} height={40} unoptimized
                    className="size-10 shrink-0 rounded-full border border-[var(--v2-line-strong)] object-cover" />
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[14px] font-medium">{intro("host.name")}</span>
                    <span className="text-[12px] text-[var(--v2-muted)]">{t("cta.label")}</span>
                  </div>
                </div>
                <p className="text-[21px] font-medium leading-[1.15] tracking-[-0.02em]">{t("cta.title")}</p>
                <p className="text-[14px] leading-[1.45] text-[var(--v2-muted)]">{t("cta.body")}</p>
                <Link href="/intro" className="v2-btn v2-btn--primary v2-btn--sm mt-1 self-start">
                  {t("cta.button")} <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </aside>
          <article id="articulo" className="order-1 min-w-0 px-6 py-12 md:px-10 lg:order-2 lg:col-span-8 lg:px-14 lg:py-14 xl:col-span-9">
            <div className="max-w-[720px]">
              <div className="prose-bellostas">
                <SafeRichText
                  data={post.content}
                  fallback={post.excerpt ? <p>{post.excerpt}</p> : null}
                />
              </div>
              {locale === "es" && GUIAS_MIGRACION.some((guia) => guia.slug === slug) && (
                <Link href={slug === GUIA_ASTRO ? rutaWordPressAstro : "/services/migraciones"} className="v2-link mt-10">
                  {slug === GUIA_ASTRO ? "Ver la migración a Astro y Payload CMS" : "Cómo migramos tu web desde WordPress"} <ArrowRight size={14} />
                </Link>
              )}
            </div>
          </article>
        </div>
      </section>

      {/* ── Relacionados ── */}
      {relacionados.length > 0 && (
        <section className="v2-frame">
          <div className="v2-rail">
            <LineaArriba />
            <div className="flex flex-col items-start justify-between gap-5 px-6 py-14 md:flex-row md:items-end md:px-10 lg:py-16">
              <div className="flex flex-col gap-4">
                <span className="v2-label" data-reveal>
                  {t("relacionados.label")}
                </span>
                <h2 className="v2-h2" data-reveal>
                  {t("relacionados.title_part1")}
                  <em className="v2-cursiva text-[var(--v2-accent)]">{t("relacionados.title_emphasis")}</em>
                  {t("relacionados.title_part2")}
                </h2>
              </div>
              <Link href="/blog" className="v2-link" data-reveal>
                {t("relacionados.todos")} <ArrowRight size={14} className="text-[var(--v2-accent)]" />
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-px border-t border-[var(--v2-line)] bg-[var(--v2-line)] md:grid-cols-3">
              {relacionados.map((p, i) => (
                <TarjetaPost key={p.slug} post={p} i={i} leer={t("leer")} />
              ))}
              {Array.from({ length: (3 - (relacionados.length % 3)) % 3 }).map((_, i) => (
                <div key={`hueco-${i}`} aria-hidden className="hidden bg-[var(--v2-bg)] md:block" />
              ))}
            </div>
          </div>
        </section>
      )}

      <FaqV2 ns={esGuiaAstro ? "v2Blog.faqAstro" : "v2Blog.faq"} encabezados={esGuiaAstro} />
      <ClosingBand />
    </PaginaServicio>
  );
}
