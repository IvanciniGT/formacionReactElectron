// Cómo se cuenta al operador lo que pasa con un resguardo. Aquí, y no en quien lo pinta:
// son los efectos los que escriben estos textos en el estado.
import type {
  Dispositivo,
  MotivoFallo,
} from "@apuestas-deportivas/resguardos-servicios-api";
import type { ResguardoDeApuesta } from "./estado.js";

// Lo que se lee de una apuesta que no tiene nada apuntado.
export const RESGUARDO_PENDIENTE: ResguardoDeApuesta = {
  fase: "pendiente",
  texto: "Sin imprimir en este puesto",
  copia: null,
  textoAccion: "Imprimir resguardo",
  sePuedeEmitir: true,
};

export const RESGUARDO_EMITIENDO: ResguardoDeApuesta = {
  fase: "emitiendo",
  texto: "Imprimiendo el resguardo…",
  copia: null,
  textoAccion: "Imprimiendo…",
  sePuedeEmitir: false,
};

export const resguardoEmitido = (
  impresora: string,
  copia: string,
): ResguardoDeApuesta => ({
  fase: "emitido",
  texto: `Resguardo impreso en «${impresora}»`,
  copia,
  textoAccion: "Reimprimir",
  sePuedeEmitir: true,
});

// Por qué no se ha podido, y qué se hace entonces. «servicio»: no hay con quién hablar.
// «apuesta»: no se puede dar un papel por una apuesta que el servidor no ha confirmado.
export type MotivoSinResguardo = MotivoFallo | "servicio" | "apuesta";

const TEXTOS_FALLO: Record<MotivoSinResguardo, string> = {
  impresora:
    "No ha salido el resguardo: revisa la impresora y vuelve a intentarlo.",
  copia:
    "El resguardo ha salido, pero no se ha podido guardar la copia de la sala.",
  resguardo: "Esta apuesta no tiene un localizador que se pueda imprimir.",
  servicio: "El puesto no responde: no se ha podido imprimir el resguardo.",
  apuesta: "La apuesta todavía no está confirmada: aún no tiene resguardo.",
};

export const resguardoFallido = (
  motivo: MotivoSinResguardo,
): ResguardoDeApuesta => ({
  // Con el papel fuera no es un fallo del todo: el jugador ya tiene su resguardo.
  fase: motivo === "copia" ? "sinCopia" : "fallido",
  texto: TEXTOS_FALLO[motivo],
  copia: null,
  textoAccion: motivo === "copia" ? "Reimprimir" : "Reintentar",
  sePuedeEmitir: true,
});

export const textoDeDispositivo = (dispositivo: Dispositivo) =>
  `Impresora: ${dispositivo.impresora} · Copias en ${dispositivo.carpetaDeCopias}`;

export const TEXTO_SIN_DISPOSITIVO =
  "No se sabe qué impresora hay: el puesto no responde.";
