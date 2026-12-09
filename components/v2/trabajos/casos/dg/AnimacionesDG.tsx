"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./dg.css";

/*
 * Todo lo que se mueve en el caso de Digital Green:
 *
 * 1. La cabecera: el titular sube palabra a palabra y la portada construye el
 *    símbolo sobre sus guías.
 * 2. Al bajar: los momentos a todo el ancho que se abren, bloques que suben, colores que se llenan, el degradado que se
 *    abre, el mosaico que entra pieza a pieza, imágenes con parallax, el logo
 *    nuevo que se dibuja y las cifras que cuentan.
 * 3. Los vídeos de los mockups solo se reproducen cuando se ven.
 *
 * Se engancha a atributos data-dg-* del marcado (servidor), así que sin JS o
 * con «reducir movimiento» la página se ve completa y quieta.
 */

export function AnimacionesDG() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return videos();
    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      gsap.set("[data-dg-palabra] > span", { yPercent: 115 });
      gsap.set("[data-dg-entra]", { opacity: 0, y: 18, filter: "blur(6px)" });
      portadaInicio();
      escenas();
      gsap
        .timeline({ delay: 0.1, defaults: { ease: "expo.out" } })
        .to("[data-dg-palabra] > span", { yPercent: 0, duration: 1.25, stagger: 0.055 })
        .to("[data-dg-entra]", { opacity: 1, y: 0, filter: "blur(0px)", clearProps: "filter", duration: 1, stagger: 0.08 }, 0.25);
      portadaAnimar();
    });
    const paraVideos = videos();
    return () => {
      paraVideos();
      ctx.revert();
    };
  }, []);

  return null;
}

/* ── La portada: guías, trazo, relleno y logotipo, al ritmo del scroll ── */
/** Deja un trazo sin dibujar. Con non-scaling-stroke el guion va en píxeles de pantalla. */
function esconder(g: SVGGeometryElement) {
  const L = (g.getTotalLength?.() || 0) * (g.getScreenCTM()?.a || 1) + 2;
  gsap.set(g, { attr: { "stroke-dasharray": L, "stroke-dashoffset": L }, opacity: 1 });
}
function portadaInicio() {
  const p = document.querySelector("[data-dg-portada]");
  if (!p) return;
  p.querySelectorAll<SVGGeometryElement>(".dg-guia, .dg-trazo").forEach(esconder);
  gsap.set(p.querySelectorAll(".dg-relleno"), { opacity: 0 });
}
function portadaAnimar() {
  const p = document.querySelector("[data-dg-portada]");
  if (!p) return;
  const q = (sel: string) => p.querySelectorAll(sel);
  gsap
    .timeline({
      defaults: { ease: "none" },
      // Empieza en cuanto asoma y acaba con la portada aún entera en pantalla
      scrollTrigger: { trigger: p, start: "top bottom", end: "top 25%", scrub: 0.9 },
    })
    .to(q(".dg-guia"), { attr: { "stroke-dashoffset": 0 }, duration: 1, stagger: 0.04, ease: "power1.inOut" })
    .to(q(".dg-trazo:not(.dg-trazo--texto)"), { attr: { "stroke-dashoffset": 0 }, duration: 1.3, ease: "power1.inOut" }, 0.35)
    .to(q(".dg-relleno:not(.dg-relleno--texto)"), { opacity: 1, duration: 0.5 }, 1.45)
    .to(q(".dg-trazo:not(.dg-trazo--texto)"), { opacity: 0, duration: 0.4 }, 1.75)
    .to(q(".dg-trazo--texto"), { attr: { "stroke-dashoffset": 0 }, duration: 1.1, stagger: 0.06, ease: "power1.inOut" }, 1.5)
    .to(q(".dg-relleno--texto"), { opacity: 1, duration: 0.5, stagger: 0.04 }, 2.7)
    .to(q(".dg-trazo--texto"), { opacity: 0, duration: 0.4 }, 3.1)
    .to(q(".dg-guia"), { opacity: 0.4, duration: 0.6 }, 3.1);
}

/* ── Lo que entra al bajar ── */
function escenas() {
  const st = (trigger: Element, start = "top 85%") => ({ trigger, start, once: true });

  gsap.utils.toArray<HTMLElement>("[data-dg-sube]").forEach((e) =>
    gsap.from(e, { y: 40, opacity: 0, filter: "blur(6px)", clearProps: "filter", duration: 1.1, ease: "power3.out", scrollTrigger: st(e) }),
  );

  // Titulares de sección palabra a palabra
  gsap.utils.toArray<HTMLElement>("[data-dg-titulo]").forEach((t) =>
    gsap.from(t.querySelectorAll("[data-dg-p] > span"), { yPercent: 115, duration: 1.1, stagger: 0.05, ease: "expo.out", scrollTrigger: st(t, "top 88%") }),
  );

  // Las muestras de color se llenan desde abajo, una tras otra
  gsap.utils.toArray<HTMLElement>("[data-dg-colores]").forEach((g) => {
    const m = g.querySelectorAll("[data-dg-color]");
    gsap
      .timeline({ scrollTrigger: st(g, "top 80%") })
      .from(m, { clipPath: "inset(100% 0% 0% 0% round 8px)", duration: 1.1, stagger: 0.14, ease: "expo.inOut" })
      .from(g.querySelectorAll("[data-dg-color] > *"), { opacity: 0, y: 12, duration: 0.6, stagger: 0.05, ease: "power2.out" }, 0.6);
  });
  gsap.utils.toArray<HTMLElement>("[data-dg-degradado]").forEach((d) =>
    gsap.from(d, { clipPath: "inset(0% 100% 0% 0% round 8px)", duration: 1.6, ease: "expo.inOut", scrollTrigger: st(d) }),
  );

  // Imágenes que se descubren de abajo arriba
  gsap.utils.toArray<HTMLElement>("[data-dg-revela]").forEach((e) =>
    gsap.from(e, { clipPath: "inset(18% 0% 0% 0% round 8px)", opacity: 0, y: 30, duration: 1.2, ease: "expo.out", scrollTrigger: st(e) }),
  );

  // Parallax suave dentro de su marco
  gsap.utils.toArray<HTMLElement>("[data-dg-parallax]").forEach((e) =>
    gsap.fromTo(e, { yPercent: -6, scale: 1.12 }, { yPercent: 6, scale: 1.12, ease: "none", scrollTrigger: { trigger: e.closest("[data-dg-marco]") ?? e.parentElement, start: "top bottom", end: "bottom top", scrub: true } }),
  );

  // Momentos a todo el ancho: la imagen se abre desde dentro, sin esquinas redondas
  gsap.utils.toArray<HTMLElement>("[data-dg-ancho]").forEach((e) =>
    gsap.fromTo(
      e,
      { clipPath: "inset(10% 5% 10% 5%)", opacity: 0 },
      { clipPath: "inset(0% 0% 0% 0%)", opacity: 1, duration: 1.5, ease: "expo.out", clearProps: "clipPath", scrollTrigger: st(e, "top 88%") },
    ),
  );
  // Las pantallas grandes suben sobre su textura
  gsap.utils.toArray<HTMLElement>("[data-dg-pantalla]").forEach((e) =>
    gsap.from(e, { y: 70, opacity: 0, scale: 0.97, duration: 1.4, ease: "expo.out", scrollTrigger: st(e, "top 90%") }),
  );

  // El mosaico de aplicaciones, pieza a pieza
  const piezas = gsap.utils.toArray<HTMLElement>("[data-dg-mosaico] > li");
  if (piezas.length) {
    gsap.set(piezas, { opacity: 0, y: 50 });
    ScrollTrigger.batch(piezas, {
      start: "top 92%",
      once: true,
      onEnter: (lote) => {
        gsap.to(lote, { opacity: 1, y: 0, duration: 1.1, stagger: 0.08, ease: "expo.out" });
        gsap.fromTo(
          lote.map((l) => l.firstElementChild),
          { scale: 1.18 },
          { scale: 1, duration: 1.6, stagger: 0.08, ease: "expo.out" },
        );
      },
    });
  }

  // El logo nuevo se dibuja (trazo y relleno) al llegar a «Después»
  gsap.utils.toArray<HTMLElement>("[data-dg-dibuja]").forEach((s) => {
    const trazos = s.querySelectorAll<SVGPathElement>(".dg-trazo");
    trazos.forEach(esconder);
    gsap
      .timeline({ scrollTrigger: st(s, "top 75%") })
      .to(trazos, { attr: { "stroke-dashoffset": 0 }, duration: 1.4, ease: "power2.inOut" })
      .from(s.querySelectorAll(".dg-relleno"), { opacity: 0, duration: 0.6 }, 1.1)
      .to(trazos, { opacity: 0, duration: 0.5 }, 1.4)
      .from(s.querySelectorAll("[data-dg-logotipo]"), { opacity: 0, x: -16, duration: 0.9, ease: "expo.out" }, 1.3);
  });

  // La frase destacada de «El proyecto»: el subrayado rojo se dibuja de izquierda a derecha
  gsap.utils.toArray<HTMLElement>("[data-subraya]").forEach((u) =>
    gsap.from(u, { backgroundSize: "0% 2px", duration: 1.2, ease: "power3.inOut", scrollTrigger: st(u, "top 80%") }),
  );

  // Cifras que cuentan desde cero (solo las que son número)
  gsap.utils.toArray<HTMLElement>("[data-cifra]").forEach((c) => {
    // El valor bueno se guarda la primera vez: en desarrollo el efecto se monta dos veces
    const txt = (c.dataset.valor ??= c.textContent ?? "");
    const m = txt.match(/^(\D*)(\d+)(.*)$/);
    if (!m) return;
    const o = { v: 0 };
    const fin = Number(m[2]);
    gsap.to(o, {
      v: fin,
      duration: 1.6,
      ease: "power3.out",
      scrollTrigger: st(c, "top 92%"),
      onUpdate: () => (c.textContent = `${m[1]}${Math.round(o.v)}${m[3]}`),
    });
  });
}

/* ── Los vídeos de los mockups: se reproducen solo a la vista ── */
function videos() {
  const vs = Array.from(document.querySelectorAll<HTMLVideoElement>("video[data-dg-video]"));
  if (!vs.length) return () => {};
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        const v = e.target as HTMLVideoElement;
        if (e.isIntersecting) {
          if (v.preload === "none") v.preload = "auto";
          v.play().catch(() => {});
        } else v.pause();
      }),
    { rootMargin: "120px 0px", threshold: 0.15 },
  );
  vs.forEach((v) => io.observe(v));
  return () => io.disconnect();
}
