// Los modelos del servicio de resguardos. Un resguardo es el papel que se lleva el jugador
// por una apuesta ya formalizada: su localizador y, línea a línea, lo que lleva escrito.
//
// El texto viene ya compuesto: qué dice un resguardo es cosa de quien conoce la apuesta
// (el paquete de estado), y el servicio solo sabe sacarlo por una impresora y guardarlo.

export interface Resguardo {
  // El identificador de la apuesta en el servidor. Es también el nombre de la copia en
  // disco: solo letras, números y guiones (ver LOCALIZADOR_VALIDO).
  readonly localizador: string;
  // De arriba abajo, tal como salen en el papel.
  readonly lineas: readonly string[];
}

// Un localizador se convierte en nombre de fichero: nada que pueda salirse de la carpeta.
export const LOCALIZADOR_VALIDO = /^[A-Za-z0-9-]{1,64}$/;

export interface ResguardoEmitido {
  readonly localizador: string;
  // Por dónde ha salido el papel.
  readonly impresora: string;
  // Dónde ha quedado la copia de la sala.
  readonly copia: string;
  readonly emitidoEn: Date;
}

// Con qué cuenta el puesto: lo que se enseña al operador para que sepa dónde mirar.
export interface Dispositivo {
  readonly impresora: string;
  readonly carpetaDeCopias: string;
}
