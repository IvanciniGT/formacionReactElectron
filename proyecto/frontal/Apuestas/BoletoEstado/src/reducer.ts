// El reducer del slice «boleto».
import { createReducer } from "@reduxjs/toolkit";
import {
  elegirSeleccion,
  quitarSeleccion,
  validarBoleto,
  vaciarBoleto,
} from "./acciones.js";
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
    .addCase(quitarSeleccion, (estado, { payload: seleccionId }) => {
      estado.lineas = estado.lineas.filter(
        (l) => l.seleccionId !== seleccionId,
      );
    })
    .addCase(vaciarBoleto, (estado) => {
      estado.lineas = [];
    })
    // Sin repetir: se puede apostar otra vez a algo a lo que ya se apostó.
    .addCase(validarBoleto, (estado) => {
      for (const { seleccionId } of estado.lineas) {
        if (!estado.apostadas.includes(seleccionId)) {
          estado.apostadas.push(seleccionId);
        }
      }
      estado.lineas = [];
    }),
);
