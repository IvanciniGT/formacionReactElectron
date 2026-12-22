// Las operaciones del slice «resguardos», con un verbo en infinitivo como las demás.
import { createAction } from "@reduxjs/toolkit";
import type { Dispositivo } from "@apuestas-deportivas/resguardos-servicios-api";
import type { ResguardoDeApuesta } from "./estado.js";

// Con qué cuenta el puesto. Se pide al arrancar.
export const solicitarDispositivo = createAction(
  "resguardos/solicitarDispositivo",
);
// El texto lo trae hecho el efecto: el reducer solo apunta.
export const recibirDispositivo = createAction<{
  dispositivo: Dispositivo | null;
  texto: string;
}>("resguardos/recibirDispositivo");

// La intención: que salga el resguardo de esta apuesta (el operador lo pide, o la apuesta
// se acaba de confirmar). Un efecto decide si se puede y habla con el servicio.
export const emitirResguardo = createAction<string>(
  "resguardos/emitirResguardo",
);

// El hecho: lo que hay que apuntar del resguardo de una apuesta. Solo la emiten los
// efectos, con los textos ya puestos.
export const apuntarResguardo = createAction<{
  apuestaId: string;
  resguardo: ResguardoDeApuesta;
}>("resguardos/apuntarResguardo");
