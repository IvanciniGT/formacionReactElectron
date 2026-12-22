// La copia de la sala: un fichero de texto por resguardo, con el localizador de nombre.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Resguardo } from "@apuestas-deportivas/resguardos-servicios-api";
import type { Archivo } from "./dispositivos.js";

// Lo que se usa del disco. Por defecto, el de verdad; en las unitarias, un doble.
export interface Disco {
  mkdir(carpeta: string, opciones: { recursive: true }): Promise<unknown>;
  writeFile(
    fichero: string,
    contenido: string,
    codificacion: "utf8",
  ): Promise<void>;
}

export class ArchivoEnDisco implements Archivo {
  constructor(
    readonly carpeta: string,
    private readonly disco: Disco = { mkdir, writeFile },
  ) {}

  async guardar(resguardo: Resguardo): Promise<string> {
    // La carpeta se crea al guardar y no al arrancar: si alguien la borra con la consola
    // abierta, la siguiente copia la vuelve a hacer.
    await this.disco.mkdir(this.carpeta, { recursive: true });
    const fichero = join(this.carpeta, `${resguardo.localizador}.txt`);
    await this.disco.writeFile(
      fichero,
      `${resguardo.lineas.join("\n")}\n`,
      "utf8",
    );
    return fichero;
  }
}
