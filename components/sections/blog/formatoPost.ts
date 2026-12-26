import type { SerializedLexicalNode as Node } from "@payloadcms/richtext-lexical/lexical";
import type { SerializedListItemNode, SerializedListNode, SerializedTextNode } from "@payloadcms/richtext-lexical";

// Máscaras de texto de Lexical. El lector no necesita cargar el editor.
const NEGRITA = 1;
const CODIGO = 1 << 4;

// Conservar las anclas del índice también en el HTML inicial.
export function idApartado(texto: string) {
  return texto.toLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function textoPlano(nodos: Node[]): string {
  return nodos.map(n => {
    if (esTexto(n)) return n.text;
    if ("children" in n && Array.isArray(n.children)) return textoPlano(n.children);
    return "";
  }).join("");
}

function esTexto(n: Node): n is SerializedTextNode {
  return n.type === "text" && "text" in n && typeof n.text === "string";
}

export function destacado(nodos: Node[]) {
  const [unico] = nodos;
  return nodos.length === 1 && esTexto(unico) && unico.format === NEGRITA ? unico.text : null;
}

// Un párrafo entero en formato código funciona como bloque en el editor de
// Payload. En frases mixtas dejamos que Lexical pinte el código en línea.
export function leerCodigo(nodos: Node[], bloque = false) {
  let codigo = "";
  for (const n of nodos) {
    if (n.type === "linebreak") codigo += "\n";
    else if (n.type === "tab") codigo += "\t";
    else if (esTexto(n) && (bloque || (n.format & CODIGO))) codigo += n.text;
    else if (bloque && n.type === "code-highlight" && "text" in n && typeof n.text === "string") codigo += n.text;
    else return null;
  }
  return codigo.trim() ? codigo : null;
}

// La importación guardó las tablas como listas con pares «cabecera en
// negrita + valor», separados por un punto medio. Si una sola fila difiere,
// conservamos la lista original, incluidos enlaces, énfasis y sublistas.
export function leerTabla(lista: SerializedListNode) {
  if (lista.listType !== "bullet" || lista.children.length < 2) return null;
  const filas: string[][] = [];
  let cabeceras: string[] = [];
  for (const item of lista.children) {
    if (item.type !== "listitem") return null;
    const celdas = (item as SerializedListItemNode).children;
    if (!Array.isArray(celdas) || !celdas.every(esTexto)) return null;
    const titulos: string[] = [];
    const valores: string[] = [];
    for (let i = 0; i < celdas.length;) {
      const campo = celdas[i++];
      if (campo.format !== NEGRITA || !campo.text.trim()) return null;
      titulos.push(campo.text);
      let valor = "";
      while (i < celdas.length && celdas[i].text !== " · ") {
        if (celdas[i].format !== 0) return null;
        valor += celdas[i++].text;
      }
      if (!valor.trim() || i === celdas.length - 1) return null;
      valores.push(valor.trim());
      i++;
    }
    if (titulos.length < 2) return null;
    if (!filas.length) cabeceras = titulos;
    if (titulos.length !== cabeceras.length || titulos.some((t, i) => t !== cabeceras[i])) return null;
    filas.push(valores);
  }
  // Para comparar muchas métricas entre dos o tres casos, poner los casos
  // en columnas evita una tabla muy ancha en la columna de lectura.
  if (cabeceras.length > 4 && filas.length <= 3) {
    const matriz = [cabeceras, ...filas];
    return {
      cabeceras: matriz.map(f => f[0]),
      filas: cabeceras.slice(1).map((_, i) => matriz.map(f => f[i + 1])),
      transpuesta: true,
    };
  }
  return { cabeceras, filas, transpuesta: false };
}
