"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

type Section = { id: string; label: string };
type LenisLike = { scrollTo: (target: HTMLElement, opts?: { offset?: number }) => void };

/**
 * El índice en el móvil: una barra fina pegada bajo la cabecera que dice en
 * qué sección estás y, al tocarla, despliega el resto. En el móvil manda el
 * contenido; el menú lateral del escritorio no cabe y aquí no estorba.
 */
export function ProposalMobileNav({ label, sections }: { label: string; sections: Section[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");
  const [open, setOpen] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  // La sección que se está leyendo, como en el menú lateral.
  useEffect(() => {
    const els = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: 0 },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  // Se cierra al tocar fuera.
  useEffect(() => {
    if (!open) return;
    const cerrar = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", cerrar);
    return () => document.removeEventListener("pointerdown", cerrar);
  }, [open]);

  const go = (id: string) => {
    setOpen(false);
    const el = document.getElementById(id);
    if (!el) return;
    const lenis = (window as unknown as { __lenis?: LenisLike }).__lenis;
    if (lenis?.scrollTo) lenis.scrollTo(el, { offset: -110 });
    else el.scrollIntoView({ behavior: "smooth", block: "start" });
    setActive(id);
  };

  // «Empezar» (aceptar) no va en la lista: sale como botón al final, destacado.
  const cierre = sections.find((s) => s.id === "aceptar");
  const lista = sections.filter((s) => s.id !== "aceptar");
  const actual = sections.find((s) => s.id === active) ?? sections[0];
  const n = Math.max(0, sections.findIndex((s) => s.id === actual?.id));

  return (
    <div ref={caja} className="sticky top-[60px] z-20 border-b border-[var(--v2-line)] bg-[var(--v2-bg)]/95 backdrop-blur lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={label}
        className="flex h-11 w-full items-center gap-3 px-5 text-left"
      >
        <span className="font-mono text-[11px] text-[var(--v2-accent)]">{String(n + 1).padStart(2, "0")}</span>
        <span className="flex-1 truncate text-[14px] font-medium">{actual?.label}</span>
        <span className="v2-label !text-[10px]">{label}</span>
        <ChevronDown size={16} className={`text-[var(--v2-muted)] transition-transform duration-300 ease-out ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="indice"
            className="absolute inset-x-0 top-full overflow-hidden border-b border-[var(--v2-line)] bg-[var(--v2-bg)] shadow-[0_16px_28px_-20px_rgba(0,0,0,0.35)]"
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: [0.33, 1, 0.68, 1] }}
          >
            <ul>
              {lista.map((s, i) => {
                const on = s.id === actual?.id;
                return (
                  <motion.li
                    key={s.id}
                    initial={reduce ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: reduce ? 0 : 0.04 + i * 0.03, ease: [0.33, 1, 0.68, 1] }}
                  >
                    <a
                      href={`#${s.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        go(s.id);
                      }}
                      className={`flex items-center gap-3 border-t border-[var(--v2-line)] px-5 py-3 text-[14px] ${
                        on ? "font-medium text-[var(--v2-text)]" : "text-[var(--v2-muted)]"
                      }`}
                    >
                      <span className={`font-mono text-[11px] ${on ? "text-[var(--v2-accent)]" : "text-[var(--v2-faint)]"}`}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {s.label}
                    </a>
                  </motion.li>
                );
              })}
            </ul>
            {cierre && (
              <motion.div
                className="border-t border-[var(--v2-line)] px-5 py-4"
                initial={reduce ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: reduce ? 0 : 0.04 + lista.length * 0.03, ease: [0.33, 1, 0.68, 1] }}
              >
                <a
                  href={`#${cierre.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    go(cierre.id);
                  }}
                  className="v2-btn v2-btn--primary w-full"
                >
                  {cierre.label} <ArrowRight size={15} />
                </a>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
