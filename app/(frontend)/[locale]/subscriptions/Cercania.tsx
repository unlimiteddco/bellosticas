import type { CSSProperties } from "react";
import { Check, Lightbulb, Mic, MousePointer2, PhoneOff, Video } from "lucide-react";
import { getTranslations } from "next-intl/server";
import s from "./partner.module.css";

/** El trato: las dos llamadas al mes, con quién se habla, que ya conocemos la marca y que también proponemos. */
export async function Cercania({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "v2Suscripciones.cerca" });
  const texto = (k: string) => (
    <div className={s.cercaTexto}>
      <h3>{t(`${k}.titulo`)}</h3>
      <p>{t(`${k}.texto`)}</p>
    </div>
  );
  // El retrato de la página del estudio, recortado a la cara.
  const yo = <img src="/suscripciones/antonio.webp" alt="" width={40} height={40} loading="lazy" />;

  return (
    <ul className={s.cerca}>
      <li className={s.cercaCaja} data-reveal>
        <div className={`${s.escena} ${s.llamada}`} aria-hidden>
          <span className={s.camara} data-habla>
            <img src="/antonio.jpg" alt="" width={480} height={640} loading="lazy" />
            <b>
              <i />
              <i />
              <i />
              Antonio
            </b>
          </span>
          <span className={s.camara}>
            <img src="/cliente.jpg" alt="" width={480} height={640} loading="lazy" />
            <b>{t("tu")}</b>
          </span>
          <span className={s.mandos}>
            <i>
              <Mic size={16} />
            </i>
            <i>
              <Video size={16} />
            </i>
            <i>
              <PhoneOff size={16} />
            </i>
          </span>
          <div className={s.agenda}>
            <strong>{t("llamadas.hoy")}</strong>
            {(t.raw("llamadas.puntos") as string[]).map((x, i) => (
              <span key={x} style={{ "--i": i } as CSSProperties}>
                <i>
                  <Check size={12} strokeWidth={3.4} />
                </i>
                {x}
              </span>
            ))}
          </div>
        </div>
        {texto("llamadas")}
      </li>

      <li className={s.cercaCaja} data-reveal>
        <div className={`${s.escena} ${s.chat}`} aria-hidden>
          {(t.raw("directo.mensajes") as string[]).map((x, i) => (
            <p key={x} data-mio={i % 2 === 0 || undefined} style={{ "--i": i } as CSSProperties}>
              {i % 2 === 1 && yo}
              <span>{x}</span>
            </p>
          ))}
        </div>
        {texto("directo")}
      </li>

      <li className={s.cercaCaja} data-reveal>
        <div className={`${s.escena} ${s.archivo}`} aria-hidden>
          <div className={s.carpeta}>
            <img src="/suscripciones/manual-mini.webp" alt="" width={480} height={304} loading="lazy" />
            <span className={s.muestras}>
              {["#0d5c43", "#17b26a", "#c9f2dc", "#10221c"].map((c) => (
                <i key={c} style={{ background: c }} />
              ))}
              <b>Aa</b>
            </span>
          </div>
          <ul>
            {(t.raw("marca.archivos") as string[]).map((x, i) => (
              <li key={x} style={{ "--i": i } as CSSProperties}>
                <span className={s.visto}>
                  <Check size={12} strokeWidth={3.4} />
                </span>
                {x}
              </li>
            ))}
          </ul>
        </div>
        {texto("marca")}
      </li>

      <li className={s.cercaCaja} data-reveal>
        <div className={s.escena} aria-hidden>
          <div className={`${s.revisa} ${s.idea}`}>
            <span className={s.ideaAlto}>
              {yo}
              <span className={s.tipo} data-tipo="idea">
                <Lightbulb size={14} />
                {t("ideas.etiqueta")}
              </span>
            </span>
            <strong>{t("ideas.ejemplo")}</strong>
            <div className={s.revisaPie}>
              <span>{t("ideas.luego")}</span>
              <span className={s.aprobar}>
                <i>{t("ideas.anadir")}</i>
                <i>
                  <Check size={15} strokeWidth={3} />
                  {t("ideas.anadida")}
                </i>
              </span>
            </div>
            <span className={s.revisaRaton}>
              <MousePointer2 size={20} fill="currentColor" stroke="#fff" strokeWidth={1.6} />
              <b>{t("tu")}</b>
            </span>
          </div>
        </div>
        {texto("ideas")}
      </li>
    </ul>
  );
}
