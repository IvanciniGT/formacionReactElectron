// Los modelos del frontal: lo que el servicio entrega, ya convertido (las fechas son Date,
// lo que el servidor llama gananciaPosible aquí es lo que es para el jugador).

export type EstadoJugador = "pendienteVerificacion" | "activo" | "bloqueado";

export interface Jugador {
  readonly id: string;
  readonly nombre: string;
  readonly apellidos: string;
  readonly estado: EstadoJugador;
  readonly saldo: number;
}

// Lo que se manda para formalizar: qué selecciones y a qué cuota las vio el jugador. La
// cuota va para que el servidor pueda decir «ya no es esa» en vez de apostar a otra.
export interface LineaNueva {
  readonly seleccionId: string;
  readonly cuota: number;
}

// Por dónde se vende el boleto.
export type CanalDeVenta = "mobile" | "web";

export interface NuevoBoleto {
  readonly importe: number;
  readonly lineas: readonly LineaNueva[];
  // Opcional, como en el servidor: quien no lo informa sigue pudiendo formalizar.
  readonly canalDeVenta?: CanalDeVenta | null;
}

export type TipoApuesta = "combinada" | "simples";

export interface LineaFormalizada {
  readonly seleccionId: string;
  readonly mercadoId: string;
  readonly eventoId: string;
  readonly descripcion: string;
  readonly evento: string;
  readonly cuota: number;
}

export interface BoletoFormalizado {
  readonly id: string;
  readonly tipo: TipoApuesta;
  readonly importe: number;
  // Solo en una combinada.
  readonly cuotaTotal: number | null;
  readonly totalApostado: number;
  readonly ganancia: number;
  readonly formalizadoEn: Date;
  readonly lineas: readonly LineaFormalizada[];
  // Opcional: los boletos de antes de que existiera el canal no lo traen.
  readonly canalDeVenta?: CanalDeVenta | null;
}
