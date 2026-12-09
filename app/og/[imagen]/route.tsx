import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/*
 * Las imágenes que salen al compartir un enlace (WhatsApp, LinkedIn, Google):
 * 1200 × 630, con la marca. Se generan una vez al compilar (force-static) y se
 * sirven como /og/<clave>.png. Las usa lib/seo.ts.
 *
 * Solo datos que ya están en la web: 5,0 en Google, 70+ proyectos y desde
 * 2022 en Huesca.
 */

export const dynamic = "force-static";

type Ficha = { linea1: string; pre: string; em: string; post: string; sub: string; datos: string };

const FICHAS: Record<string, Ficha> = {
  estudio: {
    linea1: "Diseño y desarrollo para",
    pre: "marcas que quieren ",
    em: "crecer",
    post: ".",
    sub: "Webs, tiendas online, marca y aplicaciones a medida.",
    datos: "5,0 en Google · 70+ proyectos · Desde 2022 en Huesca",
  },
  "estudio-en": {
    linea1: "Design & development for",
    pre: "brands that want to ",
    em: "grow",
    post: ".",
    sub: "Websites, online stores, brand identity and custom web apps.",
    datos: "5.0 on Google · 70+ projects · Since 2022 in Huesca, Spain",
  },
  huesca: {
    linea1: "Diseño web",
    pre: "en ",
    em: "Huesca",
    post: ".",
    sub: "Estudio de diseño y desarrollo web de Huesca.",
    datos: "5,0 en Google · 70+ proyectos · Desde 2022 en Huesca",
  },
  zaragoza: {
    linea1: "Diseño web",
    pre: "en ",
    em: "Zaragoza",
    post: ".",
    sub: "Webs, tiendas online y aplicaciones para negocios de Zaragoza.",
    datos: "5,0 en Google · 70+ proyectos · Desde 2022 en Aragón",
  },
  teruel: {
    linea1: "Diseño web",
    pre: "en ",
    em: "Teruel",
    post: ".",
    sub: "Webs, tiendas online y aplicaciones para negocios de Teruel.",
    datos: "5,0 en Google · 70+ proyectos · Desde 2022 en Aragón",
  },
};

export function generateStaticParams() {
  return Object.keys(FICHAS).map((clave) => ({ imagen: `${clave}.png` }));
}

const ASTERISCO =
  "31.41 7.46 16.47 .02 31.25 -6.97 27.07 -16.92 6.7 -6.65 16.92 -26.93 7.46 -31.41 .02 -16.47 -6.97 -31.25 -16.92 -27.07 -6.65 -6.7 -26.93 -16.92 -31.41 -7.46 -16.47 -.02 -31.25 6.97 -27.07 16.92 -6.7 6.65 -16.92 26.93 -7.46 31.41 -.02 16.47 6.97 31.25 16.92 27.07 6.65 6.7 26.93 16.92 31.41 7.46";

/** La cursiva de la marca (Crimson Text 600, como .v2-cursiva). Si no se puede descargar, va en Helvena. */
async function crimsonCursiva(): Promise<ArrayBuffer | null> {
  try {
    // Con un navegador antiguo, Google Fonts devuelve TTF (la imagen no admite WOFF2).
    const css = await fetch("https://fonts.googleapis.com/css2?family=Crimson+Text:ital,wght@1,600&display=swap", {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1)" },
    }).then((r) => r.text());
    const url = css.match(/src:\s*url\(([^)]+)\)\s*format\('(?:truetype|opentype)'\)/)?.[1];
    if (!url) return null;
    return await fetch(url).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

export async function GET(_req: Request, { params }: { params: Promise<{ imagen: string }> }) {
  const { imagen } = await params;
  const ficha = FICHAS[imagen.replace(/\.png$/, "")];
  if (!ficha) return new Response("No encontrada", { status: 404 });

  const publico = join(process.cwd(), "public");
  const [regular, media, logo, cursiva] = await Promise.all([
    readFile(join(publico, "helvena-grotesk-font/helvena-regular.ttf")),
    readFile(join(publico, "helvena-grotesk-font/helvena-medium.ttf")),
    readFile(join(publico, "logos/logo-blanco-rojo.svg")),
    crimsonCursiva(),
  ]);

  const rojo = "#e0364c";
  const fuentes = [
    { name: "Helvena", data: regular, weight: 400 as const, style: "normal" as const },
    { name: "Helvena", data: media, weight: 500 as const, style: "normal" as const },
    ...(cursiva ? [{ name: "Crimson", data: cursiva, weight: 600 as const, style: "italic" as const }] : []),
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#121211",
          color: "#ffffff",
          fontFamily: "Helvena",
          padding: "64px 72px",
          position: "relative",
        }}
      >
        {/* El asterisco de la marca, grande y apagado, a la derecha. */}
        <svg
          width="420"
          height="420"
          viewBox="-35 -35 70 70"
          style={{ position: "absolute", right: -120, top: 105, opacity: 0.16 }}
        >
          <polygon fill={rojo} points={ASTERISCO} />
        </svg>

        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/svg+xml;base64,${logo.toString("base64")}`} width={296} height={40} alt="" />

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 500, letterSpacing: -2.5, lineHeight: 1.05 }}>{ficha.linea1}</div>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 500, letterSpacing: -2.5, lineHeight: 1.05 }}>
            <span>{ficha.pre.trimEnd()}</span>
            <span
              style={{
                color: rojo,
                fontFamily: cursiva ? "Crimson" : "Helvena",
                fontStyle: cursiva ? "italic" : "normal",
                fontWeight: cursiva ? 600 : 500,
                fontSize: cursiva ? 84 : 76,
                letterSpacing: cursiva ? -1 : -2.5,
                marginLeft: 18,
              }}
            >
              {ficha.em}
            </span>
            <span>{ficha.post}</span>
          </div>
          <div style={{ display: "flex", marginTop: 28, fontSize: 30, color: "rgba(255,255,255,0.68)" }}>{ficha.sub}</div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            borderTop: "1px solid rgba(255,255,255,0.16)",
            paddingTop: 26,
            fontSize: 24,
            color: "rgba(255,255,255,0.6)",
          }}
        >
          <span style={{ display: "flex", gap: 3 }}>
            {[0, 1, 2, 3, 4].map((n) => (
              <svg key={n} width="22" height="22" viewBox="0 0 24 24">
                <path fill="#FBBC04" d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" />
              </svg>
            ))}
          </span>
          <span>{ficha.datos}</span>
          <span style={{ marginLeft: "auto", color: "#ffffff" }}>bellostas.studio</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: fuentes },
  );
}
