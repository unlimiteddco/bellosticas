import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { ArrowRight } from "lucide-react";
import { getCMS } from "@/lib/cms/client";
import { getPosts, toSummary } from "@/lib/cms/posts";
import { getProjects } from "@/lib/cms/projects";
import { ArticuloBlog } from "@/components/v2/blog/ArticuloBlog";
import { PaginaServicio } from "@/components/v2/servicio/PaginaServicio";

export const metadata: Metadata = {
  title: "Borradores · Bellostas Studio",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
  alternates: null,
};

/** Revisión local con la sesión del administrador. Las rutas públicas siguen
 * consultando exclusivamente las publicaciones, incluso con sesión iniciada. */
export default async function Borradores({ params }: {
  params: Promise<{ locale: string; id?: string[] }>;
}) {
  const { locale, id } = await params;
  if (process.env.NODE_ENV !== "development" || locale !== "es") notFound();
  if (id && (id.length !== 1 || !/^[1-9]\d{0,8}$/.test(id[0]))) notFound();
  setRequestLocale(locale);

  const cms = await getCMS();
  if (!cms) notFound();
  const { user } = await cms.auth({ headers: await headers() });
  if (!user || user.collection !== "users") {
    const destino = id ? `/preview/blog/${id[0]}` : "/preview/blog";
    redirect(`/admin/login?redirect=${encodeURIComponent(destino)}`);
  }

  const opciones = {
    collection: "posts", locale, user, overrideAccess: false, draft: true,
  } as const;
  if (id) {
    const doc = await cms.findByID({ ...opciones, id: Number(id[0]), depth: 1, disableErrors: true });
    if (!doc || doc._status !== "draft") notFound();
    const post = { ...toSummary(doc), content: doc.content };
    const [todos, proyectos] = await Promise.all([getPosts(locale), getProjects(locale)]);
    return <ArticuloBlog locale={locale} post={post} todos={todos} proyectos={proyectos} borradorId={Number(doc.id)} />;
  }

  const [proyectos, { docs }] = await Promise.all([
    getProjects(locale),
    cms.find({
      ...opciones, depth: 0, pagination: false, sort: "id",
      select: { title: true, excerpt: true },
      where: { _status: { equals: "draft" } },
    }),
  ]);
  return (
    <PaginaServicio locale={locale} proyectos={proyectos}>
      <section className="v2-frame">
        <div className="flex flex-col gap-6 px-6 py-14 md:px-10 lg:py-20">
          <span className="v2-label">Vista privada · {docs.length} borradores</span>
          <h1 className="v2-h1">Blog <em className="v2-cursiva text-[var(--v2-accent)]">en revisión.</em></h1>
          <p className="max-w-[640px] text-[var(--v2-muted)]">Abre un artículo para verlo con el diseño de la web. Si lo editas en Payload, guarda el borrador y vuelve a cargar la vista previa.</p>
          <a className="v2-link self-start" href="/admin/collections/posts">Abrir Payload <ArrowRight size={16} /></a>
        </div>
        <ol>
          {docs.map((post, index) => (
            <li key={post.id} className="border-t border-[var(--v2-line)]">
              <a href={`/preview/blog/${post.id}`} className="group flex items-start gap-4 px-6 py-7 transition-colors hover:bg-[var(--v2-hover)] md:gap-9 md:px-10">
                <span className="v2-label pt-1.5">{String(index + 1).padStart(2, "0")}</span>
                <div className="flex-1">
                  <h2 className="text-xl font-medium leading-tight tracking-tight md:text-2xl">{String(post.title || "Sin título")}</h2>
                  {typeof post.excerpt === "string" && <p className="mt-2 max-w-[740px] text-base text-[var(--v2-muted)]">{post.excerpt}</p>}
                </div>
                <ArrowRight className="mt-1 text-[var(--v2-accent)]" size={18} />
              </a>
            </li>
          ))}
        </ol>
      </section>
    </PaginaServicio>
  );
}
