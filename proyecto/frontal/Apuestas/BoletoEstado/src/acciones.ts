// Las operaciones del boleto, nombradas con un verbo en infinitivo, como las del catálogo.
import { createAction, nanoid } from "@reduxjs/toolkit";
import type {
  ApuestaGuardada,
  ApuestaValidada,
  JugadorDelBoleto,
  LineaBoleto,
} from "./estado.js";

// El jugador pulsa una selección de un mercado del catálogo. Es la intención: un efecto
// mira en el catálogo si se puede y hace la línea, y entonces emite elegirSeleccion.
export const elegirSeleccionDeMercado = createAction<{
  mercadoId: string;
  seleccionId: string;
}>("boleto/elegirSeleccionDeMercado");

// La selección entra en el boleto, con su línea ya hecha.
export const elegirSeleccion = createAction<LineaBoleto>(
  "boleto/elegirSeleccion",
);

// La quita, desde el mercado o desde el boleto: por su id.
export const quitarSeleccion = createAction<string>("boleto/quitarSeleccion");

// Tira el boleto entero.
export const vaciarBoleto = createAction("boleto/vaciarBoleto");

// El importe, al siguiente o al anterior de la lista.
export const subirImporte = createAction("boleto/subirImporte");
export const bajarImporte = createAction("boleto/bajarImporte");

// Ha validado el boleto, con esta apuesta: lo elegido pasa a estar apostado, la apuesta se
// guarda y queda un boleto nuevo. El id y el instante, en el prepare y no en el reducer,
// que tiene que ser puro: se ponen al despachar, que es justo al validar.
export const validarBoleto = createAction(
  "boleto/validarBoleto",
  (apuesta: ApuestaValidada) => ({
    payload: { ...apuesta, id: nanoid(), instanteMs: Date.now() },
  }),
);

// Lo que viene del servidor. Solo las emiten los efectos, y solo si al módulo se le ha dado
// un servicio.

export const solicitarJugador = createAction("boleto/solicitarJugador");
export const recibirJugador = createAction<JugadorDelBoleto>(
  "boleto/recibirJugador",
);

// Las apuestas que el jugador ya tenía hechas, al arrancar la aplicación.
export const solicitarApuestas = createAction("boleto/solicitarApuestas");
export const recibirApuestas = createAction<readonly ApuestaGuardada[]>(
  "boleto/recibirApuestas",
);

// El servidor no ha aceptado una apuesta que aquí ya se había dado por hecha: se deshace.
// Sus selecciones vuelven al boleto para que el jugador lo arregle y lo intente otra vez;
// si el motivo fue que una cuota había cambiado, vuelve ya con la de ahora.
export const rechazarApuesta = createAction<{
  id: string;
  aviso: string;
  cuotaVigente?: { seleccionId: string; cuota: number } | undefined;
}>("boleto/rechazarApuesta");

// El servidor ha aceptado la apuesta: ya tiene localizador, el identificador con el que
// la guarda él. Hasta aquí la apuesta estaba hecha solo «de palabra»: quien tenga que
// entregar algo por ella (la consola de sala imprime el resguardo) espera a esto.
export const confirmarApuesta = createAction<{
  id: string;
  localizador: string;
}>("boleto/confirmarApuesta");

export const avisar = createAction<string>("boleto/avisar");
export const descartarAviso = createAction("boleto/descartarAviso");
