// Solo para los {@link LIMITES…} de los TSDoc: así el editor los enlaza al pasar el ratón.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import type { LIMITES } from "./limites.js";

// Los modelos con los que trabaja el frontal. No son los del servidor: aquí las fechas son
// Date, los estados son uniones de literales y hay datos derivados que la pantalla necesita
// (enDirecto, seAdmitenApuestas, hayMas). Lo que manda el servidor y cómo se convierte a
// esto es asunto de la implementación.
//
// Cada campo de texto o de cuota apunta, en su TSDoc, a LIMITES: lo que puede llegar en él
// según el contrato. Es un hecho, no una regla de presentación: cómo lo enseña cada frontal
// (truncar, con cuántos caracteres…) lo decide cada uno.

export type Id = string;

// Opaca: el frontal la guarda y la devuelve tal cual para suscribirse a los cambios.
export type Marca = string;

// Los «instante» de las respuestas y de los cambios son la hora del servidor cuando los
// mandó. Para saber cuánto se desvía el reloj del navegador, hay que compararlo con
// Date.now() al recibirlo, no más tarde: lo hace quien recibe (el store, por ejemplo).

// Mayor que 1 y con 2 decimales como mucho. Un number basta: con 2 decimales, comparar
// la cuota que vio el jugador con la vigente da el resultado exacto.
export type Cuota = number;

// Los estados con los que ya no se puede apostar en el evento. Aplazado no es definitivo:
// puede volver a programado, con fecha nueva.
export type EstadoEventoFinal = "finalizado" | "aplazado" | "cancelado";

export type EstadoEvento =
  "programado" | "enJuego" | "interrumpido" | EstadoEventoFinal;

// Solo en uno abierto se puede apostar. Suspendido es pasajero; cerrado y anulado, definitivos,
// pero se siguen enseñando para que el jugador vea qué pasó.
export type EstadoMercado = "abierto" | "suspendido" | "cerrado" | "anulado";

// Anulada: no cuenta, se devuelve lo apostado a ella.
export type ResultadoSeleccion = "ganadora" | "perdedora" | "anulada";

export type Tendencia = "sube" | "baja" | "igual";

export interface TipoEvento {
  readonly id: Id;
  /** Ver {@link LIMITES.TipoEvento.nombre}. */
  readonly nombre: string;
}

export interface Seleccion {
  readonly id: Id;
  /** Ver {@link LIMITES.Seleccion.descripcion}. */
  readonly descripcion: string;
  /** Ver {@link LIMITES.Seleccion.cuota}. */
  readonly cuota: Cuota;
  /** Ver {@link LIMITES.Seleccion.cuotaInicial}. */
  readonly cuotaInicial: Cuota;
  readonly tendencia: Tendencia;
  // null hasta que el mercado se cierra (o se anula) y se sabe.
  readonly resultado: ResultadoSeleccion | null;
}

export interface Mercado {
  readonly id: Id;
  /** Ver {@link LIMITES.Mercado.tipo}. */
  readonly tipo: string;
  /** Ver {@link LIMITES.Mercado.grupo}. */
  readonly grupo: string;
  /** Ver {@link LIMITES.Mercado.descripcion}. */
  readonly descripcion: string;
  readonly estado: EstadoMercado;
  // Solo si está abierto: suspendido, cerrado o anulado se ven, pero no se apuesta.
  readonly seAdmitenApuestas: boolean;
  readonly selecciones: readonly Seleccion[];
}

export interface Evento {
  readonly id: Id;
  /** Ver {@link LIMITES.Evento.nombre}. */
  readonly nombre: string;
  readonly comienzo: Date;
  // Solo en un aplazado, si ya se sabe cuándo se jugará. comienzo sigue siendo el original.
  readonly nuevoComienzo: Date | null;
  readonly tipo: TipoEvento;
  readonly estado: EstadoEvento;
  readonly enDirecto: boolean;
  // El que se enseña en un listado (en un partido, el 1X2). Puede no haberlo todavía.
  readonly mercadoPrincipal: Mercado | null;
}

export interface GrupoMercados {
  /** Ver {@link LIMITES.GrupoMercados.clave}. */
  readonly clave: string;
  /** Ver {@link LIMITES.GrupoMercados.nombre}. */
  readonly nombre: string;
  readonly numeroMercados: number;
}

export interface EventoDetalle extends Evento {
  readonly grupos: readonly GrupoMercados[];
  readonly marca: Marca;
  readonly instante: Date;
}

export interface PaginaEventos {
  readonly eventos: readonly Evento[];
  readonly pagina: number;
  readonly tamano: number;
  readonly total: number;
  readonly hayMas: boolean;
  readonly marca: Marca;
  readonly instante: Date;
}

export interface MercadosDeGrupo {
  readonly mercados: readonly Mercado[];
  readonly marca: Marca;
  readonly instante: Date;
}

export interface FiltroEventos {
  readonly tipo?: Id;
  readonly estado?: EstadoEvento;
  // Sin ellos, el servidor da los de un mes antes a un mes después de su hora (ver el
  // contrato): cada uno que se ponga mueve solo su lado.
  readonly desde?: Date;
  readonly hasta?: Date;
  readonly pagina?: number;
  readonly tamano?: number;
}

export interface CambioDeCuota {
  readonly seleccionId: Id;
  readonly mercadoId: Id;
  /** Ver {@link LIMITES.CambioDeCuota.cuota}. */
  readonly cuota: Cuota;
  readonly tendencia: Tendencia;
}

export interface CambioDeResultado {
  readonly seleccionId: Id;
  readonly resultado: ResultadoSeleccion;
}

export interface CambioDeMercado {
  readonly mercadoId: Id;
  // El nuevo, o el mismo si lo que cambia son los resultados.
  readonly estado: EstadoMercado;
  // Todos los que ya se saben del mercado (no solo los nuevos): vacío si ninguno.
  readonly resultados: readonly CambioDeResultado[];
}

// Lo que llega de un evento en tiempo real. Unión discriminada por «tipo»: con un switch
// sobre él, el compilador obliga a tratar todos los casos (ver comprobarExhaustivo).
export type CambioEnEvento =
  | {
      readonly tipo: "cuotas";
      readonly marca: Marca;
      readonly instante: Date;
      readonly cuotas: readonly CambioDeCuota[];
      readonly mercados: readonly CambioDeMercado[];
    }
  | {
      readonly tipo: "estado";
      readonly marca: Marca;
      readonly instante: Date;
      readonly estado: EstadoEvento;
      // Solo con «aplazado», si ya se sabe cuándo se jugará.
      readonly nuevoComienzo: Date | null;
    }
  | {
      // La marca era demasiado antigua: hay que volver a cargar el evento y suscribirse con
      // la marca nueva. Después de esto, la suscripción termina.
      readonly tipo: "recargar";
    };
