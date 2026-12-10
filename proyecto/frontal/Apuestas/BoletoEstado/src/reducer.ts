// El reducer del slice «boleto».
import { createReducer } from "@reduxjs/toolkit";
import {
  bajarImporte,
  elegirSeleccion,
  quitarSeleccion,
  subirImporte,
  validarBoleto,
  vaciarBoleto,
} from "./acciones.js";
import { IMPORTE_INICIAL, importeVecino } from "./cuenta.js";
import { inicialBoleto } from "./estado.js";

export const reducerBoleto = createReducer(inicialBoleto, (cuando) =>
  cuando
    // Elegir dos veces la misma no la duplica: puede llegar dos veces (un doble clic, dos
    // tarjetas del mismo mercado en pantalla).
    .addCase(elegirSeleccion, (estado, { payload: linea }) => {
      if (!estado.lineas.some((l) => l.seleccionId === linea.seleccionId)) {
        estado.lineas.push(linea);
      }
    })
    // Si no está, no se toca nada: una lista nueva con lo mismo haría rehacer la cuenta y
    // repintar a quien la lee.
    .addCase(quitarSeleccion, (estado, { payload: seleccionId }) => {
      const donde = estado.lineas.findIndex(
        (l) => l.seleccionId === seleccionId,
      );
      if (donde >= 0) estado.lineas.splice(donde, 1);
    })
    .addCase(vaciarBoleto, (estado) => {
      estado.lineas = [];
    })
    // En los extremos de la lista, se queda donde está.
    .addCase(subirImporte, (estado) => {
      estado.importe = importeVecino(estado.importe, 1) ?? estado.importe;
    })
    .addCase(bajarImporte, (estado) => {
      estado.importe = importeVecino(estado.importe, -1) ?? estado.importe;
    })
    // Lo apostado, sin repetir: se puede apostar otra vez a algo a lo que ya se apostó. El
    // boleto nuevo empieza vacío y con el importe del principio.
    .addCase(validarBoleto, (estado, { payload: apuesta }) => ({
      lineas: [],
      importe: IMPORTE_INICIAL,
      apostadas: [
        ...new Set([
          ...estado.apostadas,
          ...estado.lineas.map((l) => l.seleccionId),
        ]),
      ],
      guardados: [apuesta, ...estado.guardados],
    })),
);
