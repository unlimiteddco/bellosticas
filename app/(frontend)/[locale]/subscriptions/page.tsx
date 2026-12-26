import { setRequestLocale } from "next-intl/server";
import {
  ArrowUpRight,
  Check,
  CircleDashed,
  CircleCheck,
  CircleDot,
  MousePointer2,
  Plus,
  Play,
  Layers,
  Users,
  Infinity as Unlimited,
} from "lucide-react";
import { Link } from "@/navigation";
import { getProjects } from "@/lib/cms/projects";
import { PaginaServicio } from "@/components/v2/servicio/PaginaServicio";
import s from "./partner.module.css";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  return {
    title:
      (await params).locale === "es"
        ? "Suscripción Partner creativo"
        : "Creative Partner subscription",
  };
}
export default async function Partner({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const en = locale === "en";
  const steps = en
    ? [
        [
          "One monthly fee",
          "Agree on the scope and invite your team to a private board.",
        ],
        [
          "Set your priorities",
          "Anyone on your team can add requests. Move the most important one to the top.",
        ],
        [
          "Get your delivery",
          "We work on one request at a time. Open the delivery and ask for changes if needed.",
        ],
      ]
    : [
        [
          "Una cuota fija al mes",
          "Acordamos qué entra en el plan y damos acceso a tu equipo a un tablero privado.",
        ],
        [
          "Tu equipo decide el orden",
          "Cada persona puede añadir peticiones. Subid al primer puesto la más importante.",
        ],
        [
          "Recibe cada entrega",
          "Trabajamos en una petición cada vez. Abre la entrega y pide ajustes si los necesitas.",
        ],
      ];
  const tasks = en
    ? ["Customer story", "New homepage", "Sales deck"]
    : ["Caso de éxito", "Nueva portada", "Dossier comercial"];
  const queue = en ? "Queue" : "En cola",
    active = en ? "In progress" : "En curso";
  return (
    <PaginaServicio locale={locale} proyectos={await getProjects(locale)}>
      <section className={s.wrap}>
        <h1>
          {en
            ? "One team for all your requests"
            : "Un equipo para todas tus peticiones"}
        </h1>
        <p>
          {en
            ? "Unlimited requests for design, web and video. One at a time, in your order."
            : "Diseño, web y vídeo con peticiones ilimitadas. Una a una, en el orden que elijas."}
        </p>
        <div className={s.grid}>
          {steps.map(([title, copy], i) => (
            <article key={title}>
              <b className={s.num}>{i + 1}</b>
              <h2>{title}</h2>
              <p>{copy}</p>
              <div className={s.scene} aria-hidden>
                {i === 0 ? (
                  <div className={s.plan}>
                    <strong>
                      <Layers />
                      Partner
                      <CircleCheck />
                    </strong>
                    {[
                      [Users, en ? "Shared board" : "Tablero compartido"],
                      [
                        Unlimited,
                        en ? "Unlimited requests" : "Peticiones ilimitadas",
                      ],
                      [
                        CircleDot,
                        en ? "One active request" : "Una tarea en curso",
                      ],
                    ].map(([Icon, label]) => (
                      <span key={String(label)}>
                        <Icon />
                        {String(label)}
                      </span>
                    ))}
                    <b>
                      {en ? "Monthly" : "Mensual"} <Check />
                    </b>
                  </div>
                ) : (
                  <>
                    <div className={s.col}>
                      <strong>
                        {i === 1 ? (
                          <CircleDashed />
                        ) : (
                          <CircleDot color="#e89809" />
                        )}
                        {i === 1 ? queue : active}
                      </strong>
                      {tasks.slice(i - 1, i === 1 ? 3 : 2).map((task, j) => (
                        <div key={task}>
                          {i === 1 ? (
                            <small>
                              {[en ? "Video" : "Vídeo", "Web", "PDF"][j]}
                            </small>
                          ) : null}
                          {task}
                          {i === 2 && <hr />}
                        </div>
                      ))}
                      {i === 1 && (
                        <span>
                          <Plus />
                          {en ? "Add request" : "Añadir petición"}
                        </span>
                      )}
                    </div>
                    <div className={s.col}>
                      <strong>
                        {i === 1 ? (
                          <CircleDot color="#e89809" />
                        ) : (
                          <CircleCheck color="#188951" />
                        )}
                        {i === 1 ? active : en ? "Delivered" : "Entregado"}
                      </strong>
                      {i === 2 && (
                        <div>
                          {tasks[0]}
                          <div className={s.movie}>
                            <Play fill="white" />
                          </div>
                        </div>
                      )}
                    </div>
                  </>
                )}
                {i < 2 && (
                  <b className={s.cursor}>
                    <MousePointer2 fill="#1683ee" color="white" />
                    {en ? "You" : "Tú"}
                  </b>
                )}
              </div>
            </article>
          ))}
        </div>
        <div className={s.links}>
          <Link href={{ pathname: "/pricing", query: { opcion: "partner" } }}>
            {en ? "See Partner pricing" : "Ver tarifas de Partner"}{" "}
            <ArrowUpRight size={17} />
          </Link>
          <a href="https://portal.bellostas.studio/portal/partner">
            {en ? "Go to my board" : "Ir a mi tablero"}{" "}
            <ArrowUpRight size={17} />
          </a>
        </div>
      </section>
    </PaginaServicio>
  );
}
