// Las reglas de seguridad de la consola que se pueden escribir sin Electron, y por tanto
// probar: de dónde es la ventana, qué ficheros se le sirven y con quién puede hablar.
//
// La ventana se sirve por un esquema propio, consola://app, y no desde file://. Así tiene
// un origen de verdad: el backend puede dejarle pasar por CORS igual que a la web, y
// desde ella no se llega a ningún otro fichero del disco.
import { join, normalize, sep } from "node:path";

export const ESQUEMA = "consola";
export const ORIGEN_VENTANA = `${ESQUEMA}://app`;

// ¿Esta dirección es de este origen? new URL(...).origin no vale: para un esquema que no
// es de los de siempre (http, https…) dice «null». Se comparan protocolo y host.
export function esDelOrigen(direccion: string, origen: string): boolean {
  try {
    const una = new URL(direccion);
    const otra = new URL(origen);
    return una.protocol === otra.protocol && una.host === otra.host;
  } catch {
    return false;
  }
}

// El fichero que corresponde a una dirección de la ventana, o null si no se sirve: otra
// dirección, o una ruta que intenta salirse de la carpeta de la ventana.
export function ficheroDeLaVentana(
  direccion: string,
  carpeta: string,
): string | null {
  if (!esDelOrigen(direccion, ORIGEN_VENTANA)) return null;
  let ruta: string;
  try {
    ruta = decodeURIComponent(new URL(direccion).pathname);
  } catch {
    return null;
  }
  const raiz = normalize(carpeta);
  const fichero = normalize(join(raiz, ruta === "/" ? "index.html" : ruta));
  return fichero.startsWith(raiz + sep) ? fichero : null;
}

// La política de contenido de la ventana: solo ejecuta su propio código, y solo habla con
// ella misma y con el backend (por HTTP y por WebSocket, que es por donde llegan las
// cuotas). Va en la cabecera con la que se sirve la página: si alguien colara un script o
// una dirección a otro sitio, el navegador de dentro no lo cargaría.
export function politicaDeContenido(urlBackend: string): string {
  const backend = new URL(urlBackend);
  const websocket = `${backend.protocol === "https:" ? "wss:" : "ws:"}//${backend.host}`;
  return [
    "default-src 'self'",
    "script-src 'self'",
    // Los componentes ponen estilos en línea (posiciones, animaciones).
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    `connect-src 'self' ${backend.origin} ${websocket}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join("; ");
}
