// Un store anfitrión, solo para probar, con los dos slices inyectados como lo hará la
// aplicación. El catálogo va sin sus efectos (no hay servicio): se le dan los partidos ya
// recibidos.
import {
  recibirListadoEventos,
  reducerCatalogo,
  type EstadoConCatalogo,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import {
  combineSlices,
  configureStore,
  createDynamicMiddleware,
  isPlain,
} from "@reduxjs/toolkit";
import type { ServicioBoletos } from "@apuestas-deportivas/boleto-servicios-api";
import { crearModuloBoleto, type EstadoConBoleto } from "../../src/index.js";
import { EVENTOS } from "./datos.js";

export function crearStore({
  conCatalogo = true,
  servicio,
}: { conCatalogo?: boolean; servicio?: ServicioBoletos } = {}) {
  const raiz = combineSlices().withLazyLoadedSlices<
    EstadoConBoleto & EstadoConCatalogo
  >();
  const dinamicos = createDynamicMiddleware();
  const store = configureStore({
    reducer: raiz,
    middleware: (porDefecto) =>
      porDefecto({
        // Las fechas de los modelos del catálogo (Date) se admiten, como en su store.
        serializableCheck: {
          isSerializable: (valor: unknown) =>
            isPlain(valor) || valor instanceof Date,
        },
      }).prepend(dinamicos.middleware),
  });

  const modulo = crearModuloBoleto(servicio);
  raiz.inject(modulo);
  dinamicos.addMiddleware(modulo.middleware);
  if (conCatalogo) {
    raiz.inject({ reducerPath: "catalogo" as const, reducer: reducerCatalogo });
    store.dispatch(
      recibirListadoEventos({ eventos: EVENTOS, instante: new Date() }),
    );
  }
  return { store, estado: () => store.getState() };
}
