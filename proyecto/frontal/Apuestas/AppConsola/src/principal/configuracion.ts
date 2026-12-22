// La configuración del puesto: lo que cambia de una sala a otra. Sale de variables de
// entorno, que es lo que se puede poner sin reconstruir la aplicación.
//
//   CONSOLA_URL_BACKEND        dónde está el servidor            (http://localhost:5080)
//   CONSOLA_CARPETA            dónde se guardan las copias       (Documentos/Apuestas/resguardos)
//   CONSOLA_IMPRESORA          «pdf» o «sistema»                 (pdf)
//   CONSOLA_NOMBRE_IMPRESORA   con «sistema», cuál               (la predeterminada)
//   CONSOLA_URL_VENTANA        solo en desarrollo: la ventana servida por vite
//
// Una función pura: recibe el entorno y no mira nada más. Así se prueba sin Electron.
import { join } from "node:path";

// pdf: el «papel» es un PDF en la carpeta de copias. Para una sala sin impresora de
// tickets, para el curso y para las pruebas. sistema: una impresora de verdad.
export type TipoImpresora = "pdf" | "sistema";

export interface ConfiguracionConsola {
  readonly urlBackend: string;
  readonly carpetaDeCopias: string;
  readonly impresora: TipoImpresora;
  // null: la predeterminada del sistema.
  readonly nombreImpresora: string | null;
  // null: la ventana construida, servida por la propia consola.
  readonly urlVentana: string | null;
}

export class ConfiguracionNoValidaError extends Error {
  override readonly name = "ConfiguracionNoValidaError";
}

const URL_BACKEND_POR_DEFECTO = "http://localhost:5080";

function urlHttp(nombre: string, valor: string): string {
  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    throw new ConfiguracionNoValidaError(
      `${nombre} no es una URL: «${valor}».`,
    );
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ConfiguracionNoValidaError(
      `${nombre} tiene que ser http o https: «${valor}».`,
    );
  }
  // Sin la barra final ni ruta: es un origen, y así se compara y se concatena igual.
  return url.origin;
}

const noVacio = (valor: string | undefined) =>
  valor === undefined || valor.trim() === "" ? null : valor.trim();

export function leerConfiguracion(
  entorno: Readonly<Record<string, string | undefined>>,
  carpetaDeDocumentos: string,
): ConfiguracionConsola {
  const impresora = noVacio(entorno["CONSOLA_IMPRESORA"]) ?? "pdf";
  if (impresora !== "pdf" && impresora !== "sistema") {
    throw new ConfiguracionNoValidaError(
      `CONSOLA_IMPRESORA tiene que ser «pdf» o «sistema»: «${impresora}».`,
    );
  }
  const urlVentana = noVacio(entorno["CONSOLA_URL_VENTANA"]);
  return {
    urlBackend: urlHttp(
      "CONSOLA_URL_BACKEND",
      noVacio(entorno["CONSOLA_URL_BACKEND"]) ?? URL_BACKEND_POR_DEFECTO,
    ),
    carpetaDeCopias:
      noVacio(entorno["CONSOLA_CARPETA"]) ??
      join(carpetaDeDocumentos, "Apuestas", "resguardos"),
    impresora,
    nombreImpresora: noVacio(entorno["CONSOLA_NOMBRE_IMPRESORA"]),
    urlVentana:
      urlVentana === null ? null : urlHttp("CONSOLA_URL_VENTANA", urlVentana),
  };
}
