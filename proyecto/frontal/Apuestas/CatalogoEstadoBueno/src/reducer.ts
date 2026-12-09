// Cómo cambia el estado del catálogo con cada acción. Un reducer por propiedad, y el del
// slice los junta.
import { combineReducers, createReducer, type Draft } from "@reduxjs/toolkit";
import type { Mercado } from "@apuestas-deportivas/catalogo-servicios-api";
import {
  recibirCambio,
  iniciarEnVivo,
  terminarEnVivo,
  recibirEvento,
  cerrarEvento,
  recibirErrorEvento,
  solicitarEvento,
  recibirListadoEventos,
  recibirErrorListadoEventos,
  solicitarListadoEventos,
  cambiarFiltro,
  abrirGrupo,
  recibirMercados,
  recibirErrorMercados,
  type CambioAplicable,
} from "./acciones.js";
import { inicialEvento, inicialListado, type EstadoEvento } from "./estado.js";

// La propiedad «listado»
export const reducerListado = createReducer(inicialListado, (cuando) =>
  cuando
    .addCase(cambiarFiltro, (estado, { payload }) => {
      estado.filtro = payload;
    })
    .addCase(solicitarListadoEventos, (estado) => {
      estado.carga = "cargando";
      delete estado.error;
    })
    // Lo que viene de la API (readonly hasta el fondo) no se mete en el borrador de Immer,
    // que es mutable: se devuelve el estado nuevo.
    .addCase(recibirListadoEventos, (estado, { payload }) => ({
      ...estado,
      carga: "listo" as const,
      eventos: [...payload.eventos],
      desfaseRelojMs: payload.desfaseRelojMs,
    }))
    .addCase(recibirErrorListadoEventos, (estado, { payload: motivo }) => {
      // Los eventos que hubiera se quedan: mejor una lista vieja que una pantalla vacía.
      estado.carga = "error";
      estado.error = motivo;
    }),
);

// La propiedad «evento»

// Los mercados que hay en pantalla: el principal del evento y los del grupo abierto. Un
// mismo mercado puede estar en los dos, y hay que cambiarlo en los dos.
function mercadosEnPantalla(estado: Draft<EstadoEvento>): Draft<Mercado>[] {
  const principal = estado.detalle?.mercadoPrincipal;
  return principal ? [principal, ...estado.mercados] : estado.mercados;
}

function aplicarCuotas(
  estado: Draft<EstadoEvento>,
  cambio: Extract<CambioAplicable, { tipo: "cuotas" }>,
): void {
  const mercados = mercadosEnPantalla(estado);
  for (const { mercadoId, seleccionId, cuota, tendencia } of cambio.cuotas)
    for (const mercado of mercados.filter((m) => m.id === mercadoId))
      for (const seleccion of mercado.selecciones.filter(
        (s) => s.id === seleccionId,
      )) {
        seleccion.cuota = cuota;
        seleccion.tendencia = tendencia;
      }

  for (const {
    mercadoId,
    estado: estadoMercado,
    resultados,
  } of cambio.mercados)
    for (const mercado of mercados.filter((m) => m.id === mercadoId)) {
      mercado.estado = estadoMercado;
      // La misma regla que la implementación al traducir lo del servidor.
      mercado.seAdmitenApuestas = estadoMercado === "abierto";
      // Llegan todos los que se saben, no solo los nuevos: el resto, sin saber.
      for (const seleccion of mercado.selecciones)
        seleccion.resultado =
          resultados.find((r) => r.seleccionId === seleccion.id)?.resultado ??
          null;
    }
}

export const reducerEvento = createReducer(inicialEvento, (cuando) =>
  cuando
    // El evento abierto
    .addCase(solicitarEvento, (estado, { payload: id }) => ({
      // Si es el mismo (una recarga), se conserva el grupo abierto: se volverá a cargar.
      ...inicialEvento,
      id,
      carga: "cargando" as const,
      ...(estado.id === id && estado.grupo ? { grupo: estado.grupo } : {}),
    }))
    .addCase(recibirEvento, (estado, { payload }) => {
      const { error: _, ...resto } = estado;
      return {
        ...resto,
        detalle: payload.detalle,
        desfaseRelojMs: payload.desfaseRelojMs,
        carga: "listo" as const,
      };
    })
    .addCase(recibirErrorEvento, (estado, { payload: motivo }) => {
      estado.carga = "error";
      estado.error = motivo;
    })
    .addCase(cerrarEvento, () => inicialEvento)

    // Su grupo de mercados
    .addCase(abrirGrupo, (estado, { payload: clave }) => {
      estado.grupo = clave;
      estado.mercados = [];
      estado.cargaMercados = "cargando";
      delete estado.errorMercados;
    })
    .addCase(recibirMercados, (estado, { payload }) => {
      const { errorMercados: _, ...resto } = estado;
      return {
        ...resto,
        mercados: [...payload],
        cargaMercados: "listo" as const,
      };
    })
    .addCase(recibirErrorMercados, (estado, { payload: motivo }) => {
      estado.cargaMercados = "error";
      estado.errorMercados = motivo;
    })

    // El tiempo real
    .addCase(iniciarEnVivo, (estado) => {
      estado.enVivo = true;
      delete estado.errorEnVivo;
    })
    .addCase(terminarEnVivo, (estado, { payload: motivo }) => {
      estado.enVivo = false;
      if (motivo !== undefined) estado.errorEnVivo = motivo;
    })
    .addCase(recibirCambio, (estado, { payload }) => {
      const { cambio, desfaseRelojMs } = payload;
      if (!estado.detalle) return;
      estado.detalle.marca = cambio.marca;
      estado.desfaseRelojMs = desfaseRelojMs;
      switch (cambio.tipo) {
        case "cuotas":
          aplicarCuotas(estado, cambio);
          break;
        case "estado":
          // Todos los estados se quedan en el evento, también los que ya no se apuestan:
          // el evento se sigue viendo, y la pantalla dice qué ha pasado.
          estado.detalle.estado = cambio.estado;
          estado.detalle.nuevoComienzo = cambio.nuevoComienzo;
          estado.detalle.enDirecto = cambio.estado === "enJuego";
          break;
      }
    }),
);

// El del slice: cada propiedad, con su reducer.
export const reducerCatalogo = combineReducers({
  listado: reducerListado,
  evento: reducerEvento,
});
