import { EditorialLabel } from "@/components/ui/EditorialLabel";
import { MixedHeadline } from "@/components/ui/MixedHeadline";
import { Reveal } from "@/components/ui/Reveal";
import { getTranslations } from "next-intl/server";
import { MethodSteps } from "@/components/sections/proposal/MethodSteps";

/**
 * Cómo se trabaja.
 *
 * Es contenido de estudio, no de cliente: las reglas del proceso son las
 * mismas en todos los proyectos. Va antes del precio a propósito — quien lee
 * "una fase cerrada no se reabre" ya no está comparando presupuestos, está
 * juzgando a un profesional.
 *
 * Panel oscuro: la alternancia claro/oscuro es lo que da sensación de ir
 * pasando páginas en vez de bajar por una lista. Las reglas van de una en una
 * (MethodSteps): una regla ancha y una flecha a la siguiente.
 */
export async function ProposalMethod({ locale, v2 = false }: { locale: string; v2?: boolean }) {
  const t = await getTranslations({ locale, namespace: "proposalPage.method" });
  const reglas = ["r1", "r2", "r3"] as const;

  return (
    <section id="metodo" className="scroll-mt-28">
      <Reveal>
        {v2 ? <span className="v2-label">{t("label")}</span> : <EditorialLabel>{`// ${t("label")}`}</EditorialLabel>}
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

      <Reveal delay={0.12}>
        <MethodSteps
          pasos={reglas.map((k) => ({ title: t(`${k}_title`), body: t(`${k}_body`) }))}
          siguiente={t("next")}
          volver={t("restart")}
        />
      </Reveal>
    </section>
  );
}
