import { headers } from "next/headers";
import type { Metadata } from "next";
import { defaultLocale, locales, type Locale } from "@/i18n";
import { pathnames } from "@/navigation";

/*
 * Lo común del SEO de la web: la dirección canónica y los hreflang de cada
 * página, la imagen que sale al compartir y los datos del estudio para los
 * datos estructurados (JSON-LD). Todos los datos del estudio son los que ya
 * están publicados en la web (pie, botón de WhatsApp, ficha de Google).
 */

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://bellostas.studio").replace(/\/$/, "");

/** Identificadores de los nodos del estudio y de la web, para enlazarlos desde cada página. */
export const ORG_ID = `${SITE_URL}/#estudio`;
export const WEBSITE_ID = `${SITE_URL}/#web`;

/**
 * Landings de ciudad: solo existen en español (/en/diseno-web-* redirige a la
 * de español), así que no llevan hreflang a inglés.
 */
export const RUTAS_SOLO_ES: readonly string[] = ["/diseno-web-zaragoza", "/diseno-web-huesca", "/diseno-web-teruel"];

/** Imagen para compartir (1200 × 630) de cada ruta; el resto usa la del estudio. */
const IMAGEN_DE_RUTA: Record<string, string> = {
  "/diseno-web-huesca": "huesca",
  "/diseno-web-zaragoza": "zaragoza",
  "/diseno-web-teruel": "teruel",
};
export const ogImagen = (clave: string = "estudio") => `${SITE_URL}/og/${clave}.png`;

export function absoluta(ruta: string): string {
  if (/^https?:\/\//.test(ruta)) return ruta;
  return `${SITE_URL}${ruta.startsWith("/") ? ruta : `/${ruta}`}`;
}

export type Clave = keyof typeof pathnames;

/** Ruta pública de una clave interna en un idioma (sin prefijo en español). */
export function rutaEn(clave: Clave, locale: Locale, slug?: string): string {
  const valor = pathnames[clave];
  let p: string = typeof valor === "string" ? valor : valor[locale];
  if (slug) p = p.replace("[slug]", slug);
  return locale === defaultLocale ? p : `/${locale}${p === "/" ? "" : p}`;
}

/**
 * Canónica y hreflang de la página pedida. Se deduce de la dirección pública
 * (cabecera x-pathname, la pone proxy.ts): se busca su ruta interna y se
 * resuelve la de cada idioma. Los casos (/trabajos/<slug> ↔ /en/work/<slug>)
 * también llevan sus alternativas; las landings de ciudad, solo la canónica.
 */
export async function alternatesDe(locale: Locale): Promise<{ alternates: Metadata["alternates"]; clave: Clave | null }> {
  const pedida = (await headers()).get("x-pathname") ?? "/";

  // Sin el prefijo de idioma.
  let ruta = pedida;
  for (const l of locales) {
    if (ruta === `/${l}`) {
      ruta = "/";
      break;
    }
    if (ruta.startsWith(`/${l}/`)) {
      ruta = ruta.slice(l.length + 1) || "/";
      break;
    }
  }
  if (ruta.length > 1) ruta = ruta.replace(/\/$/, "");

  let clave: Clave | null = null;
  let slug: string | undefined;
  for (const k of Object.keys(pathnames) as Clave[]) {
    const v = pathnames[k];
    const local = typeof v === "string" ? v : v[locale];
    if (local === ruta) {
      clave = k;
      break;
    }
    // Rutas con [slug]: solo los casos, que existen en los dos idiomas.
    if (k === "/work/[slug]" && local.includes("[slug]")) {
      const base = local.replace("/[slug]", "/");
      if (ruta.startsWith(base) && !ruta.slice(base.length).includes("/") && ruta.length > base.length) {
        clave = k;
        slug = ruta.slice(base.length);
        break;
      }
    }
  }

  if (!clave) return { alternates: { canonical: absoluta(pedida) }, clave: null };

  const canonical = absoluta(rutaEn(clave, locale, slug));
  if (RUTAS_SOLO_ES.includes(clave)) return { alternates: { canonical }, clave };

  return {
    alternates: {
      canonical,
      languages: {
        es: absoluta(rutaEn(clave, "es", slug)),
        en: absoluta(rutaEn(clave, "en", slug)),
        "x-default": absoluta(rutaEn(clave, defaultLocale, slug)),
      },
    },
    clave,
  };
}

export function imagenDeRuta(clave: string | null, locale: Locale): string {
  return ogImagen((clave && IMAGEN_DE_RUTA[clave]) || (locale === "es" ? "estudio" : "estudio-en"));
}

/* -------------------------------------------------------------------------- */
/*  JSON-LD del estudio                                                       */
/* -------------------------------------------------------------------------- */

/** El estudio: empresa de servicios profesionales con sede en Huesca. */
export function estudioJsonLd(locale: Locale) {
  return {
    "@type": "ProfessionalService",
    "@id": ORG_ID,
    name: "Bellostas Studio",
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: `${SITE_URL}/logos/logo-negro.png`,
      width: 1200,
      height: 162,
    },
    image: ogImagen(),
    description:
      locale === "es"
        ? "Estudio de diseño y desarrollo web en Huesca: webs, tiendas online, identidad de marca y aplicaciones a medida."
        : "Web design and development studio in Huesca, Spain: websites, online stores, brand identity and custom web apps.",
    email: "info@bellostas.studio",
    telephone: "+34 624 01 04 24",
    foundingDate: "2022",
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      email: "info@bellostas.studio",
      availableLanguage: ["es", "en"],
      url: absoluta(rutaEn("/contact", locale)),
    },
    founder: {
      "@type": "Person",
      name: "Antonio Bellostas",
      sameAs: ["https://www.linkedin.com/in/antonio-bellostas/"],
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: "C. Fornillos, 13",
      postalCode: "22005",
      addressLocality: "Huesca",
      addressRegion: "Aragón",
      addressCountry: "ES",
    },
    areaServed: [
      { "@type": "City", name: "Huesca" },
      { "@type": "City", name: "Zaragoza" },
      { "@type": "City", name: "Teruel" },
      { "@type": "AdministrativeArea", name: "Aragón" },
      { "@type": "Country", name: "España" },
    ],
    sameAs: ["https://www.instagram.com/bellostas.studio/"],
  };
}

/** La web, con su editor (el estudio). */
export function webJsonLd() {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_URL,
    name: "Bellostas Studio",
    inLanguage: ["es-ES", "en"],
    publisher: { "@id": ORG_ID },
  };
}

/** Migas de pan: la primera es siempre la home del idioma. */
export function migasJsonLd(locale: Locale, migas: { nombre: string; ruta: string }[]) {
  const inicio = { nombre: locale === "es" ? "Inicio" : "Home", ruta: locale === "es" ? "/" : `/${locale}` };
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [inicio, ...migas].map((m, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: m.nombre,
      item: absoluta(m.ruta),
    })),
  };
}

/** Las preguntas de una página (las mismas q1…q6 que enseña FaqV2). */
export function preguntasJsonLd(items: { question?: string; answer?: string }[]) {
  const validas = items.filter((q): q is { question: string; answer: string } => Boolean(q?.question && q?.answer));
  if (!validas.length) return null;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: validas.map((q) => ({
      "@type": "Question",
      name: q.question,
      acceptedAnswer: { "@type": "Answer", text: q.answer },
    })),
  };
}

/** Quita la marca del final de un título: «Webs a medida · Bellostas Studio» → «Webs a medida». */
export function sinMarca(titulo: string): string {
  return titulo.replace(/\s*[·|]\s*Bellostas Studio\s*$/, "").trim();
}

/**
 * Open Graph completo para una página que necesita algo propio (otra imagen,
 * tipo artículo…). Si una página define openGraph, sustituye entero al del
 * layout, así que aquí se repite lo común.
 */
export async function openGraphPagina(
  locale: Locale,
  extra: { url?: string; imagen?: string; alt?: string; type?: "website" | "article"; publishedTime?: string; authors?: string[] },
): Promise<NonNullable<Metadata["openGraph"]>> {
  const { alternates, clave } = await alternatesDe(locale);
  const url = extra.url ?? (alternates?.canonical as string | undefined) ?? SITE_URL;
  const imagen = extra.imagen ? absoluta(extra.imagen) : imagenDeRuta(clave, locale);
  const comun = {
    url,
    siteName: "Bellostas Studio",
    locale: locale === "es" ? "es_ES" : "en_US",
    images: [{ url: imagen, ...(extra.imagen ? {} : { width: 1200, height: 630 }), alt: extra.alt ?? "Bellostas Studio" }],
  };
  if (extra.type === "article") {
    return { ...comun, type: "article", publishedTime: extra.publishedTime, authors: extra.authors };
  }
  return { ...comun, type: "website" };
}
