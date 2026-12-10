// Lo que se lee del slice «boleto». Los que construyen una lista nueva van con
// createSelector: mientras el estado no cambie, dan la misma lista y nadie se repinta.
import { createSelector } from "@reduxjs/toolkit";
import { inicialBoleto, type EstadoBoleto } from "./estado.js";

// Lo que tiene que tener un store para usar estos selectores. La clave puede faltar: un
// slice recién inyectado no aparece en el estado hasta la siguiente acción.
export interface EstadoConBoleto {
  boleto?: EstadoBoleto;
}

// Sin inyectar todavía, se lee como recién creado: lo mismo que hace el del catálogo.
export const seleccionarBoleto = (estado: EstadoConBoleto) =>
  estado.boleto ?? inicialBoleto;

export const seleccionarLineas = (estado: EstadoConBoleto) =>
  seleccionarBoleto(estado).lineas;

// Los ids de lo elegido: lo que necesita una tarjeta de mercado para marcar sus botones.
export const seleccionarElegidas = createSelector(seleccionarLineas, (lineas) =>
  lineas.map((l) => l.seleccionId),
);

export const seleccionarApostadas = (estado: EstadoConBoleto) =>
  seleccionarBoleto(estado).apostadas;
