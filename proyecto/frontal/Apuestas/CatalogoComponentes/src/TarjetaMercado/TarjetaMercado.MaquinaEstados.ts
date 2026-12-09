// La máquina de estados de la tarjeta de un mercado (dia9.md, «Mercado?»), con los pasos de
// dia8.md, como la del botón de selección. El dibujo y la explicación, en el README.md de
// esta carpeta.
//
// La tarjeta tiene su estado (abierto, suspendido, cerrado…) y cada selección el suyo,
// en su BotonSeleccion. Lo que solo sabe la tarjeta, porque ve el mercado entero, es qué
// selecciones se pueden elegir (sePuedeElegir, al final) y quién ganó.
import type {
  EstadoMercado,
  Id,
  Seleccion,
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

// Lo que se le da a la tarjeta desde fuera, del catálogo: el mercado (le sobra lo demás de
// Mercado, que se le puede pasar entero) o que no está.
export interface DatosMercado {
  readonly descripcion: string;
  readonly estado: EstadoMercado;
  readonly selecciones: readonly Seleccion[];
}

export type EntradaMercado = DatosMercado | { readonly estado: "noEncontrado" };

// Las propiedades que la máquina gestiona: lo que pinta la tarjeta, además de los botones.
export interface PropiedadesMercado {
  readonly descripcion: string | null;
  // Las descripciones de las que han ganado, para decirlo.
  readonly ganadoras: readonly string[];
}

export const PROPIEDADES_INICIALES: PropiedadesMercado = {
  descripcion: null,
  ganadoras: [],
};

export interface ParametrosRecibir {
  readonly datos: DatosMercado;
}

// Paso 1: los estados. Uno por cada aspecto distinto de la tarjeta.
export enum EstadoMercadoTarjeta {
  SIN_DATOS = "SIN_DATOS", //          (no se pinta)
  NO_ENCONTRADO = "NO_ENCONTRADO", //  «Mercado no disponible»

  ABIERTO = "ABIERTO", //              las selecciones, sin más
  SUSPENDIDO = "SUSPENDIDO", //        «Suspendido»
  CERRADO = "CERRADO", //              «Cerrado · pendiente de resultado»
  RESUELTO = "RESUELTO", //            «Ganó: Sí»
  ANULADO = "ANULADO", //              «Anulado · se devuelve lo apostado»
}

// A los que se llega con los datos de un mercado.
export type EstadoConDatos =
  | EstadoMercadoTarjeta.ABIERTO
  | EstadoMercadoTarjeta.SUSPENDIDO
  | EstadoMercadoTarjeta.CERRADO
  | EstadoMercadoTarjeta.RESUELTO
  | EstadoMercadoTarjeta.ANULADO;

// Lo genérico de MaquinaEstados.ts, con los estados y las propiedades de la tarjeta ya
// puestos: así el resto del fichero, el hook y las pruebas solo dicen los parámetros.
export type MaquinaInternaDeEstados = MaquinaInternaGenerica<
  EstadoMercadoTarjeta,
  PropiedadesMercado
>;

export const MAQUINA_INICIAL: MaquinaInternaDeEstados = {
  estado: EstadoMercadoTarjeta.SIN_DATOS,
  propiedades: PROPIEDADES_INICIALES,
};

// En qué estado tiene que estar la tarjeta con estos datos. Cerrado se parte en dos: sin
// ningún resultado todavía, o ya con alguno.
export function situar(datos: DatosMercado): EstadoConDatos {
  switch (datos.estado) {
    case "abierto":
      return EstadoMercadoTarjeta.ABIERTO;
    case "suspendido":
      return EstadoMercadoTarjeta.SUSPENDIDO;
    case "anulado":
      return EstadoMercadoTarjeta.ANULADO;
    case "cerrado":
      return datos.selecciones.some((s) => s.resultado !== null)
        ? EstadoMercadoTarjeta.RESUELTO
        : EstadoMercadoTarjeta.CERRADO;
  }
}

// Paso 2: las transiciones. Cada una, un objeto: nombre, origen, destino, guarda y efecto.

// La forma de una transición, la guarda y el efecto están en MaquinaEstados.ts.
export type ContextoGuarda<P> = ContextoGuardaGenerico<
  EstadoMercadoTarjeta,
  PropiedadesMercado,
  P
>;

export type ContextoEfecto<P> = ContextoEfectoGenerico<
  EstadoMercadoTarjeta,
  PropiedadesMercado,
  P
>;

export type Transicion<P> = TransicionGenerica<
  EstadoMercadoTarjeta,
  PropiedadesMercado,
  P
>;

// Grupos de estados, para el origen de las transiciones.
const ENTRADAS: readonly EstadoMercadoTarjeta[] = [
  EstadoMercadoTarjeta.SIN_DATOS,
  EstadoMercadoTarjeta.NO_ENCONTRADO,
];
// Mientras no se cierra, va y viene entre abierto y suspendido.
const VIVOS: readonly EstadoMercadoTarjeta[] = [
  ...ENTRADAS,
  EstadoMercadoTarjeta.ABIERTO,
  EstadoMercadoTarjeta.SUSPENDIDO,
];
// Cerrado ya no se reabre (contrato): solo puede llegar el resultado, o anularse.
const POR_RESOLVER: readonly EstadoMercadoTarjeta[] = [
  ...VIVOS,
  EstadoMercadoTarjeta.CERRADO,
];

// La guarda de las que llegan con datos: los datos dicen ese estado. Desde dónde se puede,
// lo dice el origen.
const toca = (c: ContextoGuarda<ParametrosRecibir>, destino: EstadoConDatos) =>
  situar(c.parametros.datos) === destino;

function anotar({
  parametros: { datos },
}: ContextoEfecto<ParametrosRecibir>): PropiedadesMercado {
  return {
    descripcion: datos.descripcion,
    ganadoras: datos.selecciones
      .filter((s) => s.resultado === "ganadora")
      .map((s) => s.descripcion),
  };
}

// Como en el botón: cada una vale desde sus orígenes y desde su propio destino, para
// actualizar lo que se pinta sin cambiar de estado (un resultado que llega después de otro,
// en RESUELTO). En abrir y suspender el destino ya está entre los orígenes; en las demás se
// añade.

export const ABRIR: Transicion<ParametrosRecibir> = {
  nombre: "abrir",
  origen: VIVOS,
  destino: EstadoMercadoTarjeta.ABIERTO,
  guarda: (c) => toca(c, EstadoMercadoTarjeta.ABIERTO),
  efecto: anotar,
};

export const SUSPENDER: Transicion<ParametrosRecibir> = {
  nombre: "suspender",
  origen: VIVOS,
  destino: EstadoMercadoTarjeta.SUSPENDIDO,
  guarda: (c) => toca(c, EstadoMercadoTarjeta.SUSPENDIDO),
  efecto: anotar,
};

export const CERRAR: Transicion<ParametrosRecibir> = {
  nombre: "cerrar",
  origen: POR_RESOLVER,
  destino: EstadoMercadoTarjeta.CERRADO,
  guarda: (c) => toca(c, EstadoMercadoTarjeta.CERRADO),
  efecto: anotar,
};

export const RESOLVER: Transicion<ParametrosRecibir> = {
  nombre: "resolver",
  origen: [...POR_RESOLVER, EstadoMercadoTarjeta.RESUELTO],
  destino: EstadoMercadoTarjeta.RESUELTO,
  guarda: (c) => toca(c, EstadoMercadoTarjeta.RESUELTO),
  efecto: anotar,
};

export const ANULAR: Transicion<ParametrosRecibir> = {
  nombre: "anular",
  origen: [...POR_RESOLVER, EstadoMercadoTarjeta.ANULADO],
  destino: EstadoMercadoTarjeta.ANULADO,
  guarda: (c) => toca(c, EstadoMercadoTarjeta.ANULADO),
  efecto: anotar,
};

// Quien busca el mercado no lo encuentra. Se olvida lo que se sabía: si vuelve, entra como
// la primera vez. También desde los finales: ya no hay nada que enseñar. Vale desde casi
// todos: origen null, y la guarda quita el único que no.
export const PERDER: Transicion<void> = {
  nombre: "perder",
  origen: null,
  destino: EstadoMercadoTarjeta.NO_ENCONTRADO,
  guarda: ({ maquina }) =>
    maquina.estado !== EstadoMercadoTarjeta.NO_ENCONTRADO,
  efecto: () => PROPIEDADES_INICIALES,
};

// Como un enum, pero de objetos: TransicionMercado.ABRIR.
export const TransicionMercado = {
  ABRIR,
  SUSPENDER,
  CERRAR,
  RESOLVER,
  ANULAR,
  PERDER,
} as const;

export type TransicionMercado =
  (typeof TransicionMercado)[keyof typeof TransicionMercado];

export const HACIA: Readonly<
  Record<EstadoConDatos, Transicion<ParametrosRecibir>>
> = {
  [EstadoMercadoTarjeta.ABIERTO]: ABRIR,
  [EstadoMercadoTarjeta.SUSPENDIDO]: SUSPENDER,
  [EstadoMercadoTarjeta.CERRADO]: CERRAR,
  [EstadoMercadoTarjeta.RESUELTO]: RESOLVER,
  [EstadoMercadoTarjeta.ANULADO]: ANULAR,
};

// Paso 3: la lógica de la máquina. Es la de cualquier máquina (MaquinaEstados.ts: sePuede y
// transicionar), con funciones puras como en el botón: sin temporizadores, no hace falta
// crearMaquina, que recuerda la máquina para los que disparan más tarde.
export { sePuede };

// Lo que transicionar le da a los efectos para disparar otra transición más tarde. Aquí
// ninguno dispara: si uno nuevo lo hiciera, se perdería en silencio (no hay máquina con
// memoria que lo recoja), y mejor que se vea.
const disparar: DispararTransicion<EstadoMercadoTarjeta, PropiedadesMercado> = (
  transicion: Transicion<never>,
) => {
  throw new Error(
    `${transicion.nombre}: los efectos de la tarjeta no pueden disparar transiciones`,
  );
};

export function transicionar<P>(
  maquina: MaquinaInternaDeEstados,
  transicion: Transicion<P>,
  parametros: P,
): MaquinaInternaDeEstados {
  return transicionarGenerica(maquina, transicion, parametros, disparar);
}

// Lo que llega de fuera, a la transición que toca. Si la máquina no deja, el dato se ignora:
// llega tarde (un mercado ya resuelto del que llega una respuesta vieja que lo dice abierto).
export function alRecibir(
  maquina: MaquinaInternaDeEstados,
  entrada: EntradaMercado,
): MaquinaInternaDeEstados {
  if (entrada.estado === "noEncontrado")
    return sePuede(maquina, PERDER, undefined)
      ? transicionar(maquina, PERDER, undefined)
      : maquina;
  const transicion = HACIA[situar(entrada)];
  const parametros = { datos: entrada };
  return sePuede(maquina, transicion, parametros)
    ? transicionar(maquina, transicion, parametros)
    : maquina;
}

// La regla de dia9.md: «¿Puedo apostar a todas las selecciones disponibles? NO». Elegir
// todas las de un mercado es cubrir todos los resultados: no es apostar. Y cuentan igual las
// que están en el boleto que aquellas a las que ya se ha apostado antes (dia9.md: apostable
// «viene condicionado por… el resto de selecciones a las que haya apostado previamente»).
//
// Así que, en un mercado abierto, se puede elegir cualquiera mientras no sea la última que
// falta por cubrir; las ya cubiertas, siempre (para quitarlas del boleto, o volver a
// apostar a ellas). Un mercado de una sola selección no tiene «todas las demás»: esa se
// puede elegir.
//
// cubiertas puede traer selecciones de otros mercados (el boleto y las apuestas enteros):
// solo cuentan las de este.
export function sePuedeElegir(
  estado: EstadoMercadoTarjeta,
  selecciones: readonly Pick<Seleccion, "id">[],
  cubiertas: readonly Id[],
  seleccionId: Id,
): boolean {
  if (estado !== EstadoMercadoTarjeta.ABIERTO) return false;
  if (cubiertas.includes(seleccionId) || selecciones.length < 2) return true;
  const deEste = selecciones.filter((s) => cubiertas.includes(s.id)).length;
  return deEste < selecciones.length - 1;
}
