"use client";

import { useState, type CSSProperties } from "react";
import { Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { TestimonialLightbox, type LightboxVideo } from "@/components/sections/TestimonialLightbox";
import { TESTIMONIAL_MEDIA, type TestimonialId } from "@/lib/testimonial-media";
import { sonarClic, sonarHover } from "@/lib/v2/ui-sound";
import { TESTIMONIO } from "./Pelicula";
import s from "./partner.module.css";

// Quién sale y la clave de su testimonio (messages → shortTestimonials.items).
// Los dos primeros van a la izquierda del titular y los otros dos a la derecha,
// que es hacia donde no miran: así miran todos al texto.
const GENTE: [TestimonialId, string][] = [
  ["daniel", "t8"],
  ["jorge", "t7"],
  ["themis", "t3"],
  ["javier", "t1"],
];
const archivo = (id: string, ext: string) => `/suscripciones/clientes/${id}.${ext}`;

/** Una persona: la foto y, al pasar el ratón, un momento de su vídeo sin sonido. */
function Tarjeta({ id, clave, i, abrir }: { id: TestimonialId; clave: string; i: number; abrir: (v: LightboxVideo) => void }) {
  const t = useTranslations("v2Suscripciones.confianza");
  const tc = useTranslations(`shortTestimonials.items.${clave}`);
  // El clip no se pide hasta que alguien pasa el ratón.
  const [cerca, setCerca] = useState(false);
  const [vivo, setVivo] = useState(false);
  const media = TESTIMONIAL_MEDIA[id];
  const nombre = tc("name");
  const empresa = tc("company");

  return (
    <li className={s.cliente} style={{ "--i": i } as CSSProperties}>
      <button
        type="button"
        aria-label={t("ver", { nombre, empresa })}
        onPointerEnter={(e) => {
          if (e.pointerType !== "mouse") return;
          sonarHover(i);
          if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setCerca(true);
        }}
        onPointerLeave={() => {
          setCerca(false);
          setVivo(false);
        }}
        onClick={() => {
          sonarClic("open");
          setCerca(false);
          setVivo(false);
          abrir({ videoSrc: media.video, posterSrc: media.poster, name: nombre, role: tc("role"), company: empresa, chapters: media.chapters });
        }}
      >
        <img src={archivo(id, "webp")} alt="" width={360} height={450} decoding="async" />
        {cerca && <video src={archivo(id, "mp4")} muted loop autoPlay playsInline aria-hidden data-vivo={vivo || undefined} onPlaying={() => setVivo(true)} />}
        <span className={s.clienteVer} aria-hidden>
          <Play size={11} fill="currentColor" strokeWidth={0} />
        </span>
        <span className={s.clienteNombre} aria-hidden>
          <strong>{nombre}</strong>
          {empresa}
        </span>
      </button>
    </li>
  );
}

/**
 * Clientes del estudio que cuentan en vídeo cómo es trabajar con nosotros. En
 * pantallas anchas, repartidos a los lados del titular; en el resto, una tira
 * debajo del vídeo. Al abrir uno, el vídeo de la portada se calla.
 */
export function Clientes() {
  const t = useTranslations("v2Suscripciones.confianza");
  const [video, setVideo] = useState<LightboxVideo | null>(null);
  const pon = (v: LightboxVideo | null) => {
    window.dispatchEvent(new CustomEvent(TESTIMONIO, { detail: !!v }));
    setVideo(v);
  };

  return (
    <div className={s.clientes}>
      <p className="v2-label">{t("cuentan")}</p>
      <ul aria-label={t("titulo")}>
        {GENTE.map(([id, clave], i) => (
          <Tarjeta key={id} id={id} clave={clave} i={i} abrir={pon} />
        ))}
      </ul>
      <TestimonialLightbox video={video} onClose={() => pon(null)} />
    </div>
  );
}
