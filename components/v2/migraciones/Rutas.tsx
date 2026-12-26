import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/navigation";
import { TOOL_LOGOS } from "@/lib/tool-logos";
import { getPosts } from "@/lib/cms/posts";
import { fechaPost } from "@/lib/v2/fechas";
import { GUIA_ASTRO, GUIAS_MIGRACION } from "@/lib/v2/guias-migracion";
import { clavesMigracion, type RutaMigracion } from "@/lib/v2/rutas-migracion";
import { Cabecera, LineaArriba } from "@/components/v2/servicio/Secciones";
import { TarjetaPost } from "@/components/v2/blog/ListaBlog";
import s from "./rutas.module.css";

export const fichas = {
  "/services/migraciones/wordpress-a-astro": { id: "wordpress-a-astro", origen: "WordPress", destino: "Astro", color: "coral", guia: GUIA_ASTRO },
  "/services/migraciones/framer-a-astro": { id: "framer-a-astro", origen: "Framer", destino: "Astro", color: "lila", guia: "medir-clientes-web-formulario-crm" },
  "/services/migraciones/wordpress-a-nextjs": { id: "wordpress-a-nextjs", origen: "WordPress", destino: "Next.js", color: "azul", guia: "mapa-redirecciones-cambio-url" },
} as const satisfies Record<RutaMigracion, { id: string; origen: string; destino: string; color: string; guia: string }>;

function Sello({ nombre }: { nombre: string }) {
  return (
    <span className={s.sello}>
      <svg viewBox="0 0 24 24" fill="currentColor">
        <path d={TOOL_LOGOS[nombre]} />
      </svg>
    </span>
  );
}

/** Lámina del estudio. Los nombres de las plataformas aparecen también en el encabezado. */
export function GraficaRuta({ ruta, ejemplo }: { ruta: RutaMigracion; ejemplo?: string }) {
  const { origen, destino, color } = fichas[ruta];
  return (
    <div aria-hidden className={s.lamina} data-color={color} data-grande={ejemplo ? "" : undefined}>
      <div className={s.plano}>
        <svg className={s.lineas} viewBox="0 0 440 250" fill="none" stroke="currentColor">
          {[30, 410].map(x => [27, 223].map(y => <path key={x + "-" + y} d={`M${x-5} ${y}h10 m-5 -5v10`} />))}
          <path d="M25 87H415 M25 162H415 M107 18V232 M333 18V232" strokeWidth=".55" opacity=".45"/>
          <circle cx="107" cy="87" r="77" opacity=".46" /><circle cx="333" cy="162" r="77" opacity=".46" />
          <path d="M107 87H188Q220 87 220 119V130Q220 162 252 162H318" strokeWidth="2" strokeDasharray="4 5"/>
          <path className={s.flujo} d="M145 87H188Q220 87 220 119V130Q220 162 252 162H284" strokeWidth="5" strokeLinecap="round" strokeDasharray="5 200" />
          <path d="M253 154l9 8-9 8" strokeWidth="2"/>
        </svg>
        <Sello nombre={origen} /><Sello nombre={destino} />
        <span className={s.payload}><Sello nombre="Payload" /></span>
        <span className={s.indice}>01 / {origen}</span>
        <span className={s.fin}>02 / {destino} + Payload</span>
      </div>
      {ejemplo && <span className={s.ticket}><span>{ejemplo}</span><b><Check size={14} /> 200 OK</b></span>}
    </div>
  );
}

export async function Rutas({locale, actual}: {locale: string; actual?: RutaMigracion}) {
  const t = await getTranslations({locale, namespace: "v2Migraciones.rutas"});
  const rutas = clavesMigracion.filter(k => k !== actual);
  return (
    <section className="v2-frame scroll-mt-24" id="rutas">
      <div className="v2-rail">
        <LineaArriba />
        {actual ? (
          <div className="flex flex-wrap items-center justify-between gap-6 px-6 py-10 md:px-10">
            <h2 className="v2-h2">{locale === "es" ? "Otras migraciones" : "Other migrations"}</h2>
            <Link href="/services/migraciones" className="v2-link">{t("volver")} <ArrowRight size={16} /></Link>
          </div>
        ) : <Cabecera t={t} />}
        <div className={`grid gap-px border-t border-[var(--v2-line)] bg-[var(--v2-line)] ${actual ? "md:grid-cols-2" : "md:grid-cols-3"}`}>
          {rutas.map(ruta => {
            const { id, origen, destino } = fichas[ruta];
            return (
              <Link key={ruta} href={ruta} className={`${s.ruta} group flex flex-col gap-6 bg-[var(--v2-bg)] p-5 transition-colors hover:bg-[var(--v2-bg-2)] lg:p-7`}>
                {!actual && <GraficaRuta ruta={ruta} />}
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[22px] font-medium leading-[1.14] tracking-[-.02em] lg:text-[25px]">{origen} {locale === "es" ? "a" : "to"} {destino}</h3>
                  <ArrowUpRight size={20} className="v2-mm-flecha shrink-0 text-[var(--v2-accent)]" aria-hidden />
                </div>
                <p className="-mt-3 pb-3 text-[15.5px] leading-[1.55] text-[var(--v2-muted)]">{t(`${id}.summary`)}</p>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

type IdRuta = (typeof fichas)[RutaMigracion]["id"];
const lecturas: Partial<Record<IdRuta, string[]>> = {
  "framer-a-astro": ["landing-page-o-web-corporativa", "medir-clientes-web-formulario-crm", "mapa-redirecciones-cambio-url"],
  "wordpress-a-nextjs": ["redisenar-web-o-migrar-wordpress", "gestor-contenidos-prueba-entrega-web", "mapa-redirecciones-cambio-url"],
};

export async function GuiasMigracion({ locale, ruta, posts: publicados }: {
  locale: string;
  ruta?: IdRuta;
  posts?: Awaited<ReturnType<typeof getPosts>>;
}) {
  if (locale !== "es") return null;
  const posts = publicados ?? await getPosts(locale);
  const slugs = ruta && lecturas[ruta];
  const guias = (slugs ?? GUIAS_MIGRACION.map(g => g.slug)).flatMap(slug =>
    posts.filter(p => p.slug === slug)
  ).slice(0, 3);
  if (!guias.length) return null;
  const t = await getTranslations({locale, namespace: "v2Blog"});
  const r = await getTranslations({locale, namespace: "v2Migraciones.rutas"});
  return (
    <section className="v2-frame scroll-mt-24" id="guias">
      <div className="v2-rail">
        <LineaArriba />
        <div className="flex flex-col items-start justify-between gap-6 px-6 py-14 md:flex-row md:items-end md:px-10">
          <div className="flex flex-col gap-4">
            <span className="v2-label">{r("recurso")}</span>
            <h2 className="v2-h2">{r("guias")} <em className="v2-cursiva text-[var(--v2-accent)]">{r("tema")}.</em></h2>
          </div>
          <Link className="v2-link" href="/blog">{t("relacionados.todos")} <ArrowRight size={15} /></Link>
        </div>
        <div className={`grid gap-px border-t border-[var(--v2-line)] bg-[var(--v2-line)] ${guias.length === 3 ? "md:grid-cols-3" : guias.length === 2 ? "md:grid-cols-2" : "md:grid-cols-1"}`}>
          {guias.map((p,i) => <TarjetaPost key={p.slug} i={i} post={{...p, fecha: fechaPost(p.publishedAt,locale)}} leer={t("leer")} />)}
        </div>
      </div>
    </section>
  );
}
