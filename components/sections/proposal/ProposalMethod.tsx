import { EditorialLabel } from "@/components/ui/EditorialLabel";
import { MixedHeadline } from "@/components/ui/MixedHeadline";
import { Reveal } from "@/components/ui/Reveal";
import { getTranslations } from "next-intl/server";

/**
 * Cómo se trabaja.
 *
 * Es contenido de estudio, no de cliente: las reglas del proceso son las
 * mismas en todos los proyectos. Va antes del precio a propósito — quien lee
 * "una fase cerrada no se reabre" ya no está comparando presupuestos, está
 * juzgando a un profesional.
 *
 * Las tres reglas a la vista: en fila cuando hay sitio y apiladas en el móvil.
 * Es una sección para recorrer de un vistazo (y la misma que sale en el PDF),
 * con el estilo claro y de líneas finas del resto: número en mono rojo, como
 * en «Fase a fase».
 */
export async function ProposalMethod({
  locale,
  v2 = false,
}: {
  locale: string;
  v2?: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "proposalPage.method" });
  const reglas = ["r1", "r2", "r3"] as const;

  return (
    <section id="metodo" className="scroll-mt-28">
      {v2 ? (
        // El mismo encabezado que el resto de bloques de la propuesta.
        <div className="mb-7 flex flex-col gap-4">
          <span className="v2-label">{t("label")}</span>
          <h2 className="v2-h2">
            {t("title_1")}
            <em className="font-display italic font-semibold text-[var(--v2-accent)]">
              {t("title_accent")}
            </em>
            {t("title_2")}
          </h2>
        </div>
      ) : (
        <>
          <Reveal>
            <EditorialLabel>{`// ${t("label")}`}</EditorialLabel>
          </Reveal>
          <Reveal delay={0.08}>
            <MixedHeadline
              className="text-[32px] md:text-[44px] mt-4 mb-8"
              parts={[
                { text: t("title_1") },
                { text: t("title_accent"), accent: true },
                { text: t("title_2") },
              ]}
            />
          </Reveal>
        </>
      )}

      <Reveal delay={0.12}>
        <ol className="grid grid-cols-1 border-t border-[var(--v2-line)] md:grid-cols-3">
          {reglas.map((k, i) => (
            <li
              key={k}
              className={`flex flex-col gap-2.5 py-6 md:py-7 ${
                i > 0
                  ? "border-t border-[var(--v2-line)] md:border-l md:border-t-0 md:pl-7"
                  : ""
              } ${i < reglas.length - 1 ? "md:pr-7" : ""}`}
            >
              <span className="font-mono text-[12px] text-[var(--v2-accent)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="text-[19px] font-medium leading-[1.25] tracking-[-0.015em]">
                {t(`${k}_title`)}
              </h3>
              <p className="text-[15px] leading-[1.6] text-[var(--v2-muted)]">
                {t(`${k}_body`)}
              </p>
            </li>
          ))}
        </ol>
      </Reveal>
    </section>
  );
}
