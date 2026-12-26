export type Project = {
  slug: string;
  name: string;
  category: string;
  year: number;
  client: string;
  stack: string[];
  liveUrl?: string;
  color: string;
  descriptionKey: string;
  /** White SVG logo shown centered on the card by default */
  logo?: string;
  /**
   * Featured screenshot/mockup revealed on hover and used as the BIG hero
   * image at the top of the modal. Recommended: 16:10 or wider, JPG/WEBP,
   * 2000-2400px on the long side.
   */
  cover?: string;
  /**
   * Optional 2-column gallery rendered in the modal below the cover.
   * Each image is shown as a card with rounded corners and consistent height.
   * Recommended: 2-6 images, mostly 4:3 ratio, JPG/WEBP at 1400-1800px wide.
   * If you provide an odd number, the last item spans both columns.
   */
  gallery?: { src: string; alt?: string }[];
  /** Marca el trabajo como "Próximamente" (caso aún sin desarrollar). */
  comingSoon?: boolean;
  /**
   * Sale siempre, aunque el gestor de contenidos no lo tenga: se añade delante
   * de los del gestor. Para los proyectos propios que viven en el código.
   */
  siempre?: boolean;
  /**
   * El slug de una ficha del gestor que este caso sustituye: si el gestor la
   * tiene, no sale (así no se ve el caso y a la vez su «Próximamente»).
   */
  sustituye?: string;
  /**
   * El cliente y la descripción de aquí mandan sobre los del gestor. Para los
   * casos cuyos textos se corrigen en el código (FlyLead).
   */
  manda?: boolean;
};

export const projects: Project[] = [
  // Proyecto propio: un tributo no oficial, sin relación con el club. Vive en
  // el código (no en el gestor) y va el primero mientras sea novedad.
  {
    slug: "vestuario-3d",
    name: "El vestuario del Huesca en 3D",
    category: "Proyecto propio · 3D interactivo",
    year: 2026,
    client: "Bellostas Studio",
    stack: ["Blender", "Three.js", "Astro", "Tailwind", "Python"],
    liveUrl: "https://sdhuesca.bellostas.studio",
    color: "#140E0C",
    descriptionKey: "p_vestuario",
    cover: "/clientes/vestuario-mockup-portada.webp",
    siempre: true,
  },
  // Digital Green: el caso completo (marca, web y el teaser de los PS Awards).
  // Vive en el código y sustituye a la ficha «partner-google» del gestor, que
  // estaba como «Próximamente».
  {
    slug: "digital-green",
    name: "Digital Green",
    category: "Branding · Web · Vídeo",
    year: 2026,
    client: "Digital Green",
    stack: ["Illustrator", "Astro", "Three.js", "GSAP"],
    liveUrl: "https://digitalgreen.es",
    color: "#005038",
    descriptionKey: "p_digitalgreen",
    logo: "/client-logos/digital-green-blanco.svg",
    cover: "/clientes/digital-green/mockup-portada.webp",
    siempre: true,
    sustituye: "partner-google",
  },
  // FlyLead se enseña como un caso más, con su nombre de cliente (no como
  // proyecto propio). Lo de aquí manda sobre la ficha del gestor.
  {
    slug: "flylead",
    name: "FlyLead",
    category: "Branding · SaaS",
    year: 2026,
    client: "FlyLead",
    manda: true,
    stack: ["Astro"],
    liveUrl: "https://flylead.es",
    color: "#14161A",
    descriptionKey: "p_flylead",
    logo: "/clientes/flylead-logo.svg",
    // La portada es la textura de marca: es lo que sale al pasar por la
    // tarjeta. Dentro de la ficha van las dos fotos, una al lado de la otra.
    cover: "/clientes/flylead-textura.jpg",
    gallery: [
      { src: "/clientes/flylead-agencia.jpg", alt: "FlyLead Real Estate en el portátil de una agencia inmobiliaria" },
      { src: "/clientes/flylead-valla.jpg", alt: "Valla de FlyLead: «Tu negocio, conectado. Tu equipo, un paso por delante.»" },
      { src: "/clientes/flylead-crm.webp", alt: "El panel de leads del CRM de FlyLead Real Estate" },
      { src: "/clientes/flylead-web.webp", alt: "Portada de flylead.es" },
    ],
  },
  {
    slug: "teleadhesivo",
    name: "TeleAdhesivo",
    category: "E-commerce · Vinilos a medida",
    year: 2026,
    client: "Banner Imagen",
    stack: [],
    liveUrl: "https://www.teleadhesivo.com",
    color: "#1B2A2F",
    descriptionKey: "p_teleadhesivo",
    logo: "/clientes/teleadhesivo-logo.svg",
    // Un fotograma del recorrido grabado de la tienda (el mismo vídeo de la home).
    cover: "/clientes/teleadhesivo-portada.webp",
  },
  {
    slug: "borrell-pinol",
    name: "Borrell & Piñol",
    category: "Web · Correduría de seguros",
    year: 2026,
    client: "Borrell & Piñol Associats",
    stack: ["WordPress"],
    liveUrl: "https://www.borrellpinyol.com",
    color: "#14233A",
    descriptionKey: "p_borrell",
    logo: "/clientes/borrell-logo.svg",
    // Capturas de su web en producción: la portada para la tarjeta y dos
    // secciones para la ficha.
    cover: "/clientes/borrell-portada.webp",
    gallery: [
      { src: "/clientes/borrell-nosotros.webp", alt: "Borrell & Piñol — sección «Sobre nosotros»" },
      { src: "/clientes/borrell-productos.webp", alt: "Borrell & Piñol — seguros por producto" },
    ],
  },
  {
    slug: "obra-partner",
    name: "Obra Partner",
    category: "E-commerce · Azulejos y construcción",
    year: 2026,
    client: "Obra Partner Azulejos",
    stack: ["WordPress", "WooCommerce"],
    liveUrl: "https://obrapartner.es",
    color: "#3A2A1C",
    descriptionKey: "p_obrapartner",
    logo: "/clientes/obrapartner-logo.svg",
    // Capturas de su tienda: la portada, una categoría y una ficha de producto.
    cover: "/clientes/obrapartner-portada.webp",
    gallery: [
      { src: "/clientes/obrapartner-categoria.webp", alt: "Obra Partner — categoría de azulejos imitación madera" },
      { src: "/clientes/obrapartner-producto.webp", alt: "Obra Partner — ficha de producto" },
    ],
  },
  // Sin web publicada todavía: se anuncian, y la ficha llegará con el lanzamiento.
  {
    slug: "tajoh-guapo",
    name: "Tajoh Guapo",
    category: "Web · Estudio creativo",
    year: 2026,
    client: "Tajoh Guapo Studio",
    stack: [],
    color: "#2B2B2B",
    descriptionKey: "p_tajoh",
    comingSoon: true,
  },
  {
    slug: "fabb-brand",
    name: "FABB Brand",
    category: "Web",
    year: 2026,
    client: "FABB Brand",
    stack: [],
    color: "#33202A",
    descriptionKey: "p_fabb",
    comingSoon: true,
  },
  // PENDIENTE — Lacía (agencia de packaging, Madrid): hecho pero aún no se
  // puede publicar. No añadir aquí ni en el gestor hasta que Antonio lo diga.
  {
    slug: "seolatte",
    name: "SeoLatte",
    category: "SaaS · Programmatic SEO",
    year: 2026,
    client: "SeoLatte",
    stack: ["Next.js", "Sanity", "OpenAI", "Vercel"],
    liveUrl: "https://seolatte.com",
    color: "#2C2417",
    descriptionKey: "p_seolatte",
  },
  {
    slug: "primex-academy",
    comingSoon: true,
    name: "PrimeX Academy",
    category: "LMS · Education",
    year: 2025,
    client: "PrimeX",
    stack: ["Next.js", "Payload", "Stripe"],
    color: "#1A2B3F",
    descriptionKey: "p_primex",
  },
  {
    slug: "voluntariado-aragon",
    name: "Voluntariado de Aragón",
    category: "Migración · Tercer sector",
    year: 2025,
    client: "Gobierno de Aragón",
    stack: ["Next.js", "Payload CMS", "Cloudflare"],
    liveUrl: "https://voluntariadodearagon.org",
    color: "#3A1F1F",
    descriptionKey: "p_pva",
  },
  {
    slug: "fada",
    name: "FADA",
    category: "Federation · Sport",
    year: 2024,
    client: "Federación Aragonesa de Automovilismo",
    stack: ["Next.js", "Sanity"],
    color: "#1F2E22",
    descriptionKey: "p_fada",
  },
  {
    slug: "noal-design",
    name: "Noal Design",
    category: "Web · Reformas e interiorismo",
    year: 2024,
    client: "Noal Design",
    stack: ["WordPress", "Elementor"],
    liveUrl: "https://noal-design.com/",
    color: "#1D1D1B",
    descriptionKey: "p_noal",
    logo: "/client-logos/noal-design-hero-1.svg",
    cover: "https://media.bellostas.studio/media/noal-1.jpg",
    gallery: [
      { src: "https://media.bellostas.studio/media/noal-1.jpg" },
      { src: "https://media.bellostas.studio/media/noal-2.jpg" },
    ],
  },
  {
    slug: "gotten-gym",
    name: "Gotten Gym",
    category: "Web · Panel de administración · Fitness",
    year: 2024,
    client: "Gotten Gym",
    stack: ["Next.js", "Tailwind CSS", "libSQL"],
    liveUrl: "https://gottengym.com",
    color: "#0F0F0F",
    descriptionKey: "p_gotten",
    logo: "/clientes/logo-web-svg-white.svg",
    cover: "/clientes/caso-gotten.jpeg",
  },
  {
    slug: "embroidery-download",
    name: "EmbroideryDownload",
    category: "E-commerce · Bordado digital",
    year: 2026,
    client: "Embroidery Download",
    stack: ["Next.js", "Medusa", "Stripe"],
    color: "#2A1F33",
    descriptionKey: "p_embroidery",
  },
];
