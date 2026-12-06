const tiposNodos = new Set(['doc','paragraph','text','heading','bulletList','orderedList','listItem','blockquote','hardBreak','horizontalRule']);
const tiposMarcas = new Set(['bold','italic','underline','strike','code']);

export type Nodo = { type: string; text?: string; attrs?: { level?: number }; marks?: { type: string }[]; content?: Nodo[] };
export function documentoValido(entrada: unknown): entrada is Nodo {
  let nodos = 0;
  function revisar(nodoEntrada: unknown, profundidad: number): boolean {
    nodos++;
    if (nodos > 1000 || profundidad > 14 || !nodoEntrada || typeof nodoEntrada !== 'object' || Array.isArray(nodoEntrada)) return false;
    const item = nodoEntrada as Record<string, unknown>;
    if (typeof item.type !== 'string' || !tiposNodos.has(item.type)) return false;
    if (Object.keys(item).some(nombrePropiedad => !['type','text','attrs','marks','content'].includes(nombrePropiedad))) return false;
    if (item.attrs !== undefined) {
      if (!item.attrs || typeof item.attrs !== 'object' || Array.isArray(item.attrs)) return false;
      const atributosNodo = item.attrs as Record<string, unknown>;
      if (item.type === 'heading') {
        if (Object.keys(atributosNodo).length !== 1 || ![1,2,3].includes(atributosNodo.level as number)) return false;
      } else if (item.type === 'orderedList') {
        if (Object.keys(atributosNodo).length !== 1 || !Number.isInteger(atributosNodo.start) ||
            (atributosNodo.start as number) < 1 || (atributosNodo.start as number) > 1000) return false;
      } else return false;
    }
    if (item.type === 'heading' && !item.attrs) return false;
    if (item.text !== undefined && (item.type !== 'text' || typeof item.text !== 'string' || item.text.length > 20000)) return false;
    if (item.type === 'text' && (typeof item.text !== 'string' || !item.text.trim())) return false;
    if (item.marks !== undefined) {
      if (item.type !== 'text' || !Array.isArray(item.marks) || item.marks.length > 6 ||
          item.marks.some((marca: unknown) => !marca || typeof marca !== 'object' || Array.isArray(marca) ||
            Object.keys(marca).length !== 1 || !tiposMarcas.has((marca as { type: string }).type))) return false;
    }
    if (item.content !== undefined) {
      if (!Array.isArray(item.content) || item.type === 'text' || item.content.length > 200) return false;
      if (!item.content.every((child: unknown) => revisar(child, profundidad + 1))) return false;
    }
    return true;
  }
  if (!revisar(entrada, 0)) return false;
  const documentoRaiz = entrada as Nodo;
  return documentoRaiz.type === 'doc' && Array.isArray(documentoRaiz.content) &&
    JSON.stringify(entrada).length <= 100000;
}
export const tituloValido = (titulo: unknown, longitudMaxima = 180) => typeof titulo === 'string' && titulo.trim().length >= 3 && titulo.trim().length <= longitudMaxima;

export type DatosContrato={titulo:string;contenido:Nodo;proyectoId:string;proveedorId?:string|null;personalId?:string|null;plantillaId?:string|null};
