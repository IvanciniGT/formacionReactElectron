// Los dos dispositivos que necesita el servicio de resguardos, como interfaces: el
// servicio no sabe si la impresora es de verdad, un PDF o un doble de prueba.
import type { Resguardo } from "@apuestas-deportivas/resguardos-servicios-api";

export interface Impresora {
  // Cómo se le dice al operador por dónde sale el papel.
  readonly nombre: string;
  /** Rechaza si no ha salido. */
  imprimir(resguardo: Resguardo): Promise<void>;
}

export interface Archivo {
  readonly carpeta: string;
  /** Guarda la copia y dice dónde. Rechaza si no ha podido. */
  guardar(resguardo: Resguardo): Promise<string>;
}
