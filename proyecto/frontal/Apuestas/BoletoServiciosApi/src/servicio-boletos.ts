import type { BoletoFormalizado, Jugador, NuevoBoleto } from "./modelos.js";

// Todos los métodos pueden lanzar ServicioBoletosNoDisponibleError: el servicio no
// responde, tarda más de lo configurado o falla por su cuenta.
//
// De quién son los boletos no se dice: es el jugador que tiene la sesión. Hoy la sesión
// es de prueba (siempre el mismo jugador) y la pone el servidor; el día que haya inicio
// de sesión, esta interfaz no cambia.
export interface ServicioBoletos {
  /** @throws ServicioBoletosNoDisponibleError */
  obtenerJugador(): Promise<Jugador>;

  /**
   * Los boletos del jugador, el último el primero.
   * @throws ServicioBoletosNoDisponibleError
   */
  listarBoletos(): Promise<readonly BoletoFormalizado[]>;

  /**
   * Comprueba que todo se puede apostar a la cuota que el jugador vio, le cobra y guarda
   * el boleto.
   * @throws BoletoRechazadoError si no se puede: su código dice por qué.
   * @throws ServicioBoletosNoDisponibleError
   */
  formalizarBoleto(nuevo: NuevoBoleto): Promise<BoletoFormalizado>;
}

// Como la del catálogo: ninguna librería decide los valores, los pone la aplicación.
export interface ConfiguracionServicioBoletos {
  readonly urlBase: string;
  readonly tiempoMaximoPeticionMs: number;
}

export type CrearServicioBoletos = (
  configuracion: ConfiguracionServicioBoletos,
) => ServicioBoletos;
