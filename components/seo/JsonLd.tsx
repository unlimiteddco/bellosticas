/**
 * Datos estructurados (JSON-LD) en una etiqueta <script>. Escapa «<» para que
 * ningún texto pueda cerrar la etiqueta antes de tiempo. Se salta los nulos.
 */
export function JsonLd({ datos }: { datos: (Record<string, unknown> | null | undefined)[] | Record<string, unknown> }) {
  const lista = (Array.isArray(datos) ? datos : [datos]).filter((d): d is Record<string, unknown> => Boolean(d));
  return (
    <>
      {lista.map((d, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, "\\u003c") }}
        />
      ))}
    </>
  );
}
