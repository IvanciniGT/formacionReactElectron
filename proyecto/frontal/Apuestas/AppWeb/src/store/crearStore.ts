// El store de la aplicación. Es el anfitrión: no tiene estado propio, inyecta el de cada
// librería («catalogo» y «boleto») con sus efectos, y a cada una le da el servicio con el
// que habla con el backend.
import { crearModuloBoleto } from "@apuestas-deportivas/boleto-estado";
import type { EstadoConBoleto } from "@apuestas-deportivas/boleto-estado";
import type { ServicioBoletos } from "@apuestas-deportivas/boleto-servicios-api";
import { crearModuloCatalogo } from "@apuestas-deportivas/catalogo-estado-bueno";
import type { EstadoConCatalogo } from "@apuestas-deportivas/catalogo-estado-bueno";
import type { ServicioEventos } from "@apuestas-deportivas/catalogo-servicios-api";
import {
  combineSlices,
  configureStore,
  createDynamicMiddleware,
  isPlain,
} from "@reduxjs/toolkit";

export interface Servicios {
  readonly eventos: ServicioEventos;
  readonly boletos: ServicioBoletos;
}

export function crearStore(servicios: Servicios) {
  const raiz = combineSlices().withLazyLoadedSlices<
    EstadoConCatalogo & EstadoConBoleto
  >();
  const dinamicos = createDynamicMiddleware();
  const store = configureStore({
    reducer: raiz,
    middleware: (porDefecto) =>
      porDefecto({
        // Las fechas de los modelos del catálogo (Date) se admiten en el estado.
        serializableCheck: {
          isSerializable: (valor: unknown) =>
            isPlain(valor) || valor instanceof Date,
        },
      }).prepend(dinamicos.middleware),
  });

  const catalogo = crearModuloCatalogo(servicios.eventos);
  raiz.inject(catalogo);
  dinamicos.addMiddleware(catalogo.middleware);

  // Después del catálogo: los efectos del boleto lo leen para hacer cada línea.
  const boleto = crearModuloBoleto(servicios.boletos);
  raiz.inject(boleto);
  dinamicos.addMiddleware(boleto.middleware);

  return store;
}

export type Store = ReturnType<typeof crearStore>;
