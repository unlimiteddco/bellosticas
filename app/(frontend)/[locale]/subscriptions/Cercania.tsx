import { CircleDashed, Heart, Lightbulb } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Boton, Raton, Tic } from "./Detalles";
import { Escena } from "./Escena";
import s from "./partner.module.css";

/** El trato: las dos llamadas al mes, con quién se habla, que ya conocemos la marca y que también proponemos. */
export async function Cercania({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "v2Suscripciones.cerca" });
  const tablero = await getTranslations({ locale, namespace: "v2Suscripciones.tablero" });
  const texto = (k: string) => (
    <div className={s.cercaTexto}>
      <h3>{t(`${k}.titulo`)}</h3>
      <p>{t(`${k}.texto`)}</p>
    </div>
  );
  // El retrato de la página del estudio, recortado a la cara.
  const yo = <img className={s.cara} src="/suscripciones/antonio.webp" alt="" width={40} height={40} loading="lazy" />;
  const [pregunta, respuesta, visto] = t.raw("directo.mensajes") as string[];

  return (
    <ul className={s.cerca}>
      {/* Hablan por turnos y, tema a tema, se va tachando lo que toca repasar. */}
      <li className={s.cercaCaja} data-reveal>
        <Escena className={s.llamada} pasos={[600, 1700, 900, 1900, 900, 1700]} descanso={5600}>
          <div className={s.camaras}>
            {(["yo", "tu"] as const).map((quien) => (
              <span key={quien} className={s.camara} data-quien={quien}>
                <img src={quien === "yo" ? "/antonio.jpg" : "/cliente.jpg"} alt="" width={480} height={640} loading="lazy" />
                <b>
                  <i />
                  <i />
                  <i />
                  {quien === "yo" ? "Antonio" : t("tu")}
                </b>
              </span>
            ))}
            <div className={s.frases}>
              {(t.raw("llamadas.frases") as string[]).map((x, i) => (
                <p key={x}>
                  <b>{i === 1 ? t("tu") : "Antonio"}</b> {x}
                </p>
              ))}
            </div>
          </div>
          <div className={s.agenda}>
            <strong>{t("llamadas.hoy")}</strong>
            {(t.raw("llamadas.puntos") as string[]).map((x) => (
              <span key={x}>
                <Tic />
                {x}
              </span>
            ))}
          </div>
        </Escena>
        {texto("llamadas")}
      </li>

      {/* Pregunta, Antonio escribe, contesta con la pieza y se aprueba. */}
      <li className={s.cercaCaja} data-reveal>
        <Escena className={s.chat} pasos={[900, 1200, 1500, 2100, 1200]} descanso={5000}>
          <div className={s.mensaje} data-mio>
            <div>
              <span className={s.globo}>{pregunta}</span>
            </div>
          </div>
          <div className={s.mensaje}>
            {yo}
            <span className={s.escribe}>
              <i />
              <i />
              <i />
            </span>
            <div>
              <span className={s.globo}>
                {respuesta}
                <span className={s.adjunto}>
                  <img src="/suscripciones/trio/web-0.webp" alt="" width={720} height={405} loading="lazy" />
                </span>
              </span>
            </div>
          </div>
          <div className={s.mensaje} data-mio>
            <div>
              <span className={s.globo}>
                {visto}
                <span className={s.corazon}>
                  <Heart size={13} fill="currentColor" />
                </span>
              </span>
            </div>
          </div>
        </Escena>
        {texto("directo")}
      </li>

      {/* Una pieza en blanco que, con cada cosa que ya tenemos, se convierte en la suya. */}
      <li className={s.cercaCaja} data-reveal>
        <Escena className={s.archivo} pasos={[900, 1300, 1300, 1300, 1200]} descanso={5200}>
          <div className={s.lienzo}>
            <span className={s.fondo} />
            <span className={s.logo}>
              <img src="/clientes/flylead-logo.svg" alt="" width={590} height={152} loading="lazy" />
            </span>
            <strong>
              <span>{t("marca.titular")}</span>
            </strong>
            <small>
              <span>{t("marca.lema")}</span>
            </small>
            <span className={s.foto}>
              <img src="/suscripciones/agencia-mini.webp" alt="" width={520} height={390} loading="lazy" />
            </span>
          </div>
          <ul>
            {(t.raw("marca.archivos") as string[]).map((x) => (
              <li key={x}>
                <Tic />
                {x}
              </li>
            ))}
          </ul>
        </Escena>
        {texto("marca")}
      </li>

      {/* Llega una idea, se añade con un clic y pasa a la cola. */}
      <li className={s.cercaCaja} data-reveal>
        <Escena className={`${s.clic} ${s.propuesta}`} pasos={[1000, 1300, 800, 180, 1300, 380]} descanso={5000}>
          <div className={`${s.revisa} ${s.idea}`}>
            <span className={s.ideaAlto}>
              {yo}
              <span className={s.tipo} data-tipo="idea">
                <Lightbulb size={14} />
                {t("ideas.etiqueta")}
              </span>
            </span>
            <strong>{t("ideas.ejemplo")}</strong>
            <Boton no={t("ideas.luego")} si={t("ideas.anadir")} hecho={t("ideas.anadida")} />
            <Raton>{t("tu")}</Raton>
          </div>
          <div className={s.cola}>
            <span className={s.colaAlto}>
              <CircleDashed size={18} />
              {tablero("cola")}
              <b>
                <i>2</i>
                <i>3</i>
              </b>
            </span>
            {[tablero("peticiones.video"), tablero("peticiones.dossier"), t("ideas.corta")].map((x, i) => (
              <span key={x} className={s.colaFila}>
                <b className={s.puesto}>{i + 1}</b>
                {x}
                {i === 2 && (
                  <span className={s.tipo} data-tipo="idea">
                    <Lightbulb size={14} />
                    {t("ideas.etiqueta")}
                  </span>
                )}
              </span>
            ))}
          </div>
        </Escena>
        {texto("ideas")}
      </li>
    </ul>
  );
}
