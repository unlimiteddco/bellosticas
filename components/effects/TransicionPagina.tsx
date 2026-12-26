"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { imagenContinua, navegarConImagen, recordarPrueba } from "./ImagenContinua";

/*
 * Cortina entre páginas: al pulsar un enlace de la web, una cortina con el
 * asterisco de la marca barre la pantalla de abajo arriba de un tirón. La
 * página cambia en el momento en que todo está tapado y el asterisco da un
 * cuarto de vuelta en el trayecto. No se queda parada ni gira en bucle (eso
 * se leía como «cargando»): solo espera si la página nueva aún no ha llegado.
 *
 * En móvil acortamos el recorrido al tacto y solapamos la entrada del contenido.
 *
 * Va en app/(frontend)/layout.tsx (y no en el de [locale]) para que siga
 * montada al cambiar de idioma.
 *
 * No sale:
 *   - en enlaces a otra parte de la misma página, externos, de otra pestaña,
 *     de descarga o con Cmd/Ctrl/Mayús;
 *   - con atrás/adelante del navegador;
 *   - con «reducir movimiento» activado;
 *   - entrando o saliendo de propuestas, compra y la página de gracias de la tienda;
 *   - en un enlace con el atributo data-sin-cortina.
 */

const MOVIL = { cubrir: 180, descubrir: 235 };
const ESCRITORIO = { cubrir: 290, descubrir: 365 };
// Tapar acelera y descubrir sale rápido y frena al final: se lee como un solo
// movimiento con un respiro mínimo en el centro.
const CURVA_CUBRIR = "cubic-bezier(0.65, 0, 0.35, 1)";
const CURVA_DESCUBRIR = "cubic-bezier(0.55, 0, 0.25, 1)";
// Si la página nueva no llega (error, red lenta), la cortina se va igualmente.
const MAX_ESPERA_MS = 1500;

// El asterisco de la marca (el mismo dibujo que components/ui/AsteriskIcon.tsx).
const ASTERISCO =
  "31.41 7.46 16.47 .02 31.25 -6.97 27.07 -16.92 6.7 -6.65 16.92 -26.93 7.46 -31.41 .02 -16.47 -6.97 -31.25 -16.92 -27.07 -6.65 -6.7 -26.93 -16.92 -31.41 -7.46 -16.47 -.02 -31.25 6.97 -27.07 16.92 -6.7 6.65 -16.92 26.93 -7.46 31.41 -.02 16.47 6.97 31.25 16.92 27.07 6.65 6.7 26.93 16.92 31.41 7.46";

// PRUEBA: dos versiones para comparar en local. Se cambia con ?cortina=roja o
// ?cortina=clara en cualquier página (se recuerda). Cuando Antonio elija, se
// deja solo la buena y se quita el cambio.
type Version = "clara" | "roja";
const COLORES: Record<Version, { claro: [string, string]; oscuro: [string, string] }> = {
  // [fondo, asterisco]
  clara: { claro: ["#f6f4f0", "#c2263a"], oscuro: ["#171715", "#e0364c"] },
  roja: { claro: ["#c2263a", "#fdfdfb"], oscuro: ["#c2263a", "#fdfdfb"] },
};
function versionElegida(): Version {
  try {
    const pedida = new URLSearchParams(window.location.search).get("cortina");
    if (pedida === "clara" || pedida === "roja") localStorage.setItem("bs-cortina", pedida);
    return localStorage.getItem("bs-cortina") === "roja" ? "roja" : "clara";
  } catch {
    return "clara";
  }
}

const SIN_CORTINA = /^(\/en)?\/(propuestas|compra|tienda\/gracias)(\/|$)/;
// Rutas que no son de la web pública (tienen su propia raíz) y archivos.
const FUERA_DE_LA_WEB = /^\/(admin|api|payload-api|descargar|guias|og)(\/|$)/;
const ES_ARCHIVO = /\.[a-z0-9]{2,5}$/i;

export function TransicionPagina() {
  const router = useRouter();
  const pathname = usePathname();
  const cortina = useRef<HTMLDivElement>(null);
  const asterisco = useRef<SVGSVGElement>(null);
  const activa = useRef(false);
  const alLlegar = useRef<(() => void) | null>(null);

  // La página nueva ya está pintada: la cortina puede irse.
  useEffect(() => {
    alLlegar.current?.();
    alLlegar.current = null;
  }, [pathname]);

  // Se apunta la versión al entrar con ?cortina=… (prueba).
  useEffect(() => {
    versionElegida();
    recordarPrueba();
  }, []);

  useEffect(() => {
    let cancelar: (() => void) | undefined;
    const interrumpir = () => cancelar?.();

    const cambiarPagina = (destino: string) =>
      new Promise<void>((resolver) => {
        const terminar = () => {
          window.clearTimeout(limite);
          alLlegar.current = null;
          resolver();
        };
        const limite = window.setTimeout(terminar, MAX_ESPERA_MS);
        alLlegar.current = terminar;
        router.push(destino);
      });

    const navegar = async (destino: string) => {
      const el = cortina.current;
      const giro = asterisco.current;
      if (!el || !giro) {
        router.push(destino);
        return;
      }
      const { cubrir, descubrir } = window.matchMedia("(max-width: 767px), (pointer: coarse)").matches
        ? MOVIL : ESCRITORIO;
      const oscuro = document.getElementById("v2-root")?.getAttribute("data-theme") === "dark";
      const [fondo, tinta] = COLORES[versionElegida()][oscuro ? "oscuro" : "claro"];
      activa.current = true;
      // El primer grupo de elementos empieza a entrar mientras se descubre la página.
      document.documentElement.dataset.cortina = String(Math.round(descubrir / 3));
      el.style.backgroundColor = fondo;
      giro.style.color = tinta;
      el.style.visibility = "visible";

      let interrumpida = false;
      cancelar = () => {
        interrumpida = true;
        alLlegar.current?.();
        el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
      };

      try {
        router.prefetch(destino);
        giro.animate([{ transform: "rotate(-45deg)" }, { transform: "rotate(45deg)" }], {
          duration: cubrir + descubrir,
          easing: "cubic-bezier(0.45, 0, 0.55, 1)",
          fill: "forwards",
        });
        await el.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], {
          duration: cubrir,
          easing: CURVA_CUBRIR,
          fill: "forwards",
        }).finished;
        if (interrumpida) return;

        // usePathname confirma que React ya ha montado el destino.
        await cambiarPagina(destino);
        if (interrumpida) return;
        await el.animate([{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }], {
          duration: descubrir,
          easing: CURVA_DESCUBRIR,
          fill: "forwards",
        }).finished;
      } catch {
        // Si el navegador no puede animar, el enlace sigue funcionando.
        if (!interrumpida && window.location.pathname !== new URL(destino, location.href).pathname) {
          window.location.assign(destino);
        }
      } finally {
        cancelar = undefined;
        alLlegar.current?.();
        el.style.visibility = "hidden";
        el.getAnimations({ subtree: true }).forEach((a) => a.cancel());
        document.documentElement.removeAttribute("data-cortina");
        activa.current = false;
      }
    };

    const alPulsar = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!(a instanceof HTMLAnchorElement)) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download") || a.hasAttribute("data-sin-cortina")) return;
      const href = a.getAttribute("href");
      if (!href || href.startsWith("#")) return;

      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol) || url.pathname.startsWith("//")) return;
      if (url.pathname === window.location.pathname) return;
      if (SIN_CORTINA.test(url.pathname) || SIN_CORTINA.test(window.location.pathname)) return;
      if (FUERA_DE_LA_WEB.test(url.pathname) || ES_ARCHIVO.test(url.pathname)) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const continua = imagenContinua();
      if (continua ? !document.startViewTransition : !Element.prototype.animate) return;

      // Se para aquí la navegación del enlace (Next no navega si ya está
      // cancelado); los onClick del propio enlace siguen funcionando.
      e.preventDefault();
      if (activa.current) return;
      const destino = url.pathname + url.search + url.hash;
      if (continua) {
        activa.current = true;
        void navegarConImagen(a, () => cambiarPagina(destino)).finally(() => {
          activa.current = false;
        });
      } else {
        void navegar(destino);
      }
    };

    window.addEventListener("click", alPulsar, true);
    window.addEventListener("popstate", interrumpir);
    window.addEventListener("pagehide", interrumpir);
    return () => {
      interrumpir();
      window.removeEventListener("click", alPulsar, true);
      window.removeEventListener("popstate", interrumpir);
      window.removeEventListener("pagehide", interrumpir);
    };
  }, [router]);

  return (
    <div
      ref={cortina}
      aria-hidden="true"
      className="pointer-events-auto fixed inset-0 z-[100] flex items-center justify-center"
      style={{ visibility: "hidden", transform: "translateY(100%)", backgroundColor: "#f6f4f0" }}
    >
      {/* Al tamaño de la vista previa: ~14 % del ancho de la pantalla. */}
      <svg
        ref={asterisco}
        viewBox="-35 -35 70 70"
        className="h-[clamp(84px,14vw,200px)] w-[clamp(84px,14vw,200px)]"
        style={{ color: "#c2263a" }}
      >
        <polygon fill="currentColor" points={ASTERISCO} />
      </svg>
    </div>
  );
}
