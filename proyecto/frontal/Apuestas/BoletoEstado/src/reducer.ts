// El reducer del slice «boleto».
import { createReducer } from "@reduxjs/toolkit";
import {
  avisar,
  bajarImporte,
  confirmarApuesta,
  descartarAviso,
  elegirSeleccion,
  quitarSeleccion,
  rechazarApuesta,
  recibirApuestas,
  recibirJugador,
  subirImporte,
  validarBoleto,
  vaciarBoleto,
} from "./acciones.js";
import { IMPORTE_INICIAL, importeVecino } from "./cuenta.js";
import { inicialBoleto, type ApuestaGuardada } from "./estado.js";

// Las selecciones apostadas son las de las apuestas hechas, sin repetir.
const apostadasDe = (guardados: readonly ApuestaGuardada[]) => [
  ...new Set(guardados.flatMap((g) => g.lineas.map((l) => l.seleccionId))),
];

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
      ...estado,
      lineas: [],
      importe: IMPORTE_INICIAL,
      apostadas: [
        ...new Set([
          ...estado.apostadas,
          ...estado.lineas.map((l) => l.seleccionId),
        ]),
      ],
      guardados: [apuesta, ...estado.guardados],
    }))
    .addCase(recibirJugador, (estado, { payload: jugador }) => {
      estado.jugador = jugador;
    })
    // Lo que diga el servidor es lo que hay: sustituye a lo que hubiera.
    .addCase(recibirApuestas, (estado, { payload: guardados }) => ({
      ...estado,
      guardados,
      apostadas: apostadasDe(guardados),
    }))
    // Se deshace la apuesta: deja de estar hecha y sus selecciones dejan de estar
    // apostadas (salvo las que lo estén por otra). Si el jugador no ha empezado otro
    // boleto, se le devuelve el suyo para que lo arregle; si ya tiene otro a medias, ese
    // no se le pisa.
    .addCase(rechazarApuesta, (estado, { payload }) => {
      const apuesta = estado.guardados.find((g) => g.id === payload.id);
      estado.aviso = payload.aviso;
      if (!apuesta) return;
      estado.guardados = estado.guardados.filter((g) => g.id !== payload.id);
      estado.apostadas = apostadasDe(estado.guardados);
      if (estado.lineas.length > 0) return;
      const vigente = payload.cuotaVigente;
      estado.lineas = apuesta.lineas.map((linea) =>
        linea.seleccionId === vigente?.seleccionId
          ? { ...linea, cuota: vigente.cuota }
          : { ...linea },
      );
      estado.importe = apuesta.importe;
    })
    // Si ya no está (se rechazó entre medias, o llegó la lista del servidor), no hay nada
    // que apuntar.
    .addCase(confirmarApuesta, (estado, { payload }) => {
      estado.guardados = estado.guardados.map((g) =>
        g.id === payload.id ? { ...g, localizador: payload.localizador } : g,
      );
    })
    .addCase(avisar, (estado, { payload: aviso }) => {
      estado.aviso = aviso;
    })
    .addCase(descartarAviso, (estado) => {
      estado.aviso = null;
    }),
);
