// El estado del slice «resguardos»: de cada apuesta, qué ha pasado con su papel en este
// puesto, y con qué dispositivo se cuenta. Las apuestas no están aquí: son del slice
// «boleto», y este solo apunta, por su id, lo que es suyo.
import type { Dispositivo } from "@apuestas-deportivas/resguardos-servicios-api";

// Por dónde va el resguardo de una apuesta:
//   pendiente   no se ha pedido en este puesto (una apuesta de otro día, o sin confirmar)
//   emitiendo   se ha mandado a la impresora y aún no ha contestado
//   emitido     ha salido el papel y la sala tiene su copia
//   sinCopia    ha salido el papel, pero no se ha podido guardar la copia
//   fallido     no ha salido papel
export type FaseResguardo =
  "pendiente" | "emitiendo" | "emitido" | "sinCopia" | "fallido";

// Lo que se enseña del resguardo de una apuesta, con los textos ya hechos por los efectos:
// quien lo pinta no decide qué decir ni si el botón está encendido.
export interface ResguardoDeApuesta {
  readonly fase: FaseResguardo;
  readonly texto: string;
  // Dónde está la copia. null mientras no la hay.
  readonly copia: string | null;
  // Lo que dice el botón, y si se puede pulsar: mientras está saliendo uno, no se pide otro.
  readonly textoAccion: string;
  readonly sePuedeEmitir: boolean;
}

export interface EstadoResguardos {
  // null hasta que el servicio lo dice (o si no contesta).
  dispositivo: Dispositivo | null;
  textoDispositivo: string;
  // Por id de apuesta. Las que no están, están «pendientes».
  porApuesta: Record<string, ResguardoDeApuesta>;
}

export const inicialResguardos: EstadoResguardos = {
  dispositivo: null,
  textoDispositivo: "Buscando la impresora…",
  porApuesta: {},
};
