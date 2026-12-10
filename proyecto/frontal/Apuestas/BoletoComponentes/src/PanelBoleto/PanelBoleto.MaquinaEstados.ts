// La máquina de estados del panel del boleto, con los pasos de dia8.md. El panel no sabe de
// apuestas: sabe salir, esconderse y avisar. Sale cuando cambian las selecciones, se
// esconde solo al rato si nadie está con él, y si el jugador se va con el boleto a medias,
// sale a avisarle.
//
// Entrar y salir de la pantalla no son estados: es la animación entre OCULTO y VISIBLE, y
// la pone el CSS.
import {
  crearMaquina,
  type ContextoEfecto as ContextoEfectoGenerico,
  type ContextoGuarda as ContextoGuardaGenerico,
  type Maquina,
  type MaquinaInternaDeEstados as MaquinaInternaGenerica,
  type Transicion as TransicionGenerica,
} from "@apuestas-deportivas/maquina-estados";

// Paso 0: los tipos.

// Cuánto tarda en esconderse solo. Lo justo para ver que la selección ha entrado.
export const MS_PARA_OCULTARSE = 5000;

export interface PropiedadesPanel {
  // Cuántas selecciones hay en el boleto sin validar: sin ninguna, no hay de qué avisar.
  // null hasta que alguien lo dice por primera vez: esa primera vez, un boleto vacío no es
  // noticia.
  readonly pendientes: number | null;
  // El jugador está con el panel (el puntero encima, o el foco dentro): no se le esconde.
  readonly atendido: boolean;
  // Cuántos boletos validados siguen colgando de la impresora, sin cortar (0 o 1). Ya son
  // apuestas hechas, pero hasta que se cortan no caen a la bandeja.
  readonly colgados: number;
  // El que lo esconde. Se guarda para pararlo.
  readonly temporizador: ReturnType<typeof setTimeout> | null;
}

export const PROPIEDADES_INICIALES: PropiedadesPanel = {
  pendientes: null,
  atendido: false,
  colgados: 0,
  temporizador: null,
};

export interface ParametrosPendientes {
  readonly pendientes: number;
}

// Paso 1: los estados.
export enum EstadoPanel {
  OCULTO = "OCULTO", //      fuera de la pantalla; queda la pestaña para sacarlo
  VISIBLE = "VISIBLE", //    dentro
  AVISANDO = "AVISANDO", //  dentro, con «¿Te vas sin validar?»

  // Final: cuando sale del DOM, para que no quede ningún temporizador vivo.
  DESTRUIDO = "DESTRUIDO",
}

export type MaquinaInternaDeEstados = MaquinaInternaGenerica<
  EstadoPanel,
  PropiedadesPanel
>;

export const MAQUINA_INICIAL: MaquinaInternaDeEstados = {
  estado: EstadoPanel.OCULTO,
  propiedades: PROPIEDADES_INICIALES,
};

// Paso 2: las transiciones.

export type ContextoEfecto<P> = ContextoEfectoGenerico<
  EstadoPanel,
  PropiedadesPanel,
  P
>;

export type ContextoGuarda<P> = ContextoGuardaGenerico<
  EstadoPanel,
  PropiedadesPanel,
  P
>;

export type Transicion<P> = TransicionGenerica<
  EstadoPanel,
  PropiedadesPanel,
  P
>;

function pararTemporizador(propiedades: PropiedadesPanel) {
  if (propiedades.temporizador !== null) {
    clearTimeout(propiedades.temporizador);
  }
}

// Lo último que hace cada efecto: dejar el temporizador como toca en el estado al que va.
// Solo corre si el panel está a la vista sin más y nadie está con él; si no, parado.
function conTemporizador(
  { destino, disparar }: ContextoEfecto<unknown>,
  anteriores: PropiedadesPanel,
  cambios: Partial<
    Pick<PropiedadesPanel, "pendientes" | "atendido" | "colgados">
  >,
): PropiedadesPanel {
  pararTemporizador(anteriores);
  const propiedades = { ...anteriores, ...cambios, temporizador: null };
  if (destino !== EstadoPanel.VISIBLE || propiedades.atendido) {
    return propiedades;
  }
  return {
    ...propiedades,
    temporizador: setTimeout(() => {
      disparar(OCULTAR);
    }, MS_PARA_OCULTARSE),
  };
}

const A_LA_VISTA: readonly EstadoPanel[] = [
  EstadoPanel.VISIBLE,
  EstadoPanel.AVISANDO,
];
const VIVOS: readonly EstadoPanel[] = [EstadoPanel.OCULTO, ...A_LA_VISTA];

// Llega cuántas selecciones hay. Es noticia, y el panel sale a enseñarlo, siempre que
// cambian; salvo la primera vez que se dice, si el boleto está vacío.
const esNoticia = ({
  maquina,
  parametros,
}: ContextoGuarda<ParametrosPendientes>) =>
  maquina.propiedades.pendientes !== null || parametros.pendientes > 0;

const apuntarPendientes = (c: ContextoEfecto<ParametrosPendientes>) =>
  conTemporizador(c, c.maquina.propiedades, {
    pendientes: c.parametros.pendientes,
  });

// Sale a enseñar el cambio. Si ya estaba a la vista, la cuenta para esconderse empieza
// otra vez.
export const ENSENAR: Transicion<ParametrosPendientes> = {
  nombre: "ensenar",
  origen: [EstadoPanel.OCULTO, EstadoPanel.VISIBLE],
  destino: EstadoPanel.VISIBLE,
  guarda: esNoticia,
  efecto: apuntarPendientes,
};

// Solo lo apunta, sin mover el panel: cuando no es noticia, o cuando está avisando, que
// ya está a la vista y no se esconde hasta que el jugador responda.
export const CONTAR: Transicion<ParametrosPendientes> = {
  nombre: "contar",
  origen: VIVOS,
  destino: null,
  guarda: (c) => !esNoticia(c) || c.maquina.estado === EstadoPanel.AVISANDO,
  efecto: apuntarPendientes,
};

// Lo saca el jugador, con la pestaña.
export const MOSTRAR: Transicion<void> = {
  nombre: "mostrar",
  origen: [EstadoPanel.OCULTO, EstadoPanel.VISIBLE],
  destino: EstadoPanel.VISIBLE,
  guarda: () => true,
  efecto: (c) => conTemporizador(c, c.maquina.propiedades, {}),
};

// Se esconde: lo pide el jugador, o vence el temporizador.
export const OCULTAR: Transicion<void> = {
  nombre: "ocultar",
  origen: [EstadoPanel.VISIBLE],
  destino: EstadoPanel.OCULTO,
  guarda: () => true,
  efecto: (c) => conTemporizador(c, c.maquina.propiedades, { atendido: false }),
};

// El jugador se pone con el panel (puntero encima, foco dentro) o lo deja. No cambian de
// estado; lo que cambia es si el temporizador corre.
export const ATENDER: Transicion<void> = {
  nombre: "atender",
  origen: A_LA_VISTA,
  destino: null,
  guarda: () => true,
  efecto: (c) => conTemporizador(c, c.maquina.propiedades, { atendido: true }),
};

export const DESATENDER: Transicion<void> = {
  nombre: "desatender",
  origen: A_LA_VISTA,
  destino: null,
  guarda: () => true,
  efecto: (c) => conTemporizador(c, c.maquina.propiedades, { atendido: false }),
};

// Se ha validado el boleto, y se queda colgando; al cortarlo, deja de colgar. No mueven el
// panel: solo cambia qué apuestas enseña ya la bandeja.
export const COLGAR: Transicion<void> = {
  nombre: "colgar",
  origen: VIVOS,
  destino: null,
  guarda: () => true,
  efecto: (c) => conTemporizador(c, c.maquina.propiedades, { colgados: 1 }),
};

export const DESCOLGAR: Transicion<void> = {
  nombre: "descolgar",
  origen: VIVOS,
  destino: null,
  guarda: ({ maquina }) => maquina.propiedades.colgados > 0,
  efecto: (c) => conTemporizador(c, c.maquina.propiedades, { colgados: 0 }),
};

// El jugador se va con el boleto a medias. Con el boleto vacío no hay nada que avisar.
export const AVISAR: Transicion<void> = {
  nombre: "avisar",
  origen: [EstadoPanel.OCULTO, EstadoPanel.VISIBLE],
  destino: EstadoPanel.AVISANDO,
  guarda: ({ maquina }) => (maquina.propiedades.pendientes ?? 0) > 0,
  efecto: (c) => conTemporizador(c, c.maquina.propiedades, {}),
};

// «Me quedo»: sigue a la vista, y vuelve a correr la cuenta para esconderse.
export const QUEDARSE: Transicion<void> = {
  nombre: "quedarse",
  origen: [EstadoPanel.AVISANDO],
  destino: EstadoPanel.VISIBLE,
  guarda: () => true,
  efecto: (c) => conTemporizador(c, c.maquina.propiedades, {}),
};

// «Tirar el boleto»: se va. El boleto lo vacía quien lleva las selecciones.
export const DESCARTAR: Transicion<void> = {
  nombre: "descartar",
  origen: [EstadoPanel.AVISANDO],
  destino: EstadoPanel.OCULTO,
  guarda: () => true,
  efecto: (c) => conTemporizador(c, c.maquina.propiedades, { atendido: false }),
};

export const DESTRUIR: Transicion<void> = {
  nombre: "destruir",
  origen: VIVOS,
  destino: EstadoPanel.DESTRUIDO,
  guarda: () => true,
  efecto: (c) => conTemporizador(c, c.maquina.propiedades, {}),
};

export const TransicionPanel = {
  ENSENAR,
  CONTAR,
  MOSTRAR,
  OCULTAR,
  ATENDER,
  DESATENDER,
  COLGAR,
  DESCOLGAR,
  AVISAR,
  QUEDARSE,
  DESCARTAR,
  DESTRUIR,
} as const;

export type TransicionPanel =
  (typeof TransicionPanel)[keyof typeof TransicionPanel];

// Paso 3: la lógica. La de cualquier máquina, con memoria (crearMaquina) porque el
// temporizador dispara OCULTAR más tarde.
export type Panel = Maquina<EstadoPanel, PropiedadesPanel>;

export function crearPanel(
  alCambiar: (maquina: MaquinaInternaDeEstados) => void,
): Panel {
  return crearMaquina(MAQUINA_INICIAL, alCambiar);
}

// Lo que llega de fuera, a la transición que toca: si es noticia, sale a enseñarlo; si no,
// solo lo apunta. Las dos guardas son contrarias (salvo avisando), así que se hace una.
export function alRecibir(panel: Panel, pendientes: number) {
  const parametros = { pendientes };
  if (panel.sePuede(ENSENAR, parametros)) panel.ejecutar(ENSENAR, parametros);
  else panel.ejecutarSiSePuede(CONTAR, parametros);
}
