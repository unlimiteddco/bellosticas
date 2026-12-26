import Image from "next/image";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  CalendarCheck,
  Layers,
  ArrowRightLeft,
  MailCheck,
  ChartNoAxesCombined,
} from "lucide-react";
import { Link } from "@/navigation";
import { TOOL_LOGOS } from "@/lib/tool-logos";
import type { RutaMigracion } from "@/lib/v2/rutas-migracion";
import { fichas } from "./Rutas";
import { Agenda } from "./Ilustraciones";
import type Datos from "@/messages/migraciones/es.json";
import { LineaArriba } from "@/components/v2/servicio/Secciones";
import { MapaContenidos, RevisionMigracion } from "./InteraccionesMigracion";
import s from "./detalle.module.css";

type Ficha = (typeof Datos)[Exclude<keyof typeof Datos, "shared">];
type Props = {
  caso: React.ReactNode;
  ruta: RutaMigracion;
  ficha: Ficha;
  shared: (typeof Datos)["shared"];
  precio: string;
  reserva: { pathname: "/intro"; query: { interes: string } };
  conGuia: boolean;
};

function Marca({ nombre }: { nombre: "Astro" | "WordPress" | "Payload" | "Framer" | "Next.js" }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" width={24} height={24} aria-hidden>
      <path d={TOOL_LOGOS[nombre]} />
    </svg>
  );
}

function Titulo({ t }: { t: { label: string; heading: string; em: string; intro: string } }) {
  return (
    <div className={s.titulo} data-reveal>
      <span className="v2-label">{t.label}</span>
      <h2 className="v2-h2">
        {t.heading}
        <em className="v2-cursiva text-[var(--v2-accent)]">{t.em}</em>
      </h2>
      <p>{t.intro}</p>
    </div>
  );
}

const indice = [
  { href: "#ejemplo", Icono: ArrowRightLeft },
  { href: "#alcance", Icono: Layers },
  { href: "#revision", Icono: ClipboardCheck },
];

export function DetalleMigracion({ ruta, ficha, shared, precio, reserva, conGuia, caso }: Props) {
  const { id, origen, destino, color, guia } = fichas[ruta];
  const esCampana = id === "framer-a-astro";
  const IconoPrueba = esCampana ? ChartNoAxesCombined : CalendarCheck;
  const IconoResultado = esCampana ? CalendarCheck : MailCheck;
  const { decision, scope, redirects, check, offer } = ficha;
  const demo = "demo" in ficha ? ficha.demo : null;
  const opciones = (
      <section id="decision" className="v2-frame scroll-mt-24">
        <div className="v2-rail">
          <LineaArriba />
          <Titulo t={decision} />
          <div className={s.opciones}>
            {decision.options.map((opcion, i) => (
              <div key={opcion.title} data-reveal>
                <div className={s.marcas} aria-hidden>
                  <span>
                    {"proof" in decision ? (
                      <Marca nombre={i === 0 ? "WordPress" : i === 1 ? "Astro" : "Next.js"} />
                    ) : i === 2 ? (
                      <IconoPrueba strokeWidth={1.6} />
                    ) : (
                      <Marca nombre={i === 0 ? "Payload" : destino} />
                    )}
                  </span>
                </div>
                <h3>{opcion.title}</h3>
                <p>{opcion.reason}</p>
                <div>
                  <span className="v2-label">{"proof" in decision ? decision.proof : shared.proof}</span>
                  {opcion.try}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
  );
  return (
    <>
      <nav className="v2-frame" aria-label={shared.nav}>
        <div className={`v2-rail ${s.indice}`}>
          <LineaArriba />
          {indice.map(({ href, Icono }, i) => (
            <a key={href} href={href}>
              <Icono size={19} strokeWidth={1.6} aria-hidden />
              {i === 0 && "caseLink" in ficha ? ficha.caseLink : shared.links[i]}
              <ArrowDownRight size={17} aria-hidden />
            </a>
          ))}
        </div>
      </nav>

      {demo ? (
        <section id="ejemplo" className="v2-frame scroll-mt-24">
          <div className="v2-rail">
            <LineaArriba />
            <Titulo t={{ ...demo, label: shared.example }} />
            <div className={s.demo}>
              <div className={s.comparativa} data-color={color}>
                <div className={s.anterior}>
                  <div className={s.topBar}>
                    <Marca nombre={origen} /> {origen}
                    <span>{shared.before}</span>
                  </div>
                  <div className={s.datos}>
                    <strong>{demo.title}</strong>
                    <dl>
                      <div>
                        <dt>{demo.field}</dt>
                        <dd>{demo.value}</dd>
                      </div>
                      <div>
                        <dt>{demo.link}</dt>
                        <dd>
                          <code>{ficha.example}</code>
                        </dd>
                      </div>
                      <div>
                        <dt>{demo.feature}</dt>
                        <dd>{demo.detail}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
                <div className={s.cable} aria-hidden>
                  <span>
                    <ArrowRight size={20} />
                  </span>
                </div>
                <div className={s.resultado}>
                  <div className={s.barraWeb}>
                    <Marca nombre={destino} /> {destino} + Payload CMS
                    <span>{shared.after}</span>
                  </div>
                  {"alt" in demo && typeof demo.alt === "string" ? (
                    <Image
                      src="/images/antonio-bellostas-retrato.webp"
                      width={500}
                      height={500}
                      unoptimized
                      alt={demo.alt}
                    />
                  ) : <Agenda />}
                  <div className={s.cartel}>
                    <span>{demo.tag}</span>
                    <strong>{demo.result}</strong>
                    <span className={s.fecha}>{demo.description}</span>
                    <code>{ficha.example}</code>
                  </div>
                  <div className={s.recibo}>
                    <IconoResultado size={20} aria-hidden />
                    <span>{demo.receipt}</span>
                    <b>{demo.confirmation}</b>
                  </div>
                </div>
              </div>
              <p>{demo.note}</p>
            </div>
          </div>
        </section>
      ) : caso}

      {!demo && opciones}
      <section id="alcance" className="v2-frame scroll-mt-24">
        <div className="v2-rail">
          <LineaArriba />
          <Titulo t={{ ...scope, label: shared.scope.label }} />
          <MapaContenidos t={{ ...shared.scope, ...scope }} />
        </div>
      </section>

      {demo && opciones}
      <section className="v2-frame">
        <div className={`v2-rail ${s.enlaces}`}>
          <LineaArriba />
          <div>
            <Titulo t={redirects} />
            {conGuia && (
              <Link className="v2-link" href={{ pathname: "/blog/[slug]", params: { slug: guia } }}>
                <BookOpen size={16} aria-hidden />
                {redirects.guide}
              </Link>
            )}
          </div>
          <div className={s.destinos}>
            {redirects.rows.map(({ title, source, target, text }, i) => (
              <div key={source}>
                <h3>{title}</h3>
                <div className={s.salto}>
                  <code>{source}</code>
                  <span>{["200", "301", "404"][i]}</span>
                  <code>{target}</code>
                </div>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="revision" className="v2-oscuro scroll-mt-20" data-header-tone="dark">
        <div className="v2-frame">
          <div className="v2-rail">
            <RevisionMigracion id={id} t={{ ...shared.check, ...check }}>
              <Titulo t={{ ...shared.check, ...check }} />
            </RevisionMigracion>
          </div>
        </div>
      </section>

      <section className="v2-frame">
        <div className={`v2-rail ${s.presupuesto}`}>
          <div>
            <Titulo t={{ ...offer, label: shared.offer.label }} />
            <Link href={reserva} className="v2-btn v2-btn--primary">
              {offer.cta} <ArrowRight size={16} />
            </Link>
          </div>
          <div className={s.plazos}>
            <div>
              <div>
                <span className="v2-label">{shared.offer.from}</span>
                <strong>
                  {precio} <small>{shared.offer.vat}</small>
                </strong>
              </div>
              <div>
                <span className="v2-label">{shared.offer.timelabel}</span>
                <strong>{shared.offer.time}</strong>
              </div>
            </div>
            <p>{offer.note}</p>
            <Link href={{ pathname: "/pricing", query: { opcion: "migraciones" } }} className="v2-link">
              {shared.offer.link} <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
