"use client";

import { useSyncExternalStore } from "react";
import "./imagen-continua.css";

// La prueba se elige al abrir una URL local y solo dura en esa pestaña.
export function recordarPrueba() {
  if (process.env.NODE_ENV !== "development") return;
  const modo = new URLSearchParams(location.search).get("cortina");
  try {
    if (modo === "continua") sessionStorage.setItem("bs-continua", "1");
    if (modo === "clara" || modo === "roja") sessionStorage.removeItem("bs-continua");
  } catch {
    // Navegación con el almacenamiento desactivado.
  }
}

export function imagenContinua() {
  if (process.env.NODE_ENV !== "development") return false;
  const modo = new URLSearchParams(location.search).get("cortina");
  if (modo === "continua") return true;
  if (modo === "clara" || modo === "roja") return false;
  try {
    return sessionStorage.getItem("bs-continua") === "1";
  } catch {
    return false;
  }
}

const sinCambios = () => () => {};
const sinPrueba = () => false;

// En la prueba la misma portada pasa de debajo de las cifras al primer pantallazo.
export function PosicionPortada({ arriba = false, children }: { arriba?: boolean; children: React.ReactNode }) {
  const activa = useSyncExternalStore(sinCambios, imagenContinua, sinPrueba);
  return activa === arriba ? children : null;
}

const LISTADO = /^\/(?:en\/work|trabajos)\/?$/;
let retorno: { slug: string; y: number } | undefined;

function visible(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.bottom > 100 && r.top < window.innerHeight;
}

/** Solo emparejamos la tarjeta pulsada: un mismo caso puede aparecer varias veces. */
export async function navegarConImagen(enlace: HTMLAnchorElement, cambiar: () => Promise<void>) {
  const raiz = document.documentElement;
  const url = new URL(enlace.href);
  const volver = LISTADO.test(url.pathname);
  const origen = volver
    ? document.querySelector<HTMLElement>("[data-portada-caso]")
    : enlace.matches("[data-miniatura]") ? enlace : enlace.querySelector<HTMLElement>("[data-miniatura]");
  const slug = origen?.dataset.miniatura ?? origen?.dataset.portadaCaso;
  const scroll = volver && retorno?.slug === slug ? retorno?.y : undefined;
  retorno = slug && LISTADO.test(location.pathname) ? { slug, y: window.scrollY } : undefined;

  raiz.dataset.bsPaso = volver ? "volver" : "abrir";
  const compartir = origen && slug && visible(origen);
  if (compartir) origen.style.viewTransitionName = "bs-portada";
  const video = origen?.querySelector<HTMLVideoElement>("video[src]");
  const fotograma = video && { src: video.src, tiempo: video.currentTime };
  let destino: HTMLElement | undefined;
  try {
    const paso = document.startViewTransition(async () => {
      await cambiar();
      if (!url.hash) window.scrollTo({ top: scroll ?? 0, behavior: "instant" });
      // La entrada del texto ya la hace el fundido de página.
      document.querySelectorAll("main .v2-hero-in").forEach((el) => {
        el.getAnimations().forEach((anim) => anim.finish());
      });
      if (!compartir) return;
      const atributo = volver ? "data-miniatura" : "data-portada-caso";
      const par = document.querySelector<HTMLElement>(`main [${atributo}="${CSS.escape(slug)}"]`);
      if (!par || par === origen || !visible(par)) return;
      destino = par;
      par.style.viewTransitionName = "bs-portada";
      const siguiente = par.querySelector("video");
      if (siguiente && fotograma && siguiente.src === fotograma.src) {
        siguiente.currentTime = fotograma.tiempo;
      }
    });
    // Cambiar el tamaño de la ventana puede cancelar el efecto sin cancelar la ruta.
    paso.ready.catch(() => {});
    await paso.finished;
  } finally {
    origen?.style.removeProperty("view-transition-name");
    destino?.style.removeProperty("view-transition-name");
    raiz.removeAttribute("data-bs-paso");
  }
}
