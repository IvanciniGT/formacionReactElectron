// La máquina de estados del boleto de apuesta, con los pasos de dia8.md, como la de la
// píldora. El dibujo y la explicación, en el README.md de esta carpeta.
//
// El boleto no elige selecciones: se eligen fuera, en las tarjetas de mercado, y le llegan
// como líneas. Lo suyo es el importe, la cuenta (qué tipo de apuesta sale, cuánto se
// apuesta, cuánto se puede ganar) y validarlo, que se hace manteniendo pulsado un botón.
import {
  crearMaquina,
  transicionar,
  type ContextoEfecto as ContextoEfectoGenerico,
  type ContextoGuarda as ContextoGuardaGenerico,
  type DispararTransicion,
  type Maquina,
  type MaquinaInternaDeEstados as MaquinaInternaGenerica,
  type Transicion as TransicionGenerica,
} from "@apuestas-deportivas/maquina-estados";

// Paso 0: los tipos. Las propiedades del componente y los parámetros de las transiciones.

// Una selección en el boleto. Lo que el boleto necesita de ella, ya resuelto por quien se
// la da: no busca nada en el catálogo.
export interface DatosLinea {
  readonly seleccionId: string;
  // Para saber si dos líneas son del mismo mercado: entonces no se pueden combinar.
  readonly mercadoId: string;
  readonly descripcion: string;
  readonly evento: string;
  readonly cuota: number;
}

// Combinada: una sola apuesta, se aciertan todas o se pierde, y las cuotas se multiplican.
// Simples: una apuesta por línea, cada una con el importe.
export type TipoApuesta = "combinada" | "simples";

// Los importes entre los que se mueve el jugador con − y +.
export const IMPORTES: readonly number[] = [1, 2, 5, 10, 20, 50, 100];
export const IMPORTE_INICIAL = 10;

// Cuánto hay que mantener pulsado para validar. Lo bastante para que no sea un toque sin
// querer, y lo bastante poco para no desesperar.
export const MS_PARA_VALIDAR = 900;

// Lo que sale de unas líneas y un importe. Lo calculan los efectos y queda en las
// propiedades: quien pinta no hace cuentas.
export interface Cuenta {
  // null con el boleto vacío.
  readonly tipo: TipoApuesta | null;
  readonly textoTipo: string;
  // Solo en una combinada: el producto de las cuotas.
  readonly cuotaTotal: number | null;
  readonly totalApostado: number;
  // Lo que se puede ganar. En simples es lo máximo: de dos del mismo mercado solo puede
  // ganar una, así que cuenta la mejor cuota de cada mercado.
  readonly ganancia: number;
  readonly etiquetaGanancia: string;
}

export interface PropiedadesBoleto extends Cuenta {
  readonly lineas: readonly DatosLinea[];
  readonly importe: number;
  // Lo que se lee en el ticket, ya con su formato: quien pinta no da formato a nada.
  readonly textoCuotaTotal: string;
  readonly textoImporte: string;
  readonly textoTotalApostado: string;
  readonly textoGanancia: string;
  // Lo que dice el botón de validar. Cambia con el estado y con lo que se puede ganar:
  // anima a pulsar enseñando el premio, y a aguantar mientras se pulsa.
  readonly textoValidar: string;
  // El que valida cuando se ha mantenido pulsado lo suficiente. Se guarda para pararlo.
  readonly temporizador: ReturnType<typeof setTimeout> | null;
}

// Lo que se apuesta al validar: lo que recibe quien escucha onValidar.
export interface Apuesta {
  readonly tipo: TipoApuesta;
  readonly lineas: readonly DatosLinea[];
  readonly importe: number;
  readonly cuotaTotal: number | null;
  readonly totalApostado: number;
  readonly ganancia: number;
}

// Llegan las líneas de fuera: las que hay ahora, todas.
export interface ParametrosLineas {
  readonly lineas: readonly DatosLinea[];
}

// A quién se le dice que el boleto se ha validado, y con qué apuesta. Lo lleva quien pulsa,
// porque validar puede llegar más tarde, cuando vence el temporizador.
export interface ParametrosValidar {
  readonly alValidar: (apuesta: Apuesta) => void;
}

// Las cuentas. Funciones puras: se prueban sin máquina.

// El dinero, al céntimo: 1,85 × 2,1 × 10 no da 38,85 en coma flotante.
const alCentimo = (euros: number) => Math.round(euros * 100) / 100;

const NOMBRES_COMBINADA = ["", "Simple", "Doble", "Triple"];

export function calcular(
  lineas: readonly DatosLinea[],
  importe: number,
): Cuenta {
  if (lineas.length === 0) {
    return {
      tipo: null,
      textoTipo: "Sin selecciones",
      cuotaTotal: null,
      totalApostado: 0,
      ganancia: 0,
      etiquetaGanancia: "Puedes ganar",
    };
  }
  // La mejor cuota de cada mercado: si hay tantas como líneas, ninguna comparte mercado.
  const mejorPorMercado = new Map<string, number>();
  for (const linea of lineas) {
    mejorPorMercado.set(
      linea.mercadoId,
      Math.max(mejorPorMercado.get(linea.mercadoId) ?? 0, linea.cuota),
    );
  }
  if (mejorPorMercado.size < lineas.length) {
    const mejores = [...mejorPorMercado.values()];
    return {
      tipo: "simples",
      textoTipo: `${lineas.length} simples`,
      cuotaTotal: null,
      totalApostado: alCentimo(importe * lineas.length),
      ganancia: alCentimo(mejores.reduce((suma, c) => suma + c * importe, 0)),
      etiquetaGanancia: "Ganas hasta",
    };
  }
  const cuotaTotal = lineas.reduce((producto, l) => producto * l.cuota, 1);
  return {
    tipo: "combinada",
    textoTipo:
      NOMBRES_COMBINADA[lineas.length] ?? `Combinada de ${lineas.length}`,
    cuotaTotal: alCentimo(cuotaTotal),
    totalApostado: importe,
    ganancia: alCentimo(cuotaTotal * importe),
    etiquetaGanancia: "Puedes ganar",
  };
}

// El importe de al lado en la lista, o null si no hay más.
export function importeVecino(importe: number, pasos: 1 | -1): number | null {
  return IMPORTES[IMPORTES.indexOf(importe) + pasos] ?? null;
}

// El dinero, como se lee. Con espacio de no separación: que «18,50» y «€» no queden en
// líneas distintas.
const formatoDinero = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const enEuros = (euros: number) => `${formatoDinero.format(euros)}\u00a0€`;

// Los textos del ticket que salen de la cuenta y del importe.
function textosDe(cuenta: Cuenta, importe: number) {
  return {
    textoCuotaTotal:
      cuenta.cuotaTotal === null
        ? ""
        : `x\u00a0${formatoDinero.format(cuenta.cuotaTotal)}`,
    textoImporte: `${importe}\u00a0€`,
    textoTotalApostado: enEuros(cuenta.totalApostado),
    textoGanancia: enEuros(cuenta.ganancia),
  };
}

// Lo que dice el botón de validar con el boleto vacío.
const TEXTO_SIN_SELECCIONES = "Elige una cuota para jugar";

export const PROPIEDADES_INICIALES: PropiedadesBoleto = {
  ...calcular([], IMPORTE_INICIAL),
  ...textosDe(calcular([], IMPORTE_INICIAL), IMPORTE_INICIAL),
  lineas: [],
  importe: IMPORTE_INICIAL,
  textoValidar: TEXTO_SIN_SELECCIONES,
  temporizador: null,
};

// Paso 1: los estados. Uno por cada momento del boleto, que es lo que cambia su aspecto y
// lo que se puede hacer con él. Que sea combinada o simples no es un estado: es una cuenta
// sobre las líneas (tipo, en las propiedades), y vale igual en ABIERTO, VALIDANDO y
// VALIDADO.
export enum EstadoBoleto {
  VACIO = "VACIO", //            «Pulsa una cuota y sale impresa aquí»
  ABIERTO = "ABIERTO", //        con líneas: se cambia el importe, se puede validar
  VALIDANDO = "VALIDANDO", //    con el botón pulsado: el sello baja, el ticket tiembla
  VALIDADO = "VALIDADO", //      sellado: ya no se toca, solo se corta para pedir otro

  // Final: cuando el boleto sale del DOM, para que no quede ningún temporizador vivo.
  DESTRUIDO = "DESTRUIDO",
}

// Lo genérico de maquina-estados, con los estados y las propiedades del boleto ya puestos.
export type MaquinaInternaDeEstados = MaquinaInternaGenerica<
  EstadoBoleto,
  PropiedadesBoleto
>;

export const MAQUINA_INICIAL: MaquinaInternaDeEstados = {
  estado: EstadoBoleto.VACIO,
  propiedades: PROPIEDADES_INICIALES,
};

// Paso 2: las transiciones. Cada una, un objeto: nombre, origen, destino, guarda y efecto.

export type ContextoGuarda<P> = ContextoGuardaGenerico<
  EstadoBoleto,
  PropiedadesBoleto,
  P
>;

export type ContextoEfecto<P> = ContextoEfectoGenerico<
  EstadoBoleto,
  PropiedadesBoleto,
  P
>;

export type Transicion<P> = TransicionGenerica<
  EstadoBoleto,
  PropiedadesBoleto,
  P
>;

function pararTemporizador(propiedades: PropiedadesBoleto) {
  if (propiedades.temporizador !== null) {
    clearTimeout(propiedades.temporizador);
  }
}

// Lo que dice el botón de validar en cada estado. Con líneas, enseña el premio; con el
// botón pulsado, pide aguantar. Validado ya no hay botón de validar.
function textoDelBoton(destino: EstadoBoleto, cuenta: Cuenta): string {
  switch (destino) {
    case EstadoBoleto.VACIO:
      return TEXTO_SIN_SELECCIONES;
    case EstadoBoleto.ABIERTO:
      return `¡Mantén pulsado y a por ${enEuros(cuenta.ganancia)}!`;
    case EstadoBoleto.VALIDANDO:
      return "¡Aguanta, aguanta…!";
    case EstadoBoleto.VALIDADO:
    case EstadoBoleto.DESTRUIDO:
      return "";
  }
}

// Lo común a casi todos los efectos: sin temporizador, con la cuenta hecha y con el texto
// del botón del estado al que se va.
function conCuenta(
  destino: EstadoBoleto,
  anteriores: PropiedadesBoleto,
  cambios: Partial<Pick<PropiedadesBoleto, "lineas" | "importe">>,
): PropiedadesBoleto {
  pararTemporizador(anteriores);
  const lineas = cambios.lineas ?? anteriores.lineas;
  const importe = cambios.importe ?? anteriores.importe;
  const cuenta = calcular(lineas, importe);
  return {
    ...cuenta,
    ...textosDe(cuenta, importe),
    lineas,
    importe,
    textoValidar: textoDelBoton(destino, cuenta),
    temporizador: null,
  };
}

// Mientras no está validado, el boleto sigue a las selecciones de fuera. También a medio
// validar: si cambian las líneas con el botón pulsado, lo que se iba a validar ya no es lo
// que se ve, así que se cancela.
const SIGUE_A_LAS_SELECCIONES: readonly EstadoBoleto[] = [
  EstadoBoleto.VACIO,
  EstadoBoleto.ABIERTO,
  EstadoBoleto.VALIDANDO,
];

const anotarLineas = ({
  maquina: { propiedades },
  parametros: { lineas },
  destino,
}: ContextoEfecto<ParametrosLineas>) =>
  conCuenta(destino, propiedades, { lineas });

export const ANOTAR: Transicion<ParametrosLineas> = {
  nombre: "anotar",
  origen: SIGUE_A_LAS_SELECCIONES,
  destino: EstadoBoleto.ABIERTO,
  guarda: ({ parametros }) => parametros.lineas.length > 0,
  efecto: anotarLineas,
};

export const VACIAR: Transicion<ParametrosLineas> = {
  nombre: "vaciar",
  origen: SIGUE_A_LAS_SELECCIONES,
  destino: EstadoBoleto.VACIO,
  guarda: ({ parametros }) => parametros.lineas.length === 0,
  efecto: anotarLineas,
};

// El importe se puede ir eligiendo antes de tener selecciones. No cambian de estado.
const CON_IMPORTE_LIBRE: readonly EstadoBoleto[] = [
  EstadoBoleto.VACIO,
  EstadoBoleto.ABIERTO,
];

export const SUBIR_IMPORTE: Transicion<void> = {
  nombre: "subirImporte",
  origen: CON_IMPORTE_LIBRE,
  destino: null,
  guarda: ({ maquina }) =>
    importeVecino(maquina.propiedades.importe, 1) !== null,
  efecto: ({ maquina: { propiedades }, destino }) =>
    conCuenta(destino, propiedades, {
      importe: importeVecino(propiedades.importe, 1) ?? propiedades.importe,
    }),
};

export const BAJAR_IMPORTE: Transicion<void> = {
  nombre: "bajarImporte",
  origen: CON_IMPORTE_LIBRE,
  destino: null,
  guarda: ({ maquina }) =>
    importeVecino(maquina.propiedades.importe, -1) !== null,
  efecto: ({ maquina: { propiedades }, destino }) =>
    conCuenta(destino, propiedades, {
      importe: importeVecino(propiedades.importe, -1) ?? propiedades.importe,
    }),
};

// Se empieza a mantener pulsado: si se aguanta MS_PARA_VALIDAR, se valida solo, y avisa a
// quien dijo el que pulsó.
export const PULSAR: Transicion<ParametrosValidar> = {
  nombre: "pulsar",
  origen: [EstadoBoleto.ABIERTO],
  destino: EstadoBoleto.VALIDANDO,
  guarda: () => true,
  efecto: ({ maquina: { propiedades }, parametros, destino, disparar }) => ({
    ...conCuenta(destino, propiedades, {}),
    temporizador: setTimeout(() => {
      disparar(VALIDAR, parametros);
    }, MS_PARA_VALIDAR),
  }),
};

// Se suelta antes de tiempo: no ha pasado nada.
export const SOLTAR: Transicion<void> = {
  nombre: "soltar",
  origen: [EstadoBoleto.VALIDANDO],
  destino: EstadoBoleto.ABIERTO,
  guarda: () => true,
  efecto: ({ maquina: { propiedades }, destino }) =>
    conCuenta(destino, propiedades, {}),
};

// También desde ABIERTO, sin esperar: con el teclado no se mantiene pulsado.
//
// Su efecto avisa de la apuesta. Como todo lo que hace un efecto hacia fuera, quien lo
// recibe no puede pedirle otra transición a esta máquina en el acto: todavía está en esta.
export const VALIDAR: Transicion<ParametrosValidar> = {
  nombre: "validar",
  origen: [EstadoBoleto.ABIERTO, EstadoBoleto.VALIDANDO],
  destino: EstadoBoleto.VALIDADO,
  guarda: () => true,
  efecto: ({ maquina, parametros, destino }) => {
    const propiedades = conCuenta(destino, maquina.propiedades, {});
    const apuesta = apuestaDe(propiedades);
    if (apuesta !== null) parametros.alValidar(apuesta);
    return propiedades;
  },
};

// El boleto validado se corta y queda uno nuevo. Mientras estaba sellado no hacía caso a
// las selecciones de fuera, así que al cortarlo se le dicen las que hay: si no hay
// ninguna, queda vacío; si las hay, sigue abierto con ellas. El importe vuelve al del
// principio.
export const CORTAR: Transicion<ParametrosLineas> = {
  nombre: "cortar",
  origen: [EstadoBoleto.VALIDADO],
  destino: EstadoBoleto.VACIO,
  guarda: ({ parametros }) => parametros.lineas.length === 0,
  efecto: () => PROPIEDADES_INICIALES,
};

export const CORTAR_Y_SEGUIR: Transicion<ParametrosLineas> = {
  nombre: "cortarYSeguir",
  origen: [EstadoBoleto.VALIDADO],
  destino: EstadoBoleto.ABIERTO,
  guarda: ({ parametros }) => parametros.lineas.length > 0,
  efecto: ({ parametros: { lineas }, destino }) =>
    conCuenta(destino, PROPIEDADES_INICIALES, { lineas }),
};

export const DESTRUIR: Transicion<void> = {
  nombre: "destruir",
  origen: null,
  destino: EstadoBoleto.DESTRUIDO,
  guarda: ({ maquina }) => maquina.estado !== EstadoBoleto.DESTRUIDO,
  efecto: ({ maquina: { propiedades } }) => {
    pararTemporizador(propiedades);
    return { ...propiedades, temporizador: null };
  },
};

// Como un enum, pero de objetos: TransicionBoleto.VALIDAR.
export const TransicionBoleto = {
  ANOTAR,
  VACIAR,
  SUBIR_IMPORTE,
  BAJAR_IMPORTE,
  PULSAR,
  SOLTAR,
  VALIDAR,
  CORTAR,
  CORTAR_Y_SEGUIR,
  DESTRUIR,
} as const;

export type TransicionBoleto =
  (typeof TransicionBoleto)[keyof typeof TransicionBoleto];

// Paso 3: la lógica de la máquina. Es la de cualquier máquina (maquina-estados). Con
// crearMaquina, como la píldora, porque el temporizador de PULSAR dispara VALIDAR cuando
// ya nadie tiene la máquina a mano.
export type Boleto = Maquina<EstadoBoleto, PropiedadesBoleto>;

export function crearBoleto(
  alCambiar: (maquina: MaquinaInternaDeEstados) => void,
): Boleto {
  return crearMaquina(MAQUINA_INICIAL, alCambiar);
}

// Lo que llega de fuera, a la transición que toca. Si la máquina no deja (ya está
// validado), se ignora: el boleto sellado no cambia.
export function alRecibir(boleto: Boleto, lineas: readonly DatosLinea[]) {
  boleto.ejecutarSiSePuede(lineas.length > 0 ? ANOTAR : VACIAR, { lineas });
}

// Cortar el boleto validado: la transición que toca según haya o no selecciones fuera.
export function alCortar(boleto: Boleto, lineas: readonly DatosLinea[]) {
  boleto.ejecutarSiSePuede(lineas.length > 0 ? CORTAR_Y_SEGUIR : CORTAR, {
    lineas,
  });
}

// Para el primer render: la máquina ya con las líneas, sin esperar a que exista la de
// verdad (que nace en un efecto) y sin un fotograma vacío. Anotar no programa nada, así
// que no necesita a quién disparar.
const sinDisparar: DispararTransicion<EstadoBoleto, PropiedadesBoleto> = (
  transicion: Transicion<never>,
) => {
  throw new Error(`${transicion.nombre}: aquí no se puede disparar`);
};

export function maquinaCon(
  lineas: readonly DatosLinea[],
): MaquinaInternaDeEstados {
  return lineas.length > 0
    ? transicionar(MAQUINA_INICIAL, ANOTAR, { lineas }, sinDisparar)
    : MAQUINA_INICIAL;
}

// La apuesta que sale de un boleto con líneas.
export function apuestaDe(propiedades: PropiedadesBoleto): Apuesta | null {
  if (propiedades.tipo === null) return null;
  return {
    tipo: propiedades.tipo,
    lineas: propiedades.lineas,
    importe: propiedades.importe,
    cuotaTotal: propiedades.cuotaTotal,
    totalApostado: propiedades.totalApostado,
    ganancia: propiedades.ganancia,
  };
}
