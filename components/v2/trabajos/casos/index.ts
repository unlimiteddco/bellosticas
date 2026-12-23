import { CabeceraDigitalGreen, CasoDigitalGreen, HicimosDigitalGreen, PortadaDigitalGreen } from "./DigitalGreen";
import { galeriaDe } from "./GaleriaCaso";
import { ComparadorVoluntariado } from "./ComparadorVoluntariado";

type Async = Promise<React.ReactNode>;

/**
 * Los casos con piezas propias, por slug. Cada pieza es opcional:
 * - `Cabecera` sustituye al titular de la plantilla.
 * - `Portada` sustituye a la imagen o el vídeo grande de debajo de las cifras.
 * - `Hicimos` sustituye a la lista de «Qué hicimos» de «El proyecto».
 * - `Cuerpo` va después de «El proyecto» (y de «Cómo se hizo», si lo hay),
 *   con los apartados numerados a partir de `desde`.
 * - `Galeria` sustituye la lista de capturas por apartados con vistas alternativas.
 * Los demás casos se quedan con la plantilla y la galería de capturas.
 */
export const CASO_PROPIO: Record<
  string,
  {
    Cabecera?: (props: { locale: string; nombre: string; etiquetas: string[]; liveUrl?: string; portada?: React.ReactNode }) => Async;
    Portada?: (props: { locale: string }) => Async;
    Hicimos?: (props: { locale: string }) => Async;
    Cuerpo?: (props: { locale: string; desde: number }) => Async;
    Galeria?: (props: { locale: string; desde: number }) => Async;
  }
> = {
  "gotten-gym": {
    Galeria: galeriaDe("gotten-gym", [
      { id: "servicios", alto: 1244, vistas: ["entrenar", "nutricion", "fisio"] },
      { id: "clases", alto: 1198 },
      { id: "panel", alto: 1358 },
    ]),
  },
  "voluntariado-aragon": {
    Galeria: galeriaDe("voluntariado-aragon", [
      { id: "cambio", Componente: ComparadorVoluntariado },
      { id: "participar", alto: 1392, vistas: ["colaborar", "entidades"] },
      { id: "actualidad", alto: 1198 },
    ]),
  },
  "noal-design": {
    Galeria: galeriaDe("noal-design", [
      { id: "reformas", alto: 1198, vistas: ["cocina", "bano"] },
      { id: "presupuesto", alto: 1198 },
      { id: "tiendas", alto: 1338 },
    ]),
  },
  "obra-partner": {
    Galeria: galeriaDe("obra-partner", [
      { id: "catalogo", alto: 1468 },
      { id: "series", alto: 1524, vistas: ["havana", "abedul", "amalfi"] },
      { id: "tienda", alto: 1210 },
    ]),
  },
  teleadhesivo: {
    Galeria: galeriaDe("teleadhesivo", [
      { id: "bosques", alto: 1198 },
      { id: "medidas", alto: 1517, vistas: ["pared", "escala"] },
      { id: "letras", alto: 1626 },
    ]),
  },
  "embroidery-download": {
    Galeria: galeriaDe("embroidery-download", [
      { id: "inicio", alto: 1198 },
      { id: "tejidos", alto: 1319, vistas: ["vaquero", "rosa", "mostaza"] },
      { id: "nombre", alto: 1663 },
    ]),
  },
  "digital-green": {
    Cabecera: CabeceraDigitalGreen,
    Portada: PortadaDigitalGreen,
    Hicimos: HicimosDigitalGreen,
    Cuerpo: CasoDigitalGreen,
  },
};
