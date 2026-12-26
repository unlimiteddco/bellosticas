import { readFile } from "node:fs/promises";
import { isDeepStrictEqual as igual } from "node:util";
import { commitTransaction, createLocalReq, initTransaction, killTransaction, type Payload } from "payload";

type Edicion = { title: string; excerpt: string; content: object; seo: object; tags: string[] };
type Cambio = { slug: string; previo: Edicion; nuevo: Edicion };

function coincide(doc: Record<string, unknown>, edicion: Edicion) {
  return Object.entries(edicion).every(([k, v]) => igual(doc[k], v));
}

// Lote puntual para los artículos revisados. No crea documentos ni modifica medios.
export async function actualizar(cms: Payload, archivo: string) {
  const lote: Cambio[] = JSON.parse(await readFile(archivo, "utf8"));
  const slugs = lote.map(c => c.slug);
  if (new Set(slugs).size !== 15 || lote.length !== 15) throw Error("Lote inesperado");
  const cliente = await cms.db.pool.connect();
  const clave = 26122027;
  try {
    if (!(await cliente.query("SELECT pg_try_advisory_lock($1) AS ok", [clave])).rows[0].ok) return;
    const req = await createLocalReq({ locale: "es", fallbackLocale: false }, cms);
    if (!await initTransaction(req)) throw Error("Falta transacción en Payload");
    try {
      const consulta = { collection: "posts", req, locale: "es", fallbackLocale: false, depth: 0 } as const;
      const filtro = { ...consulta, where: { slug: { in: slugs } }, pagination: false };
      const actuales = (await cms.find({ ...filtro, draft: false })).docs;
      const ultimas = (await cms.find({ ...filtro, draft: true })).docs;
      let total = 0;
      for (const { slug, previo, nuevo } of lote) {
        const original = actuales.find(d => d.slug === slug);
        const ultima = ultimas.find(d => d.slug === slug);
        if (!original || !ultima || original._status !== "published" || ultima._status !== "published" ||
            original.id !== ultima.id || !original.coverImage || original.coverImage !== ultima.coverImage) {
          throw Error("Revisar el estado de " + slug);
        }
        if (coincide(original, nuevo) && coincide(ultima, nuevo)) continue;
        if (!coincide(original, previo) || !coincide(ultima, previo)) throw Error("Edición posterior en " + slug);
        const doc = await cms.update({ ...consulta, id: original.id, draft: false, data: nuevo });
        if (!coincide(doc, nuevo) || doc.slug !== slug || doc._status !== "published" ||
            doc.coverImage !== original.coverImage || doc.publishedAt !== original.publishedAt ||
            doc.author !== original.author) throw Error("No se pudo verificar " + slug);
        total++;
      }
      await commitTransaction(req);
      cms.logger.info("Artículos actualizados en español: " + total);
    } catch (e) {
      await killTransaction(req);
      throw e;
    }
  } finally {
    try { await cliente.query("SELECT pg_advisory_unlock($1)", [clave]); } finally { cliente.release(); }
  }
}
