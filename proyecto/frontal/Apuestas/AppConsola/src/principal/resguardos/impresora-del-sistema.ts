// Una impresora de verdad, de las que tenga instaladas el sistema. Imprime sin enseñar el
// cuadro de diálogo: en un mostrador no se le pregunta al operador a cada apuesta.
import type { Resguardo } from "@apuestas-deportivas/resguardos-servicios-api";
import type { Impresora } from "./dispositivos.js";
import { conPaginaOculta } from "./pagina-oculta.js";

export class ImpresoraDelSistema implements Impresora {
  readonly nombre: string;

  // null: la predeterminada.
  constructor(private readonly dispositivo: string | null) {
    this.nombre = dispositivo ?? "La predeterminada del sistema";
  }

  imprimir(resguardo: Resguardo): Promise<void> {
    return conPaginaOculta(
      resguardo,
      (contenido) =>
        new Promise<void>((resolver, rechazar) => {
          contenido.print(
            {
              silent: true,
              printBackground: false,
              ...(this.dispositivo === null
                ? {}
                : { deviceName: this.dispositivo }),
            },
            (impreso, motivo) => {
              if (impreso) resolver();
              else rechazar(new Error(motivo || "La impresora no ha impreso."));
            },
          );
        }),
    );
  }
}
