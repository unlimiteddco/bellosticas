"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Clapperboard, CodeXml, Palette, PanelsTopLeft, Presentation, ShoppingBag, Tickets } from "lucide-react";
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

/** La lista de servicios y, al lado, un solo abanico que enseña los trabajos del que se elige. */
export function Servicios() {
  const t = useTranslations("v2Suscripciones.pedir");
  const [activo, setActivo] = useState(0);
  const caja = useRef<HTMLDivElement>(null);
  const espera = useRef<number>(undefined);

  // Las fotos de los demás se bajan al llegar aquí, para que el cambio sea inmediato.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      for (const { src } of SERVICIOS.flatMap((x) => x.piezas)) new Image().src = src;
    });
    if (caja.current) io.observe(caja.current);
    return () => {
      io.disconnect();
      window.clearTimeout(espera.current);
    };
  }, []);

  function elige(i: number) {
    window.clearTimeout(espera.current);
    if (i !== activo) sonarHover(i);
    setActivo(i);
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

  const { id, piezas } = SERVICIOS[activo];
  const lista = (x: string) => (t.raw(`items.${x}.piezas`) as string[]).map((k, i) => (i ? k[0].toLowerCase() + k.slice(1) : k)).join(", ");
  return (
    <div ref={caja} className={s.servicios} data-reveal>
      <div role="tablist" aria-label={t("label")} className={s.lista} onKeyDown={teclas}>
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
            <small>{lista(x)}</small>
          </button>
        ))}
      </div>
      <div role="tabpanel" id="servicio-trabajos" aria-labelledby={`servicio-${id}`} className={s.escaparate}>
        <Trio key={id} piezas={piezas} />
        <p>{lista(id)}</p>
      </div>
    </div>
  );
}
