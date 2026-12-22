// El reducer del slice «resguardos». No decide nada: apunta lo que le llega.
import { createReducer } from "@reduxjs/toolkit";
import { apuntarResguardo, recibirDispositivo } from "./acciones.js";
import { inicialResguardos } from "./estado.js";

export const reducerResguardos = createReducer(inicialResguardos, (cuando) =>
  cuando
    .addCase(recibirDispositivo, (estado, { payload }) => {
      estado.dispositivo = payload.dispositivo;
      estado.textoDispositivo = payload.texto;
    })
    .addCase(apuntarResguardo, (estado, { payload }) => {
      estado.porApuesta[payload.apuestaId] = payload.resguardo;
    }),
);
