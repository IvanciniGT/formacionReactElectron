// Lo que se lee del slice «resguardos».
import { inicialResguardos, type EstadoResguardos } from "./estado.js";
import { RESGUARDO_PENDIENTE } from "./textos.js";

// La clave puede faltar: un slice recién inyectado no aparece hasta la siguiente acción.
export interface EstadoConResguardos {
  resguardos?: EstadoResguardos;
}

export const seleccionarResguardos = (estado: EstadoConResguardos) =>
  estado.resguardos ?? inicialResguardos;

export const seleccionarDispositivo = (estado: EstadoConResguardos) =>
  seleccionarResguardos(estado).dispositivo;

export const seleccionarTextoDispositivo = (estado: EstadoConResguardos) =>
  seleccionarResguardos(estado).textoDispositivo;

// El resguardo de una apuesta. De la que no hay nada apuntado, siempre el mismo objeto:
// quien lo lee no se repinta por nada.
export const seleccionarResguardoDeApuesta = (
  estado: EstadoConResguardos,
  apuestaId: string,
) => seleccionarResguardos(estado).porApuesta[apuestaId] ?? RESGUARDO_PENDIENTE;
