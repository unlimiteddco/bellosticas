import { EditorialLabel } from "@/components/ui/EditorialLabel";
import { MixedHeadline } from "@/components/ui/MixedHeadline";
import { Reveal } from "@/components/ui/Reveal";
import type { ProposalScope as Datos } from "@/lib/proposals";
import type { ReactNode } from "react";
import { PlegableMovil } from "./PlegableMovil";

/**
 * Lo que aporta el cliente y lo que se presupuesta aparte.
 *
 * Va DESPUÉS del precio y antes de aceptar. Decir por escrito qué no entra no
 * enfría la venta: evita la conversación incómoda del mes tres, que es la que
 * de verdad cuesta dinero y clientes.
 */
export function ProposalScope({
  data,
  label,
  title1,
  titleAccent,
  title2,
  providesLabel,
  excludedLabel,
  v2 = false,
  plegar,
}: {
  data: Datos;
  label: string;
  title1: string;
  titleAccent: string;
  title2: string;
  providesLabel: string;
  excludedLabel: string;
  /** En la propuesta de la V2: la etiqueta con su estilo y sin «//». */
  v2?: boolean;
  /** En el móvil, las listas plegadas con «Ver más». */
  plegar?: { verMas: string; verMenos: string };
}) {
  const columnas = [
    { titulo: providesLabel, items: data.provides },
    { titulo: excludedLabel, items: data.excluded },
  ];

  return (
    <section id="alcance" className="scroll-mt-28">
      {v2 ? (
        // El mismo encabezado que el resto de bloques de la propuesta.
        <div className="mb-7 flex flex-col gap-4">
          <span className="v2-label">{label}</span>
          <h2 className="v2-h2">
            {title1}
            <em className="font-display italic font-semibold text-[var(--v2-accent)]">
              {titleAccent}
            </em>
            {title2}
          </h2>
        </div>
      ) : (
        <>
          <Reveal>
            <EditorialLabel>{`// ${label}`}</EditorialLabel>
          </Reveal>
          <Reveal delay={0.08}>
            <MixedHeadline
              className="text-[28px] md:text-[38px] mt-4 mb-8"
              parts={[
                { text: title1 },
                { text: titleAccent, accent: true },
                { text: title2 },
              ]}
            />
          </Reveal>
        </>
      )}

      <Reveal delay={0.12}>
        <Plegar plegar={plegar}>
          <div className="grid gap-10 md:grid-cols-2 md:gap-12">
            {columnas.map((col) => (
              <div key={col.titulo}>
                <span
                  className="block font-body uppercase text-[10px] text-[var(--color-text-muted)] pb-3.5 border-b border-[var(--color-text)]/25"
                  style={{ letterSpacing: "0.2em" }}
                >
                  {col.titulo}
                </span>
                <ul>
                  {col.items.map((it, i) => (
                    <li
                      key={i}
                      className="py-3.5 border-b border-[var(--color-border)] font-body text-[14px] leading-[1.5] text-[var(--color-text)]/85"
                    >
                      {it}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {data.note && (
            <p className="mt-6 font-body text-[13px] leading-[1.6] text-[var(--color-text-muted)] max-w-[640px]">
              {data.note}
            </p>
          )}
        </Plegar>
      </Reveal>
    </section>
  );
}

/** Con `plegar`, el contenido va dentro de un «Ver más» del móvil; sin él, tal cual. */
function Plegar({
  plegar,
  children,
}: {
  plegar?: { verMas: string; verMenos: string };
  children: ReactNode;
}) {
  if (!plegar) return <>{children}</>;
  return (
    <PlegableMovil alto={380} verMas={plegar.verMas} verMenos={plegar.verMenos}>
      {children}
    </PlegableMovil>
  );
}
