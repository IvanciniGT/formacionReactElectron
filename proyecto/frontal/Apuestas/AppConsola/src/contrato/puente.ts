// El contrato entre la ventana y el proceso principal: lo único que las dos partes saben
// la una de la otra. Lo importan las tres (principal, puente y ventana), y por eso aquí no
// hay nada de Electron, de Node ni del DOM: solo nombres y formas.
//
// La ventana no habla con el proceso principal: habla con «window.consola», un objeto con
// estas funciones y nada más. No hay un «manda lo que quieras por el canal que quieras».
import type {
  Dispositivo,
  MotivoFallo,
  Resguardo,
} from "@apuestas-deportivas/resguardos-servicios-api";

// Cómo se llama el objeto en la ventana: window.consola.
export const NOMBRE_PUENTE = "consola";

export const CANALES = {
  consultarDispositivo: "resguardos:consultar-dispositivo",
  // Se utiliza al inicio para consultar el estado del dispositivo antes de emitir resguardos.
  emitirResguardo: "resguardos:emitir",
  // Cada vez que queramos imprimir un resguardo, usamos este canal.
} as const;

// El proceso principal le dice a la ventana dónde está el backend al crearla, como
// argumento: el puente lo lee de ahí. Es lo que en la web hace el nginx.
export const ARGUMENTO_URL_BACKEND = "--consola-url-backend=";

// Lo que cruza de un proceso a otro se copia, y en la copia una Date o un Error con su
// clase no sobreviven: el instante va en milisegundos y el fallo, como un dato más de la
// respuesta. Quien lo recibe en la ventana lo vuelve a convertir.
export interface EmitidoPorElPuente {
  readonly localizador: string;
  readonly impresora: string;
  readonly copia: string;
  readonly emitidoEnMs: number;
}

export type RespuestaEmitir =
  | { 
      readonly ok: true; 
      readonly emitido: EmitidoPorElPuente }
  | {
      readonly ok: false;
      readonly motivo: MotivoFallo;
      readonly detalle: string;
    };

export interface PuenteConsola {
  readonly urlBackend: string; // Servidor HTTP REST de mi empresa.. el que persiste los boletos en BBDD
  consultarDispositivo(): Promise<Dispositivo>;
  emitirResguardo(resguardo: Resguardo): Promise<RespuestaEmitir>;
}
