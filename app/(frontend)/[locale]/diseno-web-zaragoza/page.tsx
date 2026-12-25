import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getLocalPage } from "@/lib/local-pages";
import { LocalV2 } from "@/components/v2/local/LocalV2";

/* «Diseño web en Zaragoza», en la V2. Solo en español, como la de la V1. */
const CLAVE = "zaragoza";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const config = getLocalPage(CLAVE);
  if (!config) return {};
  const t = await getTranslations({ locale, namespace: config.i18nNamespace });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  };
}

export default async function DisenoWebZaragozaV2({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const config = getLocalPage(CLAVE);
  if (!config) notFound();
  // La búsqueda es española: /en/... va a la versión en español.
  if (locale !== "es") permanentRedirect(`/${config.slug}`);
  return <LocalV2 config={config} locale={locale} />;
}
