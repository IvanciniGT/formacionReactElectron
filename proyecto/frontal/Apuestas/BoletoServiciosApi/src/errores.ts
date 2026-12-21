// Los errores del servicio. Dos familias: el boleto no se puede formalizar (y el motivo
// dice si tiene arreglo), o el servicio no responde (y reintentar puede servir).

// Los códigos del contrato. Los que tienen arreglo por parte del jugador: CuotaCambiada
// (aceptar la nueva), SaldoInsuficiente (bajar el importe) y MercadoNoAdmiteApuestas
// (quitar esa selección).
export type CodigoRechazo =
  | "CuotaCambiada"
  | "MercadoNoAdmiteApuestas"
  | "SaldoInsuficiente"
  | "JugadorNoPuedeApostar"
  | "SeleccionNoEncontrada"
  | "SeleccionRepetida"
  | "TodasLasSelecciones"
  | "BoletoNoValido"
  | "PeticionNoValida";

export interface DatosRechazo {
  readonly seleccionId?: string | undefined;
  readonly mercadoId?: string | undefined;
  // Con CuotaCambiada: la cuota que hay ahora.
  readonly cuotaVigente?: number | undefined;
}

export class BoletoRechazadoError extends Error {
  override readonly name = "BoletoRechazadoError";
  constructor(
    readonly codigo: CodigoRechazo,
    detalle: string,
    readonly datos: DatosRechazo = {},
  ) {
    super(detalle);
  }
}

export class ServicioBoletosNoDisponibleError extends Error {
  override readonly name = "ServicioBoletosNoDisponibleError";
}
