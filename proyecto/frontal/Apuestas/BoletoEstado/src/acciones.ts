// Las operaciones del boleto, nombradas con un verbo en infinitivo, como las del catálogo.
import { createAction, nanoid } from "@reduxjs/toolkit";
import type { ApuestaValidada, LineaBoleto } from "./estado.js";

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
