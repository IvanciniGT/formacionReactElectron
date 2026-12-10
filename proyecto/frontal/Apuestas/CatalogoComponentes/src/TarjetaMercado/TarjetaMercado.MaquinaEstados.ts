// La máquina de estados de la tarjeta de un mercado (dia9.md, «Mercado?»), con los pasos de
// dia8.md, como la del botón de selección. El dibujo y la explicación, en el README.md de
// esta carpeta.
//
// La tarjeta tiene su estado (abierto, suspendido, cerrado…) y cada selección el suyo,
// en su BotonSeleccion. Lo que solo sabe la tarjeta, porque ve el mercado entero, es qué
// selecciones se pueden elegir y quién ganó. Por eso lleva ella las elegidas: elegir y
// quitar son transiciones suyas, y la regla de «nunca todas» es la guarda de elegir.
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
} from "@apuestas-deportivas/maquina-estados";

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
  // Lo del jugador, selección a selección: una entrada por cada una del mercado.
  readonly selecciones: readonly SeleccionJugador[];
}

// Lo que el jugador tiene que ver con una selección. Lo lleva la tarjeta y no cada botón
// porque apostable depende de las demás: solo se sabe viendo el mercado entero.
export interface SeleccionJugador {
  readonly id: Id;
  // Está en el boleto. Lo cambia la tarjeta al pulsar (ELEGIR, QUITAR), o quien lleve el
  // boleto, desde fuera (RECIBIR_BOLETO).
  readonly elegida: boolean;
  // Ya se apostó a ella. Solo se sabe fuera (RECIBIR_BOLETO).
  readonly apostada: boolean;
  // Se puede elegir ahora. No se calcula al pintar: lo deja escrito cada transición
  // (conApostables), porque depende del estado del mercado y de las elegidas y apostadas
  // de todas, y cualquiera de esas cosas cambia con una transición.
  readonly apostable: boolean;
}

export const PROPIEDADES_INICIALES: PropiedadesMercado = {
  descripcion: null,
  ganadoras: [],
  selecciones: [],
};

export interface ParametrosRecibir {
  readonly datos: DatosMercado;
}

// Se ha pulsado una selección.
export interface ParametrosSeleccion {
  readonly seleccionId: Id;
}

// Lo que dice de fuera quien lleva el boleto o las apuestas. Lo que no venga se queda como
// estaba: quien no pasa elegidas deja que la tarjeta las lleve sola.
export interface ParametrosBoleto {
  readonly elegidas?: readonly Id[] | undefined;
  readonly apostadas?: readonly Id[] | undefined;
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

// Lo genérico de maquina-estados, con los estados y las propiedades de la tarjeta ya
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
//
// Es la cuenta, sin máquina. La máquina la usa en conApostables para dejar escrito, en cada
// transición, cuáles se pueden elegir.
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

// Lo último que hace el efecto de cada transición: dejar escrito cuáles se pueden elegir en
// el estado al que va, con las elegidas y las apostadas ya al día. Quien pinta no calcula
// nada: lo lee.
function conApostables(
  destino: EstadoMercadoTarjeta,
  propiedades: PropiedadesMercado,
): PropiedadesMercado {
  const { selecciones } = propiedades;
  const cubiertas = selecciones
    .filter((s) => s.elegida || s.apostada)
    .map((s) => s.id);
  return {
    ...propiedades,
    selecciones: selecciones.map((s) => ({
      ...s,
      apostable: sePuedeElegir(destino, selecciones, cubiertas, s.id),
    })),
  };
}

// Las mismas selecciones, con una cambiada.
function cambiar(
  selecciones: readonly SeleccionJugador[],
  seleccionId: Id,
  cambios: Partial<SeleccionJugador>,
): readonly SeleccionJugador[] {
  return selecciones.map((s) =>
    s.id === seleccionId ? { ...s, ...cambios } : s,
  );
}

const buscar = (propiedades: PropiedadesMercado, seleccionId: Id) =>
  propiedades.selecciones.find((s) => s.id === seleccionId);

// Paso 2: las transiciones. Cada una, un objeto: nombre, origen, destino, guarda y efecto.

// La forma de una transición, la guarda y el efecto están en maquina-estados.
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

// Lo del jugador no viene con el mercado: cada selección conserva lo suyo, y las que
// aparecen nuevas entran sin elegir ni apostar.
function anotar({
  maquina: { propiedades },
  parametros: { datos },
  destino,
}: ContextoEfecto<ParametrosRecibir>): PropiedadesMercado {
  return conApostables(destino, {
    descripcion: datos.descripcion,
    ganadoras: datos.selecciones
      .filter((s) => s.resultado === "ganadora")
      .map((s) => s.descripcion),
    selecciones: datos.selecciones.map(
      ({ id }) =>
        buscar(propiedades, id) ?? {
          id,
          elegida: false,
          apostada: false,
          apostable: false,
        },
    ),
  });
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

// Quien busca el mercado no lo encuentra. Se olvida lo que se sabía, también lo del
// jugador, que va con las selecciones: si vuelve, entra como la primera vez, y quien lleve
// el boleto se lo vuelve a decir. También desde los finales: ya no hay nada que enseñar.
// Vale desde casi todos: origen null, y la guarda quita el único que no.
export const PERDER: Transicion<void> = {
  nombre: "perder",
  origen: null,
  destino: EstadoMercadoTarjeta.NO_ENCONTRADO,
  guarda: ({ maquina }) =>
    maquina.estado !== EstadoMercadoTarjeta.NO_ENCONTRADO,
  efecto: () => PROPIEDADES_INICIALES,
};

// Las del jugador: no vienen del catálogo, sino de una pulsación o de quien lleva el boleto.

// La regla de «nunca todas» es su guarda: solo se elige una que la transición anterior
// dejó como apostable.
export const ELEGIR: Transicion<ParametrosSeleccion> = {
  nombre: "elegir",
  origen: [EstadoMercadoTarjeta.ABIERTO],
  destino: EstadoMercadoTarjeta.ABIERTO,
  guarda: ({ maquina: { propiedades }, parametros: { seleccionId } }) => {
    const seleccion = buscar(propiedades, seleccionId);
    return seleccion !== undefined && seleccion.apostable && !seleccion.elegida;
  },
  efecto: ({
    maquina: { propiedades },
    parametros: { seleccionId },
    destino,
  }) =>
    conApostables(destino, {
      ...propiedades,
      selecciones: cambiar(propiedades.selecciones, seleccionId, {
        elegida: true,
      }),
    }),
};

// También con el mercado suspendido: no se puede elegir, pero sí arrepentirse. No cambia
// de estado (destino null).
export const QUITAR: Transicion<ParametrosSeleccion> = {
  nombre: "quitar",
  origen: [EstadoMercadoTarjeta.ABIERTO, EstadoMercadoTarjeta.SUSPENDIDO],
  destino: null,
  guarda: ({ maquina: { propiedades }, parametros: { seleccionId } }) =>
    buscar(propiedades, seleccionId)?.elegida === true,
  efecto: ({
    maquina: { propiedades },
    parametros: { seleccionId },
    destino,
  }) =>
    conApostables(destino, {
      ...propiedades,
      selecciones: cambiar(propiedades.selecciones, seleccionId, {
        elegida: false,
      }),
    }),
};

// Quien lleva el boleto o las apuestas dice cómo están, con sus listas de ids (pueden traer
// los de otros mercados: aquí solo se miran los de este). Sin guarda: manda él, aunque su
// lista incumpla la regla (rechazarla dejaría a la tarjeta y al boleto diciendo cosas
// distintas). La regla protege las pulsaciones, que es por donde entra el jugador.
export const RECIBIR_BOLETO: Transicion<ParametrosBoleto> = {
  nombre: "recibirBoleto",
  origen: null,
  destino: null,
  guarda: () => true,
  efecto: ({
    maquina: { propiedades },
    parametros: { elegidas, apostadas },
    destino,
  }) =>
    conApostables(destino, {
      ...propiedades,
      selecciones: propiedades.selecciones.map((s) => ({
        ...s,
        elegida: elegidas?.includes(s.id) ?? s.elegida,
        apostada: apostadas?.includes(s.id) ?? s.apostada,
      })),
    }),
};

// Como un enum, pero de objetos: TransicionMercado.ABRIR.
export const TransicionMercado = {
  ABRIR,
  SUSPENDER,
  CERRAR,
  RESOLVER,
  ANULAR,
  PERDER,
  ELEGIR,
  QUITAR,
  RECIBIR_BOLETO,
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

// Paso 3: la lógica de la máquina. Es la de cualquier máquina (maquina-estados: sePuede y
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

// Lo del jugador, igual: la transición si se puede; si no, la máquina se queda como estaba
// (y quien pregunta lo nota porque le devuelven la misma).
function siSePuede<P>(
  maquina: MaquinaInternaDeEstados,
  transicion: Transicion<P>,
  parametros: P,
): MaquinaInternaDeEstados {
  return sePuede(maquina, transicion, parametros)
    ? transicionar(maquina, transicion, parametros)
    : maquina;
}

export const alElegir = (maquina: MaquinaInternaDeEstados, seleccionId: Id) =>
  siSePuede(maquina, ELEGIR, { seleccionId });

export const alQuitar = (maquina: MaquinaInternaDeEstados, seleccionId: Id) =>
  siSePuede(maquina, QUITAR, { seleccionId });

export const alRecibirBoleto = (
  maquina: MaquinaInternaDeEstados,
  boleto: ParametrosBoleto,
) => siSePuede(maquina, RECIBIR_BOLETO, boleto);
