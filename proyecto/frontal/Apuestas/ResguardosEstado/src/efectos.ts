// Los efectos de los resguardos: hablan con el servicio (que es quien tiene la impresora)
// y escriben en el estado qué ha pasado, ya con sus textos.
//
// Leen el slice «boleto», que es donde están las apuestas, y escuchan una acción suya: en
// cuanto el servidor confirma una apuesta, sale su resguardo sin que nadie lo pida.
import {
  confirmarApuesta,
  seleccionarGuardados,
  type EstadoConBoleto,
} from "@apuestas-deportivas/boleto-estado";
import {
  ResguardoNoEmitidoError,
  type ServicioResguardos,
} from "@apuestas-deportivas/resguardos-servicios-api";
import { createListenerMiddleware } from "@reduxjs/toolkit";
import {
  apuntarResguardo,
  emitirResguardo,
  recibirDispositivo,
  solicitarDispositivo,
} from "./acciones.js";
import { componerResguardo } from "./resguardo.js";
import {
  seleccionarResguardoDeApuesta,
  type EstadoConResguardos,
} from "./selectores.js";
import {
  RESGUARDO_EMITIENDO,
  resguardoEmitido,
  resguardoFallido,
  TEXTO_SIN_DISPOSITIVO,
  textoDeDispositivo,
} from "./textos.js";

export interface OpcionesResguardos {
  // Que el resguardo salga solo al confirmarse la apuesta. En una sala es lo normal; se
  // puede apagar donde el papel se da solo si el jugador lo pide.
  readonly automatico?: boolean | undefined;
}

export function crearEfectosResguardos(
  servicio: ServicioResguardos,
  { automatico = true }: OpcionesResguardos = {},
) {
  const efectos = createListenerMiddleware<
    EstadoConResguardos & EstadoConBoleto
  >();

  efectos.startListening({
    actionCreator: solicitarDispositivo,
    effect: async (_accion, efecto) => {
      try {
        const dispositivo = await servicio.consultarDispositivo();
        efecto.dispatch(
          recibirDispositivo({
            dispositivo,
            texto: textoDeDispositivo(dispositivo),
          }),
        );
      } catch {
        efecto.dispatch(
          recibirDispositivo({
            dispositivo: null,
            texto: TEXTO_SIN_DISPOSITIVO,
          }),
        );
      }
    },
  });

  efectos.startListening({
    actionCreator: emitirResguardo,
    effect: async ({ payload: apuestaId }, efecto) => {
      const estado = efecto.getState();
      const apuntar = (
        resguardo: ReturnType<typeof seleccionarResguardoDeApuesta>,
      ) => efecto.dispatch(apuntarResguardo({ apuestaId, resguardo }));

      const apuesta = seleccionarGuardados(estado).find(
        (g) => g.id === apuestaId,
      );
      // De una apuesta que no existe no hay nada que decir ni dónde decirlo.
      if (!apuesta) return;
      // Dos papeles de la misma apuesta a la vez, no: se ha pulsado dos veces.
      if (!seleccionarResguardoDeApuesta(estado, apuestaId).sePuedeEmitir) {
        return;
      }
      if (apuesta.localizador === undefined) {
        apuntar(resguardoFallido("apuesta"));
        return;
      }

      apuntar(RESGUARDO_EMITIENDO);
      try {
        const emitido = await servicio.emitir({
          localizador: apuesta.localizador,
          lineas: componerResguardo(apuesta, apuesta.localizador),
        });
        apuntar(resguardoEmitido(emitido.impresora, emitido.copia));
      } catch (error) {
        apuntar(
          resguardoFallido(
            error instanceof ResguardoNoEmitidoError
              ? error.motivo
              : "servicio",
          ),
        );
      }
    },
  });

  if (automatico) {
    efectos.startListening({
      actionCreator: confirmarApuesta,
      effect: ({ payload }, efecto) => {
        efecto.dispatch(emitirResguardo(payload.id));
      },
    });
  }

  return efectos.middleware;
}
