import type { Metadata } from "next";
import Script from "next/script";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { defaultLocale, locales, type Locale } from "@/i18n";
import { alternatesDe, estudioJsonLd, imagenDeRuta, webJsonLd } from "@/lib/seo";
import { HtmlLangSync } from "@/components/effects/HtmlLangSync";
import { TrackingBootstrap } from "@/components/effects/TrackingBootstrap";
import { MotionProvider } from "@/components/providers/MotionProvider";
import { CookieProvider } from "@/components/cookies/CookieProvider";
import { AnalyticsLoader } from "@/components/cookies/AnalyticsLoader";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://bellostas.studio";
const GA_ID = process.env.NEXT_PUBLIC_GA4_ID;

/**
 * Google Consent Mode v2 bootstrap. The tag loads on EVERY page (so Google can
 * detect it), but with tracking storage DENIED by default — no analytics
 * cookies fire until the visitor accepts in the cookie banner. The default is
 * read straight from the stored consent so returning visitors who already
 * accepted get `granted` immediately. `AnalyticsLoader` flips consent on change.
 *
 * The proposal token is a bearer credential: whoever holds the URL can read
 * the proposal and accept it. It must never reach a third-party report, so the
 * page_location is sanitised before the page_view leaves the browser.
 */
const gaConsentBootstrap = GA_ID
  ? `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}var a='denied';try{var r=localStorage.getItem('bellostas-cookie-consent');if(r){var p=JSON.parse(r);if(p&&p.version===1&&p.choices&&p.choices.analytics===true)a='granted';}}catch(e){}gtag('consent','default',{ad_storage:'denied',analytics_storage:a,ad_user_data:'denied',ad_personalization:'denied'});gtag('js',new Date());var l=location.pathname.replace(/(\\/(?:propuestas|compra)\\/)[^/]+/,'$1[token]');gtag('config','${GA_ID}',{anonymize_ip:true,page_location:location.origin+l+location.search});`
  : "";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  // Fall back to default locale's metadata for invalid locale slugs (the
  // layout itself renders the 404 in that case, but generateMetadata still
  // runs for the page).
  const safeLocale = (
    locales.includes(locale as Locale) ? locale : defaultLocale
  ) as Locale;
  const t = await getTranslations({ locale: safeLocale, namespace: "meta" });

  // Canónica y hreflang de la página pedida (lib/seo.ts).
  const { alternates, clave } = await alternatesDe(safeLocale);
  const imagen = imagenDeRuta(clave, safeLocale);

  return {
    metadataBase: new URL(SITE_URL),
    title: t("title"),
    description: t("description"),
    verification: {
      google: "OTzUYI1ByopRYh-hD9AiH8T_1xd6lluMj_SsQ1CijWU",
    },
    icons: {
      icon: [
        {
          url: "/favicon-bellostas-studio.png",
          type: "image/png",
          sizes: "192x192",
        },
      ],
      shortcut: "/favicon-bellostas-studio.png",
      apple: [{ url: "/favicon-bellostas-studio.png", sizes: "192x192" }],
    },
    alternates,
    // Sin título ni descripción: Next los toma de los de cada página. Antes
    // iban los de la home y cualquier enlace compartido salía como la home.
    openGraph: {
      url: (alternates?.canonical as string | undefined) ?? SITE_URL,
      siteName: "Bellostas Studio",
      locale: safeLocale === "es" ? "es_ES" : "en_US",
      type: "website",
      images: [{ url: imagen, width: 1200, height: 630, alt: "Bellostas Studio" }],
    },
    twitter: {
      card: "summary_large_image",
    },
  };
}

/**
 * Guard that triggers Next's `notFound()` from inside the React tree.
 *
 * Why nested instead of called at the top of the layout: throwing from the
 * top would abort the locale layout before its providers are mounted, and
 * the not-found page would render without translations / context. By throwing
 * from inside `<main>`, all the wrapping providers stay in scope and the 404
 * page gets the full setup.
 */
function LocaleGuard({
  isValid,
  children,
}: {
  isValid: boolean;
  children: React.ReactNode;
}) {
  if (!isValid) notFound();
  return <>{children}</>;
}

// El servidor conserva todos los textos. Evitamos serializar en cada visita
// páginas completas que no se consultan desde el navegador.
async function mensajesCliente(locale: Locale) {
  const messages = { ...await getMessages({ locale }) };
  delete messages.legal;
  delete messages.v2Proceso;
  delete messages.servicePages; // Plantilla anterior de servicios.

  // En estos servicios solo el acordeón de preguntas usa useTranslations.
  // Migraciones, el blog y las páginas locales tienen además otras secciones interactivas.
  for (const ns of [
    "v2Apps", "v2Automatizaciones", "v2Brand", "v2Ecommerce", "v2Precios",
    "v2SeoAeo", "v2ServiciosHub", "v2Video", "v2Webs", "v2WhiteLabel",
  ]) {
    messages[ns] = { faq: messages[ns].faq };
  }
  return messages;
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isValidLocale = locales.includes(locale as Locale);
  // Use the requested locale when valid; fall back to default so providers
  // and the navbar still get sensible translations on the invalid-locale 404.
  const effectiveLocale = (isValidLocale ? locale : defaultLocale) as Locale;
  setRequestLocale(effectiveLocale);

  const messages = await mensajesCliente(effectiveLocale);

  // El estudio y la web, en todas las páginas; cada página añade lo suyo y
  // enlaza con estos nodos por su @id.
  const graphJsonLd = {
    "@context": "https://schema.org",
    "@graph": [estudioJsonLd(effectiveLocale), webJsonLd()],
  };

  return (
    <NextIntlClientProvider messages={messages} locale={effectiveLocale}>
      {GA_ID && (
        <>
          {/* Google Consent Mode v2 — denied by default, granted on consent */}
          <script dangerouslySetInnerHTML={{ __html: gaConsentBootstrap }} />
          {/* Cuando la página ya ha cargado: Analytics no compite con la web por el
              procesador (Lighthouse lo marcaba como JS sin usar en la carga). */}
          <Script strategy="lazyOnload" src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} />
        </>
      )}
      <CookieProvider>
        <HtmlLangSync locale={effectiveLocale} />
        <TrackingBootstrap />
        {/* Cada página de la web trae su cabecera, su pie y su raíz (V2Root):
            aquí solo van los proveedores. La web anterior (V1) está en
            archivo/web-v1. */}
        <MotionProvider>
          <LocaleGuard isValid={isValidLocale}>{children}</LocaleGuard>
        </MotionProvider>
        <AnalyticsLoader />
      </CookieProvider>

      {/* JSON-LD lives in the body — crawlers parse it from anywhere in the document. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(graphJsonLd).replace(/</g, "\\u003c") }}
      />
    </NextIntlClientProvider>
  );
}
