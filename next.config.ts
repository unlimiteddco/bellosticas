import path from "path";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { withPayload } from "@payloadcms/next/withPayload";

const withNextIntl = createNextIntlPlugin("./i18n.ts");

// Spline's real ESM entry, bypassing its `import`-only exports map (which
// Next's webpack server trace can't resolve → "Package path . is not
// exported"). Resolved from the project root (package.json itself isn't
// exposed via exports, so require.resolve can't be used).
const splineEntry = path.resolve(
  process.cwd(),
  "node_modules/@splinetool/react-spline/dist/react-spline.js",
);

const nextConfig: NextConfig = {
  devIndicators: { position: "top-left" },
  reactStrictMode: true,
  // Enviar descripción y canónica en el <head> inicial en todas las visitas.
  htmlLimitedBots: /.*/,
  // En el servidor (Dockerfile) no se repite la revisión de TypeScript: se
  // pasa `npm run typecheck` en local antes de cada subida. Ahorra ~17 s.
  typescript: { ignoreBuildErrors: process.env.SALTAR_TYPECHECK === "1" },
  // Self-contained server bundle for an efficient Docker image on Dokploy.
  output: "standalone",
  // Payload's server packages must not be bundled by Next's tracing.
  serverExternalPackages: ["sharp", "payload"],
  // Alias only Spline to its real ESM file so the prod webpack build resolves
  // it (see splineEntry above). Surgical — leaves all other resolution intact.
  webpack: (config) => {
    config.resolve = config.resolve || {};
    config.resolve.alias = {
      ...(config.resolve.alias || {}),
      "@splinetool/react-spline": splineEntry,
    };
    return config;
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  images: {
    remotePatterns: [new URL("https://media.bellostas.studio/media/blog-*-900x506.jpg")],
    formats: ["image/avif", "image/webp"],
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  // Direcciones de la web anterior (V1) que cambian con la V2: 301 (308)
  // para no perder posicionamiento ni enlaces. Las demás (/contacto,
  // /servicios/…, /blog, /intro, /proceso, legales, ciudades) no cambian.
  async redirects() {
    return [
      // Los casos se abrían en un modal (/work?caso=fada): ahora tienen página.
      { source: "/work", has: [{ type: "query", key: "caso", value: "(?<caso>[a-z0-9-]+)" }], destination: "/trabajos/:caso", permanent: true },
      { source: "/en/work", has: [{ type: "query", key: "caso", value: "(?<caso>[a-z0-9-]+)" }], destination: "/en/work/:caso", permanent: true },
      { source: "/work", destination: "/trabajos", permanent: true },
      { source: "/studio", destination: "/estudio", permanent: true },
      { source: "/love", destination: "/clientes", permanent: true },
      { source: "/en/love", destination: "/en/clients", permanent: true },
      { source: "/seo-local", destination: "/servicios/seo-aeo", permanent: true },
      { source: "/en/seo-local", destination: "/en/services/seo-aeo", permanent: true },
      // La V2 se vio en /v2 mientras se preparaba.
      { source: "/v2", destination: "/", permanent: true },
      { source: "/v2/:path*", destination: "/:path*", permanent: true },
      { source: "/en/v2", destination: "/en", permanent: true },
      { source: "/en/v2/:path*", destination: "/en/:path*", permanent: true },
      // Solo el entorno de desarrollo tiene una vista previa privada del blog.
      ...(process.env.NODE_ENV === "development" ? [] : [
        { source: "/preview/:path*", destination: "/", permanent: false as const },
      ]),
      { source: "/en/preview/:path*", destination: "/en", permanent: false },
    ];
  },
  // Long-lived caching for static media so repeat visits don't refetch.
  // NOTE: if Cloudflare sits in front, also set its "Browser Cache TTL" to
  // "Respect Existing Headers" (or add a Cache Rule) or it overrides these.
  async headers() {
    return [
      {
        source: "/(.*)\\.(woff|woff2)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/(.*)\\.(jpg|jpeg|png|gif|svg|webp|avif|ico|mp4)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=2592000, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

// Compose both plugins. withPayload wraps the outside so it can inject its
// build tweaks around the next-intl-augmented config.
const conPayload = withPayload(withNextIntl(nextConfig));

// Payload añade a TODAS las páginas «Critical-CH: Sec-CH-Prefers-Color-Scheme»
// (para el tema de su panel). Con esa cabecera Chrome tira la primera respuesta
// y repite la petición en la primera visita: unos 600-800 ms perdidos para cada
// persona nueva (Lighthouse lo marca como redirección). La web no la usa: esas
// cabeceras quedan solo para el panel de Payload, en /admin.
const CABECERAS_PAYLOAD = ["Accept-CH", "Critical-CH"];
const cabecerasPayload = conPayload.headers;
export default {
  ...conPayload,
  async headers() {
    const todas = (await cabecerasPayload?.()) ?? [];
    return todas.flatMap((regla) => {
      if (regla.source !== "/:path*") return [regla];
      const deLaWeb = regla.headers.filter(
        (h) => !CABECERAS_PAYLOAD.includes(h.key) && !(h.key === "Vary" && h.value === "Sec-CH-Prefers-Color-Scheme"),
      );
      const delPanel = regla.headers.filter((h) => !deLaWeb.includes(h));
      return [
        ...(deLaWeb.length ? [{ ...regla, headers: deLaWeb }] : []),
        { ...regla, source: "/admin/:path*", headers: delPanel },
      ];
    });
  },
} satisfies NextConfig;
