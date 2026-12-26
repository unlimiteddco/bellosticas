import { notFound } from "next/navigation";
import { getRequestConfig } from "next-intl/server";

export const locales = ["es", "en"] as const;
export const defaultLocale = "es" as const;
export type Locale = (typeof locales)[number];

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !locales.includes(locale as Locale)) {
    locale = defaultLocale;
  }

  const messages = (await import(`./messages/${locale}.json`)).default;
  // El borrador local no añade textos a las páginas de producción.
  if (process.env.NODE_ENV === "development" && locale === "es") {
    const v2TiendaZaragoza = (await import("./messages/borradores/tienda-zaragoza.json")).default;
    return { locale, messages: { ...messages, v2TiendaZaragoza } };
  }
  return { locale, messages };
});
