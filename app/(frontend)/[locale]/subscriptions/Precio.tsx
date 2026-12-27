"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/navigation";
import { sonarClic } from "@/lib/v2/ui-sound";
import { Marca } from "./Marca";
import s from "./partner.module.css";

/** Lo que se usa del plan BePartners, con los mismos textos y cifras que Precios (v2Precios.suscripciones). */
export type Plan = {
  nombre: string;
  precio: string;
  sufijo: string;
  compromiso: { etiqueta: string; precio: string; sufijo: string; nota: string };
  incluye: string[];
};

/** La ficha del precio: mes a mes o con compromiso, y lo que entra. */
export function Precio({ plan }: { plan: Plan }) {
  const t = useTranslations("v2Suscripciones.precio");
  const tp = useTranslations("v2PreciosB");
  const [seis, setSeis] = useState(false);
  const comp = plan.compromiso;
  const { precio, sufijo } = seis ? comp : plan;

  return (
    <div className={s.precio} data-reveal>
      <div className={s.precioLado}>
        <h3 className={s.precioNombre}>
          <Marca />
        </h3>
        <div role="group" aria-label={t("label")} className="v2-seg" data-segunda={seis}>
          {[tp("mesAMes"), comp.etiqueta].map((texto, i) => (
            <button
              key={texto}
              type="button"
              aria-pressed={seis === (i === 1)}
              className={s.opcion}
              onClick={() => {
                sonarClic("select", i);
                setSeis(i === 1);
              }}
            >
              {texto}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <p className={s.cifra}>
            <span key={precio}>{precio}</span>
            <small>
              {sufijo} · {tp("sinIva")}
            </small>
          </p>
          <p className={s.precioNota}>{seis ? comp.nota : tp("sinPermanencia")}</p>
        </div>
        <Link
          href={{ pathname: "/intro", query: { interes: [plan.nombre, seis && comp.etiqueta].filter(Boolean).join(" · ") } }}
          className="v2-btn v2-btn--primary h-12 w-full"
          onClick={() => sonarClic("select")}
        >
          {tp("cta")}
        </Link>
        <Link href={{ pathname: "/pricing", query: { opcion: "partner" } }} className="v2-link self-center">
          {t("todos")}
        </Link>
      </div>
      <div className={s.incluye}>
        <h3 className="v2-label">{tp("queIncluye")}</h3>
        <ul>
          {plan.incluye.map((x) => (
            <li key={x}>
              <span className={s.visto}>
                <Check size={13} strokeWidth={3} />
              </span>
              {x}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
