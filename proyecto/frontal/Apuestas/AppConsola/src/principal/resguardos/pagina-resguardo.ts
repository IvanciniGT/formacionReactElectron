// El resguardo como página: lo que se le da a Chromium para que lo imprima. El texto ya
// viene compuesto con letra de ancho fijo; aquí solo se le pone el papel.
import type { Resguardo } from "@apuestas-deportivas/resguardos-servicios-api";

// Un rollo de 80 mm. El alto lo pone lo que haya que imprimir.
export const ANCHO_PAPEL_MM = 80;

const ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

// El texto de un resguardo viene de fuera (nombres de partidos, del servidor): en la
// página es texto y nada más, aunque traiga algo con forma de etiqueta.
const escapar = (texto: string) =>
  texto.replaceAll(/[&<>"']/g, (caracter) => ESCAPES[caracter] ?? caracter);

export function paginaDeResguardo(resguardo: Resguardo): string {
  return [
    "<!doctype html>",
    '<html lang="es">',
    "<head>",
    '<meta charset="UTF-8">',
    `<title>Resguardo ${escapar(resguardo.localizador)}</title>`,
    "<style>",
    `@page { size: ${ANCHO_PAPEL_MM}mm auto; margin: 4mm; }`,
    "body { margin: 0; }",
    "pre { margin: 0; font: 9pt/1.3 'Courier New', Courier, monospace; }",
    "</style>",
    "</head>",
    "<body>",
    `<pre>${resguardo.lineas.map(escapar).join("\n")}</pre>`,
    "</body>",
    "</html>",
  ].join("\n");
}

// La página, como dirección: se carga sin escribir nada en disco.
export const direccionDePagina = (pagina: string) =>
  `data:text/html;charset=utf-8,${encodeURIComponent(pagina)}`;
