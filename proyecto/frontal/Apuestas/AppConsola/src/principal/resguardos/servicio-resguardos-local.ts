// El ServicioResguardos de verdad: el que tiene una impresora y un disco. Vive en el
// proceso principal, que es el único que puede tocarlos; la ventana llega a él por el
// puente.
//
// La regla es suya, no de los dispositivos: primero el papel y, solo si ha salido, la
// copia. Una copia de un resguardo que nadie se ha llevado sería mentira.
import {
  LOCALIZADOR_VALIDO,
  ResguardoNoEmitidoError,
  type Dispositivo,
  type Resguardo,
  type ResguardoEmitido,
  type ServicioResguardos,
} from "@apuestas-deportivas/resguardos-servicios-api";
import type { Archivo, Impresora } from "./dispositivos.js";

export class ServicioResguardosLocal implements ServicioResguardos {
  constructor(
    private readonly impresora: Impresora,
    private readonly archivo: Archivo,
    // El reloj, inyectado: las pruebas dicen qué hora es.
    private readonly ahora: () => Date = () => new Date(),
  ) {}

  consultarDispositivo(): Promise<Dispositivo> {
    return Promise.resolve({
      impresora: this.impresora.nombre,
      carpetaDeCopias: this.archivo.carpeta,
    });
  }

  async emitir(resguardo: Resguardo): Promise<ResguardoEmitido> {
    // El localizador va a ser un nombre de fichero: se comprueba aquí, aunque quien llama
    // ya lo haya mirado. Quien toca el disco no se fía de nadie.
    if (!LOCALIZADOR_VALIDO.test(resguardo.localizador)) {
      throw new ResguardoNoEmitidoError(
        "resguardo",
        "El localizador no se puede usar como nombre de la copia.",
      );
    }
    try {
      await this.impresora.imprimir(resguardo);
    } catch (causa) {
      throw new ResguardoNoEmitidoError(
        "impresora",
        `No se ha podido imprimir en «${this.impresora.nombre}».`,
        { cause: causa },
      );
    }
    let copia: string;
    try {
      copia = await this.archivo.guardar(resguardo);
    } catch (causa) {
      throw new ResguardoNoEmitidoError(
        "copia",
        `No se ha podido guardar la copia en «${this.archivo.carpeta}».`,
        { cause: causa },
      );
    }
    return {
      localizador: resguardo.localizador,
      impresora: this.impresora.nombre,
      copia,
      emitidoEn: this.ahora(),
    };
  }
}
