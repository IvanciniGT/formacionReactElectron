// La ventana de la consola, con todo lo que la separa del sistema: es una página web
// metida en una caja, y lo único que tiene de más es el puente.
import { BrowserWindow, shell } from "electron";
import { ARGUMENTO_URL_BACKEND } from "../contrato/puente.js";
import { esDelOrigen } from "./seguridad.js";

export interface OpcionesVentana {
  // Dónde está la página: la construida (consola://app) o, en desarrollo, la de vite.
  readonly origen: string;
  readonly ficheroDelPuente: string;
  readonly urlBackend: string;
}

export async function abrirVentana(
  opciones: OpcionesVentana,
): Promise<BrowserWindow> {
  const ventana = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 600,
    title: "Consola de sala",
    webPreferences: {
      preload: opciones.ficheroDelPuente,
      // Las tres juntas son lo que hace que la página no pueda tocar el sistema: el
      // puente corre en otro contexto (no comparte objetos con la página), la página no
      // tiene Node, y el proceso entero va en la caja de arena del sistema operativo.
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      additionalArguments: [`${ARGUMENTO_URL_BACKEND}${opciones.urlBackend}`],
    },
  });

  // La ventana es de la consola y de nada más: no abre otras ventanas y no navega a otro
  // sitio. Un enlace de fuera (si lo hubiera) se abre en el navegador del sistema, que
  // para eso está, y solo si es https.
  ventana.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url);
    return { action: "deny" };
  });
  ventana.webContents.on("will-navigate", (evento, url) => {
    if (!esDelOrigen(url, opciones.origen)) evento.preventDefault();
  });

  await ventana.loadURL(`${opciones.origen}/index.html`);
  return ventana;
}
