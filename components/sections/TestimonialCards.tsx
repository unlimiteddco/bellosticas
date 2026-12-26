"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import type { TestimonialMedia } from "@/lib/testimonial-media";
import { AsteriskIcon } from "@/components/ui/AsteriskIcon";
import styles from "./TestimonialCards.module.css";

const brands = [
  ["adidas", "adidas.jpg"],
  ["Perfumerías Arenal", "arenal.png"],
  ["New Yorker", "new-yorker.png"],
  ["Sports Emotion", "sports-emotion.png"],
  ["Würth", "wurth.webp"],
  ["Guaw", "guaw.png"],
];
const races = ["rally", "karting", "hillclimb", "autocross", "slalom"] as const;
const services = ["web", "marketing", "software"] as const;
const gym = ["entrenar", "clases", "fisio", "nutricion"] as const;

function Miniature({ service }: { service: typeof services[number] }) {
  return (
    <svg viewBox="0 0 96 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={styles.art}>
      {service === "web" ? (
        <>
          <rect width="96" height="60" fill="#b9c9fe" />
          <rect x="11" y="8" width="74" height="46" rx="3" fill="white" />
          <path d="M11 16H85" stroke="#ddd" />
          <path d="M16 12h1m3 0h1m3 0h1" stroke="#494961" strokeWidth="2" strokeLinecap="round" />
          <path d="M18 26h24m-24 6h19" stroke="#141422" strokeWidth="4" />
          <rect x="18" y="40" width="14" height="5" rx="2.5" fill="#534ddd" />
          <g className={styles.cursor}>
            <circle cx="64" cy="33" r="13" fill="#534ddd" />
            <path d="M69 32l14 9-7 1-3 6Z" fill="#151519" stroke="white" strokeWidth="1.5" />
          </g>
        </>
      ) : service === "marketing" ? (
        <>
          <rect width="96" height="60" fill="#ff6137" />
          {[12, 21, 17, 29, 38].map((h,i) => (
            <rect key={h} className={styles.bar} x={14+i*14} y={51-h} width="10" height={h} fill="#ffdec0" rx="1" />
          ))}
          <path d="M12 32L32 18 47 23 70 7m-12 0h12v12" fill="none" stroke="#221a19" strokeWidth="3" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <rect width="96" height="60" fill="#22232b" />
          <path d="M10 9h1m4 0h1m4 0h1" stroke="#888894" strokeWidth="3" strokeLinecap="round" />
          <g strokeWidth="3.5" fill="none" strokeLinejoin="round">
            <path d="M36 22L24 32 36 42M60 22L72 32 60 42" stroke="#fff" />
            <path className={styles.slash} d="M53 16L43 48" stroke="#c1fb79" />
          </g>
        </>
      )}
    </svg>
  );
}

export function TestimonialCards({ kind }: { kind: NonNullable<TestimonialMedia["cards"]> }) {
  const t = useTranslations("videoTestimonial");
  const [selected, select] = useState<number | null>(null);
  const [hovered, hover] = useState<number | null>(null);
  const active = hovered ?? selected;
  const title = t({ noal: "noalStores", fada: "fadaEvents", social: "socialServices", gotten: "gymServices" }[kind]);
  const cards = kind === "noal"
    ? brands.map(([name, file]) => ({ name, art: <img src={`/testimonials/noal/${file}`} alt="" draggable={false} /> }))
    : kind === "fada"
      ? races.map(race => ({ name: t(`races.${race}`), art: <img src={`/testimonials/fada/${race}.webp`} alt="" draggable={false} /> }))
      : kind === "gotten"
        ? gym.map(item => ({
            name: t(`gym.${item}`),
            art: <Image src={`/clientes/gotten-gym/mockup-${item}.webp`} alt="" width={160} height={100} draggable={false} />,
          }))
        : services.map(service => ({ name: t(`services.${service}`), art: <Miniature service={service} /> }));

  useEffect(() => {
    if (selected === null || !window.matchMedia("(max-width:767px), (hover:none)").matches) return;
    const timer = window.setTimeout(() => select(null), 2500);
    return () => window.clearTimeout(timer);
  }, [selected]);

  return (
    <section
      className={styles.block}
      data-kind={kind}
      aria-label={title}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) select(null);
      }}
    >
      <div className={styles.caption}>
        <AsteriskIcon className="size-3 shrink-0 text-[var(--lb-accent)]" />
        <span>{title}<strong>{active === null ? "…" : " " + cards[active].name}</strong></span>
      </div>
      <div className={styles.row} onPointerLeave={() => hover(null)}>
        {cards.map(({name, art}, i) => (
          <button
            key={name}
            type="button"
            className={styles.slot}
            aria-label={name}
            aria-pressed={selected === i}
            data-state={active === null ? "rest" : i === active ? "active" : i < active ? "left" : "right"}
            onPointerEnter={(e) => { if (e.pointerType === "mouse") hover(i); }}
            onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) hover(i); }}
            onBlur={() => hover(null)}
            onClick={() => select(selected === i ? null : i)}
          >
            <span className={styles.card}>{art}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
