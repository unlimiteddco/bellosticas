"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, CodeXml, Copy, FileText } from "lucide-react";
import { useTranslations } from "next-intl";
import type { DefaultNodeTypes, SerializedBlockNode, SerializedQuoteNode } from "@payloadcms/richtext-lexical";
import type { JSXConvertersFunction } from "@payloadcms/richtext-lexical/react";
import { AsteriskIcon } from "@/components/ui/AsteriskIcon";
import { sonarClic } from "@/lib/v2/ui-sound";
import { destacado, idApartado, leerCodigo, leerTabla, textoPlano } from "./formatoPost";

function Copiable({ codigo, children, lenguaje }: {
  codigo?: string;
  children?: ReactNode;
  lenguaje?: string;
}) {
  const t = useTranslations("v2Blog");
  const contenido = useRef<HTMLDivElement>(null);
  const [estado, cambiarEstado] = useState<"reposo" | "copiado" | "manual">("reposo");
  const reloj = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reloj.current), []);

  function mostrarResultado(resultado: "manual" | "copiado") {
    cambiarEstado(resultado);
    window.clearTimeout(reloj.current);
    reloj.current = window.setTimeout(() => cambiarEstado("reposo"), resultado === "manual" ? 4500 : 1900);
  }

  async function copiar() {
    const cuerpo = contenido.current;
    if (!cuerpo) return;
    const texto = codigo ?? Array.from(cuerpo.querySelectorAll("p"), p => p.innerText).join("\n\n");
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // Si el navegador bloquea el portapapeles, dejar solo el texto seleccionado.
      const rango = document.createRange();
      rango.selectNodeContents(cuerpo);
      const seleccion = window.getSelection();
      seleccion?.removeAllRanges();
      seleccion?.addRange(rango);
      mostrarResultado("manual");
      return;
    }
    mostrarResultado("copiado");
    sonarClic("select");
  }

  const Icono = codigo ? CodeXml : FileText;
  return (
    <div className={codigo ? "post-copia post-codigo v2-oscuro" : "post-copia post-plantilla"}>
      <div className="post-barra">
        <span className="v2-label flex items-center gap-2">
          <Icono size={17} aria-hidden /> {codigo ? lenguaje || t("codigo") : t("plantilla")}
        </span>
        <button type="button" onClick={copiar} data-estado={estado} aria-live="polite" aria-atomic="true">
          <span className="post-accion" key={estado}>
            {estado === "copiado" ? <Check size={15} strokeWidth={2.25} aria-hidden /> : <Copy size={14} aria-hidden />}
            {estado === "copiado" ? t("copiado") : t("copiarBloque")}
          </span>
        </button>
      </div>
      {estado === "manual" && <div role="status" className="px-5 pt-4 text-sm">{t("copiaManual")}</div>}
      <div ref={contenido}>
        {codigo ? <pre><code>{codigo}</code></pre> : <blockquote>{children}</blockquote>}
      </div>
    </div>
  );
}

function Comparativa({ cabeceras, filas, transpuesta }: NonNullable<ReturnType<typeof leerTabla>>) {
  return (
    <div className="post-tabla" data-transpuesta={transpuesta}>
      <table>
        <thead>
          <tr>{cabeceras.map((titulo, i) => <th key={i} scope="col">{titulo}</th>)}</tr>
        </thead>
        <tbody>
          {filas.map((fila, i) => (
            <tr key={i}>
              {fila.map((valor, j) => {
                const Celda = j === 0 ? "th" : "td";
                return (
                  <Celda key={j} scope={j === 0 ? "row" : undefined}>
                    {!(transpuesta && j === 0) && <span className="post-campo" aria-hidden>{cabeceras[j]}</span>}
                    <span>{valor}</span>
                  </Celda>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type BloqueCodigo = SerializedBlockNode<{ blockType: "code"; code: string; language?: string }>;

export const bloquesPost: JSXConvertersFunction<DefaultNodeTypes | BloqueCodigo> = ({ defaultConverters }) => {
  const anclas = new Set<string>();
  return {
    ...defaultConverters,
    heading: ({ node, nodesToJSX, childIndex }) => {
      const Etiqueta = node.tag;
      const hijos = nodesToJSX({ nodes: node.children });
      if (Etiqueta !== "h2") return <Etiqueta>{hijos}</Etiqueta>;
      const base = idApartado(textoPlano(node.children)) || `apartado-${childIndex + 1}`;
      let id = base;
      for (let i = 2; anclas.has(id); i++) id = `${base}-${i}`;
      anclas.add(id);
      return <h2 id={id}>{hijos}</h2>;
    },
    list: (args) => {
      const tabla = leerTabla(args.node);
      if (tabla) return <Comparativa {...tabla} />;
      const lista = defaultConverters.list;
      return typeof lista === "function" ? lista(args) : lista;
    },
    paragraph: (args) => {
      const { node, parent } = args;
      if (parent.type === "root") {
        const codigo = leerCodigo(node.children);
        if (codigo) return <Copiable codigo={codigo} />;
        const frase = destacado(node.children);
        if (frase) {
          const cita = frase.match(/^(?:«(.+)»|“(.+)”)$/u);
          if (cita) return <blockquote>{cita[1] ?? cita[2]}</blockquote>;
          return <p className="post-destacado"><AsteriskIcon /><strong>{frase}</strong></p>;
        }
      }
      const parrafo = defaultConverters.paragraph;
      return typeof parrafo === "function" ? parrafo(args) : parrafo;
    },
    quote: ({ node, nodesToJSX, parent, childIndex }) => {
      // Payload separa cada párrafo citado. Componer la cita completa una sola vez.
      const hermanos = "children" in parent && Array.isArray(parent.children) ? parent.children : [];
      if (hermanos[childIndex - 1]?.type === "quote") return null;
      const grupo: SerializedQuoteNode[] = [node];
      for (let i = childIndex + 1; hermanos[i]?.type === "quote"; i++) grupo.push(hermanos[i]);
      if (grupo.length === 1) return <blockquote>{nodesToJSX({ nodes: node.children })}</blockquote>;
      const parrafos = grupo.map((p, i) => <p key={i}>{nodesToJSX({ nodes: p.children })}</p>);
      // Las plantillas importadas tienen campos con sus etiquetas en negrita.
      // Una cita de varios párrafos sigue siendo una cita.
      const campos = grupo.slice(1).every(p => destacado(p.children.slice(0, 1)));
      return campos ? <Copiable>{parrafos}</Copiable> : <blockquote>{parrafos}</blockquote>;
    },
    code: ({ node, nodesToJSX }) => {
      const codigo = leerCodigo(node.children ?? [], true);
      return codigo
        ? <Copiable codigo={codigo} lenguaje={node.language} />
        : <pre><code>{nodesToJSX({ nodes: node.children ?? [] })}</code></pre>;
    },
    blocks: {
      code: ({ node }) => node.fields.code?.trim()
        ? <Copiable codigo={node.fields.code} lenguaje={node.fields.language} />
        : null,
    },
  };
};
