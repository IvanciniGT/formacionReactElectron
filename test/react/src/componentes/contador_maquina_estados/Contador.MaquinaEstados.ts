
// Paso 0: Definir un tipo con las propiedades del componente, como el estado actual y cualquier otra propiedad relevante.
//         Definir tipos adicionales:
//         Para los parametros de las transiciones.
//         Eventos que pueden disparar las transiciones (que se reciben como parametros de otras transiciones)

// Los avisos que el contador da a quien lo usa. Se nombran por lo que YA ha pasado
// (participio), no por lo que se pide: el que escucha no decide nada, solo se entera.
// Un tipo por evento para que quien escuche pueda declarar su manejador con su nombre
// propio, y para que si un evento empieza a llevar datos cambie en un solo sitio.
export type ConteoIniciado              = () => void;
export type ValorActualIncrementado     = (valorActual: number) => void;
export type ConteoFinalizado            = () => void;
export type ConteoReiniciado            = () => void;
export type ConteoPausado               = () => void;
export type ConteoReanudado             = () => void;
export type ConteoDestruido             = () => void;

// Todos opcionales: a quien use el contador puede no interesarle ninguno.
export interface EventosContador {
  readonly onConteoIniciado?:          ConteoIniciado;
  readonly onValorActualIncrementado?: ValorActualIncrementado;
  readonly onConteoFinalizado?:        ConteoFinalizado;
  readonly onConteoReiniciado?:        ConteoReiniciado;
  readonly onConteoPausado?:           ConteoPausado;
  readonly onConteoReanudado?:         ConteoReanudado;
  readonly onConteoDestruido?:         ConteoDestruido;
}

// Solo iniciarConteo recibe datos de fuera; el resto de transiciones trabajan con lo que
// la máquina ya guarda. Es la decisión funcional de las notas: el límite y el incremento
// se fijan al empezar y no se tocan mientras cuenta.
export interface ParametrosIniciarConteo extends EventosContador {
  readonly limiteMaximo:            number;
  readonly incremento:              number;
  readonly intervaloDeIncrementoMs: number;
}

// Las propiedades que la máquina gestiona. null es el «None» de las notas: mientras está
// ESPERANDO todavía nadie ha dicho hasta dónde contar, y un 0 mentiría (parecería un
// límite real). readonly porque solo la máquina las cambia, y lo hace creando un objeto
// nuevo, que es lo que más adelante necesitará un reducer.
export interface PropiedadesContador {
  readonly valorActual:              number | null;
  readonly limiteMaximo:             number | null;
  readonly incremento:               number | null;
  readonly intervaloDeIncrementoMs:  number | null;
  // Hay que guardarlo para poder pararlo al pausar o al finalizar.
  readonly temporizadorDeIncremento: ReturnType<typeof setInterval> | null;
  // Llegan en iniciarConteo pero se disparan en transiciones posteriores (pausar,
  // finalizar…), así que la máquina tiene que recordarlas.
  readonly eventos:                  EventosContador;
}

export const PROPIEDADES_INICIALES: PropiedadesContador = {
  valorActual:              null,
  limiteMaximo:             null,
  incremento:               null,
  intervaloDeIncrementoMs:  null,
  temporizadorDeIncremento: null,
  eventos:                  {},
};

// Paso 1: Definir los estados... como una enumeración, donde: Cada valor es un string, representando un estado posible del componente.

// Valores string y no numéricos: en la consola, en las DevTools y en un data-estado del
// HTML se lee «CONTANDO», no un 1 que obliga a ir a mirar el enumerado.
export enum EstadoContador {
  ESPERANDO = "ESPERANDO",
  CONTANDO  = "CONTANDO",
  PAUSADO   = "PAUSADO",
  ACABADO   = "ACABADO",
  // Final: no sale ninguna transición de él. Es donde acaba la máquina cuando su
  // componente sale del DOM, para que nada siga vivo (el temporizador) sin nadie mirando.
  DESTRUIDO = "DESTRUIDO",
}

// Lo que las notas llaman el ESTADO del componente: la situación en la que está más las
// propiedades que la máquina gestiona. Van juntos porque una transición cambia las dos
// cosas a la vez, y si viajasen por separado podrían quedar desacompasadas.
export interface MaquinaInternaDeEstados {
  readonly estado:      EstadoContador;
  readonly propiedades: PropiedadesContador;
}

export const MAQUINA_INICIAL: MaquinaInternaDeEstados = {
  estado:      EstadoContador.ESPERANDO,
  propiedades: PROPIEDADES_INICIALES,
};

// Paso 2: Definirlas transiciones, como otra enumeración, donde: Cada valor es un objeto js
//         Que tiene muchas cosas dentro: nombre, los parametros, estado origen, estado destino, guardas, efectos

// Las transiciones que otra dispara por su cuenta (el temporizador que incrementa, el
// incremento que llega al límite) no llevan parámetros: lo que necesitan ya está en las
// propiedades. Quien las ejecute tiene que encolarlas para después de aplicar la actual,
// porque si corriesen en mitad del efecto verían el contador todavía sin cambiar.
export type DispararTransicion = (transicion: Transicion<void>) => void;

export interface ContextoGuarda<P> {
  readonly maquina:    MaquinaInternaDeEstados;
  readonly parametros: P;
}

// La guarda no recibe disparar: solo pregunta, no puede provocar nada.
export interface ContextoEfecto<P> extends ContextoGuarda<P> {
  readonly disparar: DispararTransicion;
}

// El efecto devuelve las propiedades nuevas en vez de tocar las que recibe: así quien
// ejecuta la máquina las aplica a la vez que cambia el estado, y nunca hay un momento con
// el estado nuevo y las propiedades viejas.
//
// origen null = vale desde cualquier estado. Para destruir, que se puede desde todos,
// evita escribir la misma transición una vez por estado; si hay que excluir alguno, lo
// hace su guarda.
export interface Transicion<P> {
  readonly nombre:  string;
  readonly origen:  EstadoContador | null;
  readonly destino: EstadoContador;
  readonly guarda:  (contexto: ContextoGuarda<P>) => boolean;
  readonly efecto:  (contexto: ContextoEfecto<P>) => PropiedadesContador;
}

// En CONTANDO y PAUSADO estas propiedades nunca son null, pero TypeScript no puede saberlo.
// Mejor romper en voz alta que tapar el null con un 0 que haría contar mal sin avisar.
function exigir<T>(valor: T | null, nombre: string): T {
  if (valor === null) {
    throw new Error(`El contador no tiene ${nombre}`);
  }
  return valor;
}

function arrancarTemporizador(intervaloMs: number, disparar: DispararTransicion) {
  return setInterval(() => disparar(INCREMENTAR_VALOR_ACTUAL), intervaloMs);
}

// Cada constante lleva su tipo escrito, Transicion<sus parámetros>: es lo que impide
// iniciar el conteo sin límite o pausarlo pasándole parámetros.
export const INICIAR_CONTEO: Transicion<ParametrosIniciarConteo> = {
  nombre:  "iniciarConteo",
  origen:  EstadoContador.ESPERANDO,
  destino: EstadoContador.CONTANDO,
  guarda:  ({ parametros }) =>
    parametros.limiteMaximo            > 0 &&
    parametros.incremento              > 0 &&
    parametros.intervaloDeIncrementoMs > 0,
  efecto:  ({ parametros, disparar }) => {
    const { limiteMaximo, incremento, intervaloDeIncrementoMs, ...eventos } = parametros;
    const propiedades: PropiedadesContador = {
      valorActual:              0,
      limiteMaximo,
      incremento,
      intervaloDeIncrementoMs,
      temporizadorDeIncremento: arrancarTemporizador(intervaloDeIncrementoMs, disparar),
      eventos,
    };
    eventos.onConteoIniciado?.();
    return propiedades;
  },
};

export const INCREMENTAR_VALOR_ACTUAL: Transicion<void> = {
  nombre:  "incrementarValorActual",
  origen:  EstadoContador.CONTANDO,
  destino: EstadoContador.CONTANDO,
  guarda:  ({ maquina: { propiedades } }) =>
    exigir(propiedades.valorActual, "valor actual") < exigir(propiedades.limiteMaximo, "límite máximo"),
  efecto:  ({ maquina: { propiedades }, disparar }) => {
    const limiteMaximo = exigir(propiedades.limiteMaximo, "límite máximo");
    // Sin el tope, un incremento que no divide al límite se lo salta (de 9 a 12 con
    // límite 10), y finalizarConteo, que exige llegar justo al límite, no se cumpliría nunca.
    const valorActual = Math.min(
      exigir(propiedades.valorActual, "valor actual") + exigir(propiedades.incremento, "incremento"),
      limiteMaximo,
    );
    propiedades.eventos.onValorActualIncrementado?.(valorActual);
    if (valorActual >= limiteMaximo) {
      disparar(FINALIZAR_CONTEO);
    }
    return { ...propiedades, valorActual };
  },
};

export const FINALIZAR_CONTEO: Transicion<void> = {
  nombre:  "finalizarConteo",
  origen:  EstadoContador.CONTANDO,
  destino: EstadoContador.ACABADO,
  guarda:  ({ maquina: { propiedades } }) =>
    propiedades.valorActual === propiedades.limiteMaximo,
  efecto:  ({ maquina: { propiedades } }) => {
    clearInterval(exigir(propiedades.temporizadorDeIncremento, "temporizador"));
    propiedades.eventos.onConteoFinalizado?.();
    return { ...propiedades, temporizadorDeIncremento: null };
  },
};

export const REINICIAR_CONTEO: Transicion<void> = {
  nombre:  "reiniciarConteo",
  origen:  EstadoContador.ACABADO,
  destino: EstadoContador.ESPERANDO,
  guarda:  () => true,
  // Se avisa con los eventos de antes de borrarlos: después de volver a las propiedades
  // iniciales ya no habría a quién avisar.
  efecto:  ({ maquina: { propiedades } }) => {
    propiedades.eventos.onConteoReiniciado?.();
    return PROPIEDADES_INICIALES;
  },
};

export const PAUSAR_CONTEO: Transicion<void> = {
  nombre:  "pausarConteo",
  origen:  EstadoContador.CONTANDO,
  destino: EstadoContador.PAUSADO,
  guarda:  () => true,
  efecto:  ({ maquina: { propiedades } }) => {
    clearInterval(exigir(propiedades.temporizadorDeIncremento, "temporizador"));
    propiedades.eventos.onConteoPausado?.();
    return { ...propiedades, temporizadorDeIncremento: null };
  },
};

export const REANUDAR_CONTEO: Transicion<void> = {
  nombre:  "reanudarConteo",
  origen:  EstadoContador.PAUSADO,
  destino: EstadoContador.CONTANDO,
  guarda:  () => true,
  efecto:  ({ maquina: { propiedades }, disparar }) => {
    const temporizadorDeIncremento = arrancarTemporizador(
      exigir(propiedades.intervaloDeIncrementoMs, "intervalo de incremento"),
      disparar,
    );
    propiedades.eventos.onConteoReanudado?.();
    return { ...propiedades, temporizadorDeIncremento };
  },
};

export const DESTRUIR_CONTEO: Transicion<void> = {
  nombre:  "destruirConteo",
  origen:  null,
  destino: EstadoContador.DESTRUIDO,
  // Desde cualquier estado menos el propio: destruir dos veces es un fallo de quien lo pide.
  guarda:  ({ maquina }) => maquina.estado !== EstadoContador.DESTRUIDO,
  efecto:  ({ maquina: { propiedades } }) => {
    // Solo CONTANDO tiene temporizador; desde los demás estados no hay nada que parar.
    if (propiedades.temporizadorDeIncremento !== null) {
      clearInterval(propiedades.temporizadorDeIncremento);
    }
    propiedades.eventos.onConteoDestruido?.();
    return { ...propiedades, temporizadorDeIncremento: null };
  },
};

// Un enum de TypeScript solo admite valores number o string, no objetos. Un objeto
// congelado con as const hace el mismo papel: TransicionContador.PAUSAR_CONTEO se escribe
// igual que un enum, y cada clave conserva el tipo exacto de su transición.
export const TransicionContador = {
  INICIAR_CONTEO,
  INCREMENTAR_VALOR_ACTUAL,
  FINALIZAR_CONTEO,
  REINICIAR_CONTEO,
  PAUSAR_CONTEO,
  REANUDAR_CONTEO,
  DESTRUIR_CONTEO,
} as const;

// Mismo nombre para el valor y para el tipo, como hace un enum de verdad: TransicionContador
// como tipo es «cualquiera de las siete».
export type TransicionContador = (typeof TransicionContador)[keyof typeof TransicionContador];

// Paso 3: Implementar la lógica de la máquina de estados, donde: 
//         - Se define una función que recibe la transición a ejecutar
//         - Los parametros requeridos para esa transición
//         - El estado actual del componente
//         y se encarga de verificar las guardas y ejecutar los efectos correspondientes.

// Un paso de la máquina: comprueba que la transición sale del estado en el que está el
// contador, que su guarda la deja pasar, ejecuta el efecto y devuelve la máquina nueva.
// No guarda nada: quien la llama decide qué hacer con el resultado.
export function transicionar<P>(
  maquina:    MaquinaInternaDeEstados,
  transicion: Transicion<P>,
  parametros: P,
  disparar:   DispararTransicion,
): MaquinaInternaDeEstados {
  // Una transición no permitida es un fallo de quien la pide (pausar algo que no cuenta),
  // no un caso normal: se lanza para que se vea, en vez de ignorarla en silencio.
  if (transicion.origen !== null && maquina.estado !== transicion.origen) {
    throw new Error(`${transicion.nombre} no se puede hacer desde ${maquina.estado}`);
  }
  if (!transicion.guarda({ maquina, parametros })) {
    throw new Error(`${transicion.nombre}: la guarda no lo permite`);
  }
  return {
    estado:      transicion.destino,
    propiedades: transicion.efecto({ maquina, parametros, disparar }),
  };
}

// readonly: desde fuera se leen, pero solo cambian ejecutando transiciones.
export interface Contador {
  readonly estado:      EstadoContador;
  readonly propiedades: PropiedadesContador;
  // Dos firmas porque TypeScript no deja omitir un parámetro de tipo genérico aunque acabe
  // siendo void: sin la primera habría que escribir ejecutar(PAUSAR_CONTEO, undefined).
  ejecutar(transicion: Transicion<void>): void;
  ejecutar<P>(transicion: Transicion<P>, parametros: P): void;
}

// transicionar no basta solo: el temporizador dispara transiciones más tarde, cuando ya
// nadie tiene a mano el contador, y alguien tiene que recordar cuál es el actual. Este es
// ese alguien. alCambiar es por donde se enterará React para volver a pintar.
export function crearContador(alCambiar: (maquina: MaquinaInternaDeEstados) => void): Contador {
  let actual: MaquinaInternaDeEstados = MAQUINA_INICIAL;
  const pendientes: Array<() => void> = [];
  let procesando = false;

  // Cola y no llamada directa: lo que pide un efecto (finalizar al llegar al límite) tiene
  // que correr cuando su transición ya se ha aplicado, o vería el contador de antes y su
  // guarda fallaría.
  function ejecutar(transicion: Transicion<void>): void;
  function ejecutar<P>(transicion: Transicion<P>, parametros: P): void;
  function ejecutar<P>(transicion: Transicion<P>, parametros?: P): void {
    pendientes.push(() => {
      // El as es seguro por las dos firmas de arriba: parametros solo falta cuando P es void.
      actual = transicionar(actual, transicion, parametros as P, disparar);
      alCambiar(actual);
    });
    if (procesando) {
      return;
    }
    procesando = true;
    try {
      while (pendientes.length > 0) {
        pendientes.shift()!();
      }
    } finally {
      // Si una transición revienta, lo que dependía de ella ya no tiene sentido; y la
      // máquina tiene que poder volver a usarse.
      pendientes.length = 0;
      procesando = false;
    }
  }

  function disparar(transicion: Transicion<void>): void {
    ejecutar(transicion);
  }

  // Getters y no valores copiados: actual se sustituye en cada transición, y una copia
  // hecha aquí se quedaría para siempre en ESPERANDO.
  return {
    get estado()      { return actual.estado; },
    get propiedades() { return actual.propiedades; },
    ejecutar,
  };
}
