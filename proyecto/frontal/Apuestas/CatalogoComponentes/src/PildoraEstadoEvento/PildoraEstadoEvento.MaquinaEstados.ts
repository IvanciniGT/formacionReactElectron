// La máquina de estados de la píldora (dia9.md), con los pasos de dia8.md, como la del
// contador. El dibujo y la explicación, en el README.md de esta carpeta.
//
// Una cosa es el estado del EVENTO, que lo manda el backend y viene de la librería de
// modelos (EstadoEvento: programado, enJuego…), y otra el estado de la PÍLDORA, uno por cada
// texto distinto que enseña. Un evento programado, o aplazado a una fecha, pasa por varios
// sin que el backend diga nada: los mueve el reloj.
import type { EstadoEvento } from "@apuestas-deportivas/catalogo-servicios-api";
import {
  crearMaquina,
  exigir,
  type ContextoEfecto as ContextoEfectoGenerico,
  type ContextoGuarda as ContextoGuardaGenerico,
  type Maquina,
  type MaquinaInternaDeEstados as MaquinaInternaGenerica,
  type Transicion as TransicionGenerica,
} from "@apuestas-deportivas/maquina-estados";

// Paso 0: los tipos. Las propiedades del componente y los parámetros de las transiciones.

// Lo que se le da a la píldora desde fuera: son sus props. O los datos del evento, o que no
// está.
export interface DatosPildora {
  readonly estado: EstadoEvento;
  readonly comienzo: Date;
  // Solo en un aplazado, si ya se sabe cuándo se jugará.
  readonly nuevoComienzo?: Date | null | undefined;
  // Cuánto va el reloj del servidor por delante del navegador. Lo calcula quien recibe los
  // datos, al recibirlos (instante del servidor - Date.now()): si lo hiciera la píldora al
  // montarse, un dato que lleva un rato en el store parecería de ahora. Sin él, la píldora
  // se fía del navegador, que puede ir mal de hora.
  readonly desfaseMs?: number | undefined;
}

export type EntradaPildora = DatosPildora | { readonly estado: "noEncontrado" };

// Las propiedades que la máquina gestiona. null mientras no hay datos.
export interface PropiedadesPildora {
  readonly comienzo: Date | null;
  readonly nuevoComienzo: Date | null;
  readonly desfaseMs: number;
  // Los minutos del texto (cuenta atrás, retraso); 0 si el texto no lleva minutos.
  readonly minutos: number;
  // El que llevará la píldora a su siguiente texto. Hay que guardarlo para pararlo.
  readonly temporizador: ReturnType<typeof setTimeout> | null;
  // Lo que se pinta. No lo calcula quien pinta: lo deja escrito cada transición, así que
  // solo cambia cuando la máquina cambia.
  readonly texto: string;
  // La fecha de la que habla el texto, para el <time datetime>; null si no habla de ninguna.
  readonly fecha: Date | null;
}

export const PROPIEDADES_INICIALES: PropiedadesPildora = {
  comienzo: null,
  nuevoComienzo: null,
  desfaseMs: 0,
  minutos: 0,
  temporizador: null,
  texto: "",
  fecha: null,
};

// Los parámetros de las transiciones. La hora va en ellos, calculada una vez por quien
// dispara: si guarda y efecto leyeran el reloj cada uno, en una frontera podrían ver horas
// distintas por un milisegundo y no ponerse de acuerdo.

// Llegan datos del backend.
export interface ParametrosRecibir {
  readonly datos: DatosPildora;
  readonly ahoraMs: number;
}

// Ir a un estado que depende de una fecha y de la hora: el de un programado según su
// comienzo, o el de un aplazado según su fecha nueva. Porque llegan datos (datos), o porque
// vence el temporizador (datos null: la fecha es la que ya se tenía).
export interface ParametrosFecha {
  readonly fechaMs: number;
  readonly ahoraMs: number;
  readonly datos: DatosPildora | null;
}

// Paso 1: los estados. Uno por cada forma de texto que puede enseñar la píldora. Dos estados
// con el mismo texto sobrarían, y un estado con dos formas de texto escondería un cambio que
// nadie programa ni prueba. Lo que varía dentro de un estado son solo los datos (la hora, los
// minutos), y eso va en las propiedades.
export enum EstadoPildora {
  // Antes de que lleguen los datos, y cuando el evento no está.
  SIN_DATOS = "SIN_DATOS", //                          (no se pinta)
  NO_ENCONTRADO = "NO_ENCONTRADO", //                  «No disponible»

  // Programado, a más de 6 horas: el texto es el día y la hora.
  OTRO_MES = "OTRO_MES", //                            «El 5 de enero a las 20:00»
  ESTE_MES = "ESTE_MES", //                            «El día 17 a las 22:00»
  ESTA_SEMANA = "ESTA_SEMANA", //                      «El domingo a las 20:00»
  MANANA = "MANANA", //                                «Mañana a las 18:00»
  HOY = "HOY", //                                      «Hoy a las 20:00»

  // Programado, a 6 horas o menos: la cuenta atrás.
  CUENTA_ATRAS_HORAS = "CUENTA_ATRAS_HORAS", //        «Empieza en 2 h 15 min»
  CUENTA_ATRAS_MINUTOS = "CUENTA_ATRAS_MINUTOS", //    «Empieza en 34 minutos»
  ULTIMO_MINUTO = "ULTIMO_MINUTO", //                  «Empieza en menos de un minuto»

  // Programado, pero ya debería haber empezado y el backend no lo ha dicho.
  DEBERIA_EMPEZAR = "DEBERIA_EMPEZAR", //              «Debería estar empezando»
  CON_RETRASO = "CON_RETRASO", //                      «Debía empezar hace 5 minutos»

  // Lo que dice el backend, tal cual.
  EN_JUEGO = "EN_JUEGO", //                            «En juego»
  INTERRUMPIDO = "INTERRUMPIDO", //                    «Interrumpido»
  FINALIZADO = "FINALIZADO", //                        «Finalizado»
  CANCELADO = "CANCELADO", //                          «Cancelado»

  // Aplazado: sin fecha, o con la fecha nueva dicha como la de un programado.
  APLAZADO = "APLAZADO", //                            «Aplazado»
  APLAZADO_HASTA_OTRO_MES = "APLAZADO_HASTA_OTRO_MES", //       «Aplazado · el 5 de enero a las 20:00»
  APLAZADO_HASTA_ESTE_MES = "APLAZADO_HASTA_ESTE_MES", //       «Aplazado · el día 17 a las 22:00»
  APLAZADO_HASTA_ESTA_SEMANA = "APLAZADO_HASTA_ESTA_SEMANA", // «Aplazado · el viernes a las 18:30»
  APLAZADO_HASTA_MANANA = "APLAZADO_HASTA_MANANA", //           «Aplazado · mañana a las 18:30»
  APLAZADO_HASTA_HOY = "APLAZADO_HASTA_HOY", //                 «Aplazado · hoy a las 18:30»

  // Final: cuando la píldora sale del DOM, para que no quede ningún temporizador vivo.
  DESTRUIDO = "DESTRUIDO",
}

// Los de un programado, que los decide el reloj.
export type EstadoDelReloj =
  | EstadoPildora.OTRO_MES
  | EstadoPildora.ESTE_MES
  | EstadoPildora.ESTA_SEMANA
  | EstadoPildora.MANANA
  | EstadoPildora.HOY
  | EstadoPildora.CUENTA_ATRAS_HORAS
  | EstadoPildora.CUENTA_ATRAS_MINUTOS
  | EstadoPildora.ULTIMO_MINUTO
  | EstadoPildora.DEBERIA_EMPEZAR
  | EstadoPildora.CON_RETRASO;

// Los de un aplazado con fecha, que los decide el calendario.
export type EstadoAplazadoHasta =
  | EstadoPildora.APLAZADO_HASTA_OTRO_MES
  | EstadoPildora.APLAZADO_HASTA_ESTE_MES
  | EstadoPildora.APLAZADO_HASTA_ESTA_SEMANA
  | EstadoPildora.APLAZADO_HASTA_MANANA
  | EstadoPildora.APLAZADO_HASTA_HOY;

// Lo genérico de maquina-estados, con los estados y las propiedades de la píldora ya
// puestos: así el resto del fichero, el hook y las pruebas solo dicen los parámetros.
export type MaquinaInternaDeEstados = MaquinaInternaGenerica<
  EstadoPildora,
  PropiedadesPildora
>;

export const MAQUINA_INICIAL: MaquinaInternaDeEstados = {
  estado: EstadoPildora.SIN_DATOS,
  propiedades: PROPIEDADES_INICIALES,
};

// Las cuentas del reloj: en qué estado está la píldora a una hora dada y cuándo cambiará su
// texto. Funciones puras: con las mismas horas dan lo mismo, así que se prueban sin
// temporizadores. Las guardas las usan para decidir, y los efectos para programar el
// siguiente cambio a su hora exacta, sin refrescar a ciegas.

export const MINUTO_MS = 60 * 1000;
const DIA_MS = 24 * 60 * MINUTO_MS;

// Desde cuánto antes de empezar se pasa a la cuenta atrás (dia9.md: 6 horas).
export const UMBRAL_CUENTA_ATRAS_MS = 6 * 60 * MINUTO_MS;

function inicioDelDia(ms: number): number {
  const dia = new Date(ms);
  dia.setHours(0, 0, 0, 0);
  return dia.getTime();
}

export function proximaMedianoche(ms: number): number {
  const dia = new Date(ms);
  dia.setHours(24, 0, 0, 0);
  return dia.getTime();
}

// Un estado para cada forma de decir un día: hoy, mañana, esta semana, este mes u otro mes.
interface PorDia<E> {
  readonly hoy: E;
  readonly manana: E;
  readonly semana: E;
  readonly mes: E;
  readonly otroMes: E;
}

// Días de calendario, no de 24 horas: a las 23:50, algo de las 00:10 ya es «mañana». El
// round absorbe los días de 23 o 25 horas de los cambios de hora. Todo en hora del
// navegador: el jugador quiere su hora, no la del servidor.
function segunElDia<E>(fechaMs: number, ahoraMs: number, tabla: PorDia<E>): E {
  const dias = Math.round(
    (inicioDelDia(fechaMs) - inicioDelDia(ahoraMs)) / DIA_MS,
  );
  if (dias === 0) return tabla.hoy;
  if (dias === 1) return tabla.manana;
  if (dias > 1 && dias < 7) return tabla.semana;
  const fecha = new Date(fechaMs);
  const ahora = new Date(ahoraMs);
  return fecha.getMonth() === ahora.getMonth() &&
    fecha.getFullYear() === ahora.getFullYear()
    ? tabla.mes
    : tabla.otroMes;
}

const PROGRAMADO_POR_DIA: PorDia<EstadoDelReloj> = {
  hoy: EstadoPildora.HOY,
  manana: EstadoPildora.MANANA,
  semana: EstadoPildora.ESTA_SEMANA,
  mes: EstadoPildora.ESTE_MES,
  otroMes: EstadoPildora.OTRO_MES,
};

const APLAZADO_POR_DIA: PorDia<EstadoAplazadoHasta> = {
  hoy: EstadoPildora.APLAZADO_HASTA_HOY,
  manana: EstadoPildora.APLAZADO_HASTA_MANANA,
  semana: EstadoPildora.APLAZADO_HASTA_ESTA_SEMANA,
  mes: EstadoPildora.APLAZADO_HASTA_ESTE_MES,
  otroMes: EstadoPildora.APLAZADO_HASTA_OTRO_MES,
};

export interface Situacion {
  readonly estado: EstadoDelReloj;
  // Los minutos que dice el texto: los que faltan en la cuenta atrás, los de retraso en
  // CON_RETRASO. 0 en los estados cuyo texto no lleva minutos.
  readonly minutos: number;
}

// El estado de un programado. La cuenta atrás redondea al minuto más cercano: con 29 min
// 59 s dice 30, que es lo que el jugador espera leer de algo que empieza «dentro de media
// hora», y por debajo de medio minuto dice «menos de un minuto». El retraso cuenta minutos
// enteros ya pasados.
export function situar(comienzoMs: number, ahoraMs: number): Situacion {
  const faltan = comienzoMs - ahoraMs;
  if (faltan <= -MINUTO_MS) {
    return {
      estado: EstadoPildora.CON_RETRASO,
      minutos: Math.floor(-faltan / MINUTO_MS),
    };
  }
  if (faltan <= 0) return { estado: EstadoPildora.DEBERIA_EMPEZAR, minutos: 0 };
  if (faltan < MINUTO_MS / 2) {
    return { estado: EstadoPildora.ULTIMO_MINUTO, minutos: 0 };
  }
  if (faltan <= UMBRAL_CUENTA_ATRAS_MS) {
    const minutos = Math.round(faltan / MINUTO_MS);
    return {
      estado:
        minutos >= 60
          ? EstadoPildora.CUENTA_ATRAS_HORAS
          : EstadoPildora.CUENTA_ATRAS_MINUTOS,
      minutos,
    };
  }
  return {
    estado: segunElDia(comienzoMs, ahoraMs, PROGRAMADO_POR_DIA),
    minutos: 0,
  };
}

// El estado de un aplazado con fecha: solo el día, sin cuenta atrás.
export function situarAplazado(
  nuevoComienzoMs: number,
  ahoraMs: number,
): EstadoAplazadoHasta {
  return segunElDia(nuevoComienzoMs, ahoraMs, APLAZADO_POR_DIA);
}

// El primer instante, después de ahoraMs, en que el texto de un programado puede ser otro;
// antes, seguro que no. En la cuenta atrás y el retraso, en ese instante cambia siempre
// (aunque sea solo de 30 a 29 minutos, sin cambiar de estado). En los del día puede que no:
// a medianoche, algo de dentro de 40 días sigue siendo OTRO_MES.
export function proximoCambio(comienzoMs: number, ahoraMs: number): number {
  const faltan = comienzoMs - ahoraMs;
  switch (situar(comienzoMs, ahoraMs).estado) {
    case EstadoPildora.CON_RETRASO:
      return comienzoMs + (Math.floor(-faltan / MINUTO_MS) + 1) * MINUTO_MS;
    case EstadoPildora.DEBERIA_EMPEZAR:
      return comienzoMs + MINUTO_MS;
    case EstadoPildora.ULTIMO_MINUTO:
      return comienzoMs;
    case EstadoPildora.CUENTA_ATRAS_HORAS:
    case EstadoPildora.CUENTA_ATRAS_MINUTOS:
      // Con faltan = (m - ½) minutos, el redondeo todavía da m: cambia 1 ms después.
      return (
        comienzoMs - (Math.round(faltan / MINUTO_MS) - 0.5) * MINUTO_MS + 1
      );
    default:
      // Por el día, cambia a medianoche; y en cualquier caso, a 6 horas de empezar.
      return Math.min(
        proximaMedianoche(ahoraMs),
        comienzoMs - UMBRAL_CUENTA_ATRAS_MS,
      );
  }
}

// Paso 2: las transiciones. Cada una, un objeto: nombre, origen, destino, guarda y efecto.

// La forma de una transición, la guarda y el efecto están en maquina-estados.
export type ContextoGuarda<P> = ContextoGuardaGenerico<
  EstadoPildora,
  PropiedadesPildora,
  P
>;

export type ContextoEfecto<P> = ContextoEfectoGenerico<
  EstadoPildora,
  PropiedadesPildora,
  P
>;

export type Transicion<P> = TransicionGenerica<
  EstadoPildora,
  PropiedadesPildora,
  P
>;

// Los textos: todo lo que el jugador lee. Los escribe cada transición en las propiedades al
// llegar a su estado (pintar, más abajo), y por eso están aquí y no en el hook. Las fechas,
// en hora del navegador: el jugador quiere su hora, no la del servidor.
const IDIOMA = "es-ES";
const formatoHora = new Intl.DateTimeFormat(IDIOMA, {
  hour: "2-digit",
  minute: "2-digit",
});
const formatoDiaSemana = new Intl.DateTimeFormat(IDIOMA, { weekday: "long" });
const formatoDiaYMes = new Intl.DateTimeFormat(IDIOMA, {
  day: "numeric",
  month: "long",
});

const plural = (n: number, uno: string, varios: string) =>
  `${n} ${n === 1 ? uno : varios}`;

const hora = (fecha: Date) => formatoHora.format(fecha);
const diaSemana = (fecha: Date) => formatoDiaSemana.format(fecha);
const diaYMes = (fecha: Date) => formatoDiaYMes.format(fecha);

const comienzo = (p: PropiedadesPildora) => exigir(p.comienzo, "comienzo");
const nuevo = (p: PropiedadesPildora) => exigir(p.nuevoComienzo, "fecha nueva");

// Un texto por estado, con los datos que haya en las propiedades. Record y no un switch: un estado
// nuevo no compila hasta que alguien decida qué pone.
const TEXTO: Record<EstadoPildora, (p: PropiedadesPildora) => string> = {
  [EstadoPildora.SIN_DATOS]: () => "",
  [EstadoPildora.NO_ENCONTRADO]: () => "No disponible",

  [EstadoPildora.OTRO_MES]: (p) =>
    `El ${diaYMes(comienzo(p))} a las ${hora(comienzo(p))}`,
  [EstadoPildora.ESTE_MES]: (p) =>
    `El día ${comienzo(p).getDate()} a las ${hora(comienzo(p))}`,
  [EstadoPildora.ESTA_SEMANA]: (p) =>
    `El ${diaSemana(comienzo(p))} a las ${hora(comienzo(p))}`,
  [EstadoPildora.MANANA]: (p) => `Mañana a las ${hora(comienzo(p))}`,
  [EstadoPildora.HOY]: (p) => `Hoy a las ${hora(comienzo(p))}`,

  [EstadoPildora.CUENTA_ATRAS_HORAS]: ({ minutos }) =>
    minutos % 60 === 0
      ? `Empieza en ${plural(minutos / 60, "hora", "horas")}`
      : `Empieza en ${Math.floor(minutos / 60)} h ${minutos % 60} min`,
  [EstadoPildora.CUENTA_ATRAS_MINUTOS]: ({ minutos }) =>
    `Empieza en ${plural(minutos, "minuto", "minutos")}`,
  [EstadoPildora.ULTIMO_MINUTO]: () => "Empieza en menos de un minuto",

  [EstadoPildora.DEBERIA_EMPEZAR]: () => "Debería estar empezando",
  [EstadoPildora.CON_RETRASO]: ({ minutos }) =>
    `Debía empezar hace ${plural(minutos, "minuto", "minutos")}`,

  [EstadoPildora.EN_JUEGO]: () => "En juego",
  [EstadoPildora.INTERRUMPIDO]: () => "Interrumpido",
  [EstadoPildora.FINALIZADO]: () => "Finalizado",
  [EstadoPildora.CANCELADO]: () => "Cancelado",

  [EstadoPildora.APLAZADO]: () => "Aplazado",
  [EstadoPildora.APLAZADO_HASTA_OTRO_MES]: (p) =>
    `Aplazado · el ${diaYMes(nuevo(p))} a las ${hora(nuevo(p))}`,
  [EstadoPildora.APLAZADO_HASTA_ESTE_MES]: (p) =>
    `Aplazado · el día ${nuevo(p).getDate()} a las ${hora(nuevo(p))}`,
  [EstadoPildora.APLAZADO_HASTA_ESTA_SEMANA]: (p) =>
    `Aplazado · el ${diaSemana(nuevo(p))} a las ${hora(nuevo(p))}`,
  [EstadoPildora.APLAZADO_HASTA_MANANA]: (p) =>
    `Aplazado · mañana a las ${hora(nuevo(p))}`,
  [EstadoPildora.APLAZADO_HASTA_HOY]: (p) =>
    `Aplazado · hoy a las ${hora(nuevo(p))}`,

  [EstadoPildora.DESTRUIDO]: () => "",
};

// La fecha de la que habla el texto, para el <time datetime>: la de comienzo mientras se
// espera, la nueva en un aplazado, y ninguna cuando el texto no habla de una fecha.
function fechaDelTexto(estado: EstadoPildora, p: PropiedadesPildora) {
  switch (estado) {
    case EstadoPildora.EN_JUEGO:
    case EstadoPildora.INTERRUMPIDO:
    case EstadoPildora.FINALIZADO:
    case EstadoPildora.CANCELADO:
    case EstadoPildora.APLAZADO:
    case EstadoPildora.SIN_DATOS:
    case EstadoPildora.NO_ENCONTRADO:
    case EstadoPildora.DESTRUIDO:
      return null;
    case EstadoPildora.APLAZADO_HASTA_OTRO_MES:
    case EstadoPildora.APLAZADO_HASTA_ESTE_MES:
    case EstadoPildora.APLAZADO_HASTA_ESTA_SEMANA:
    case EstadoPildora.APLAZADO_HASTA_MANANA:
    case EstadoPildora.APLAZADO_HASTA_HOY:
      return p.nuevoComienzo;
    default:
      return p.comienzo;
  }
}

// Lo último que hace el efecto de cada transición: dejar en las propiedades el texto del
// estado al que va y la fecha de la que habla, con los datos ya puestos al día.
function pintar(
  destino: EstadoPildora,
  propiedades: PropiedadesPildora,
): PropiedadesPildora {
  return {
    ...propiedades,
    texto: TEXTO[destino](propiedades),
    fecha: fechaDelTexto(destino, propiedades),
  };
}

// La hora del servidor ahora mismo, con el desfase que se anotó con los datos.
function horaServidorAhora(propiedades: PropiedadesPildora): number {
  return Date.now() + propiedades.desfaseMs;
}

function pararTemporizador(propiedades: PropiedadesPildora) {
  if (propiedades.temporizador !== null) {
    clearTimeout(propiedades.temporizador);
  }
}

// Las propiedades con los datos recién llegados y sin temporizador: lo común a todas las
// transiciones que llegan con datos.
function anotarDatos(
  anteriores: PropiedadesPildora,
  datos: DatosPildora,
): PropiedadesPildora {
  pararTemporizador(anteriores);
  return {
    ...PROPIEDADES_INICIALES,
    comienzo: datos.comienzo,
    nuevoComienzo: datos.nuevoComienzo ?? null,
    desfaseMs: datos.desfaseMs ?? 0,
  };
}

// Grupos de estados, para el origen de las transiciones.
const ENTRADAS: readonly EstadoPildora[] = [
  EstadoPildora.SIN_DATOS,
  EstadoPildora.NO_ENCONTRADO,
];
const DEL_RELOJ: readonly EstadoPildora[] = [
  EstadoPildora.OTRO_MES,
  EstadoPildora.ESTE_MES,
  EstadoPildora.ESTA_SEMANA,
  EstadoPildora.MANANA,
  EstadoPildora.HOY,
  EstadoPildora.CUENTA_ATRAS_HORAS,
  EstadoPildora.CUENTA_ATRAS_MINUTOS,
  EstadoPildora.ULTIMO_MINUTO,
  EstadoPildora.DEBERIA_EMPEZAR,
  EstadoPildora.CON_RETRASO,
];
const APLAZADOS: readonly EstadoPildora[] = [
  EstadoPildora.APLAZADO,
  EstadoPildora.APLAZADO_HASTA_OTRO_MES,
  EstadoPildora.APLAZADO_HASTA_ESTE_MES,
  EstadoPildora.APLAZADO_HASTA_ESTA_SEMANA,
  EstadoPildora.APLAZADO_HASTA_MANANA,
  EstadoPildora.APLAZADO_HASTA_HOY,
];
// Se puede (re)programar mientras no haya empezado. También desde un aplazado: si vuelve
// a programado, vuelve a ser un evento por jugar.
const PROGRAMABLES: readonly EstadoPildora[] = [
  ...ENTRADAS,
  ...DEL_RELOJ,
  ...APLAZADOS,
];
// Los aplazados no son finales: el evento puede volver con fecha nueva.
const NO_FINALES: readonly EstadoPildora[] = [
  ...PROGRAMABLES,
  EstadoPildora.EN_JUEGO,
  EstadoPildora.INTERRUMPIDO,
];

// La guarda de las que solo dependen del estado de origen.
const siempre = () => true;

// Las transiciones del reloj, de un programado. Todas iguales salvo el destino: valen desde
// los programables, su guarda comprueba que el reloj dice ese estado, y su efecto programa el temporizador del
// siguiente cambio de texto. Valen también desde su propio estado: así cambian los minutos
// («30 minutos» → «29 minutos») sin cambiar de estado.

const tocaReloj = (
  c: ContextoGuarda<ParametrosFecha>,
  destino: EstadoDelReloj,
) => situar(c.parametros.fechaMs, c.parametros.ahoraMs).estado === destino;

function situarYProgramar({
  maquina: { propiedades },
  parametros: { fechaMs, ahoraMs, datos },
  destino,
  disparar,
}: ContextoEfecto<ParametrosFecha>): PropiedadesPildora {
  const base = datos === null ? propiedades : anotarDatos(propiedades, datos);
  return pintar(destino, {
    ...base,
    minutos: situar(fechaMs, ahoraMs).minutos,
    temporizador: setTimeout(
      () => {
        // La hora se vuelve a mirar al vencer, y no se da por hecha la prevista: un
        // temporizador puede llegar tarde (una pestaña en segundo plano).
        const ahora = horaServidorAhora(base);
        disparar(HACIA_RELOJ[situar(fechaMs, ahora).estado], {
          fechaMs,
          ahoraMs: ahora,
          datos: null,
        });
      },
      proximoCambio(fechaMs, ahoraMs) - ahoraMs,
    ),
  });
}

export const PASAR_A_OTRO_MES: Transicion<ParametrosFecha> = {
  nombre: "pasarAOtroMes",
  origen: PROGRAMABLES,
  destino: EstadoPildora.OTRO_MES,
  guarda: (c) => tocaReloj(c, EstadoPildora.OTRO_MES),
  efecto: situarYProgramar,
};

export const PASAR_A_ESTE_MES: Transicion<ParametrosFecha> = {
  nombre: "pasarAEsteMes",
  origen: PROGRAMABLES,
  destino: EstadoPildora.ESTE_MES,
  guarda: (c) => tocaReloj(c, EstadoPildora.ESTE_MES),
  efecto: situarYProgramar,
};

export const PASAR_A_ESTA_SEMANA: Transicion<ParametrosFecha> = {
  nombre: "pasarAEstaSemana",
  origen: PROGRAMABLES,
  destino: EstadoPildora.ESTA_SEMANA,
  guarda: (c) => tocaReloj(c, EstadoPildora.ESTA_SEMANA),
  efecto: situarYProgramar,
};

export const PASAR_A_MANANA: Transicion<ParametrosFecha> = {
  nombre: "pasarAManana",
  origen: PROGRAMABLES,
  destino: EstadoPildora.MANANA,
  guarda: (c) => tocaReloj(c, EstadoPildora.MANANA),
  efecto: situarYProgramar,
};

export const PASAR_A_HOY: Transicion<ParametrosFecha> = {
  nombre: "pasarAHoy",
  origen: PROGRAMABLES,
  destino: EstadoPildora.HOY,
  guarda: (c) => tocaReloj(c, EstadoPildora.HOY),
  efecto: situarYProgramar,
};

export const CONTAR_HORAS: Transicion<ParametrosFecha> = {
  nombre: "contarHoras",
  origen: PROGRAMABLES,
  destino: EstadoPildora.CUENTA_ATRAS_HORAS,
  guarda: (c) => tocaReloj(c, EstadoPildora.CUENTA_ATRAS_HORAS),
  efecto: situarYProgramar,
};

export const CONTAR_MINUTOS: Transicion<ParametrosFecha> = {
  nombre: "contarMinutos",
  origen: PROGRAMABLES,
  destino: EstadoPildora.CUENTA_ATRAS_MINUTOS,
  guarda: (c) => tocaReloj(c, EstadoPildora.CUENTA_ATRAS_MINUTOS),
  efecto: situarYProgramar,
};

export const APURAR_ULTIMO_MINUTO: Transicion<ParametrosFecha> = {
  nombre: "apurarUltimoMinuto",
  origen: PROGRAMABLES,
  destino: EstadoPildora.ULTIMO_MINUTO,
  guarda: (c) => tocaReloj(c, EstadoPildora.ULTIMO_MINUTO),
  efecto: situarYProgramar,
};

// Debería haber empezado y el backend todavía no ha dicho que empiece (dia9.md, «Debía
// comenzar hace 5 minutos»). Pasar a EN_JUEGO solo lo decide el backend.
export const LLEGAR_LA_HORA: Transicion<ParametrosFecha> = {
  nombre: "llegarLaHora",
  origen: PROGRAMABLES,
  destino: EstadoPildora.DEBERIA_EMPEZAR,
  guarda: (c) => tocaReloj(c, EstadoPildora.DEBERIA_EMPEZAR),
  efecto: situarYProgramar,
};

export const RETRASARSE: Transicion<ParametrosFecha> = {
  nombre: "retrasarse",
  origen: PROGRAMABLES,
  destino: EstadoPildora.CON_RETRASO,
  guarda: (c) => tocaReloj(c, EstadoPildora.CON_RETRASO),
  efecto: situarYProgramar,
};

// La transición que lleva a cada estado del reloj. Record: un estado nuevo no compila
// hasta que tenga la suya.
export const HACIA_RELOJ: Readonly<
  Record<EstadoDelReloj, Transicion<ParametrosFecha>>
> = {
  [EstadoPildora.OTRO_MES]: PASAR_A_OTRO_MES,
  [EstadoPildora.ESTE_MES]: PASAR_A_ESTE_MES,
  [EstadoPildora.ESTA_SEMANA]: PASAR_A_ESTA_SEMANA,
  [EstadoPildora.MANANA]: PASAR_A_MANANA,
  [EstadoPildora.HOY]: PASAR_A_HOY,
  [EstadoPildora.CUENTA_ATRAS_HORAS]: CONTAR_HORAS,
  [EstadoPildora.CUENTA_ATRAS_MINUTOS]: CONTAR_MINUTOS,
  [EstadoPildora.ULTIMO_MINUTO]: APURAR_ULTIMO_MINUTO,
  [EstadoPildora.DEBERIA_EMPEZAR]: LLEGAR_LA_HORA,
  [EstadoPildora.CON_RETRASO]: RETRASARSE,
};

// Las que manda el backend.

const anotar = ({
  maquina,
  parametros,
  destino,
}: ContextoEfecto<ParametrosRecibir>) =>
  pintar(destino, anotarDatos(maquina.propiedades, parametros.datos));

// También desde INTERRUMPIDO: reanudar es volver a estar en juego, la misma transición
// desde otro origen.
export const EMPEZAR: Transicion<ParametrosRecibir> = {
  nombre: "empezar",
  origen: [...ENTRADAS, ...DEL_RELOJ, EstadoPildora.INTERRUMPIDO],
  destino: EstadoPildora.EN_JUEGO,
  guarda: siempre,
  efecto: anotar,
};

export const INTERRUMPIR: Transicion<ParametrosRecibir> = {
  nombre: "interrumpir",
  origen: [...ENTRADAS, EstadoPildora.EN_JUEGO],
  destino: EstadoPildora.INTERRUMPIDO,
  guarda: siempre,
  efecto: anotar,
};

export const FINALIZAR: Transicion<ParametrosRecibir> = {
  nombre: "finalizar",
  origen: [...ENTRADAS, EstadoPildora.EN_JUEGO, EstadoPildora.INTERRUMPIDO],
  destino: EstadoPildora.FINALIZADO,
  guarda: siempre,
  efecto: anotar,
};

export const CANCELAR: Transicion<ParametrosRecibir> = {
  nombre: "cancelar",
  origen: NO_FINALES,
  destino: EstadoPildora.CANCELADO,
  guarda: siempre,
  efecto: anotar,
};

// Aplazado sin fecha. También desde los aplazados con fecha: es como se pierde la fecha.
export const APLAZAR: Transicion<ParametrosRecibir> = {
  nombre: "aplazar",
  origen: NO_FINALES,
  destino: EstadoPildora.APLAZADO,
  guarda: (c) => (c.parametros.datos.nuevoComienzo ?? null) === null,
  efecto: anotar,
};

// Aplazado con fecha: la fecha nueva se dice como la de un programado («mañana a las…»), y
// a medianoche puede pasar a decirse de otra forma (de MANANA a HOY). Como las del reloj:
// todas iguales salvo el destino, y desde su propio estado también.

const tocaAplazado = (
  c: ContextoGuarda<ParametrosFecha>,
  destino: EstadoAplazadoHasta,
) =>
  // Si llegan datos, tienen que traer fecha nueva; si es el temporizador, ya la había.
  (c.parametros.datos === null ||
    (c.parametros.datos.nuevoComienzo ?? null) !== null) &&
  situarAplazado(c.parametros.fechaMs, c.parametros.ahoraMs) === destino;

function aplazarYProgramar({
  maquina: { propiedades },
  parametros: { fechaMs, ahoraMs, datos },
  destino,
  disparar,
}: ContextoEfecto<ParametrosFecha>): PropiedadesPildora {
  const base = datos === null ? propiedades : anotarDatos(propiedades, datos);
  return pintar(destino, {
    ...base,
    temporizador: setTimeout(
      () => {
        const ahora = horaServidorAhora(base);
        disparar(HACIA_APLAZADO[situarAplazado(fechaMs, ahora)], {
          fechaMs,
          ahoraMs: ahora,
          datos: null,
        });
      },
      proximaMedianoche(ahoraMs) - ahoraMs,
    ),
  });
}

export const APLAZAR_A_OTRO_MES: Transicion<ParametrosFecha> = {
  nombre: "aplazarAOtroMes",
  origen: NO_FINALES,
  destino: EstadoPildora.APLAZADO_HASTA_OTRO_MES,
  guarda: (c) => tocaAplazado(c, EstadoPildora.APLAZADO_HASTA_OTRO_MES),
  efecto: aplazarYProgramar,
};

export const APLAZAR_A_ESTE_MES: Transicion<ParametrosFecha> = {
  nombre: "aplazarAEsteMes",
  origen: NO_FINALES,
  destino: EstadoPildora.APLAZADO_HASTA_ESTE_MES,
  guarda: (c) => tocaAplazado(c, EstadoPildora.APLAZADO_HASTA_ESTE_MES),
  efecto: aplazarYProgramar,
};

export const APLAZAR_A_ESTA_SEMANA: Transicion<ParametrosFecha> = {
  nombre: "aplazarAEstaSemana",
  origen: NO_FINALES,
  destino: EstadoPildora.APLAZADO_HASTA_ESTA_SEMANA,
  guarda: (c) => tocaAplazado(c, EstadoPildora.APLAZADO_HASTA_ESTA_SEMANA),
  efecto: aplazarYProgramar,
};

export const APLAZAR_A_MANANA: Transicion<ParametrosFecha> = {
  nombre: "aplazarAManana",
  origen: NO_FINALES,
  destino: EstadoPildora.APLAZADO_HASTA_MANANA,
  guarda: (c) => tocaAplazado(c, EstadoPildora.APLAZADO_HASTA_MANANA),
  efecto: aplazarYProgramar,
};

export const APLAZAR_A_HOY: Transicion<ParametrosFecha> = {
  nombre: "aplazarAHoy",
  origen: NO_FINALES,
  destino: EstadoPildora.APLAZADO_HASTA_HOY,
  guarda: (c) => tocaAplazado(c, EstadoPildora.APLAZADO_HASTA_HOY),
  efecto: aplazarYProgramar,
};

export const HACIA_APLAZADO: Readonly<
  Record<EstadoAplazadoHasta, Transicion<ParametrosFecha>>
> = {
  [EstadoPildora.APLAZADO_HASTA_OTRO_MES]: APLAZAR_A_OTRO_MES,
  [EstadoPildora.APLAZADO_HASTA_ESTE_MES]: APLAZAR_A_ESTE_MES,
  [EstadoPildora.APLAZADO_HASTA_ESTA_SEMANA]: APLAZAR_A_ESTA_SEMANA,
  [EstadoPildora.APLAZADO_HASTA_MANANA]: APLAZAR_A_MANANA,
  [EstadoPildora.APLAZADO_HASTA_HOY]: APLAZAR_A_HOY,
};

// Las que no vienen del backend ni del reloj. Valen desde casi todos: origen null, y la
// guarda quita los pocos que no.

// Quien busca el evento no lo encuentra (o ha dejado de estar). Se olvida lo que se sabía:
// si vuelve, entra como la primera vez.
export const PERDER: Transicion<void> = {
  nombre: "perder",
  origen: null,
  destino: EstadoPildora.NO_ENCONTRADO,
  guarda: ({ maquina }) =>
    maquina.estado !== EstadoPildora.NO_ENCONTRADO &&
    maquina.estado !== EstadoPildora.DESTRUIDO,
  efecto: ({ maquina: { propiedades }, destino }) => {
    pararTemporizador(propiedades);
    return pintar(destino, PROPIEDADES_INICIALES);
  },
};

export const DESTRUIR: Transicion<void> = {
  nombre: "destruir",
  origen: null,
  destino: EstadoPildora.DESTRUIDO,
  guarda: ({ maquina }) => maquina.estado !== EstadoPildora.DESTRUIDO,
  efecto: ({ maquina: { propiedades }, destino }) => {
    pararTemporizador(propiedades);
    return pintar(destino, { ...propiedades, temporizador: null });
  },
};

// Como un enum, pero de objetos: TransicionPildora.EMPEZAR.
export const TransicionPildora = {
  PASAR_A_OTRO_MES,
  PASAR_A_ESTE_MES,
  PASAR_A_ESTA_SEMANA,
  PASAR_A_MANANA,
  PASAR_A_HOY,
  CONTAR_HORAS,
  CONTAR_MINUTOS,
  APURAR_ULTIMO_MINUTO,
  LLEGAR_LA_HORA,
  RETRASARSE,
  EMPEZAR,
  INTERRUMPIR,
  FINALIZAR,
  CANCELAR,
  APLAZAR,
  APLAZAR_A_OTRO_MES,
  APLAZAR_A_ESTE_MES,
  APLAZAR_A_ESTA_SEMANA,
  APLAZAR_A_MANANA,
  APLAZAR_A_HOY,
  PERDER,
  DESTRUIR,
} as const;

export type TransicionPildora =
  (typeof TransicionPildora)[keyof typeof TransicionPildora];

// Paso 3: la lógica de la máquina. Es la de cualquier máquina (maquina-estados:
// transicionar y crearMaquina); la píldora solo dice desde dónde arranca.
export type Pildora = Maquina<EstadoPildora, PropiedadesPildora>;

export function crearPildora(
  alCambiar: (maquina: MaquinaInternaDeEstados) => void,
): Pildora {
  return crearMaquina(MAQUINA_INICIAL, alCambiar);
}
