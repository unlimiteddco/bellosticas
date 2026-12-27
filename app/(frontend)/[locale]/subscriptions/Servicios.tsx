"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Clapperboard, CodeXml, MoveHorizontal, Palette, PanelsTopLeft, Presentation, ShoppingBag, Tickets } from "lucide-react";
import { useTranslations } from "next-intl";
import { posterDe, VIDEO_CASO } from "@/lib/v2/videos-casos";
import { sonarHover } from "@/lib/v2/ui-sound";
import { Trio, type Pieza } from "./Trio";
import s from "./partner.module.css";

// Lo que hacemos, cada cosa con tres trabajos reales del estudio: izquierda,
// derecha y delante.
const foto = (n: string) => `/suscripciones/trio/${n}.webp`;
const tres = (id: string): Pieza[] => [1, 2, 0].map((n) => ({ src: foto(`${id}-${n}`) }));
const SERVICIOS: { id: string; Icono: typeof Palette; piezas: Pieza[] }[] = [
  { id: "branding", Icono: Palette, piezas: [{ src: foto("branding-1") }, { src: foto("branding-2") }, { src: posterDe(VIDEO_CASO.flylead)!, video: VIDEO_CASO.flylead }] },
  { id: "web", Icono: PanelsTopLeft, piezas: tres("web") },
  { id: "video", Icono: Clapperboard, piezas: [{ src: foto("video-1") }, { src: foto("video-2") }, { src: "/suscripciones/motion.webp", video: "/suscripciones/motion.mp4" }] },
  { id: "desarrollo", Icono: CodeXml, piezas: tres("desarrollo") },
  { id: "ecommerce", Icono: ShoppingBag, piezas: tres("ecommerce") },
  { id: "presentacion", Icono: Presentation, piezas: tres("presentacion") },
  { id: "evento", Icono: Tickets, piezas: tres("evento") },
];

/**
 * La lista de servicios y, al lado, un solo abanico con los trabajos del que se
 * elige. Mientras nadie toca nada, los va enseñando uno a uno; la rayita del
 * elegido es el reloj (su animación dura lo que dura cada uno). En el móvil la
 * lista se desliza hacia los lados, y lo dice encima.
 */
export function Servicios() {
  const t = useTranslations("v2Suscripciones.pedir");
  const [{ activo, antes }, setTurno] = useState({ activo: 0, antes: -1 });
  const [solo, setSolo] = useState(true);
  const [quieto, setQuieto] = useState(true);
  const caja = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const espera = useRef<number>(undefined);

  // Las fotos de los demás se bajan al llegar aquí, para que el cambio sea inmediato.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      for (const { src } of SERVICIOS.flatMap((x) => x.piezas)) new Image().src = src;
    });
    // La visita guiada solo avanza mientras se ve.
    const ve = new IntersectionObserver(([e]) => setQuieto(!e.isIntersecting), { threshold: 0.45 });
    if (caja.current) {
      io.observe(caja.current);
      ve.observe(caja.current);
    }
    return () => {
      io.disconnect();
      ve.disconnect();
      window.clearTimeout(espera.current);
    };
  }, []);

  // En el móvil, el elegido se queda a la vista (se mueve la lista, no la página).
  useEffect(() => {
    const l = lista.current;
    const b = l?.children[activo] as HTMLElement | undefined;
    if (l && b && l.scrollWidth > l.clientWidth) l.scrollTo({ left: b.offsetLeft - (l.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }, [activo]);

  const pasa = (i: number) => setTurno((x) => (x.activo === i ? x : { activo: i, antes: x.activo }));
  function elige(i: number) {
    window.clearTimeout(espera.current);
    if (i !== activo) sonarHover(i);
    setSolo(false);
    pasa(i);
  }
  function teclas(e: KeyboardEvent) {
    const n = SERVICIOS.length;
    const a = { ArrowDown: activo + 1, ArrowRight: activo + 1, ArrowUp: activo - 1, ArrowLeft: activo - 1, Home: 0, End: n - 1 }[e.key];
    if (a === undefined) return;
    e.preventDefault();
    const i = (a + n) % n;
    elige(i);
    caja.current?.querySelectorAll<HTMLElement>('[role="tab"]')[i].focus();
  }

  const { id } = SERVICIOS[activo];
  const detalle = (x: string) => (t.raw(`items.${x}.piezas`) as string[]).map((k, i) => (i ? k[0].toLowerCase() + k.slice(1) : k)).join(", ");
  return (
    <div ref={caja} className={s.servicios} data-reveal>
      <p className={s.desliza} aria-hidden>
        <MoveHorizontal size={17} />
        {t("desliza", { n: SERVICIOS.length })}
        <span>
          {activo + 1}/{SERVICIOS.length}
        </span>
      </p>
      <div ref={lista} role="tablist" aria-label={t("label")} className={s.lista} onKeyDown={teclas} onTouchStart={() => setSolo(false)}>
        {SERVICIOS.map(({ id: x, Icono }, i) => (
          <button
            key={x}
            type="button"
            role="tab"
            id={`servicio-${x}`}
            aria-selected={i === activo}
            aria-controls="servicio-trabajos"
            tabIndex={i === activo ? 0 : -1}
            className={s.servicio}
            onClick={() => elige(i)}
            // Con el ratón basta con pararse encima; si solo pasa de largo, no cambia.
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") espera.current = window.setTimeout(() => elige(i), 90);
            }}
            onPointerLeave={() => window.clearTimeout(espera.current)}
          >
            <span className={s.tipo} data-tipo={x} aria-hidden>
              <Icono size={17} />
            </span>
            <strong>{t(`items.${x}.nombre`)}</strong>
            <small>{detalle(x)}</small>
            {solo && i === activo && <i className={s.avance} data-quieto={quieto || undefined} onAnimationEnd={() => pasa((i + 1) % SERVICIOS.length)} />}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="servicio-trabajos" aria-labelledby={`servicio-${id}`} className={s.escaparate}>
        <div className={s.marco}>
          {[antes, activo].map((i) => SERVICIOS[i] && <Trio key={SERVICIOS[i].id} piezas={SERVICIOS[i].piezas} sale={i !== activo} />)}
        </div>
        <p>{detalle(id)}</p>
      </div>
    </div>
  );
}
