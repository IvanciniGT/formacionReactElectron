// El ServicioResguardos de la ventana: no imprime nada, se lo pide al proceso principal
// por el puente. Para el estado es un servicio como otro cualquiera: no sabe que detrás
// hay otro proceso.
//
// Es también donde se deshace lo que el puente tuvo que aplanar para cruzar: el fallo que
// llega como dato vuelve a ser un error con su clase, y los milisegundos, una fecha.
import type { PuenteConsola } from "../../contrato/puente";
import {
  ResguardoNoEmitidoError,
  ServicioResguardosNoDisponibleError,
  type Dispositivo,
  type Resguardo,
  type ResguardoEmitido,
  type ServicioResguardos,
} from "@apuestas-deportivas/resguardos-servicios-api";

export class ServicioResguardosPuente implements ServicioResguardos {
  constructor(private readonly puente: PuenteConsola) {}

  async consultarDispositivo(): Promise<Dispositivo> {
    try {
      return await this.puente.consultarDispositivo();
    } catch (causa) {
      throw sinPuesto(causa);
    }
  }

  async emitir(resguardo: Resguardo): Promise<ResguardoEmitido> {
    let respuesta;
    try {
      respuesta = await this.puente.emitirResguardo(resguardo);
    } catch (causa) {
      throw sinPuesto(causa);
    }
    if (!respuesta.ok) {
      throw new ResguardoNoEmitidoError(respuesta.motivo, respuesta.detalle);
    }
    return {
      localizador: respuesta.emitido.localizador,
      impresora: respuesta.emitido.impresora,
      copia: respuesta.emitido.copia,
      emitidoEn: new Date(respuesta.emitido.emitidoEnMs),
    };
  }
}

// Si el puente rechaza, no es que el resguardo no se pueda emitir: es que no hay con quién
// hablar (o no ha querido contestar).
const sinPuesto = (causa: unknown) =>
  new ServicioResguardosNoDisponibleError("El puesto no responde.", {
    cause: causa,
  });
