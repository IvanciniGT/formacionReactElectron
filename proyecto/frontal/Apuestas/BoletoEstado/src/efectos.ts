// Los efectos del boleto: escuchan acciones, miran lo que haga falta de otros slices y
// emiten otras acciones. El reducer no sabe que existen.
//
// El que no necesita servidor: convertir «el jugador ha pulsado esta selección de este
// mercado» en una línea del boleto. Para eso hay que mirar el catálogo, que es otro slice:
// por eso es un efecto y no el reducer. Y, si hay servicio, los que hablan con él: quién
// es el jugador, qué apuestas tenía y formalizar la que valida.
import {
  seleccionarMercadoPorId,
  seleccionarNombreEventoDeMercado,
  type EstadoConCatalogo,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import {
  BoletoRechazadoError,
  type BoletoFormalizado,
  type ServicioBoletos,
} from "@apuestas-deportivas/boleto-servicios-api";
import { createListenerMiddleware } from "@reduxjs/toolkit";
import {
  avisar,
  confirmarApuesta,
  elegirSeleccion,
  elegirSeleccionDeMercado,
  rechazarApuesta,
  recibirApuestas,
  recibirJugador,
  solicitarApuestas,
  solicitarJugador,
  validarBoleto,
} from "./acciones.js";
import type { ApuestaGuardada } from "./estado.js";
import { nombrarCuenta, textosDeCuenta } from "./textos.js";
import { sePuedeElegir } from "./reglas.js";
import {
  seleccionarApostadas,
  seleccionarElegidas,
  type EstadoConBoleto,
} from "./selectores.js";

// Lo que se le dice al jugador cuando el servidor no acepta su boleto. Con lo que puede
// hacer, cuando puede hacer algo.
function avisoDeRechazo(error: BoletoRechazadoError): string {
  switch (error.codigo) {
    case "CuotaCambiada":
      return "Una cuota ha cambiado mientras hacías el boleto. Te lo hemos dejado con la cuota de ahora: revísalo y vuelve a validar.";
    case "MercadoNoAdmiteApuestas":
      return "Una de tus selecciones ya no admite apuestas. Quítala del boleto y vuelve a validar.";
    case "SaldoInsuficiente":
      return "No tienes saldo suficiente para este boleto. Baja el importe y vuelve a validar.";
    case "JugadorNoPuedeApostar":
      return "Tu cuenta no puede apostar ahora mismo.";
    case "TodasLasSelecciones":
      return "No se puede apostar a todas las selecciones de un mercado.";
    default:
      return `El boleto no se ha podido formalizar: ${error.message}`;
  }
}

const AVISO_SIN_SERVICIO =
  "No hemos podido hablar con el servidor. Tu boleto no se ha formalizado: inténtalo otra vez.";

// Una apuesta que viene del servidor, con los mismos textos que tendría si se acabara de
// validar aquí: quien la pinta no distingue de dónde ha salido.
export function apuestaDeServidor(boleto: BoletoFormalizado): ApuestaGuardada {
  const cuenta = {
    tipo: boleto.tipo,
    cuotaTotal: boleto.cuotaTotal,
    totalApostado: boleto.totalApostado,
    ganancia: boleto.ganancia,
  };
  return {
    ...cuenta,
    ...nombrarCuenta(cuenta, boleto.lineas.length),
    ...textosDeCuenta(cuenta, boleto.importe),
    id: boleto.id,
    localizador: boleto.id,
    instanteMs: boleto.formalizadoEn.getTime(),
    importe: boleto.importe,
    lineas: boleto.lineas.map((l) => ({
      seleccionId: l.seleccionId,
      mercadoId: l.mercadoId,
      descripcion: l.descripcion,
      evento: l.evento,
      cuota: l.cuota,
    })),
  };
}

// Sin servicio, el boleto vive solo en el navegador (las pruebas de los componentes, una
// maqueta). Con él, validar es formalizar en el servidor, y de él salen el saldo y las
// apuestas hechas.
export function crearEfectosBoleto(servicio?: ServicioBoletos) {
  const efectos = createListenerMiddleware<
    EstadoConBoleto & EstadoConCatalogo
  >();

  efectos.startListening({
    actionCreator: elegirSeleccionDeMercado,
    effect: ({ payload: { mercadoId, seleccionId } }, efecto) => {
      const estado = efecto.getState();
      const mercado = seleccionarMercadoPorId(estado, mercadoId);
      const seleccion = mercado?.selecciones.find((s) => s.id === seleccionId);
      // Lo que no se puede, no entra: un mercado que no está, o cerrado, o una selección
      // que completaría todas las del mercado. Quien pinta ya apaga esos botones; esto es
      // para que el boleto no dependa de que lo haga bien.
      if (!mercado || !seleccion || !mercado.seAdmitenApuestas) return;
      const elegidas = seleccionarElegidas(estado);
      const cubiertas = [...elegidas, ...seleccionarApostadas(estado)];
      const delMercado = mercado.selecciones.map((s) => s.id);
      if (
        elegidas.includes(seleccionId) ||
        !sePuedeElegir(delMercado, cubiertas, seleccionId)
      ) {
        return;
      }
      efecto.dispatch(
        elegirSeleccion({
          seleccionId,
          mercadoId,
          // Con el mercado delante: «Sí» a secas no dice nada en el boleto.
          descripcion: `${mercado.descripcion} · ${seleccion.descripcion}`,
          evento: seleccionarNombreEventoDeMercado(estado, mercadoId) ?? "",
          cuota: seleccion.cuota,
        }),
      );
    },
  });

  if (servicio === undefined) return efectos.middleware;

  efectos.startListening({
    actionCreator: solicitarJugador,
    effect: async (_accion, efecto) => {
      try {
        const jugador = await servicio.obtenerJugador();
        efecto.dispatch(
          recibirJugador({ nombre: jugador.nombre, saldo: jugador.saldo }),
        );
      } catch {
        efecto.dispatch(avisar("No hemos podido consultar tu saldo."));
      }
    },
  });

  efectos.startListening({
    actionCreator: solicitarApuestas,
    effect: async (_accion, efecto) => {
      try {
        const boletos = await servicio.listarBoletos();
        efecto.dispatch(recibirApuestas(boletos.map(apuestaDeServidor)));
      } catch {
        efecto.dispatch(avisar("No hemos podido traer tus apuestas."));
      }
    },
  });

  // Validar ya ha dejado la apuesta hecha en el estado (el ticket se sella sin esperar):
  // aquí se formaliza de verdad. Si el servidor no la acepta, se deshace y se le cuenta al
  // jugador. En cualquier caso se vuelve a pedir el saldo, que es del servidor.
  efectos.startListening({
    actionCreator: validarBoleto,
    effect: async ({ payload: apuesta }, efecto) => {
      try {
        const formalizado = await servicio.formalizarBoleto({
          importe: apuesta.importe,
          lineas: apuesta.lineas.map((l) => ({
            seleccionId: l.seleccionId,
            cuota: l.cuota,
          })),
        });
        efecto.dispatch(
          confirmarApuesta({ id: apuesta.id, localizador: formalizado.id }),
        );
      } catch (error) {
        if (error instanceof BoletoRechazadoError) {
          const { seleccionId, cuotaVigente } = error.datos;
          efecto.dispatch(
            rechazarApuesta({
              id: apuesta.id,
              aviso: avisoDeRechazo(error),
              cuotaVigente:
                seleccionId !== undefined && cuotaVigente !== undefined
                  ? { seleccionId, cuota: cuotaVigente }
                  : undefined,
            }),
          );
        } else {
          efecto.dispatch(
            rechazarApuesta({ id: apuesta.id, aviso: AVISO_SIN_SERVICIO }),
          );
        }
      }
      efecto.dispatch(solicitarJugador());
    },
  });

  return efectos.middleware;
}
