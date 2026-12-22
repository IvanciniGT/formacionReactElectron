// Una ventana que no se ve, para imprimir: Chromium solo sabe imprimir páginas, así que
// el resguardo se carga en una, se usa y se tira.
import { BrowserWindow, type WebContents } from "electron";
import type { Resguardo } from "@apuestas-deportivas/resguardos-servicios-api";
import { direccionDePagina, paginaDeResguardo } from "./pagina-resguardo.js";

export async function conPaginaOculta<T>(
  resguardo: Resguardo,
  usar: (contenido: WebContents) => Promise<T>,
): Promise<T> {
  const ventana = new BrowserWindow({
    show: false,
    webPreferences: {
      // Es una página de texto: ni puente, ni Node, ni JavaScript.
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      javascript: false,
    },
  });
  try {
    await ventana.loadURL(direccionDePagina(paginaDeResguardo(resguardo)));
    return await usar(ventana.webContents);
  } finally {
    ventana.destroy();
  }
}
