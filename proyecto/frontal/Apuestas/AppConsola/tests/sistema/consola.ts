// Arranca la consola de verdad para las pruebas de sistema: la aplicación construida
// (npm run build), en Electron, manejada con Playwright. Contra el backend de
// URL_BACKEND, y con una carpeta de copias temporal para cada arranque.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  _electron as electron,
  type ElectronApplication,
  type Page,
} from "playwright-core";

export const URL_BACKEND =
  process.env["URL_BACKEND"] ?? "http://localhost:5080";

export interface Consola {
  readonly aplicacion: ElectronApplication;
  readonly ventana: Page;
  readonly carpeta: string;
  cerrar(): Promise<void>;
}

export async function arrancarConsola(): Promise<Consola> {
  const carpeta = await mkdtemp(join(tmpdir(), "consola-sistema-"));
  const aplicacion = await electron.launch({
    // «.»: la aplicación de esta carpeta, por el «main» de su package.json. Como root (en
    // un contenedor) Chromium no arranca con su caja de arena: es su norma, no la nuestra.
    args: [".", ...(process.getuid?.() === 0 ? ["--no-sandbox"] : [])],
    env: {
      ...process.env,
      CONSOLA_URL_BACKEND: URL_BACKEND,
      CONSOLA_CARPETA: carpeta,
      CONSOLA_IMPRESORA: "pdf",
    },
  });
  const ventana = await aplicacion.firstWindow();
  return {
    aplicacion,
    ventana,
    carpeta,
    cerrar: async () => {
      await aplicacion.close();
      await rm(carpeta, { recursive: true, force: true });
    },
  };
}
