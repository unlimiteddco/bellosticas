"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChartNoAxesCombined,
  Clock3,
  FileText,
  FolderOpen,
  Images,
  Inbox,
  Languages,
  LayoutTemplate,
  Link2,
  Play,
  Search,
  Settings2,
  Tags,
  Users,
  type LucideIcon,
} from "lucide-react";
import { sonarClic, sonarHover } from "@/lib/v2/ui-sound";
import type Datos from "@/messages/migraciones/es.json";
import s from "./detalle.module.css";

type Ficha = (typeof Datos)[Exclude<keyof typeof Datos, "shared">];
type Shared = (typeof Datos)["shared"];

const iconos: Record<string, LucideIcon> = {
  posts: FileText,
  links: Link2,
  media: Images,
  fields: Settings2,
  categories: FolderOpen,
  seo: Tags,
  theme: LayoutTemplate,
  forms: Inbox,
  search: Search,
  languages: Languages,
  analytics: ChartNoAxesCombined,
  motion: Play,
  users: Users,
  clock: Clock3,
};

export function MapaContenidos({ t }: { t: Ficha["scope"] & Shared["scope"] }) {
  const [filtro, filtrar] = useState(0);
  const visibles = t.items.filter((item) => !filtro || item.group === filtro);
  return (
    <>
      <div className={s.filtros} role="group" aria-label={t.filterLabel}>
        {t.filters.map((titulo, i) => (
          <button
            type="button"
            key={titulo}
            aria-pressed={i === filtro}
            onClick={() => {
              if (i !== filtro) {
                filtrar(i);
                sonarClic("select", i);
              }
            }}
          >
            {titulo} <span>{t.items.filter((item) => i === 0 || item.group === i).length}</span>
          </button>
        ))}
      </div>
      <span role="status" className="sr-only">
        {t.count} {visibles.length}
      </span>
      <div className={s.cabMapa} aria-hidden>
        <span>{t.before}</span>
        <span>{t.status}</span>
        <span>{t.after}</span>
      </div>
      {visibles.map((item) => {
        const Icono = iconos[item.key];
        return (
          <details className={s.fila} key={item.key}>
            <summary onClick={(e) => sonarClic(e.currentTarget.closest("details")?.open ? "close" : "open")}>
              <span className={s.origen}>
                <Icono size={19} aria-hidden />
                {item.source}
              </span>
              <span className={s.tipo} data-grupo={item.group}>
                {t.filters[item.group]}
              </span>
              <span className={s.destino}>{item.target}</span>
              <ChevronDown size={18} className={s.desplegar} aria-hidden />
            </summary>
            <p>
              <Check size={16} aria-hidden />
              <strong>{t.verify}</strong> {item.test}
            </p>
          </details>
        );
      })}
    </>
  );
}

// Las dos versiones de idioma comparten solo las marcas de esta lista en este navegador.
const CAMBIO = "bs-revision-migracion";
function suscribir(actualizar: () => void) {
  window.addEventListener("storage", actualizar);
  window.addEventListener(CAMBIO, actualizar);
  return () => {
    window.removeEventListener("storage", actualizar);
    window.removeEventListener(CAMBIO, actualizar);
  };
}
function leer(clave: string) {
  try {
    return localStorage.getItem(clave) ?? "";
  } catch {
    return null;
  }
}
const vacio = () => "";

export function RevisionMigracion({ id, t, children }: {
  id: string;
  t: Ficha["check"] & Shared["check"];
  children: ReactNode;
}) {
  // Conserva también el progreso de la primera ficha de WordPress a Astro.
  const clave = `bs-${id.replace("-a-", "-")}-revision-v1`;
  const [fase, cambiar] = useState(0);
  const [confirmar, preguntar] = useState(false);
  const [memoria, guardarEnMemoria] = useState<string>();
  const almacen = useSyncExternalStore(suscribir, () => leer(clave), vacio);
  const marcadas = new Set((memoria ?? almacen ?? "").split(",").filter(Boolean));
  const campos = useRef<Record<string, HTMLInputElement | null>>({});
  const pasos = t.steps.map((paso, i) => paso.tasks.map((texto, j) => ({ texto, id: `${i}-${j}`, fase: i })));
  const tareas = pasos.flat();
  const pendientes = tareas.filter((item) => !marcadas.has(item.id));
  const total = tareas.length;
  const hechas = total - pendientes.length;
  const siguiente = pendientes[0];

  function guardar(nuevas: Set<string>) {
    preguntar(false);
    const valor = [...nuevas].join(",");
    try {
      if (valor) localStorage.setItem(clave, valor);
      else localStorage.removeItem(clave);
      guardarEnMemoria(undefined);
      window.dispatchEvent(new Event(CAMBIO));
    } catch {
      guardarEnMemoria(valor);
    }
  }
  function seleccionar(i: number) {
    cambiar(i);
    preguntar(false);
    sonarClic("select", i);
  }

  return (
    <div className={s.revision}>
      <div className={s.panelFases}>
        {children}
        <div className={s.fases} role="group" aria-label={t.stages}>
          {t.steps.map((paso, i) => {
            const n = pasos[i].filter((item) => marcadas.has(item.id)).length;
            return (
              <button
                type="button"
                key={paso.title}
                aria-pressed={fase === i}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") sonarHover(i);
                }}
                onClick={() => seleccionar(i)}
              >
                <span>0{i + 1}</span> {paso.title}
                <small>
                  {n}/{pasos[i].length}
                </small>
              </button>
            );
          })}
        </div>
      </div>
      <div className={s.panelTareas}>
        <div className={s.avance}>
          <span role="status">
            {hechas} / {total} {t.progress}
          </span>
          <progress value={hechas} max={total} aria-label={t.progress} />
          {hechas > 0 && !confirmar && (
            <button type="button" onClick={() => preguntar(true)}>
              {t.clear}
            </button>
          )}
          {confirmar && (
            <div>
              <span>{t.confirm}</span>
              <button
                type="button"
                onClick={() => {
                  guardar(new Set());
                  seleccionar(0);
                }}
              >
                {t.yes}
              </button>
              <button type="button" onClick={() => preguntar(false)}>
                {t.no}
              </button>
            </div>
          )}
        </div>

        <h3 aria-live="polite">
          <span>
            {t.phase} {fase + 1} / {pasos.length}
          </span>
          {t.steps[fase].title}
        </h3>
        {pasos.map((lista, i) => (
          <fieldset key={i} hidden={i !== fase} className={s.tareas}>
            <legend className="sr-only">{t.steps[i].title}</legend>
            {lista.map(({ id, texto }) => (
              <label key={id}>
                <input
                  ref={(el) => {
                    campos.current[id] = el;
                  }}
                  type="checkbox"
                  checked={marcadas.has(id)}
                  onChange={(e) => {
                    const nuevo = new Set(marcadas);
                    if (e.target.checked) nuevo.add(id);
                    else nuevo.delete(id);
                    guardar(nuevo);
                    sonarClic(e.target.checked ? "select" : "close");
                  }}
                />
                <span aria-hidden>
                  <Check size={15} />
                </span>
                <span>{texto}</span>
              </label>
            ))}
          </fieldset>
        ))}

        <div className={s.pieLista}>
          {(almacen === null || memoria !== undefined) && <span>{t.temporary}</span>}
          {siguiente ? (
            <button
              type="button"
              className="v2-link"
              onClick={() => {
                const proxima = fase + 1 < pasos.length ? pasos[fase + 1][0] : siguiente;
                seleccionar(proxima.fase);
                requestAnimationFrame(() => campos.current[proxima.id]?.focus());
              }}
            >
              {fase + 1 < pasos.length ? t.next : t.pending} <ArrowRight size={16} />
            </button>
          ) : (
            <span role="status">
              <Check size={18} /> {t.done}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
