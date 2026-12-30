import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { VIDEO_PORTADA_DG } from "@/lib/v2/videos-casos";
import { Link } from "@/navigation";
import { Clip } from "./Clip";
import s from "./partner.module.css";

/**
 * Quién nos ha confiado ya su marca: Digital Green, con lo que les hicimos en
 * marcha. Es un cliente del estudio; aquí no se dice que tenga la suscripción.
 */
export async function Aval({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "v2Suscripciones.aval" });
  const caso = { pathname: "/work/[slug]", params: { slug: "digital-green" } } as const;
  return (
    <div className={s.aval}>
      <div className={s.avalTexto}>
        <span className={s.avalLogo} data-reveal>
          <img src="/client-logos/digital-green.svg" alt="Digital Green" width={438} height={46} />
          <img src="/client-logos/digital-green-blanco.svg" alt="" width={438} height={46} />
        </span>
        <h2 className="v2-h2" data-reveal>
          {t("title_part1")}
          <em className="v2-cursiva text-[var(--v2-accent)]">{t("title_emphasis")}</em>
          {t("title_part2")}
        </h2>
        <p data-reveal>{t("sub")}</p>
        <Link href={caso} className="v2-link self-start" data-reveal>
          {t("ver")} <ArrowRight size={14} aria-hidden />
        </Link>
      </div>
      <Link href={caso} className={s.avalClip} data-reveal tabIndex={-1} aria-hidden>
        <Clip src={VIDEO_PORTADA_DG} poster={VIDEO_PORTADA_DG.replace(".mp4", ".webp")} />
      </Link>
    </div>
  );
}
