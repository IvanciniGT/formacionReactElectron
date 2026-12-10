// Lo que tiene cualquier máquina de estados con los pasos de dia8.md, sin nada de la píldora:
// la forma de una transición y la lógica que las ejecuta. Cada componente pone lo suyo (sus
// estados, sus propiedades, sus transiciones) y aquí se dice una sola vez cómo se comprueban
// y cómo se aplican.
//
// Tres tipos recorren todo el fichero:
//   E    los estados (un enum de cadenas: el estado sale en los mensajes de error)
//   Pr   las propiedades que la máquina gestiona
//   P    los parámetros de una transición (void si no lleva)

// El estado y las propiedades, juntos: una transición cambia las dos cosas a la vez.
export interface MaquinaInternaDeEstados<E extends string, Pr> {
  readonly estado: E;
  readonly propiedades: Pr;
}

// Lo que dispara un efecto por su cuenta, más tarde (un temporizador que vence). Con dos
// firmas, como ejecutar: algunas transiciones llevan parámetros y otras no.
export interface DispararTransicion<E extends string, Pr> {
  (transicion: Transicion<E, Pr, void>): void;
  <P>(transicion: Transicion<E, Pr, P>, parametros: P): void;
}

export interface ContextoGuarda<E extends string, Pr, P> {
  readonly maquina: MaquinaInternaDeEstados<E, Pr>;
  readonly parametros: P;
}

// La guarda no recibe disparar: solo pregunta, no puede provocar nada. El efecto sabe
// además a qué estado va: varias transiciones pueden compartir un mismo efecto, y lo que
// deja en las propiedades puede depender del destino.
export interface ContextoEfecto<E extends string, Pr, P> extends ContextoGuarda<
  E,
  Pr,
  P
> {
  readonly destino: E;
  readonly disparar: DispararTransicion<E, Pr>;
}

// origen dice desde qué estados vale: es el dibujo de la máquina, y por eso va aparte de la
// guarda, que mira lo demás (los parámetros, las propiedades). null = desde cualquiera.
// destino null = se queda en el estado en que esté: la transición solo cambia propiedades,
// y así una sola vale desde varios orígenes sin moverlos. El efecto devuelve las
// propiedades nuevas en vez de tocar las que recibe.
export interface Transicion<E extends string, Pr, P> {
  readonly nombre: string;
  readonly origen: readonly E[] | null;
  readonly destino: E | null;
  readonly guarda: (contexto: ContextoGuarda<E, Pr, P>) => boolean;
  readonly efecto: (contexto: ContextoEfecto<E, Pr, P>) => Pr;
}

// Para las propiedades que son null hasta que llegan los datos. Si falta una donde no puede
// faltar, mejor romper en voz alta que pintar un texto falso.
export function exigir<T>(valor: T | null, nombre: string): T {
  if (valor === null) {
    throw new Error(`Falta ${nombre}`);
  }
  return valor;
}

export function sePuede<E extends string, Pr, P>(
  maquina: MaquinaInternaDeEstados<E, Pr>,
  transicion: Transicion<E, Pr, P>,
  parametros: P,
): boolean {
  return (
    (transicion.origen === null ||
      transicion.origen.includes(maquina.estado)) &&
    transicion.guarda({ maquina, parametros })
  );
}

// Comprueba origen y guarda, ejecuta el efecto y devuelve la máquina nueva. Una transición
// no permitida es un fallo de quien la pide: se lanza para que se vea.
export function transicionar<E extends string, Pr, P>(
  maquina: MaquinaInternaDeEstados<E, Pr>,
  transicion: Transicion<E, Pr, P>,
  parametros: P,
  disparar: DispararTransicion<E, Pr>,
): MaquinaInternaDeEstados<E, Pr> {
  if (!sePuede(maquina, transicion, parametros)) {
    throw new Error(
      `${transicion.nombre} no se puede hacer desde ${maquina.estado}`,
    );
  }
  const destino = transicion.destino ?? maquina.estado;
  return {
    estado: destino,
    propiedades: transicion.efecto({ maquina, parametros, destino, disparar }),
  };
}

// La máquina con memoria: recuerda cuál es la actual, porque los efectos disparan
// transiciones más tarde, cuando ya nadie la tiene a mano.
export interface Maquina<E extends string, Pr> {
  readonly estado: E;
  readonly propiedades: Pr;
  ejecutar(transicion: Transicion<E, Pr, void>): void;
  ejecutar<P>(transicion: Transicion<E, Pr, P>, parametros: P): void;
  // Como ejecutar, pero si no se puede no hace nada, ni lanza: para quien recibe algo de
  // fuera y no sabe si a la máquina le toca hacerle caso. Quien la pide convencido de que
  // se puede usa ejecutar.
  ejecutarSiSePuede(transicion: Transicion<E, Pr, void>): void;
  ejecutarSiSePuede<P>(transicion: Transicion<E, Pr, P>, parametros: P): void;
  // Para preguntar sin ejecutar.
  sePuede<P>(transicion: Transicion<E, Pr, P>, parametros: P): boolean;
}

// Sin cola: vale mientras los efectos solo disparen más tarde (desde un temporizador),
// cuando la transición que los programó ya está aplicada. Un efecto que disparase otra en
// el acto, como el del contador al llegar al límite, necesitaría esperar a que se aplique
// la primera.
export function crearMaquina<E extends string, Pr>(
  inicial: MaquinaInternaDeEstados<E, Pr>,
  alCambiar: (maquina: MaquinaInternaDeEstados<E, Pr>) => void,
): Maquina<E, Pr> {
  let actual = inicial;

  function ejecutar(transicion: Transicion<E, Pr, void>): void;
  function ejecutar<P>(transicion: Transicion<E, Pr, P>, parametros: P): void;
  function ejecutar<P>(transicion: Transicion<E, Pr, P>, parametros?: P): void {
    // El as es seguro por las dos firmas: parametros solo falta cuando P es void.
    actual = transicionar(actual, transicion, parametros as P, ejecutar);
    alCambiar(actual);
  }

  function ejecutarSiSePuede(transicion: Transicion<E, Pr, void>): void;
  function ejecutarSiSePuede<P>(
    transicion: Transicion<E, Pr, P>,
    parametros: P,
  ): void;
  function ejecutarSiSePuede<P>(
    transicion: Transicion<E, Pr, P>,
    parametros?: P,
  ): void {
    if (sePuede(actual, transicion, parametros as P)) {
      ejecutar(transicion, parametros as P);
    }
  }

  // Getters y no valores copiados: actual se sustituye en cada transición.
  return {
    get estado() {
      return actual.estado;
    },
    get propiedades() {
      return actual.propiedades;
    },
    ejecutar,
    ejecutarSiSePuede,
    sePuede: (transicion, parametros) =>
      sePuede(actual, transicion, parametros),
  };
}
