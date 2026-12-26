import { readFile } from "node:fs/promises";
import path from "node:path";
import { commitTransaction, createLocalReq, initTransaction, killTransaction, type Payload } from "payload";

type Entrada = {
  post: { slug: string; title: string; author: string; publishedAt: string; content: object };
  filename: string;
  alt: string;
};

// Publicación puntual desde el contenedor de la web. No crea usuarios ni actualiza documentos.
export async function importar(cms: Payload, directorio: string) {
  const articulos: Entrada[] = JSON.parse(await readFile(path.join(directorio, "articulos.json"), "utf8"));
  const slugs = articulos.map(({ post }) => post.slug);
  if (new Set(slugs).size !== 15 || articulos.length !== 15) throw Error("Lote inesperado");
  const cliente = await cms.db.pool.connect();
  const clave = 26122026;
  try {
    if (!(await cliente.query("SELECT pg_try_advisory_lock($1) AS ok", [clave])).rows[0].ok) return;
    const leidos = await cms.find({collection: "posts", locale: "es", depth: 0, pagination: false, draft: true});
    const existentes = new Set(leidos.docs.map(d => d.slug));
    const nuevos = articulos.filter(({post}) => !existentes.has(post.slug));
    if (!nuevos.length) return;
    // Identifica el sitio por sus dos artículos históricos. Ante diferencias se detiene.
    if (!existentes.has("cuanto-cuesta-migrar-web-wordpress") ||
        !existentes.has("wordpress-headless-cuando-migrar-sanity-nextjs")) throw Error("Destino inesperado");
    const altas = [];
    for (const {post,filename,alt} of nuevos) {
      if (!/^[a-z0-9-]+$/.test(post.slug) || filename !== "blog-" + post.slug + ".jpg" || !alt) {
        throw Error("Portada inesperada");
      }
      const previa = (await cms.find({collection:"media",depth:0,limit:1,where:{filename:{equals:filename}}})).docs[0];
      if (previa && previa.alt !== alt) throw Error("Colisión en la biblioteca de medios");
      const media = previa ?? await cms.create({
        collection: "media", data: {alt}, depth: 0, overwriteExistingFiles: false,
        file: await readFile(path.join(directorio,filename)).then(data => ({
          data, size: data.length, name: filename, mimetype: "image/jpeg",
        })),
      });
      if (!media.id || !media.url || !media.sizes?.card?.filename) throw Error("Falta portada o miniatura");
      altas.push({...post, coverImage: media.id, _status: "published" as const});
    }
    const req = await createLocalReq({locale:"es",fallbackLocale:false},cms);
    if (!await initTransaction(req)) throw Error("No se pudo iniciar la transacción");
    try {
      for (const data of altas) {
        const d = await cms.create({collection:"posts",locale:"es",depth:0,draft:false,data,req});
        if (d.slug !== data.slug || d._status !== "published" || d.coverImage !== data.coverImage) throw Error("Alta incompleta");
      }
      await commitTransaction(req);
      cms.logger.info("Artículos publicados: "+altas.length);
    } catch (e) {
      await killTransaction(req);
      throw e;
    }
  } finally {
    try { await cliente.query("SELECT pg_advisory_unlock($1)",[clave]); } finally { cliente.release(); }
  }
}
