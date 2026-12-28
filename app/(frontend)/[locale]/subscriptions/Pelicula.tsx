"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useTranslations } from "next-intl";
import { alCambiarSonido, sonarClic, sonarHover, sonidoActivo } from "@/lib/v2/ui-sound";
import s from "./partner.module.css";

// Al cambiar el vídeo, subir la revisión: así se renuevan las copias guardadas.
const archivo = (n: string) => `/suscripciones/como-funciona${n}?v=2`;
const GESTOS = ["click", "touchend", "keydown"] as const;
/** El aviso de que se abre (true) o se cierra (false) un videotestimonio. */
export const TESTIMONIO = "bs-testimonio";

// Si se le quita el sonido, o ya se ha oído entero, no vuelve a sonar solo en esta visita.
let callado = false;

/** El sonido entra poco a poco, para que no asuste (en iOS el volumen lo lleva el sistema). */
function sube(v: HTMLVideoElement) {
  const t0 = performance.now();
  v.volume = 0;
  const paso = (t: number) => {
    v.volume = v.paused ? 1 : Math.min(1, Math.max(0, (t - t0) / 900));
    if (v.volume < 1) requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}

/**
 * El vídeo que explica cómo funciona. Arranca solo y con sonido en cuanto se ve.
 * Los navegadores no dejan sonar nada hasta que el visitante toca la página: si
 * no lo permiten, empieza mudo y el sonido entra con el primer clic o toque. La
 * rueda del ratón no les vale, así que en el ordenador un aviso dentro del vídeo
 * sigue al puntero; y si ya se había tocado algo (el menú, el idioma…), suena
 * desde el principio en cuanto se baja. Al acabar se queda en bucle, sin sonido. «Ver con sonido» lo pone desde el
 * principio, con los controles del navegador. Respeta el botón de sonido de la
 * cabecera y, si el sistema pide menos movimiento, no arranca hasta que se le da.
 */
export function Pelicula() {
  const t = useTranslations("v2Suscripciones.pelicula");
  const ref = useRef<HTMLVideoElement>(null);
  const marco = useRef<HTMLDivElement>(null);
  const aviso = useRef<HTMLSpanElement>(null);
  const [sonido, setSonido] = useState(false);
  const [mandos, setMandos] = useState(false);
  const [andando, setAndando] = useState(false);
  // El navegador no ha dejado que suene solo: el botón llama un poco la atención.
  const [mudo, setMudo] = useState(false);

  function suena(si: boolean) {
    const v = ref.current!;
    v.muted = !si;
    v.loop = !si;
    setSonido(si);
  }

  async function arranca(deCero = false) {
    const v = ref.current;
    if (!v) return;
    if (callado || !sonidoActivo()) return void v.play().catch(() => {});
    const entra = v.muted;
    suena(true);
    if (deCero) v.currentTime = 0;
    try {
      await v.play();
      if (entra) sube(v);
      setMudo(false);
    } catch (e) {
      if ((e as Error).name !== "NotAllowedError") return;
      suena(false);
      setMudo(true);
      v.play().catch(() => {});
    }
  }

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    // Al salir de la pantalla se para, y al volver sigue solo si iba en marcha.
    let sigue = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let dentro = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (sigue) {
            if (v.controls) v.play().catch(() => {});
            else arranca();
          }
        } else if (dentro) {
          sigue = !v.paused;
          v.pause();
        }
        dentro = e.isIntersecting;
      },
      { threshold: 0.25 },
    );
    io.observe(v);

    // El primer clic o toque en la página, si no es en un enlace o un botón.
    const gesto = (e: Event) => {
      if (!dentro || v.paused || !v.muted || callado || !sonidoActivo()) return;
      if (!(navigator.userActivation?.isActive ?? e.type === "click")) return;
      const el = e.target instanceof Element ? e.target : null;
      if (el && (marco.current?.contains(el) || (el.closest("a, button, input, summary") && !el.closest("[data-cookie-banner]")))) return;
      arranca();
    };
    for (const g of GESTOS) document.addEventListener(g, gesto, { passive: true });

    // La rueda no cuenta como gesto, pero si ya se tocó algo antes, el navegador deja.
    // Se escucha la rueda y no el scroll para que no salte al ir a un ancla.
    let probado = false;
    const baja = () => {
      if (probado || !dentro || v.paused || !v.muted || callado || !sonidoActivo() || !navigator.userActivation?.hasBeenActive) return;
      probado = true;
      arranca(true);
    };
    window.addEventListener("wheel", baja, { passive: true });

    const deja = alCambiarSonido((si) => {
      if (si) {
        callado = false;
        if (dentro && !v.paused && v.muted) arranca();
      } else if (!v.muted) {
        suena(false);
        setMandos(false);
      }
    });

    // En otra pestaña, o con un testimonio abierto, no sigue sonando.
    const apartes = new Set<string>();
    let vuelve = false;
    const aparta = (quien: string, si: boolean) => {
      if (si) {
        if (!apartes.size) vuelve = !v.paused;
        apartes.add(quien);
        v.pause();
      } else if (apartes.delete(quien) && !apartes.size && vuelve && dentro) v.play().catch(() => {});
    };
    const pestana = () => aparta("pestaña", document.hidden);
    const testimonio = (e: Event) => aparta("testimonio", (e as CustomEvent<boolean>).detail);
    document.addEventListener("visibilitychange", pestana);
    window.addEventListener(TESTIMONIO, testimonio);

    return () => {
      io.disconnect();
      for (const g of GESTOS) document.removeEventListener(g, gesto);
      window.removeEventListener("wheel", baja);
      deja();
      document.removeEventListener("visibilitychange", pestana);
      window.removeEventListener(TESTIMONIO, testimonio);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo usan refs y setState
  }, []);

  /** Con sonido, desde el principio y con los controles; sin él, otra vez en bucle. */
  function pon(conSonido: boolean) {
    const v = ref.current;
    if (!v) return;
    callado = !conSonido;
    setMandos(conSonido);
    setMudo(false);
    suena(conSonido);
    if (conSonido) {
      v.volume = 1;
      v.currentTime = 0;
    }
    v.play()
      .then(() => conSonido && v.focus({ preventScroll: true }))
      .catch(() => {});
  }

  function acaba() {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return pon(false);
    setMandos(false);
    suena(false);
    ref.current?.load();
  }

  function pausa() {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  }

  /** El aviso va detrás del puntero, sin salirse del vídeo. */
  function persigue(e: React.PointerEvent<HTMLDivElement>) {
    const a = aviso.current;
    if (!a || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const [w, h] = [a.offsetWidth, a.offsetHeight];
    const cabe = (n: number, max: number) => Math.min(max - 12, Math.max(12, n));
    a.style.translate = `${cabe(e.clientX - r.left - w / 2, r.width - w) - a.offsetLeft}px ${cabe(e.clientY - r.top + 22, r.height - h) - a.offsetTop}px`;
  }

  return (
    <div ref={marco} className={s.panel}>
      <div className={s.panelAlto}>
        <span className={s.panelTitulo}>{t("titulo")}</span>
        <span className={s.mandosVideo}>
          <button
            type="button"
            className={s.conSonido}
            data-llama={(mudo && andando) || undefined}
            onPointerEnter={(e) => e.pointerType === "mouse" && sonarHover(0)}
            onClick={() => {
              sonarClic("select");
              pon(!sonido);
            }}
          >
            {sonido ? <VolumeX size={16} aria-hidden /> : <Volume2 size={16} aria-hidden />}
            {t(sonido ? "sinSonido" : "conSonido")}
          </button>
          {!mandos && (
            <button type="button" className={s.pausa} onClick={pausa} aria-label={t(andando ? "pausar" : "seguir")}>
              {andando ? <Pause size={14} /> : <Play size={14} />}
            </button>
          )}
        </span>
      </div>
      <div
        className={s.cine}
        onPointerEnter={persigue}
        onPointerMove={persigue}
        onPointerLeave={() => aviso.current?.style.removeProperty("translate")}
      >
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
          controls={mandos}
          playsInline
          onPlay={() => setAndando(true)}
          onPause={() => setAndando(false)}
          onEnded={acaba}
          // Mudo, un clic le da el sonido; sonando, lo para.
          onClick={mandos ? undefined : sonido ? pausa : () => pon(true)}
        >
          <source src={archivo("-movil.mp4")} type="video/mp4" media="(max-width: 767px)" />
          <source src={archivo(".mp4")} type="video/mp4" />
        </video>
        {/* El clic lo recoge el vídeo; para el teclado y los lectores está el botón de arriba. */}
        {mudo && andando && (
          <span ref={aviso} className={s.oyelo} aria-hidden>
            <Volume2 size={19} />
            {t("oye")}
          </span>
        )}
      </div>
    </div>
  );
}
