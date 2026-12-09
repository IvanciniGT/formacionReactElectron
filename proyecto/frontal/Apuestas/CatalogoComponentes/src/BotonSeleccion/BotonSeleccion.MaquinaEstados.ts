// La máquina de estados del botón de una selección (dia9.md, «COMPONENTE SELECCION»), con
// los pasos de dia8.md, como la del contador y la de la píldora. El dibujo y la
// explicación, en el README.md de esta carpeta.
//
// dia9.md cuenta varias máquinas independientes: elegida, apostada, apostable, ganada o
// perdida, y el estado del mercado. No lo son tanto: un mercado cerrado no deja elegir, y
// una selección elegida no está bloqueada. Aquí se juntan en UNA, con un estado por cada
// aspecto distinto que tiene el botón. Solo «apostada» va aparte, en las propiedades:
// se combina con todos (apostada y ganadora es tu apuesta ganada) y no cambia lo que hace.
import type {
  Cuota,
  EstadoMercado,
  ResultadoSeleccion,
  Tendencia,
} from "@apuestas-deportivas/catalogo-servicios-api";
import {
  sePuede,
  transicionar as transicionarGenerica,
  type ContextoEfecto as ContextoEfectoGenerico,
  type ContextoGuarda as ContextoGuardaGenerico,
  type DispararTransicion,
  type MaquinaInternaDeEstados as MaquinaInternaGenerica,
  type Transicion as TransicionGenerica,
} from "../PildoraEstadoEvento/MaquinaEstados";

// Paso 0: los tipos. Las propiedades del componente y los parámetros de las transiciones.

// Lo que se le da al botón desde fuera: son sus props (más los avisos, onElegir y
// onQuitar). Lo de la selección, del catálogo; lo del jugador, de quien lleve el boleto y
// sus apuestas.
export interface DatosSeleccion {
  readonly descripcion: string;
  readonly cuota: Cuota;
  readonly tendencia: Tendencia;
  readonly resultado: ResultadoSeleccion | null;
  readonly estadoMercado: EstadoMercado;
  // Está en el boleto. Lo decide quien lo lleva: el botón solo avisa de que se ha pulsado.
  readonly elegida: boolean;
  // Si se puede elegir, según las demás del mercado: no se pueden elegir todas, porque
  // cubrir todos los resultados no es apostar (dia9.md). Lo calcula quien conoce el mercado
  // entero (TarjetaMercado). Sin él, se puede.
  readonly apostable?: boolean | undefined;
  // El jugador ya tiene dinero en ella. Sin él, no.
  readonly apostada?: boolean | undefined;
}

// Las propiedades que la máquina gestiona: lo que se pinta. null mientras no hay datos.
export interface PropiedadesSeleccion {
  readonly descripcion: string | null;
  readonly cuota: Cuota | null;
  readonly tendencia: Tendencia;
  readonly apostada: boolean;
}

export const PROPIEDADES_INICIALES: PropiedadesSeleccion = {
  descripcion: null,
  cuota: null,
  tendencia: "igual",
  apostada: false,
};

// Todas las transiciones llegan con datos: no hay temporizadores ni nada que dispare solo.
export interface ParametrosRecibir {
  readonly datos: DatosSeleccion;
}

// Paso 1: los estados. Uno por cada aspecto distinto del botón: si se puede pulsar, si está
// marcado, y qué dice. Lo que varía dentro de un estado son solo los datos (la cuota), y eso
// va en las propiedades.
export enum EstadoSeleccion {
  SIN_DATOS = "SIN_DATOS", //                    (no se pinta)

  // Mercado abierto: se puede apostar.
  LIBRE = "LIBRE", //                            «Sí 2,50 ▲», se puede elegir
  ELEGIDA = "ELEGIDA", //                        marcada: está en el boleto; pulsar la quita
  BLOQUEADA = "BLOQUEADA", //                    apagada: elegirla completaría todas

  // Mercado suspendido: por un rato, no se apuesta. Si estaba en el boleto se ve, y se
  // puede quitar.
  SUSPENDIDA = "SUSPENDIDA", //                  apagada, «Suspendida»
  SUSPENDIDA_ELEGIDA = "SUSPENDIDA_ELEGIDA", //  apagada y marcada, «Suspendida»

  // Mercado cerrado: ya no se apuesta nunca más.
  PENDIENTE = "PENDIENTE", //                    «Pendiente»: aún no se sabe
  GANADORA = "GANADORA", //                      «Ganadora»
  PERDEDORA = "PERDEDORA", //                    «Perdedora»
  ANULADA = "ANULADA", //                        «Anulada»: se devuelve lo apostado
}

// Lo genérico de MaquinaEstados.ts, con los estados y las propiedades del botón ya puestos:
// así el resto del fichero, el hook y las pruebas solo dicen los parámetros.
export type MaquinaInternaDeEstados = MaquinaInternaGenerica<
  EstadoSeleccion,
  PropiedadesSeleccion
>;

export const MAQUINA_INICIAL: MaquinaInternaDeEstados = {
  estado: EstadoSeleccion.SIN_DATOS,
  propiedades: PROPIEDADES_INICIALES,
};

// A los que se llega con datos: todos menos el de antes de tenerlos.
export type EstadoConDatos = Exclude<
  EstadoSeleccion,
  EstadoSeleccion.SIN_DATOS
>;

// En qué estado tiene que estar el botón con estos datos. Función pura: las guardas la usan
// para decidir, y se prueba sola. El orden importa: lo definitivo (el resultado) manda sobre
// lo pasajero (si está elegida).
export function situar(datos: DatosSeleccion): EstadoConDatos {
  if (datos.estadoMercado === "anulado" || datos.resultado === "anulada")
    return EstadoSeleccion.ANULADA;
  if (datos.resultado === "ganadora") return EstadoSeleccion.GANADORA;
  if (datos.resultado === "perdedora") return EstadoSeleccion.PERDEDORA;
  if (datos.estadoMercado === "cerrado") return EstadoSeleccion.PENDIENTE;
  if (datos.estadoMercado === "suspendido")
    return datos.elegida
      ? EstadoSeleccion.SUSPENDIDA_ELEGIDA
      : EstadoSeleccion.SUSPENDIDA;
  if (datos.elegida) return EstadoSeleccion.ELEGIDA;
  return datos.apostable === false
    ? EstadoSeleccion.BLOQUEADA
    : EstadoSeleccion.LIBRE;
}

// Paso 2: las transiciones. Cada una, un objeto: nombre, origen, destino, guarda y efecto.

// La forma de una transición, la guarda y el efecto están en MaquinaEstados.ts.
export type ContextoGuarda<P> = ContextoGuardaGenerico<
  EstadoSeleccion,
  PropiedadesSeleccion,
  P
>;

export type ContextoEfecto<P> = ContextoEfectoGenerico<
  EstadoSeleccion,
  PropiedadesSeleccion,
  P
>;

export type Transicion<P> = TransicionGenerica<
  EstadoSeleccion,
  PropiedadesSeleccion,
  P
>;

// Grupos de estados, para el origen de las transiciones.
const ABIERTAS: readonly EstadoSeleccion[] = [
  EstadoSeleccion.LIBRE,
  EstadoSeleccion.ELEGIDA,
  EstadoSeleccion.BLOQUEADA,
];
const SUSPENDIDAS: readonly EstadoSeleccion[] = [
  EstadoSeleccion.SUSPENDIDA,
  EstadoSeleccion.SUSPENDIDA_ELEGIDA,
];
// Mientras el mercado no se cierra, se puede ir de cualquiera a cualquiera: lo dicen los
// datos.
const VIVAS: readonly EstadoSeleccion[] = [
  EstadoSeleccion.SIN_DATOS,
  ...ABIERTAS,
  ...SUSPENDIDAS,
];
// Cerrado, el mercado ya no vuelve a abrirse (contrato): solo puede llegar el resultado.
const POR_RESOLVER: readonly EstadoSeleccion[] = [
  ...VIVAS,
  EstadoSeleccion.PENDIENTE,
];

// La guarda de todas: los datos dicen ese estado. Desde dónde se puede, lo dice el origen.
const toca = (c: ContextoGuarda<ParametrosRecibir>, destino: EstadoConDatos) =>
  situar(c.parametros.datos) === destino;

// El efecto de todas: se apuntan los datos que se pintan.
function anotar({
  parametros: { datos },
}: ContextoEfecto<ParametrosRecibir>): PropiedadesSeleccion {
  return {
    descripcion: datos.descripcion,
    cuota: datos.cuota,
    tendencia: datos.tendencia,
    apostada: datos.apostada ?? false,
  };
}

// Cada transición vale desde sus orígenes Y desde su propio destino: así se actualiza lo
// que se pinta (la cuota que cambia, que ya está apostada) sin cambiar de estado. En las
// vivas el destino ya está entre los orígenes; en las demás se añade. Por eso los estados
// finales (ganadora, perdedora, anulada) aceptan su propia transición: dejan de cambiar de
// estado, no de datos.

export const QUEDAR_LIBRE: Transicion<ParametrosRecibir> = {
  nombre: "quedarLibre",
  origen: VIVAS,
  destino: EstadoSeleccion.LIBRE,
  guarda: (c) => toca(c, EstadoSeleccion.LIBRE),
  efecto: anotar,
};

export const ELEGIR: Transicion<ParametrosRecibir> = {
  nombre: "elegir",
  origen: VIVAS,
  destino: EstadoSeleccion.ELEGIDA,
  guarda: (c) => toca(c, EstadoSeleccion.ELEGIDA),
  efecto: anotar,
};

export const BLOQUEAR: Transicion<ParametrosRecibir> = {
  nombre: "bloquear",
  origen: VIVAS,
  destino: EstadoSeleccion.BLOQUEADA,
  guarda: (c) => toca(c, EstadoSeleccion.BLOQUEADA),
  efecto: anotar,
};

export const SUSPENDER: Transicion<ParametrosRecibir> = {
  nombre: "suspender",
  origen: VIVAS,
  destino: EstadoSeleccion.SUSPENDIDA,
  guarda: (c) => toca(c, EstadoSeleccion.SUSPENDIDA),
  efecto: anotar,
};

export const SUSPENDER_ELEGIDA: Transicion<ParametrosRecibir> = {
  nombre: "suspenderElegida",
  origen: VIVAS,
  destino: EstadoSeleccion.SUSPENDIDA_ELEGIDA,
  guarda: (c) => toca(c, EstadoSeleccion.SUSPENDIDA_ELEGIDA),
  efecto: anotar,
};

export const CERRAR: Transicion<ParametrosRecibir> = {
  nombre: "cerrar",
  origen: POR_RESOLVER,
  destino: EstadoSeleccion.PENDIENTE,
  guarda: (c) => toca(c, EstadoSeleccion.PENDIENTE),
  efecto: anotar,
};

export const GANAR: Transicion<ParametrosRecibir> = {
  nombre: "ganar",
  origen: [...POR_RESOLVER, EstadoSeleccion.GANADORA],
  destino: EstadoSeleccion.GANADORA,
  guarda: (c) => toca(c, EstadoSeleccion.GANADORA),
  efecto: anotar,
};

export const PERDER: Transicion<ParametrosRecibir> = {
  nombre: "perder",
  origen: [...POR_RESOLVER, EstadoSeleccion.PERDEDORA],
  destino: EstadoSeleccion.PERDEDORA,
  guarda: (c) => toca(c, EstadoSeleccion.PERDEDORA),
  efecto: anotar,
};

export const ANULAR: Transicion<ParametrosRecibir> = {
  nombre: "anular",
  origen: [...POR_RESOLVER, EstadoSeleccion.ANULADA],
  destino: EstadoSeleccion.ANULADA,
  guarda: (c) => toca(c, EstadoSeleccion.ANULADA),
  efecto: anotar,
};

// Como un enum, pero de objetos: TransicionSeleccion.ELEGIR.
export const TransicionSeleccion = {
  QUEDAR_LIBRE,
  ELEGIR,
  BLOQUEAR,
  SUSPENDER,
  SUSPENDER_ELEGIDA,
  CERRAR,
  GANAR,
  PERDER,
  ANULAR,
} as const;

export type TransicionSeleccion =
  (typeof TransicionSeleccion)[keyof typeof TransicionSeleccion];

// A cada estado se llega por una sola transición: quien recibe los datos mira con situar a
// qué estado tocan, y esta tabla le da cuál intentar.
export const HACIA: Readonly<
  Record<EstadoConDatos, Transicion<ParametrosRecibir>>
> = {
  [EstadoSeleccion.LIBRE]: QUEDAR_LIBRE,
  [EstadoSeleccion.ELEGIDA]: ELEGIR,
  [EstadoSeleccion.BLOQUEADA]: BLOQUEAR,
  [EstadoSeleccion.SUSPENDIDA]: SUSPENDER,
  [EstadoSeleccion.SUSPENDIDA_ELEGIDA]: SUSPENDER_ELEGIDA,
  [EstadoSeleccion.PENDIENTE]: CERRAR,
  [EstadoSeleccion.GANADORA]: GANAR,
  [EstadoSeleccion.PERDEDORA]: PERDER,
  [EstadoSeleccion.ANULADA]: ANULAR,
};

// Paso 3: la lógica de la máquina. Es la de cualquier máquina (MaquinaEstados.ts: sePuede y
// transicionar). Sin crearMaquina, que en la píldora hace falta porque sus temporizadores
// disparan transiciones cuando nadie tiene la máquina a mano: aquí no hay, así que bastan
// las funciones puras, que reciben la máquina y devuelven la nueva. React la guarda en un
// useState.
export { sePuede };

// Lo que transicionar le da a los efectos para disparar otra transición más tarde. Aquí
// ninguno dispara: si uno nuevo lo hiciera, se perdería en silencio (no hay máquina con
// memoria que lo recoja), y mejor que se vea.
const disparar: DispararTransicion<EstadoSeleccion, PropiedadesSeleccion> = (
  transicion: Transicion<never>,
) => {
  throw new Error(
    `${transicion.nombre}: los efectos del botón no pueden disparar transiciones`,
  );
};

export function transicionar<P>(
  maquina: MaquinaInternaDeEstados,
  transicion: Transicion<P>,
  parametros: P,
): MaquinaInternaDeEstados {
  return transicionarGenerica(maquina, transicion, parametros, disparar);
}

// Lo que llega de fuera, a la transición que toca: el papel de alPulsar en el contador y de
// alRecibir en la píldora. Si la máquina no deja, el dato se ignora y no es un error: llega
// tarde (un mercado ya resuelto del que llega una respuesta vieja que lo dice abierto).
export function alRecibir(
  maquina: MaquinaInternaDeEstados,
  datos: DatosSeleccion,
): MaquinaInternaDeEstados {
  const transicion = HACIA[situar(datos)];
  const parametros = { datos };
  return sePuede(maquina, transicion, parametros)
    ? transicionar(maquina, transicion, parametros)
    : maquina;
}
