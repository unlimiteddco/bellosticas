import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  Clapperboard,
  Globe,
  LayoutDashboard,
  Layers,
  Mail,
  Palette,
  PenTool,
  Shirt,
  Trophy,
} from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/navigation";
import { LineaArriba } from "@/components/v2/servicio/Secciones";
import { Apartado } from "@/components/v2/trabajos/Apartado";
import { AnimacionesDG } from "./dg/AnimacionesDG";
import { CarruselWeb } from "./dg/CarruselWeb";
import { FirmaDavid } from "./dg/FirmaDavid";
import { LogoDibujado, Palabras, PortadaDG, VideoDG } from "./dg/piezas";

/*
 * El caso de Digital Green, como una pequeña experiencia: el titular sube
 * palabra a palabra y la portada dibuja el símbolo y el logotipo al ritmo del
 * scroll. Al bajar: la marca (antes y después), el manual vivo en su portal
 * (la base de todo, por eso va pronto), color, tipografía, texturas, las
 * aplicaciones en un mosaico (el portal en vídeo dentro del MacBook), la firma
 * animada de David, la web (vídeo y un carrusel de páginas, cada una con su
 * versión de móvil) y el premio de los PS Awards 2026.
 *
 * Entre apartado y apartado (título a la izquierda, contenido a la derecha) se
 * intercalan momentos a todo el ancho del marco, con una imagen grande y un
 * pie en mono: tarjetas, tres láminas del manual, factura y gorra, el inicio
 * de sesión del panel de publishers, reservar llamada y el móvil en la mano. Las imágenes fw-* van al doble del tamaño al que se ven.
 *
 * Textos en messages → v2Casos.casos.digital-green; imágenes y vídeos en
 * public/clientes/digital-green. Los vídeos de los mockups se componen sobre
 * las fotos magenta de Magnific (digital-green/16-reel-marca y 09-mockups).
 */

const D = "/clientes/digital-green";

/** Los colores del manual (los del Illustrator, no los que pone el PDF). */
const COLORES = [
  { id: "verde", hex: "#1A9A5B", rgb: "26 · 154 · 91", tinta: "#FFFFFF" },
  { id: "bosque", hex: "#005038", rgb: "0 · 80 · 56", tinta: "#FFFFFF" },
  { id: "antracita", hex: "#1E1E1E", rgb: "30 · 30 · 30", tinta: "#FFFFFF" },
  { id: "blanco", hex: "#F4F9F4", rgb: "244 · 249 · 244", tinta: "#1E1E1E" },
] as const;

const TEXTURAS = ["liquido", "cristal", "semitono", "topo"] as const;

/** Las tres láminas del manual que se enseñan en grande (fw-manual-*.webp). */
const LAMINAS = ["portada", "construccion", "versiones"] as const;

/**
 * El mosaico de aplicaciones, en bloques que encajan en 4 columnas (y en 2 en
 * el móvil, sin huecos en ninguno de los dos; si se cambia el orden, comprobarlo).
 * g = 2×2, v = 1×2 (vertical), s = 1×1, a = a todo el ancho.
 * Abre el Mac con la portada de la web nueva y la mesa con la papelería; el
 * portal va en vídeo dentro del MacBook. Las tarjetas, la factura y la gorra
 * verde no están aquí: van en grande, en los momentos a todo el ancho.
 */
type Pieza = { id: string; f: "g" | "v" | "s" | "a"; img?: string; video?: string };
const MOSAICO: Pieza[] = [
  { id: "monitor", img: "monitor-web", f: "g" },
  { id: "escritorio", img: "escritorio", f: "g" },
  { id: "camiseta", img: "camiseta", f: "v" },
  { id: "carpeta", img: "carpeta", f: "s" },
  { id: "capucha", img: "capucha", f: "v" },
  { id: "gorra", img: "gorra", f: "v" },
  { id: "membrete", img: "membrete", f: "s" },
  { id: "portal", video: "macbook", f: "g" },
  { id: "bloqueo", img: "iphone-bloqueo", f: "v" },
  { id: "tote", img: "tote", f: "v" },
  { id: "led", img: "led", f: "a" },
];
const FORMA = { g: "col-span-2 row-span-2", v: "row-span-2", s: "", a: "col-span-2 row-span-2 lg:col-span-4 lg:row-span-3" };

/** Las páginas del carrusel de la web: cada una en el ordenador, con su versión de móvil al lado. */
const WEB_PAGINAS = [
  { id: "formatos", src: "web-escritorio-formatos", ruta: "digitalgreen.es/formatos", movil: "movilAnunciantes", srcMovil: "web-movil-anunciantes" },
  { id: "publishers", src: "web-escritorio-publishers", ruta: "digitalgreen.es/publishers", movil: "movilTecnologia", srcMovil: "web-movil-tecnologia" },
  { id: "empresa", src: "web-escritorio-empresa", ruta: "digitalgreen.es/empresa", movil: "movilContacto", srcMovil: "web-movil-contacto" },
];

const texto = "text-[18px] font-medium leading-[1.55] tracking-[-0.01em] md:text-[20px]";

/* ── Cabecera: titular, entrada y botones ── */
export async function CabeceraDigitalGreen({
  locale,
  nombre,
  etiquetas,
  liveUrl,
  portada,
}: {
  locale: string;
  nombre: string;
  etiquetas: string[];
  liveUrl?: string;
  portada?: React.ReactNode;
}) {
  const t = await getTranslations({ locale, namespace: "v2Casos" });
  const c = await getTranslations({ locale, namespace: "v2Casos.casos.digital-green" });
  return (
    <section className="v2-frame">
      <AnimacionesDG />
      <div className="flex flex-col gap-7 px-5 pb-14 pt-10 md:px-0 lg:pb-16 lg:pt-14">
        <Link href="/work" className="v2-link self-start text-[var(--v2-muted)] hover:text-[var(--v2-text)]" data-dg-entra>
          <ArrowLeft size={14} /> {t("volver")}
        </Link>
        <div className="flex flex-wrap items-center gap-2" data-dg-entra>
          <span className="v2-label mr-1 flex items-center gap-2.5">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--v2-accent)]" />
            {t("label")} · {nombre}
          </span>
          {etiquetas.map((e) => (
            <span key={e} className="rounded-[4px] bg-[var(--v2-hover)] px-2 py-0.5 text-[12px] text-[var(--v2-muted)]">
              {e}
            </span>
          ))}
        </div>
        <h1 className="v2-h1 v2-h1--doc max-w-[1200px]">
          <Palabras texto={c("titular")} marca="data-dg-palabra" />
        </h1>
        {portada}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end lg:gap-12">
          <p className="text-[17px] leading-[1.6] text-[var(--v2-muted)] md:text-[19px] lg:col-span-7 xl:text-[21px]" data-dg-entra>
            {c("intro")}
          </p>
          <div className="flex flex-col gap-4 lg:col-span-5 lg:items-end" data-dg-entra>
            <span className="inline-flex items-center gap-2.5 self-start text-[13.5px] text-[var(--v2-muted)] lg:self-end">
              <Trophy size={15} strokeWidth={1.75} className="text-[var(--v2-accent)]" />
              {c("premio.chip")}
            </span>
            <div className="flex flex-wrap gap-3">
              {liveUrl && (
                <a href={liveUrl} target="_blank" rel="noopener" className="v2-btn v2-btn--ghost">
                  {t("verWeb")} <ArrowUpRight size={15} />
                </a>
              )}
              <Link href={{ pathname: "/intro", query: { interes: `${t("label")} ${nombre}` } }} className="v2-btn v2-btn--primary">
                {t("hablemos")}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Portada: el símbolo construyéndose ── */
export async function PortadaDigitalGreen({ locale }: { locale: string }) {
  const c = await getTranslations({ locale, namespace: "v2Casos.casos.digital-green" });
  return <PortadaDG alt={c("portadaAlt")} />;
}

/* ── «Qué hicimos», con un icono por pieza (en el orden de messages → hicimos) ── */
const ICONOS_HICIMOS = [PenTool, Palette, Layers, BookOpen, LayoutDashboard, Shirt, Mail, Globe, Clapperboard];

export async function HicimosDigitalGreen({ locale }: { locale: string }) {
  const t = await getTranslations({ locale, namespace: "v2Casos" });
  const hicimos = t.raw("casos.digital-green.hicimos") as string[];
  return (
    <div className="flex flex-col gap-3">
      <span className="v2-label">{t("datos.hicimos")}</span>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {hicimos.map((h, i) => {
          const Icono = ICONOS_HICIMOS[i] ?? Check;
          return (
            <li
              key={h}
              data-dg-sube
              className="flex flex-col gap-4 rounded-[8px] border border-[var(--v2-line)] bg-[var(--v2-bg-2)] p-4 text-[14.5px] font-medium leading-[1.3] tracking-[-0.01em]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#1A9A5B]/10 text-[#1A9A5B]">
                <Icono size={18} strokeWidth={1.75} />
              </span>
              {h}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ── El cuerpo del caso ── */
export async function CasoDigitalGreen({ locale, desde }: { locale: string; desde: number }) {
  const t = await getTranslations({ locale, namespace: "v2Casos.casos.digital-green" });
  let n = desde;
  const num = () => String(++n).padStart(2, "0");
  const texturas = t.raw("texturas.nombres") as string[];
  const formatos = t.raw("portal.vivo.formatos") as string[];

  return (
    <>
      {/* ── La marca: antes y después, y cómo se construye el símbolo ── */}
      <Apartado n={num()} titulo={t("marca.titulo")}>
        <p className={texto}>{t("marca.texto")}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <figure className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[8px] border border-[var(--v2-line)] bg-white" data-dg-revela>
            <span className="v2-tag absolute left-3 top-3">{t("marca.antes")}</span>
            <img src={`${D}/logo-antes.webp`} alt={t("marca.altAntes")} loading="lazy" className="w-[82%]" />
          </figure>
          <figure className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-[8px] border border-[var(--v2-line)] bg-[#F4F9F4]" data-dg-revela>
            <span className="absolute left-3 top-3 rounded-[4px] bg-[#1A9A5B] px-1.5 py-[1px] font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-white">
              {t("marca.despues")}
            </span>
            <LogoDibujado alt={t("marca.altDespues")} />
          </figure>
        </div>
        <figure className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-[8px] border border-[var(--v2-line)] bg-white" data-dg-revela>
            <img src={`${D}/construccion.webp`} alt={t("marca.altConstruccion")} loading="lazy" className="mx-auto block h-auto w-full max-w-[640px]" />
          </div>
          <figcaption className="max-w-[620px] text-[15.5px] leading-[1.6] text-[var(--v2-muted)]">{t("marca.construccion")}</figcaption>
        </figure>
      </Apartado>

      {/* ◆ Las tarjetas, a todo el ancho */}
      <Momento src={`${D}/fw-tarjetas`} movil alt={t("momentos.tarjetas.alt")} pie={t("momentos.tarjetas.pie")} />

      {/* ── El manual, entregado en su portal: vivo y a mano ── */}
      <Apartado n={num()} titulo={t("portal.titulo")}>
        <p className={texto}>{subrayado(t("portal.texto"), t("portal.destacar"))}</p>
        <div className="overflow-hidden rounded-[10px] border border-[var(--v2-line)] shadow-[0_30px_60px_-40px_rgba(4,10,7,0.5)]" data-dg-revela>
          <VideoDG
            src={`${D}/portal-pantalla.mp4`}
            poster={`${D}/portal-pantalla-poster.webp`}
            alt={t("portal.alt")}
            className="block aspect-[1280/832] h-auto w-full"
          />
        </div>
        <div className="flex flex-col gap-4 rounded-[10px] border border-[#1A9A5B]/35 bg-[#1A9A5B]/[0.06] p-5 sm:flex-row sm:items-center sm:gap-6 md:p-6" data-dg-sube>
          <span className="flex shrink-0 items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1A9A5B]">
            <span aria-hidden className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1A9A5B] opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#1A9A5B]" />
            </span>
            {t("portal.vivo.label")}
          </span>
          <p className="flex-1 text-[15.5px] leading-[1.55]">{t("portal.vivo.texto")}</p>
          <ul className="flex shrink-0 flex-wrap gap-1.5">
            {formatos.map((f) => (
              <li key={f} className="rounded-[4px] border border-[#1A9A5B]/40 px-2 py-0.5 font-mono text-[11px] text-[#005038]">
                {f}
              </li>
            ))}
          </ul>
        </div>
      </Apartado>

      {/* ── El color ── */}
      <Apartado n={num()} titulo={t("color.titulo")}>
        <p className={texto}>{t("color.texto")}</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:grid-rows-[repeat(2,minmax(0,1fr))]" data-dg-colores>
          {COLORES.map((c, i) => (
            <div
              key={c.id}
              data-dg-color
              className={`flex flex-col justify-between gap-10 rounded-[8px] p-5 ${
                i === 0 ? "col-span-2 min-h-[220px] sm:row-span-2 sm:min-h-[300px]" : c.id === "blanco" ? "col-span-2 min-h-[140px]" : "min-h-[140px]"
              } ${c.id === "blanco" ? "border border-[var(--v2-line)]" : ""}`}
              style={{ backgroundColor: c.hex, color: c.tinta }}
            >
              <span className={`font-medium tracking-[-0.01em] ${i === 0 ? "text-[22px] md:text-[26px]" : "text-[16px]"}`}>
                {t(`color.nombres.${c.id}`)}
                {i === 0 && <span className="block text-[13px] font-normal opacity-75">{t("color.principal")}</span>}
              </span>
              <span className="flex flex-col font-mono text-[11.5px] leading-[1.6] opacity-80">
                <span>{c.hex}</span>
                <span>RGB {c.rgb}</span>
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-2">
          <div className="h-16 rounded-[8px]" data-dg-degradado style={{ background: "linear-gradient(90deg, #1E1E1E, #005038 50%, #1A9A5B)" }} />
          <span className="v2-label">{t("color.degradado")}</span>
        </div>
      </Apartado>

      {/* ── La tipografía ── */}
      <Apartado n={num()} titulo={t("tipografia.titulo")}>
        <p className={texto}>{t("tipografia.texto")}</p>
        <Lamina src={`${D}/tipografia-pesos-${locale === "en" ? "en" : "es"}`} alt={t("tipografia.alt")} />
        <figure className="flex flex-col gap-4">
          <Lamina src={`${D}/tipografia-jerarquia-${locale === "en" ? "en" : "es"}`} alt={t("tipografia.altJerarquia")} />
          <figcaption className="max-w-[620px] text-[15.5px] leading-[1.6] text-[var(--v2-muted)]">{t("tipografia.jerarquia")}</figcaption>
        </figure>
      </Apartado>

      {/* ◆ Tres láminas del manual */}
      <section className="v2-frame">
        <div className="v2-rail">
          <LineaArriba />
          <figure>
            <ul className="grid grid-cols-1 gap-3 bg-[var(--v2-bg-2)] p-3 sm:grid-cols-3 md:gap-5 md:p-8 lg:px-10 lg:py-14">
              {LAMINAS.map((l, i) => (
                <li
                  key={l}
                  data-dg-sube
                  className={`overflow-hidden rounded-[6px] border border-[var(--v2-line)] shadow-[0_30px_60px_-40px_rgba(4,10,7,0.45)] ${i === 1 ? "sm:translate-y-6 lg:translate-y-10" : ""}`}
                >
                  <img src={`${D}/fw-manual-${l}.webp`} alt={t(`momentos.laminas.alts.${l}`)} width={1200} height={927} loading="lazy" decoding="async" className="block h-auto w-full" />
                </li>
              ))}
            </ul>
            <Pie>{t("momentos.laminas.pie")}</Pie>
          </figure>
        </div>
      </section>

      {/* ── Las texturas ── */}
      <Apartado n={num()} titulo={t("texturas.titulo")}>
        <p className={texto}>{t("texturas.texto")}</p>
        <div className="grid grid-cols-2 gap-3">
          {TEXTURAS.map((x, i) => (
            <figure key={x} className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-[var(--v2-line)] bg-[#005038]" data-dg-sube>
              <img src={`${D}/textura-${x}.webp`} alt={texturas[i]} loading="lazy" className="absolute inset-0 h-full w-full object-cover" data-dg-parallax />
              <figcaption className="absolute bottom-3 left-3 rounded-[4px] bg-black/45 px-2 py-0.5 text-[12px] text-white backdrop-blur-sm">
                {texturas[i]}
              </figcaption>
            </figure>
          ))}
        </div>
      </Apartado>

      {/* ── Aplicaciones: el mosaico a todo el ancho ── */}
      <section className="v2-frame">
        <div className="v2-rail">
          <LineaArriba />
          <div className="flex flex-col items-center gap-5 px-6 pb-12 pt-16 text-center lg:pb-14 lg:pt-20">
            <span className="v2-label" data-dg-sube>
              {t("aplicaciones.label")}
            </span>
            <h2 className="v2-h2 max-w-[760px]" data-dg-titulo>
              <Palabras texto={t("aplicaciones.title_part1").trim()} />{" "}
              <em className="v2-cursiva text-[var(--v2-accent)]">
                <Palabras texto={t("aplicaciones.title_emphasis")} />
              </em>
              {t("aplicaciones.title_part2")}
            </h2>
            <p className="max-w-[560px] text-[16px] leading-[1.6] text-[var(--v2-muted)]" data-dg-sube>
              {t("aplicaciones.sub")}
            </p>
          </div>
          <ul
            data-dg-mosaico
            className="grid grid-flow-row-dense auto-rows-[125px] grid-cols-2 gap-2 border-t border-[var(--v2-line)] p-2 sm:auto-rows-[200px] md:gap-3 md:p-4 lg:auto-rows-[240px] lg:grid-cols-4"
          >
            {MOSAICO.map((m) => (
              <li key={m.id} className={`relative overflow-hidden rounded-[6px] bg-[#005038] ${FORMA[m.f]}`}>
                {m.video ? (
                  <VideoDG
                    src={`${D}/${m.video}.mp4`}
                    poster={`${D}/${m.video}-poster.webp`}
                    alt={t(`aplicaciones.piezas.${m.id}`)}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <img src={`${D}/${m.img}.webp`} alt={t(`aplicaciones.piezas.${m.id}`)} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                )}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── La firma de correo, animada ── */}
      <Apartado n={num()} titulo={t("firmas.titulo")}>
        <p className={texto}>{t("firmas.texto")}</p>
        <div data-dg-revela>
          <FirmaDavid asunto={t("firmas.asunto")} para={t("firmas.para")} alt={t("firmas.alt")} />
        </div>
      </Apartado>

      {/* ◆ Factura y gorra, mitad y mitad */}
      <Pareja
        a={{ src: `${D}/fw-factura.webp`, alt: t("momentos.factura.alt"), pie: t("momentos.factura.pie") }}
        b={{ src: `${D}/fw-gorra.webp`, alt: t("momentos.gorra.alt"), pie: t("momentos.gorra.pie") }}
        forma="aspect-[4/3]"
        ancho={1600}
        alto={1200}
      />

      {/* ◆ El acceso al panel de publishers, en una ventana sobre el blanco de la marca */}
      <Pantalla src={`${D}/fw-panel`} ruta="digitalgreen.es/acceso" ancho={2560} alto={1600} altoMovil={1500} alt={t("momentos.panel.alt")} pie={t("momentos.panel.pie")} />

      {/* ── La web: en el ordenador y en el móvil ── */}
      <Apartado n={num()} titulo={t("web.titulo")}>
        <p className={texto}>{t("web.texto")}</p>
        <div className="overflow-hidden rounded-[10px] border border-[var(--v2-line)] shadow-[0_30px_60px_-40px_rgba(4,10,7,0.5)]" data-dg-revela>
          <VideoDG src={`${D}/web-escritorio.mp4`} poster={`${D}/web-escritorio-poster.webp`} alt={t("web.alts.portada")} className="block aspect-[1280/832] h-auto w-full" />
        </div>
        <div data-dg-revela>
          <CarruselWeb rutas={WEB_PAGINAS.map((w) => w.ruta)} anterior={t("web.anterior")} siguiente={t("web.siguiente")}>
            {WEB_PAGINAS.map((w) => (
              <div key={w.id} className="relative pb-[9%] pr-[7%]">
                <Navegador src={`${D}/${w.src}.webp`} alt={t(`web.alts.${w.id}`)} ruta={w.ruta} />
                <div className="absolute bottom-0 right-0 w-[23%] overflow-hidden rounded-[12px] border-[3px] border-[#151514] bg-[#151514] shadow-[0_24px_44px_-20px_rgba(0,0,0,0.55)] sm:rounded-[20px] sm:border-[5px]">
                  <img src={`${D}/${w.srcMovil}.webp`} alt={t(`web.alts.${w.movil}`)} width={600} height={1304} loading="lazy" decoding="async" className="block h-auto w-full rounded-[9px] sm:rounded-[15px]" />
                </div>
              </div>
            ))}
          </CarruselWeb>
        </div>
        <a href="https://digitalgreen.es" target="_blank" rel="noopener" className="v2-link self-start">
          {t("web.enlace")} <ArrowUpRight size={14} className="text-[var(--v2-accent)]" />
        </a>
      </Apartado>

      {/* ◆ Reservar una llamada, en grande */}
      <Pantalla src={`${D}/fw-reservar`} fondo={`${D}/fw-fondo-liquido.webp`} ancho={2560} alto={1458} alt={t("momentos.reservar.alt")} pie={t("momentos.reservar.pie")} />

      {/* ◆ La web en la mano */}
      <Pareja
        a={{ src: `${D}/fw-mano.webp`, alt: t("momentos.mano.alt"), pie: t("momentos.mano.pie") }}
        b={{ src: `${D}/fw-iphone-reservar.webp`, alt: t("momentos.iphone.alt"), pie: t("momentos.iphone.pie") }}
        forma="aspect-[4/5]"
        ancho={1600}
        alto={2000}
      />

      {/* ── El premio, en una banda negra ── */}
      <section data-header-tone="dark" className="v2-oscuro">
        <div className="v2-frame">
          <div className="v2-rail grid grid-cols-1 gap-10 px-6 py-16 md:px-10 lg:grid-cols-12 lg:gap-12 lg:py-24">
            <div className="flex flex-col justify-center gap-6 lg:col-span-5">
              <span className="v2-label flex items-center gap-2.5" data-dg-sube>
                <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--v2-accent)]" />
                {t("premio.label")}
              </span>
              <h2 className="text-[52px] font-medium leading-[1] tracking-[-0.04em] md:text-[72px]" data-dg-titulo>
                <Palabras texto={t("premio.title_part1").trim()} />{" "}
                <em className="v2-cursiva text-[var(--v2-accent)]">
                  <Palabras texto={t("premio.title_emphasis")} />
                </em>
                {t("premio.title_part2")}
              </h2>
              <p className="max-w-[460px] text-[16px] leading-[1.65] text-[var(--v2-muted)]" data-dg-sube>
                {t("premio.texto")}
              </p>
              <span className="inline-flex items-center gap-3 self-start rounded-[6px] border border-[var(--v2-line)] px-4 py-3 text-[14px]" data-dg-sube>
                <Trophy size={16} strokeWidth={1.75} className="text-[var(--v2-accent)]" />
                {t("premio.categoria")}
              </span>
            </div>
            <figure className="lg:col-span-7" data-dg-revela>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-[var(--v2-line)] bg-black">
                <img src={`${D}/premio-escenario.webp`} alt={t("premio.alt")} loading="lazy" className="absolute inset-0 h-full w-full object-cover" data-dg-parallax />
              </div>
            </figure>
          </div>
        </div>
      </section>
    </>
  );
}

/** Subraya en rojo una frase del texto (el subrayado se dibuja al entrar: data-subraya). */
function subrayado(texto: string, frase: string) {
  const i = texto.indexOf(frase);
  if (i < 0) return texto;
  return (
    <>
      {texto.slice(0, i)}
      <span data-subraya className="bg-[linear-gradient(var(--v2-accent),var(--v2-accent))] bg-[length:100%_2px] bg-[position:0_100%] bg-no-repeat pb-[3px]">
        {frase}
      </span>
      {texto.slice(i + frase.length)}
    </>
  );
}

/** Una captura de escritorio dentro de una ventana de navegador sencilla. */
function Navegador({ src, alt, ruta }: { src: string; alt: string; ruta: string }) {
  return (
    <figure className="overflow-hidden rounded-[8px] border border-[var(--v2-line)] bg-[var(--v2-bg-2)]">
      <div aria-hidden className="flex h-7 items-center gap-1.5 border-b border-[var(--v2-line)] px-3">
        <span className="h-2 w-2 rounded-full bg-[var(--v2-line-strong)]" />
        <span className="h-2 w-2 rounded-full bg-[var(--v2-line-strong)]" />
        <span className="h-2 w-2 rounded-full bg-[var(--v2-line-strong)]" />
        <span className="ml-3 truncate rounded-[4px] bg-[var(--v2-bg)] px-2 py-px font-mono text-[10px] text-[var(--v2-muted)]">{ruta}</span>
      </div>
      <img src={src} alt={alt} width={1600} height={911} loading="lazy" decoding="async" className="block h-auto w-full" />
    </figure>
  );
}

/** Una lámina del manual: la versión apilada en el móvil y la ancha a partir de sm. */
function Lamina({ src, alt }: { src: string; alt: string }) {
  return (
    <picture className="block overflow-hidden rounded-[8px] border border-[var(--v2-line)]" data-dg-revela>
      <source media="(min-width: 640px)" srcSet={`${src}.webp`} />
      <img src={`${src}-movil.webp`} alt={alt} loading="lazy" className="block h-auto w-full" />
    </picture>
  );
}

/* ── Momentos a todo el ancho del marco ── */

/** El pie de un momento: una línea en mono, como las etiquetas del caso. */
function Pie({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <figcaption className={`flex items-center gap-2.5 border-t border-[var(--v2-line)] px-6 py-3.5 md:px-10 ${className}`}>
      <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1A9A5B]" />
      <span className="v2-label">{children}</span>
    </figcaption>
  );
}

/** Una foto de lado a lado del marco, con parallax suave. `movil`: hay un recorte cuadrado (`-movil.webp`). */
function Momento({ src, alt, pie, movil = false }: { src: string; alt: string; pie: string; movil?: boolean }) {
  return (
    <section className="v2-frame">
      <div className="v2-rail">
        <LineaArriba />
        <figure>
          <div className="relative aspect-square overflow-hidden bg-[#E6ECE6] sm:aspect-[16/9]" data-dg-ancho data-dg-marco>
            <picture>
              {movil && <source media="(max-width: 639px)" srcSet={`${src}-movil.webp`} />}
              <img src={`${src}.webp`} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" data-dg-parallax />
            </picture>
          </div>
          <Pie>{pie}</Pie>
        </figure>
      </div>
    </section>
  );
}

/** Dos fotos, mitad y mitad, cada una con su pie. En el móvil, una debajo de otra. */
type Foto = { src: string; alt: string; pie: string };
function Pareja({ a, b, forma, ancho, alto }: { a: Foto; b: Foto; forma: string; ancho: number; alto: number }) {
  return (
    <section className="v2-frame">
      <div className="v2-rail grid grid-cols-1 sm:grid-cols-2">
        <LineaArriba />
        {[a, b].map((f, i) => (
          <figure key={f.src} className={i === 1 ? "border-t border-[var(--v2-line)] sm:border-l sm:border-t-0" : ""}>
            <div className={`relative overflow-hidden bg-[#E6ECE6] ${forma}`} data-dg-ancho data-dg-marco>
              <img src={f.src} alt={f.alt} width={ancho} height={alto} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" data-dg-parallax />
            </div>
            <Pie>{f.pie}</Pie>
          </figure>
        ))}
      </div>
    </section>
  );
}

/**
 * Una pantalla en grande. Con `fondo`, sobre una textura de la marca que se
 * mueve despacio por detrás (reservar llamada); sin él, dentro de una ventana
 * de navegador sobre el blanco de la marca (el acceso al panel). En el móvil,
 * un recorte (`-movil.webp`) para que se lea.
 */
function Pantalla({
  src,
  fondo,
  ruta,
  ancho,
  alto,
  altoMovil = 1200,
  alt,
  pie,
}: {
  src: string;
  fondo?: string;
  ruta?: string;
  ancho: number;
  alto: number;
  altoMovil?: number;
  alt: string;
  pie: string;
}) {
  const imagen = (
    <picture className="block">
      <source media="(min-width: 640px)" srcSet={`${src}.webp`} width={ancho} height={alto} />
      <img src={`${src}-movil.webp`} alt={alt} width={1200} height={altoMovil} loading="lazy" decoding="async" className="block h-auto w-full" />
    </picture>
  );
  return (
    <section className="v2-frame">
      <div className="v2-rail">
        <LineaArriba />
        <figure>
          {fondo ? (
            <div className="relative overflow-hidden bg-[#005038] px-4 py-8 sm:px-10 sm:py-14 lg:px-24 lg:py-24" data-dg-marco>
              <img src={fondo} alt="" aria-hidden loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover opacity-70" data-dg-parallax />
              <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,transparent_35%,rgb(0_40_28/0.6))]" />
              <div className="relative overflow-hidden rounded-[8px] shadow-[0_50px_100px_-40px_rgba(0,0,0,0.75)] ring-1 ring-white/15 md:rounded-[12px]" data-dg-pantalla>
                {imagen}
              </div>
            </div>
          ) : (
            <div className="bg-[#E9F0EA] px-4 py-8 sm:px-10 sm:py-14 lg:px-24 lg:py-20" data-dg-marco>
              <div
                className="overflow-hidden rounded-[10px] border border-[#005038]/15 bg-white shadow-[0_50px_100px_-50px_rgba(0,40,28,0.55)] md:rounded-[12px]"
                data-dg-pantalla
              >
                {ruta && (
                  <div aria-hidden className="flex h-8 items-center gap-1.5 border-b border-[#005038]/10 bg-[#F4F9F4] px-3.5 md:h-10">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#005038]/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#005038]/15" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#005038]/15" />
                    <span className="mx-auto truncate rounded-[5px] bg-white px-3 py-0.5 font-mono text-[10.5px] text-[#005038]/70 md:text-[11.5px]">{ruta}</span>
                    <span className="w-[42px]" />
                  </div>
                )}
                {imagen}
              </div>
            </div>
          )}
          <Pie>{pie}</Pie>
        </figure>
      </div>
    </section>
  );
}
