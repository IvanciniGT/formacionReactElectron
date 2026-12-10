// La máquina de estados del boleto de apuesta, con los pasos de dia8.md, como la de la
// píldora. El dibujo y la explicación, en el README.md de esta carpeta.
//
// El boleto no guarda nada del negocio: las selecciones y el importe le llegan de fuera, y
// las cuentas las hace boleto-estado. Lo suyo es lo que pasa en la pantalla: cómo se dice
// la cuenta, y validar, que se hace manteniendo pulsado un botón, con su temporizador.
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
import {
  calcularCuenta,
  IMPORTE_INICIAL,
  importeVecino,
  type ApuestaValidada,
  type CuentaBoleto,
  type LineaBoleto,
  type TipoApuesta,
} from "@apuestas-deportivas/boleto-estado";

// Paso 0: los tipos. Las propiedades del componente y los parámetros de las transiciones.

// Los modelos son los del estado del boleto (boleto-estado): una línea, una apuesta. Aquí
// solo se les pone el nombre con el que los usa el componente.

// Una selección en el boleto, ya resuelta por quien se la da: el boleto no busca nada en
// el catálogo.
export type DatosLinea = Readonly<LineaBoleto>;

// Lo que se apuesta al validar: lo que recibe quien escucha onValidar. Lleva los textos del
// ticket como estaban al validar: quien lo vuelva a enseñar (el boleto guardado en la
// bandeja) no tiene que rehacerlos.
export type Apuesta = ApuestaValidada;

export type { TipoApuesta };

// Cuánto hay que mantener pulsado para validar. Lo bastante para que no sea un toque sin
// querer, y lo bastante poco para no desesperar.
export const MS_PARA_VALIDAR = 900;

// La cuenta de boleto-estado, y cómo se dice: lo que añade el componente son las palabras.
export interface Cuenta extends CuentaBoleto {
  readonly textoTipo: string;
  readonly etiquetaGanancia: string;
}

export interface PropiedadesBoleto extends Cuenta {
  // Lo que llega de fuera: las selecciones y el importe. El boleto no los cambia.
  readonly lineas: readonly DatosLinea[];
  readonly importe: number;
  // Si hay un importe mayor y uno menor al que pasar, y el boleto está para tocarse.
  readonly puedeSubir: boolean;
  readonly puedeBajar: boolean;
  // Lo que se lee en el ticket, ya con su formato: quien pinta no da formato a nada.
  readonly textoCuotaTotal: string;
  readonly textoImporte: string;
  readonly textoTotalApostado: string;
  readonly textoGanancia: string;
  // Lo que dice el botón de validar. Cambia con el estado y con lo que se puede ganar:
  // anima a pulsar enseñando el premio, y a aguantar mientras se pulsa.
  readonly textoValidar: string;
  // Cuántos boletos se han cortado ya de este rollo. Cada corte deja papel nuevo: quien
  // pinta lo usa para saber que el ticket es otro.
  readonly cortes: number;
  // El que valida cuando se ha mantenido pulsado lo suficiente. Se guarda para pararlo.
  readonly temporizador: ReturnType<typeof setTimeout> | null;
}

// Llega de fuera lo que hay ahora: todas las selecciones, y el importe.
export interface ParametrosDatos {
  readonly lineas: readonly DatosLinea[];
  readonly importe: number;
}

// Cortar el boleto validado: lo que hay fuera en ese momento, y a quién se le dice que se
// ha cortado.
export interface ParametrosCortar extends ParametrosDatos {
  readonly alCortar: () => void;
}

// A quién se le dice que el boleto se ha validado, y con qué apuesta. Lo lleva quien pulsa,
// porque validar puede llegar más tarde, cuando vence el temporizador.
export interface ParametrosValidar {
  readonly alValidar: (apuesta: Apuesta) => void;
}

// Cómo se dice una cuenta. Los números los hace boleto-estado (calcularCuenta): es regla
// del negocio, y la comparte con quien más la necesite.

const NOMBRES_COMBINADA = ["", "Simple", "Doble", "Triple"];

export function calcular(
  lineas: readonly DatosLinea[],
  importe: number,
): Cuenta {
  const cuenta = calcularCuenta(lineas, importe);
  switch (cuenta.tipo) {
    case null:
      return {
        ...cuenta,
        textoTipo: "Sin selecciones",
        etiquetaGanancia: "Puedes ganar",
      };
    case "simples":
      return {
        ...cuenta,
        textoTipo: `${lineas.length} simples`,
        etiquetaGanancia: "Ganas hasta",
      };
    case "combinada":
      return {
        ...cuenta,
        textoTipo:
          NOMBRES_COMBINADA[lineas.length] ?? `Combinada de ${lineas.length}`,
        etiquetaGanancia: "Puedes ganar",
      };
  }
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
  puedeSubir: importeVecino(IMPORTE_INICIAL, 1) !== null,
  puedeBajar: importeVecino(IMPORTE_INICIAL, -1) !== null,
  textoValidar: TEXTO_SIN_SELECCIONES,
  cortes: 0,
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
  // El importe se cambia mientras el boleto está para tocarse: ni pulsado ni validado.
  const seToca =
    destino === EstadoBoleto.VACIO || destino === EstadoBoleto.ABIERTO;
  return {
    ...cuenta,
    ...textosDe(cuenta, importe),
    lineas,
    importe,
    puedeSubir: seToca && importeVecino(importe, 1) !== null,
    puedeBajar: seToca && importeVecino(importe, -1) !== null,
    textoValidar: textoDelBoton(destino, cuenta),
    cortes: anteriores.cortes,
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

const anotarDatos = ({
  maquina: { propiedades },
  parametros: { lineas, importe },
  destino,
}: ContextoEfecto<ParametrosDatos>) =>
  conCuenta(destino, propiedades, { lineas, importe });

export const ANOTAR: Transicion<ParametrosDatos> = {
  nombre: "anotar",
  origen: SIGUE_A_LAS_SELECCIONES,
  destino: EstadoBoleto.ABIERTO,
  guarda: ({ parametros }) => parametros.lineas.length > 0,
  efecto: anotarDatos,
};

export const VACIAR: Transicion<ParametrosDatos> = {
  nombre: "vaciar",
  origen: SIGUE_A_LAS_SELECCIONES,
  destino: EstadoBoleto.VACIO,
  guarda: ({ parametros }) => parametros.lineas.length === 0,
  efecto: anotarDatos,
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
// ninguna, queda vacío; si las hay, sigue abierto con ellas.
//
// Su efecto, como el de validar, avisa hacia fuera: el boleto cortado ya no es cosa de esta
// máquina, y alguien tiene que guardarlo.
function cortarElPapel({
  maquina: { propiedades },
  parametros: { lineas, importe, alCortar },
  destino,
}: ContextoEfecto<ParametrosCortar>): PropiedadesBoleto {
  alCortar();
  return {
    ...conCuenta(destino, PROPIEDADES_INICIALES, { lineas, importe }),
    cortes: propiedades.cortes + 1,
  };
}

export const CORTAR: Transicion<ParametrosCortar> = {
  nombre: "cortar",
  origen: [EstadoBoleto.VALIDADO],
  destino: EstadoBoleto.VACIO,
  guarda: ({ parametros }) => parametros.lineas.length === 0,
  efecto: cortarElPapel,
};

export const CORTAR_Y_SEGUIR: Transicion<ParametrosCortar> = {
  nombre: "cortarYSeguir",
  origen: [EstadoBoleto.VALIDADO],
  destino: EstadoBoleto.ABIERTO,
  guarda: ({ parametros }) => parametros.lineas.length > 0,
  efecto: cortarElPapel,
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
export function alRecibir(boleto: Boleto, datos: ParametrosDatos) {
  boleto.ejecutarSiSePuede(datos.lineas.length > 0 ? ANOTAR : VACIAR, datos);
}

// Cortar el boleto validado: la transición que toca según haya o no selecciones fuera.
export function alCortar(boleto: Boleto, parametros: ParametrosCortar) {
  boleto.ejecutarSiSePuede(
    parametros.lineas.length > 0 ? CORTAR_Y_SEGUIR : CORTAR,
    parametros,
  );
}

// Para el primer render: la máquina ya con las líneas, sin esperar a que exista la de
// verdad (que nace en un efecto) y sin un fotograma vacío. Anotar no programa nada, así
// que no necesita a quién disparar.
const sinDisparar: DispararTransicion<EstadoBoleto, PropiedadesBoleto> = (
  transicion: Transicion<never>,
) => {
  throw new Error(`${transicion.nombre}: aquí no se puede disparar`);
};

export function maquinaCon(datos: ParametrosDatos): MaquinaInternaDeEstados {
  return transicionar(
    MAQUINA_INICIAL,
    datos.lineas.length > 0 ? ANOTAR : VACIAR,
    datos,
    sinDisparar,
  );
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
    textoTipo: propiedades.textoTipo,
    textoCuotaTotal: propiedades.textoCuotaTotal,
    textoImporte: propiedades.textoImporte,
    textoTotalApostado: propiedades.textoTotalApostado,
    textoGanancia: propiedades.textoGanancia,
    etiquetaGanancia: propiedades.etiquetaGanancia,
  };
}
