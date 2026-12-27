import type { CSSProperties, ReactNode } from "react";
import { Check, Mic, PanelsTopLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Boton, Raton, Tic } from "./Detalles";
import { Escena } from "./Escena";
import s from "./partner.module.css";

/** Cómo se trabaja, en tres pasos: se pide, se ordena y se aprueba. */
export async function Pasos({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "v2Suscripciones" });
  const paso = (n: number, k: string, escena: ReactNode) => (
    <li data-reveal>
      {escena}
      <div className={s.pasoTexto}>
        <span className={s.numero} aria-hidden>
          {n}
        </span>
        <h3>{t(`pasos.${k}.titulo`)}</h3>
        <p>{t(`pasos.${k}.texto`)}</p>
      </div>
    </li>
  );

  return (
    <ol className={s.pasos}>
      {/* Se dicta, y al acabar queda enviada y con su tipo puesto. */}
      {paso(
        1,
        "pide",
        <Escena className={s.dictado} pasos={[500, 2900, 700]} descanso={6200}>
          <div className={s.voz}>
            <p>
              {t("pasos.pide.dictado")
                .split(" ")
                .map((x, i) => (
                  <span key={i} style={{ "--i": i } as CSSProperties}>
                    {x}{" "}
                  </span>
                ))}
            </p>
            <div className={s.vozPie}>
              <span className={s.micro}>
                <Mic size={17} />
                <Check size={18} strokeWidth={3} />
              </span>
              <span className={s.ondas}>
                {Array.from({ length: 22 }, (_, i) => (
                  <i key={i} style={{ "--i": i, "--a": 0.35 + (((i * 7) % 11) / 11) * 0.65 } as CSSProperties} />
                ))}
              </span>
              <span className={s.tipo} data-tipo="web">
                <PanelsTopLeft size={14} />
                {t("tablero.tipos.web")}
              </span>
              <small>
                <span>{t("pasos.pide.escuchando")}</span>
                <span>{t("pasos.pide.enviada")}</span>
              </small>
            </div>
          </div>
        </Escena>,
      )}
      {/* La de abajo se sube la primera, se hace, sale y empieza la siguiente. */}
      {paso(
        2,
        "ordena",
        <Escena className={s.turnos} pasos={[1300, 900, 350, 1100, 2100, 900]} descanso={5200}>
          <div className={s.orden}>
            {[1, 2, 3].map((n) => (
              <b key={n} className={s.puesto}>
                {n}
              </b>
            ))}
            {(["dossier", "gorra", "video", "evento"] as const).map((k) => (
              <span key={k} className={s.ordenFila} data-k={k}>
                {t(`tablero.peticiones.${k}`)}
                <span className={s.estado}>
                  <svg viewBox="0 0 20 20" width={20} height={20} fill="none" strokeWidth={2.6}>
                    <circle cx={10} cy={10} r={8.2} />
                    <circle cx={10} cy={10} r={8.2} pathLength={1} />
                  </svg>
                  <Tic />
                </span>
              </span>
            ))}
            <Raton>{t("tablero.tu")}</Raton>
          </div>
        </Escena>,
      )}
      {/* Llega la entrega y se aprueba con un clic. */}
      {paso(
        3,
        "recibe",
        <Escena className={`${s.clic} ${s.entrega}`} pasos={[2100, 1500, 800, 180, 1300]} descanso={5600}>
          <div className={s.revisa}>
            <span className={s.lamina}>
              <img src="/suscripciones/portada-mini.webp" alt="" width={480} height={304} loading="lazy" />
            </span>
            <strong>{t("tablero.peticiones.portada")}</strong>
            <Boton no={t("pasos.recibe.cambios")} si={t("pasos.recibe.aprobar")} hecho={t("pasos.recibe.aprobada")} />
            <Raton>{t("tablero.tu")}</Raton>
          </div>
        </Escena>,
      )}
    </ol>
  );
}
