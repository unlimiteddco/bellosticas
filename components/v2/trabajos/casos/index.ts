import { CabeceraDigitalGreen, CasoDigitalGreen, HicimosDigitalGreen, PortadaDigitalGreen } from "./DigitalGreen";

type Async = Promise<React.ReactNode>;

/**
 * Los casos con piezas propias, por slug. Cada pieza es opcional:
 * - `Cabecera` sustituye al titular de la plantilla.
 * - `Portada` sustituye a la imagen o el vídeo grande de debajo de las cifras.
 * - `Hicimos` sustituye a la lista de «Qué hicimos» de «El proyecto».
 * - `Cuerpo` va después de «El proyecto» (y de «Cómo se hizo», si lo hay),
 *   con los apartados numerados a partir de `desde`.
 * Los demás casos se quedan con la plantilla y la galería de capturas.
 */
export const CASO_PROPIO: Record<
  string,
  {
    Cabecera?: (props: { locale: string; nombre: string; etiquetas: string[]; liveUrl?: string }) => Async;
    Portada?: (props: { locale: string }) => Async;
    Hicimos?: (props: { locale: string }) => Async;
    Cuerpo?: (props: { locale: string; desde: number }) => Async;
  }
> = {
  "digital-green": {
    Cabecera: CabeceraDigitalGreen,
    Portada: PortadaDigitalGreen,
    Hicimos: HicimosDigitalGreen,
    Cuerpo: CasoDigitalGreen,
  },
};
