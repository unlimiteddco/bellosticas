// Cambiar la revisión al sustituir los MP4 para renovar las copias del CDN y del navegador.
const reel = (nombre: string) => `/videos/${nombre}.mp4?v=edad457`;
export const VIDEO_PORTADA_DG = reel("digital-green-hero");
export const VIDEO_WEB_CORPORATIVA = reel("web-corporativa");

/**
 * El vídeo de cada caso (recorridos grabados de cada web o tienda), por slug.
 * Lo usan la página de Trabajos y las de servicio de la V2; los casos sin vídeo
 * enseñan su portada.
 */
export const VIDEO_CASO: Record<string, string> = {
  flylead: reel("marca"),
  "digital-green": reel("digital-green"),
  teleadhesivo: reel("ecommerce"),
  "embroidery-download": reel("embroidery"),
  "obra-partner": reel("obrapartner"),
  "vestuario-3d": reel("vestuario"),
};

/**
 * La imagen de espera de un vídeo de /videos: su primer fotograma, con el mismo
 * nombre en .webp. En el móvil el vídeo tarda en llegar o no arranca solo (iOS
 * con ahorro de batería no reproduce nada por su cuenta): sin ella se quedaba
 * un hueco vacío.
 */
export function posterDe(video?: string) {
  return video?.startsWith("/videos/") ? video.replace(/\.mp4(?=\?|$)/, ".webp") : undefined;
}

/**
 * La portada que sustituye a la normal (y al vídeo) en el móvil, donde un
 * mockup ancho de ordenador se ve diminuto. El vestuario enseña sus tres
 * pantallas de móvil: la barra, la ficha y el personalizador.
 */
export const PORTADA_MOVIL: Record<string, string> = {
  "vestuario-3d": "/clientes/vestuario-mockup-moviles.webp",
};

/**
 * Imágenes de casos hechas para la web (mockups) o que no están en el gestor:
 * la portada para su tarjeta y su página, y las capturas de la galería (con
 * etiqueta antes/después si la llevan). Si `manda`, la portada sustituye a la
 * del gestor; si no, solo se usa cuando el gestor no tiene ninguna.
 */
export const IMAGENES_CASO: Record<
  string,
  {
    portada?: string;
    manda?: boolean;
    galeria?: { src: string; alt: string; etiqueta?: string }[];
    /** La tira de «Cómo se hizo», si el caso la tiene. */
    proceso?: { src: string; alt: string };
  }
> = {
  "gotten-gym": {
    portada: "/clientes/gotten-gym/mockup-portada.webp",
    manda: true,
  },
  "voluntariado-aragon": {
    portada: "/clientes/voluntariado-aragon/mockup-portada.webp",
    manda: true,
  },
  "noal-design": {
    portada: "/clientes/noal-design/mockup-portada.webp",
    manda: true,
  },
  "vestuario-3d": {
    portada: "/clientes/vestuario-mockup-portada.webp",
    manda: true,
    galeria: [
      { src: "/clientes/vestuario-mockup-portada.webp", alt: "El vestuario del Huesca en 3D: la ficha de un jugador en el ordenador y el personalizador en el móvil" },
      { src: "/clientes/vestuario-barra.webp", alt: "La barra del vestuario con una percha por jugador; al pasar el ratón, la camiseta sale hacia delante" },
      { src: "/clientes/vestuario-portero.webp", alt: "La camiseta del portero abierta, con la ficha del jugador y sus estadísticas" },
      { src: "/clientes/vestuario-mockup-personaliza.webp", alt: "El personalizador: tu nombre y tu dorsal en la camiseta, con la talla, listos para la tienda oficial" },
      { src: "/clientes/vestuario-mockup-moviles.webp", alt: "El vestuario en el móvil: la barra, la ficha y el personalizador" },
      { src: "/clientes/vestuario-convocatoria.webp", alt: "La convocatoria: se eligen los jugadores y el partido y se descarga un vídeo vertical para redes" },
    ],
    proceso: {
      src: "/clientes/vestuario-proceso.webp",
      alt: "Del producto a la percha: la foto de la tienda, la textura sacada de ella, la tela simulada en Blender, su malla y la camiseta final en el navegador",
    },
  },
  fada: {
    portada: "/clientes/fada-mockup-portada.webp?v=2027",
    manda: true,
    galeria: [
      { src: "/clientes/fada-mockup-antes.webp", alt: "La antigua portada de FADA con los carteles de las próximas pruebas", etiqueta: "antes" },
      { src: "/clientes/fada-mockup-despues.webp", alt: "La nueva portada de FADA con las fechas, sedes y disciplinas de las próximas pruebas", etiqueta: "despues" },
      { src: "/clientes/fada-mockup-calendario.webp?v=2027", alt: "Calendario de FADA filtrado por marzo de 2027 con pruebas de rally, tierra y autocross" },
      { src: "/clientes/fada-mockup-rallyes.webp?v=2027", alt: "Las seis pruebas de rallyes de 2027 y la ficha del Rally de Barbastro en el móvil" },
      { src: "/clientes/fada-mockup-moviles.webp?v=2027", alt: "El calendario de FADA, la portada y la ficha del Slalom Motorland Aragón en el móvil" },
    ],
  },
  "borrell-pinol": {
    portada: "/clientes/borrell-mockup-portada.webp",
    manda: true,
    // Sin la portada: ya sale en grande arriba del caso.
    galeria: [
      { src: "/clientes/borrell-mockup-productos.webp", alt: "Borrell & Piñol: la página del seguro de coche" },
      { src: "/clientes/borrell-mockup-nosotros.webp", alt: "Borrell & Piñol: «Sobre nosotros»" },
      { src: "/clientes/borrell-mockup-moviles.webp", alt: "Borrell & Piñol en el móvil" },
    ],
  },
};

/** Los proyectos con la portada de IMAGENES_CASO puesta (si les falta o si manda). */
export function conPortada<T extends { slug: string; cover?: string }>(proyectos: T[]): T[] {
  return proyectos.map((p) => {
    const extra = IMAGENES_CASO[p.slug];
    if (!extra?.portada || (p.cover && !extra.manda)) return p;
    return { ...p, cover: extra.portada };
  });
}

/**
 * Cómo recortar una imagen de caso en su marco: los mockups van centrados (la
 * composición está pensada para aguantar el recorte a 4:3); las capturas
 * sueltas, desde arriba a la izquierda, donde está la cabecera de la web.
 */
export function encuadre(src?: string) {
  return /[-/]mockup-/.test(src ?? "") ? "object-center" : "object-left-top";
}
