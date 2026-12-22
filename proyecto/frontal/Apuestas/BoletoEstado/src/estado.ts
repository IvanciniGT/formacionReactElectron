// El estado del slice «boleto»: lo que el jugador ha elegido y todavía no ha apostado, con
// qué importe, y lo que ya apostó. Lo que se guarda son los hechos; lo que se calcula a
// partir de ellos (qué tipo de apuesta sale, cuánto se gana) está en cuenta.ts y en los
// selectores.
import { IMPORTE_INICIAL } from "./cuenta.js";

// Una selección elegida, con lo que el boleto enseña de ella. Es una foto de cuando se
// eligió: el boleto la sigue teniendo aunque el jugador se vaya a otro partido y el
// catálogo ya no tenga ese mercado en pantalla.
export interface LineaBoleto {
  seleccionId: string;
  // Dos líneas del mismo mercado no se pueden combinar.
  mercadoId: string;
  descripcion: string;
  evento: string;
  cuota: number;
}

// Combinada: una sola apuesta, se aciertan todas o se pierde, y las cuotas se multiplican.
// Simples: una apuesta por línea, cada una con el importe.
export type TipoApuesta = "combinada" | "simples";

// Lo que se apostó al validar un boleto: sus líneas y su cuenta, con los textos ya hechos
// por quien lo validó. Es otra foto: un boleto validado ya no cambia.
export interface ApuestaValidada {
  readonly tipo: TipoApuesta;
  readonly lineas: readonly Readonly<LineaBoleto>[];
  readonly importe: number;
  readonly cuotaTotal: number | null;
  readonly totalApostado: number;
  readonly ganancia: number;
  readonly textoTipo: string;
  readonly textoCuotaTotal: string;
  readonly textoImporte: string;
  readonly textoTotalApostado: string;
  readonly textoGanancia: string;
  readonly etiquetaGanancia: string;
}

// Con lo que le pone el store al recibirla: un id, para distinguirla, y cuándo fue.
export interface ApuestaGuardada extends ApuestaValidada {
  readonly id: string;
  readonly instanteMs: number;
  // El identificador con el que la tiene el servidor. Falta mientras no la ha confirmado
  // (y siempre, si el slice trabaja sin servicio).
  readonly localizador?: string | undefined;
}

export interface EstadoBoleto {
  // El boleto actual, sin validar: las selecciones, en el orden en que se eligieron…
  lineas: LineaBoleto[];
  // …y cuánto se va a apostar. Uno de IMPORTES.
  importe: number;
  // Los ids de las selecciones a las que el jugador ya apostó.
  apostadas: string[];
  // Las apuestas hechas: cada boleto validado, entero. La última, la primera.
  guardados: readonly ApuestaGuardada[];
  // Quién apuesta y cuánto tiene, según el servidor. null hasta que llega (o si no hay
  // servicio: el slice funciona también solo, como en las pruebas de los componentes).
  jugador: JugadorDelBoleto | null;
  // Algo que el jugador tiene que saber: el servidor no ha aceptado su boleto, o no
  // responde. Se queda hasta que lo descarta.
  aviso: string | null;
}

export interface JugadorDelBoleto {
  readonly nombre: string;
  readonly saldo: number;
}

export const inicialBoleto: EstadoBoleto = {
  lineas: [],
  importe: IMPORTE_INICIAL,
  apostadas: [],
  guardados: [],
  jugador: null,
  aviso: null,
};
