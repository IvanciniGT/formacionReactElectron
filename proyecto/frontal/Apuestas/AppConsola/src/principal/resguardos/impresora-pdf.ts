// La impresora de las salas sin impresora de tickets (y del curso, y de las pruebas): el
// papel es un PDF, con el mismo tamaño y la misma letra que saldría por una térmica. Lo
// hace el mismo Chromium que imprimiría, así que lo que se ve en el PDF es lo que saldría.
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Resguardo } from "@apuestas-deportivas/resguardos-servicios-api";
import type { Impresora } from "./dispositivos.js";
import { conPaginaOculta } from "./pagina-oculta.js";
import { ANCHO_PAPEL_MM } from "./pagina-resguardo.js";

const MICRAS_POR_MM = 1000;
// printToPDF necesita un alto: el de un resguardo largo. Lo que sobra queda en blanco.
const ALTO_PAPEL_MM = 200;

export class ImpresoraPdf implements Impresora {
  readonly nombre = "PDF";

  // Los PDF van a una subcarpeta: en la de copias está el texto, que es otra cosa.
  constructor(private readonly carpeta: string) {}

  async imprimir(resguardo: Resguardo): Promise<void> {
    const pdf = await conPaginaOculta(resguardo, (contenido) =>
      contenido.printToPDF({
        pageSize: {
          width: (ANCHO_PAPEL_MM * MICRAS_POR_MM) / 25_400,
          height: (ALTO_PAPEL_MM * MICRAS_POR_MM) / 25_400,
        },
        preferCSSPageSize: false,
      }),
    );
    await mkdir(this.carpeta, { recursive: true });
    await writeFile(join(this.carpeta, `${resguardo.localizador}.pdf`), pdf);
  }
}
