// Los efectos del boleto: escuchan acciones, miran lo que haga falta de otros slices y
// emiten otras acciones. El reducer no sabe que existen.
//
// De momento, uno: convertir «el jugador ha pulsado esta selección de este mercado» en una
// línea del boleto. Para eso hay que mirar el catálogo, que es otro slice: por eso es un
// efecto y no el reducer. Cuando validar mande la apuesta al servidor, irá también aquí.
import {
  seleccionarMercadoPorId,
  seleccionarNombreEventoDeMercado,
  type EstadoConCatalogo,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import { createListenerMiddleware } from "@reduxjs/toolkit";
import { elegirSeleccion, elegirSeleccionDeMercado } from "./acciones.js";
import { sePuedeElegir } from "./reglas.js";
import {
  seleccionarApostadas,
  seleccionarElegidas,
  type EstadoConBoleto,
} from "./selectores.js";

export function crearEfectosBoleto() {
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

  return efectos.middleware;
}
