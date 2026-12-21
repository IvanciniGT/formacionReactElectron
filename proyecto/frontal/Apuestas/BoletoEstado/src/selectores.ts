// Lo que se lee del slice «boleto». Los que construyen algo nuevo van con createSelector:
// mientras el estado no cambie, dan lo mismo y nadie se repinta.
import { createSelector } from "@reduxjs/toolkit";
import { calcularCuenta } from "./cuenta.js";
import { inicialBoleto, type EstadoBoleto } from "./estado.js";
import { enEuros } from "./textos.js";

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

export const seleccionarImporte = (estado: EstadoConBoleto) =>
  seleccionarBoleto(estado).importe;

// Los ids de lo elegido: lo que necesita una tarjeta de mercado para marcar sus botones.
export const seleccionarElegidas = createSelector(seleccionarLineas, (lineas) =>
  lineas.map((l) => l.seleccionId),
);

export const seleccionarApostadas = (estado: EstadoConBoleto) =>
  seleccionarBoleto(estado).apostadas;

// La cuenta del boleto actual: qué apuesta sale y cuánto se puede ganar.
export const seleccionarCuenta = createSelector(
  [seleccionarLineas, seleccionarImporte],
  calcularCuenta,
);

// Las apuestas hechas, la última la primera.
export const seleccionarGuardados = (estado: EstadoConBoleto) =>
  seleccionarBoleto(estado).guardados;

export const seleccionarJugador = (estado: EstadoConBoleto) =>
  seleccionarBoleto(estado).jugador;

// El saldo como se lee. null mientras no se sabe.
export const seleccionarTextoSaldo = createSelector(
  seleccionarJugador,
  (jugador) => (jugador === null ? null : enEuros(jugador.saldo)),
);

export const seleccionarAviso = (estado: EstadoConBoleto) =>
  seleccionarBoleto(estado).aviso;
