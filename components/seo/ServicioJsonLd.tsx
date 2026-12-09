import { getTranslations } from "next-intl/server";
import type { Locale } from "@/i18n";
import { ORG_ID, absoluta, migasJsonLd, preguntasJsonLd, rutaEn, sinMarca, type Clave } from "@/lib/seo";
import { JsonLd } from "./JsonLd";

const PREGUNTAS = ["q1", "q2", "q3", "q4", "q5", "q6"];

/**
 * Datos estructurados de una página de servicio de la V2: el servicio (lo
 * ofrece el estudio), sus preguntas frecuentes y las migas de pan. Todo sale
 * de los mismos textos que se ven en la página (messages → ns).
 */
export async function ServicioJsonLd({ locale, ns, ruta }: { locale: string; ns: string; ruta: Clave }) {
  const loc = locale as Locale;
  const t = await getTranslations({ locale, namespace: ns });
  const nombre = sinMarca(t("metaTitle"));
  const url = absoluta(rutaEn(ruta, loc));
  const esHub = ruta === "/services";
  const tn = await getTranslations({ locale, namespace: "nav" });
  const servicios = { nombre: tn("services"), ruta: rutaEn("/services", loc) };

  const preguntas = PREGUNTAS.filter((k) => t.has(`faq.items.${k}.question`)).map((k) => ({
    question: t(`faq.items.${k}.question`),
    answer: t(`faq.items.${k}.answer`),
  }));

  return (
    <JsonLd
      datos={[
        esHub
          ? null
          : {
              "@context": "https://schema.org",
              "@type": "Service",
              "@id": `${url}#servicio`,
              name: nombre,
              description: t("metaDescription"),
              url,
              provider: { "@id": ORG_ID },
              areaServed: { "@type": "Country", name: locale === "es" ? "España" : "Spain" },
            },
        preguntasJsonLd(preguntas),
        migasJsonLd(loc, esHub ? [servicios] : [servicios, { nombre, ruta: rutaEn(ruta, loc) }]),
      ]}
    />
  );
}
