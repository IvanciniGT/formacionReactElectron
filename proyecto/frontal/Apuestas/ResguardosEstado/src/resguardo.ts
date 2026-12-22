// Qué lleva escrito un resguardo: de una apuesta hecha, las líneas de texto del papel. Una
// función pura, sin Redux ni impresoras: el servicio recibe ya el texto.
//
// Es un ticket de impresora térmica: letra de ancho fijo y tantos caracteres por línea.
import type { ApuestaGuardada } from "@apuestas-deportivas/boleto-estado";

// Lo que cabe en un rollo de 80 mm con la letra normal.
export const ANCHO_RESGUARDO = 42;

// La hora de la sala, no la de la máquina donde se ejecute: un resguardo dice lo mismo se
// imprima donde se imprima (y las pruebas no dependen de dónde corran).
const formatoFecha = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Madrid",
});

// Los textos de la apuesta llevan espacios de no separación, pensados para una pantalla.
// En el papel son espacios, y cualquier otro espacio raro que meta Intl, también.
const plano = (texto: string) => texto.replaceAll(/\s/gu, " ");

function centrar(texto: string, ancho: number): string {
  const hueco = Math.max(0, ancho - texto.length);
  return " ".repeat(Math.floor(hueco / 2)) + texto;
}

// Algo a la izquierda y algo a la derecha, en una línea. Si no caben, se recorta lo de la
// izquierda: lo de la derecha es el número, y un número a medias es otro número.
function fila(izquierda: string, derecha: string, ancho: number): string {
  const sitio = ancho - derecha.length - 1;
  const texto =
    izquierda.length > sitio ? `${izquierda.slice(0, sitio - 1)}…` : izquierda;
  return texto.padEnd(ancho - derecha.length) + derecha;
}

// Un texto que no se puede recortar, en los trozos que hagan falta. El localizador es lo
// que identifica la apuesta: si no cabe en una línea, sigue en la siguiente, entero.
function enTrozos(texto: string, ancho: number): string[] {
  const trozos: string[] = [];
  for (let desde = 0; desde < texto.length; desde += ancho) {
    trozos.push(texto.slice(desde, desde + ancho));
  }
  return trozos;
}

const formatoCuota = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function componerResguardo(
  apuesta: ApuestaGuardada,
  localizador: string,
  ancho: number = ANCHO_RESGUARDO,
): string[] {
  const raya = "-".repeat(ancho);
  const lineas = apuesta.lineas.flatMap((linea) => [
    plano(linea.evento).slice(0, ancho),
    fila(plano(linea.descripcion), formatoCuota.format(linea.cuota), ancho),
  ]);
  return [
    centrar("APUESTAS DEPORTIVAS", ancho),
    centrar("Resguardo de apuesta", ancho),
    raya,
    "Localizador:",
    ...enTrozos(localizador, ancho),
    plano(formatoFecha.format(new Date(apuesta.instanteMs))),
    raya,
    ...lineas,
    raya,
    fila(plano(apuesta.textoTipo), plano(apuesta.textoCuotaTotal), ancho),
    fila("Importe", plano(apuesta.textoImporte), ancho),
    fila("Total apostado", plano(apuesta.textoTotalApostado), ancho),
    fila(plano(apuesta.etiquetaGanancia), plano(apuesta.textoGanancia), ancho),
    raya,
    centrar("Conserva este resguardo", ancho),
  ];
}
