"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Check, CircleCheck, CircleDashed, Clapperboard, MousePointer2, Palette, PanelsTopLeft, Pause, Play, Plus, Presentation, Tickets } from "lucide-react";
import { useTranslations } from "next-intl";
import s from "./partner.module.css";

/*
 * El tablero de la portada: una demostración que se mueve sola. Alguien del
 * cliente sube una petición, se entrega la que estaba en curso, empieza la
 * siguiente y entra otra en la cola.
 *
 * Cada vuelta es una lista de pasos con su espera. Antes de cambiar nada se
 * apunta dónde está cada tarjeta; cuando React ya la ha puesto en su sitio
 * nuevo, viaja desde el anterior (así vale igual en columnas que en el móvil,
 * donde van una debajo de otra). Se para fuera de la pantalla, con el botón o
 * si el sistema pide menos movimiento.
 */

const FICHAS = {
  web: { tipo: "web", Icono: PanelsTopLeft },
  portada: { tipo: "web", Icono: PanelsTopLeft },
  evento: { tipo: "evento", Icono: Tickets },
  video: { tipo: "video", Icono: Clapperboard },
  manual: { tipo: "branding", Icono: Palette },
  gorra: { tipo: "branding", Icono: Palette },
  dossier: { tipo: "presentacion", Icono: Presentation },
} as const;
type Clave = keyof typeof FICHAS;
const CLAVES = Object.keys(FICHAS) as Clave[];

type Puntero = { quien: "tu" | "estudio"; clave: Clave; agarra: boolean } | null;
type Estado = { cola: Clave[]; curso: Clave | null; hecho: Clave[]; avance: number; saliendo: Clave | null; entra: Clave | null; puntero: Puntero; ultimo: "tu" | "estudio" };

const INICIO: Estado = {
  cola: ["portada", "evento", "video"],
  curso: "web",
  hecho: ["dossier", "gorra"],
  avance: 64,
  saliendo: null,
  entra: null,
  puntero: null,
  ultimo: "tu",
};

const foto = (c: Clave) => `/suscripciones/${c}-mini.webp`;

const SALIDA = "cubic-bezier(.22,1,.36,1)";
const VIAJE_MS = 850;

const ultima = (e: Estado) => e.cola[e.cola.length - 1];

// [espera antes de hacerlo, qué cambia]
const PASOS: [number, (e: Estado) => Partial<Estado>][] = [
  [1300, (e) => ({ puntero: { quien: "tu", clave: ultima(e), agarra: false } })],
  [900, (e) => ({ puntero: { quien: "tu", clave: ultima(e), agarra: true } })],
  [260, (e) => ({ cola: [ultima(e), ...e.cola.slice(0, -1)] })],
  [1000, (e) => ({ puntero: e.puntero && { ...e.puntero, agarra: false } })],
  [500, () => ({ puntero: null, avance: 100 })],
  [1000, (e) => ({ saliendo: e.hecho[e.hecho.length - 1] })],
  [300, (e) => (e.curso ? { hecho: [e.curso, e.hecho[0]], curso: null, saliendo: null } : {})],
  [900, (e) => ({ puntero: { quien: "estudio", clave: e.cola[0], agarra: false } })],
  [900, (e) => ({ puntero: { quien: "estudio", clave: e.cola[0], agarra: true } })],
  [260, (e) => ({ curso: e.cola[0], cola: e.cola.slice(1), avance: 8 })],
  [1000, (e) => ({ puntero: e.puntero && { ...e.puntero, agarra: false }, avance: 34 })],
  [
    500,
    (e) => {
      const nueva = CLAVES.find((c) => c !== e.curso && !e.cola.includes(c) && !e.hecho.includes(c));
      return { puntero: null, avance: 64, ...(nueva && { cola: [...e.cola, nueva], entra: nueva }) };
    },
  ],
];

export function TableroVivo() {
  const t = useTranslations("v2Suscripciones.tablero");
  const [e, setE] = useState(INICIO);
  const [parado, setParado] = useState(false);
  const [visible, setVisible] = useState(false);
  const [quieto, setQuieto] = useState(true);
  const mesa = useRef<HTMLDivElement>(null);
  const raton = useRef<HTMLSpanElement>(null);
  const paso = useRef(0);
  const antes = useRef(new Map<string, { x: number; y: number; col?: string }>());

  const medir = useCallback(() => {
    const base = mesa.current?.getBoundingClientRect();
    const sitios = new Map<string, { x: number; y: number; w: number; h: number; col?: string; el: HTMLElement }>();
    if (!base) return sitios;
    mesa.current!.querySelectorAll<HTMLElement>("[data-ficha]").forEach((el) => {
      const r = el.getBoundingClientRect();
      sitios.set(el.dataset.ficha!, { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height, col: el.dataset.col, el });
    });
    return sitios;
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mira = () => setQuieto(mq.matches);
    mira();
    mq.addEventListener("change", mira);
    const io = new IntersectionObserver(([x]) => setVisible(x.isIntersecting), { threshold: 0.25 });
    if (mesa.current) io.observe(mesa.current);
    return () => {
      mq.removeEventListener("change", mira);
      io.disconnect();
    };
  }, []);

  const anda = visible && !parado && !quieto;
  useEffect(() => {
    if (!anda) return;
    // Listas antes de que hagan falta: una tarjeta que sale de la cola enseña su
    // pieza en cuanto se levanta, y no puede ir en blanco mientras se descarga.
    for (const c of CLAVES) new Image().src = foto(c);
    let reloj: number;
    const sigue = () => {
      const [espera, cambia] = PASOS[paso.current];
      reloj = window.setTimeout(() => {
        antes.current = medir();
        setE((x) => {
          const y = { ...x, entra: null, ...cambia(x) };
          // Al irse, el puntero sigue siendo de quien era hasta que desaparece.
          return { ...y, ultimo: y.puntero?.quien ?? x.ultimo };
        });
        paso.current = (paso.current + 1) % PASOS.length;
        sigue();
      }, espera);
    };
    sigue();
    return () => window.clearTimeout(reloj);
  }, [anda, medir]);

  // Con el tablero ya pintado en su estado nuevo: cada tarjeta que ha cambiado
  // de sitio sale de donde estaba, y el puntero va a la suya.
  useLayoutEffect(() => {
    const ahora = medir();
    if (!quieto) {
      ahora.forEach(({ x, y, col, el }, clave) => {
        const a = antes.current.get(clave);
        if (!a) return;
        const dx = a.x - x;
        const dy = a.y - y;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
        // La que se lleva el puntero, o la que cambia de columna, va por encima y levantada.
        const vuela = a.col !== col || (e.puntero?.agarra && e.puntero.clave === clave);
        const de = `translate(${dx}px, ${dy}px)`;
        if (vuela) el.style.zIndex = "3";
        const viaje = el.animate(
          vuela
            ? [
                { transform: `${de} rotate(0deg) scale(1.02)`, boxShadow: "var(--s3)" },
                { transform: `translate(${dx * 0.28}px, ${dy * 0.28}px) rotate(1.6deg) scale(1.03)`, boxShadow: "var(--s3)", offset: 0.42 },
                // Sin sombra propia: acaba en la suya, que sigue alta hasta que la sueltan.
                { transform: "none" },
              ]
            : [{ transform: de }, { transform: "none" }],
          { duration: VIAJE_MS, easing: SALIDA },
        );
        viaje.onfinish = viaje.oncancel = () => {
          el.style.zIndex = "";
        };
      });
    }
    antes.current = new Map();
    const p = raton.current;
    const sitio = e.puntero && ahora.get(e.puntero.clave);
    if (p && sitio) p.style.transform = `translate(${sitio.x + sitio.w * 0.68}px, ${sitio.y + Math.min(sitio.h * 0.62, 58)}px)`;
  }, [e, medir, quieto]);

  const ficha = (clave: Clave, col: "cola" | "curso" | "hecho", puesto = 0) => {
    const { tipo, Icono } = FICHAS[clave];
    const agarrada = e.puntero?.agarra && e.puntero.clave === clave;
    return (
      <div
        key={clave}
        className={s.ficha}
        data-ficha={clave}
        data-col={col}
        data-agarrada={agarrada || undefined}
        data-saliendo={e.saliendo === clave || undefined}
        data-entra={e.entra === clave || undefined}
      >
        {col !== "cola" && (
          <span className={s.arte}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={foto(clave)} alt="" decoding="sync" width={480} height={304} style={col === "curso" ? ({ "--q": 1 - e.avance / 100 } as CSSProperties) : undefined} />
          </span>
        )}
        <span className={s.fichaTexto}>
          <span className={s.fila}>
            {col === "cola" && <b className={s.puesto}>{puesto}</b>}
            <span className={s.tipo} data-tipo={tipo}>
              <Icono size={13} />
              {t(`tipos.${tipo}`)}
            </span>
            {col === "cola" && puesto === 1 && <span className={s.nota}>{t("siguiente")}</span>}
            {col === "curso" && <span className={s.nota}>{e.avance} %</span>}
            {col === "hecho" && (
              <span className={s.visto}>
                <Check size={13} strokeWidth={3} />
              </span>
            )}
          </span>
          <strong>{t(`peticiones.${clave}`)}</strong>
          {col === "curso" && (
            <span className={s.barra}>
              <i style={{ transform: `scaleX(${e.avance / 100})` }} />
            </span>
          )}
        </span>
      </div>
    );
  };

  return (
    <div className={s.panel}>
      <div className={s.panelAlto}>
        <span className={s.panelTitulo}>{t("titulo")}</span>
        {!quieto && (
          <button type="button" className={s.pausa} onClick={() => setParado((x) => !x)} aria-label={t(parado ? "seguir" : "pausar")}>
            {parado ? <Play size={14} /> : <Pause size={14} />}
          </button>
        )}
      </div>
      <div ref={mesa} className={s.mesa} role="img" aria-label={t("aria")} data-anda={anda || undefined}>
        <div className={s.columna}>
          <span className={s.cabeza}>
            <CircleDashed size={18} className={s.rueda} />
            {t("cola")}
            <b>{e.cola.length}</b>
          </span>
          {e.cola.map((c, i) => ficha(c, "cola", i + 1))}
          <span className={s.anadir}>
            <Plus size={16} />
            {t("anadir")}
          </span>
        </div>
        <div className={s.columna}>
          <span className={s.cabeza}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className={s.latido}>
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" />
              <circle cx="12" cy="12" r="3.4" fill="currentColor" />
            </svg>
            {t("curso")}
          </span>
          {e.curso && ficha(e.curso, "curso")}
          <span className={s.pista}>{t("unaAUna")}</span>
        </div>
        <div className={s.columna}>
          <span className={s.cabeza}>
            <CircleCheck size={18} className={s.verde} />
            {t("hecho")}
          </span>
          {e.hecho.map((c) => ficha(c, "hecho"))}
        </div>
        <span ref={raton} className={s.raton} data-quien={e.ultimo} data-ve={e.puntero ? "" : undefined} data-agarra={e.puntero?.agarra || undefined}>
          <MousePointer2 size={22} fill="currentColor" stroke="#fff" strokeWidth={1.6} />
          <b>{t(e.ultimo)}</b>
        </span>
      </div>
    </div>
  );
}
