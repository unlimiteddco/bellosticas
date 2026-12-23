import { getTranslations } from "next-intl/server";
import { Apartado } from "../Apartado";
import { SelectorCapturas } from "./SelectorCapturas";

type Escena =
  | { id: string; alto: number; vistas?: string[]; Componente?: never }
  | { id: string; Componente: React.ComponentType; alto?: never; vistas?: never };

// Las vistas de una misma escena comparten encuadre. En el móvil el navegador
// descarga la captura vertical en lugar de reducir la de escritorio.
export function galeriaDe(slug: string, escenas: Escena[]) {
  return async function Galeria({ locale, desde }: { locale: string; desde: number }) {
    const t = await getTranslations({ locale, namespace: `v2Casos.casos.${slug}.galeria` });

    return escenas.map(({ id, alto, vistas, Componente }, i) => {
      const titulo = t(`${id}.titulo`);
      const captura = (vista: string) => {
        const base = `/clientes/${slug}/mockup-${vista}`;
        return (
          <picture key={vista} className="block overflow-hidden rounded-[8px] border border-[var(--v2-line)]">
            <source media="(max-width: 639px)" srcSet={`${base}-movil.webp`} width={960} height={1392} />
            <img
              src={`${base}.webp`}
              alt={t(vistas ? `${id}.${vista}.alt` : `${id}.alt`)}
              width={1920}
              height={alto}
              loading="lazy"
              className="block h-auto w-full"
            />
          </picture>
        );
      };

      return (
        <Apartado key={id} n={String(desde + i + 1).padStart(2, "0")} titulo={titulo}>
          <p className="max-w-[620px] text-[16px] leading-[1.6] text-[var(--v2-muted)] md:text-[18px]">
            {t(`${id}.texto`)}
          </p>
          {Componente ? (
            <Componente />
          ) : vistas ? (
            <SelectorCapturas
              titulo={titulo}
              opciones={vistas.map((v) => ({ id: v, etiqueta: t(`${id}.${v}.etiqueta`) }))}
            >
              {vistas.map(captura)}
            </SelectorCapturas>
          ) : (
            captura(id)
          )}
        </Apartado>
      );
    });
  };
}
