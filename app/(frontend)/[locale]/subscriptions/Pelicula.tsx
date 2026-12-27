"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useTranslations } from "next-intl";
import { sonarClic, sonarHover } from "@/lib/v2/ui-sound";
import s from "./partner.module.css";

// Al cambiar el vídeo, subir la revisión: así se renuevan las copias guardadas.
const archivo = (n: string) => `/suscripciones/como-funciona${n}?v=1`;

/**
 * El vídeo que explica cómo funciona. Va solo, en bucle y sin sonido, mientras
 * se ve; con «Ver con sonido» empieza de cero, con los controles del navegador,
 * y al acabar vuelve al bucle. Si el sistema pide menos movimiento, no arranca
 * hasta que se le da.
 */
export function Pelicula() {
  const t = useTranslations("v2Suscripciones.pelicula");
  const ref = useRef<HTMLVideoElement>(null);
  const [sonido, setSonido] = useState(false);
  const [andando, setAndando] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // Al salir de la pantalla se para, y al volver sigue solo si iba en marcha.
    let sigue = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dentro = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (sigue) v.play().catch(() => {});
        } else if (dentro) {
          sigue = !v.paused;
          v.pause();
        }
        dentro = e.isIntersecting;
      },
      { threshold: 0.25 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  function pon(conSonido: boolean) {
    const v = ref.current;
    if (!v) return;
    setSonido(conSonido);
    v.muted = !conSonido;
    v.loop = !conSonido;
    if (conSonido) v.currentTime = 0;
    v.play()
      .then(() => conSonido && v.focus({ preventScroll: true }))
      .catch(() => {});
  }

  function acaba() {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return pon(false);
    setSonido(false);
    ref.current?.load();
  }

  function pausa() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  return (
    <div className={s.panel}>
      <div className={s.panelAlto}>
        <span className={s.panelTitulo}>{t("titulo")}</span>
        <span className={s.mandosVideo}>
          <button
            type="button"
            className={s.conSonido}
            onPointerEnter={(e) => e.pointerType === "mouse" && sonarHover(0)}
            onClick={() => {
              sonarClic("select");
              pon(!sonido);
            }}
          >
            {sonido ? <VolumeX size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />}
            {t(sonido ? "sinSonido" : "conSonido")}
          </button>
          {!sonido && (
            <button type="button" className={s.pausa} onClick={pausa} aria-label={t(andando ? "pausar" : "seguir")}>
              {andando ? <Pause size={14} /> : <Play size={14} />}
            </button>
          )}
        </span>
      </div>
      <video
        ref={ref}
        className={s.pelicula}
        aria-label={t("aria")}
        poster={archivo(".webp")}
        width={1920}
        height={1080}
        preload="none"
        muted={!sonido}
        loop={!sonido}
        controls={sonido}
        playsInline
        onPlay={() => setAndando(true)}
        onPause={() => setAndando(false)}
        onEnded={acaba}
        onClick={sonido ? undefined : () => pon(true)}
      >
        <source src={archivo("-movil.mp4")} type="video/mp4" media="(max-width: 767px)" />
        <source src={archivo(".mp4")} type="video/mp4" />
      </video>
    </div>
  );
}
