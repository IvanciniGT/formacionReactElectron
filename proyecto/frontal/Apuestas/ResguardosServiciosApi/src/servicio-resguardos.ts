import type { Dispositivo, Resguardo, ResguardoEmitido } from "./modelos.js";

// Todos los métodos pueden lanzar ServicioResguardosNoDisponibleError: no hay con quién
// hablar (en la consola, el proceso principal no contesta).
export interface ServicioResguardos {
  /** @throws ServicioResguardosNoDisponibleError */
  consultarDispositivo(): Promise<Dispositivo>;

  /**
   * Saca el resguardo por la impresora y, si ha salido, guarda la copia de la sala.
   * @throws ResguardoNoEmitidoError si algo falla: su motivo dice qué.
   * @throws ServicioResguardosNoDisponibleError
   */
  emitir(resguardo: Resguardo): Promise<ResguardoEmitido>;
}
