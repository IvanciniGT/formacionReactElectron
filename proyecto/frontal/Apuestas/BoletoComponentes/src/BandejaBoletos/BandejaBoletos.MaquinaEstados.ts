// La máquina de estados de la bandeja de boletos guardados, con los pasos de dia8.md. La
// bandeja está vacía, o cerrada con sus resguardos, o abierta enseñando uno entero.
//
// Sin temporizadores: como el botón y la tarjeta, funciones puras, y la máquina en un
// useState del hook.
import {
  sePuede,
  transicionar as transicionarGenerica,
  type ContextoEfecto as ContextoEfectoGenerico,
  type DispararTransicion,
  type MaquinaInternaDeEstados as MaquinaInternaGenerica,
  type Transicion as TransicionGenerica,
} from "@apuestas-deportivas/maquina-estados";
import type { ApuestaGuardada } from "@apuestas-deportivas/boleto-estado";

// Paso 0: los tipos. Un boleto guardado es una ApuestaGuardada, de boleto-estado.

// Cuántos resguardos asoman. Los demás están debajo: solo se dice cuántos son.
export const RESGUARDOS_A_LA_VISTA = 3;

export interface PropiedadesBandeja {
  // Todos, el último el primero.
  readonly apuestas: readonly ApuestaGuardada[];
  // Lo que se pinta, que lo dejan hecho los efectos.
  readonly aLaVista: readonly ApuestaGuardada[];
  readonly textoDebajo: string;
  readonly titulo: string;
  // El que se está enseñando entero.
  readonly abierta: ApuestaGuardada | null;
}

export const PROPIEDADES_INICIALES: PropiedadesBandeja = {
  apuestas: [],
  aLaVista: [],
  textoDebajo: "",
  titulo: "Mis boletos",
  abierta: null,
};

export interface ParametrosApuestas {
  readonly apuestas: readonly ApuestaGuardada[];
}

export interface ParametrosAbrir {
  readonly id: string;
}

// Paso 1: los estados.
export enum EstadoBandeja {
  VACIA = "VACIA", //      (no se pinta)
  CERRADA = "CERRADA", //  los resguardos, asomando
  ABIERTA = "ABIERTA", //  uno de ellos, entero, encima de todo
}

export type MaquinaInternaDeEstados = MaquinaInternaGenerica<
  EstadoBandeja,
  PropiedadesBandeja
>;

export const MAQUINA_INICIAL: MaquinaInternaDeEstados = {
  estado: EstadoBandeja.VACIA,
  propiedades: PROPIEDADES_INICIALES,
};

// Paso 2: las transiciones.

export type ContextoEfecto<P> = ContextoEfectoGenerico<
  EstadoBandeja,
  PropiedadesBandeja,
  P
>;

export type Transicion<P> = TransicionGenerica<
  EstadoBandeja,
  PropiedadesBandeja,
  P
>;

// Lo que se pinta de una lista de boletos guardados.
function conLaLista(
  anteriores: PropiedadesBandeja,
  apuestas: readonly ApuestaGuardada[],
): PropiedadesBandeja {
  const debajo = apuestas.length - RESGUARDOS_A_LA_VISTA;
  return {
    ...anteriores,
    apuestas,
    aLaVista: apuestas.slice(0, RESGUARDOS_A_LA_VISTA),
    textoDebajo: debajo > 0 ? `y ${debajo} más debajo` : "",
    titulo:
      apuestas.length === 0
        ? "Mis boletos"
        : `Mis boletos · ${apuestas.length}`,
  };
}

const anotar = ({
  maquina: { propiedades },
  parametros: { apuestas },
}: ContextoEfecto<ParametrosApuestas>) => conLaLista(propiedades, apuestas);

// Llegan boletos guardados y la bandeja no estaba enseñando ninguno.
export const ANOTAR: Transicion<ParametrosApuestas> = {
  nombre: "anotar",
  origen: [EstadoBandeja.VACIA, EstadoBandeja.CERRADA],
  destino: EstadoBandeja.CERRADA,
  guarda: ({ parametros }) => parametros.apuestas.length > 0,
  efecto: anotar,
};

// Mientras enseña uno, la lista cambia por debajo sin cerrarlo.
export const ACTUALIZAR: Transicion<ParametrosApuestas> = {
  nombre: "actualizar",
  origen: [EstadoBandeja.ABIERTA],
  destino: null,
  guarda: ({ parametros }) => parametros.apuestas.length > 0,
  efecto: anotar,
};

// Se queda sin ninguno: también cierra el que estuviera enseñando.
export const VACIAR: Transicion<ParametrosApuestas> = {
  nombre: "vaciar",
  origen: [EstadoBandeja.CERRADA, EstadoBandeja.ABIERTA],
  destino: EstadoBandeja.VACIA,
  guarda: ({ parametros }) => parametros.apuestas.length === 0,
  efecto: () => PROPIEDADES_INICIALES,
};

// Se pulsa un resguardo. También desde ABIERTA: se cambia el que se enseña.
export const ABRIR: Transicion<ParametrosAbrir> = {
  nombre: "abrir",
  origen: [EstadoBandeja.CERRADA, EstadoBandeja.ABIERTA],
  destino: EstadoBandeja.ABIERTA,
  guarda: ({ maquina, parametros }) =>
    maquina.propiedades.apuestas.some((a) => a.id === parametros.id),
  efecto: ({ maquina: { propiedades }, parametros }) => ({
    ...propiedades,
    abierta: propiedades.apuestas.find((a) => a.id === parametros.id) ?? null,
  }),
};

export const CERRAR: Transicion<void> = {
  nombre: "cerrar",
  origen: [EstadoBandeja.ABIERTA],
  destino: EstadoBandeja.CERRADA,
  guarda: () => true,
  efecto: ({ maquina: { propiedades } }) => ({ ...propiedades, abierta: null }),
};

export const TransicionBandeja = {
  ANOTAR,
  ACTUALIZAR,
  VACIAR,
  ABRIR,
  CERRAR,
} as const;

export type TransicionBandeja =
  (typeof TransicionBandeja)[keyof typeof TransicionBandeja];

// Paso 3: la lógica. La de cualquier máquina, con funciones puras.

// Aquí ningún efecto dispara nada: si uno nuevo lo hiciera, que se vea.
const disparar: DispararTransicion<EstadoBandeja, PropiedadesBandeja> = (
  transicion: Transicion<never>,
) => {
  throw new Error(
    `${transicion.nombre}: los efectos de la bandeja no pueden disparar transiciones`,
  );
};

export function transicionar<P>(
  maquina: MaquinaInternaDeEstados,
  transicion: Transicion<P>,
  parametros: P,
): MaquinaInternaDeEstados {
  return transicionarGenerica(maquina, transicion, parametros, disparar);
}

// La transición si se puede; si no, la máquina se queda como estaba.
function siSePuede<P>(
  maquina: MaquinaInternaDeEstados,
  transicion: Transicion<P>,
  parametros: P,
): MaquinaInternaDeEstados {
  return sePuede(maquina, transicion, parametros)
    ? transicionar(maquina, transicion, parametros)
    : maquina;
}

// Lo que llega de fuera, a la transición que toca. Solo una de las tres se puede: vaciar
// pide que no haya ninguno, y las otras dos se reparten los estados.
export function alRecibir(
  maquina: MaquinaInternaDeEstados,
  apuestas: readonly ApuestaGuardada[],
): MaquinaInternaDeEstados {
  const parametros = { apuestas };
  return [VACIAR, ACTUALIZAR, ANOTAR].reduce(
    (m, transicion) =>
      m === maquina ? siSePuede(m, transicion, parametros) : m,
    maquina,
  );
}

export const alAbrir = (maquina: MaquinaInternaDeEstados, id: string) =>
  siSePuede(maquina, ABRIR, { id });

export const alCerrar = (maquina: MaquinaInternaDeEstados) =>
  siSePuede(maquina, CERRAR, undefined);
