// Las operaciones del boleto, nombradas con un verbo en infinitivo, como las del catálogo.
import { createAction } from "@reduxjs/toolkit";
import type { LineaBoleto } from "./estado.js";

// El jugador elige una selección en un mercado. Quien la emite da la línea entera: sabe
// de qué mercado y de qué partido es.
export const elegirSeleccion = createAction<LineaBoleto>(
  "boleto/elegirSeleccion",
);

// La quita, desde el mercado o desde el boleto: por su id.
export const quitarSeleccion = createAction<string>("boleto/quitarSeleccion");

// Tira el boleto entero.
export const vaciarBoleto = createAction("boleto/vaciarBoleto");

// Ha validado el boleto: lo elegido pasa a estar apostado, y el boleto queda vacío.
export const validarBoleto = createAction("boleto/validarBoleto");
