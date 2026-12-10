// Un store anfitrión, solo para probar: hace lo que hará la aplicación, inyectar los dos
// slices, «catalogo» y «boleto». El catálogo va sin sus efectos (no hay servicio): los
// partidos se le dan ya recibidos.
import {
  crearModuloBoleto,
  type EstadoConBoleto,
} from "@apuestas-deportivas/boleto-estado";
import {
  recibirListadoEventos,
  reducerCatalogo,
  type EstadoConCatalogo,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import type { Evento } from "@apuestas-deportivas/catalogo-servicios-api";
import {
  combineSlices,
  configureStore,
  createDynamicMiddleware,
  isPlain,
} from "@reduxjs/toolkit";
import { EVENTOS } from "./catalogo-de-ejemplo";

export function crearStoreDePrueba(eventos: readonly Evento[] = EVENTOS) {
  const raiz = combineSlices().withLazyLoadedSlices<
    EstadoConCatalogo & EstadoConBoleto
  >();
  const dinamicos = createDynamicMiddleware();
  const store = configureStore({
    reducer: raiz,
    middleware: (porDefecto) =>
      porDefecto({
        // Las fechas de los modelos (Date) se admiten, como en el store del catálogo.
        serializableCheck: {
          isSerializable: (valor: unknown) =>
            isPlain(valor) || valor instanceof Date,
        },
      }).prepend(dinamicos.middleware),
  });
  raiz.inject({ reducerPath: "catalogo" as const, reducer: reducerCatalogo });
  const boleto = crearModuloBoleto();
  raiz.inject(boleto);
  // Los efectos del boleto: los que hacen la línea mirando el catálogo.
  dinamicos.addMiddleware(boleto.middleware);
  store.dispatch(recibirListadoEventos({ eventos, instante: new Date() }));
  return store;
}

export type StoreDePrueba = ReturnType<typeof crearStoreDePrueba>;
