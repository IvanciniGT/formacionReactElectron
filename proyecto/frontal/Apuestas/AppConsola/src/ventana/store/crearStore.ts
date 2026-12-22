// El store de la consola. Como el de la web, es el anfitrión: no tiene estado propio,
// inyecta el de cada librería con sus efectos y le da a cada una su servicio. Los dos
// primeros slices son los mismos que usa la web; el tercero es lo que la consola añade.
import { crearModuloBoleto } from "@apuestas-deportivas/boleto-estado";
import type { EstadoConBoleto } from "@apuestas-deportivas/boleto-estado";
import type { ServicioBoletos } from "@apuestas-deportivas/boleto-servicios-api";
import { crearModuloCatalogo } from "@apuestas-deportivas/catalogo-estado-bueno";
import type { EstadoConCatalogo } from "@apuestas-deportivas/catalogo-estado-bueno";
import type { ServicioEventos } from "@apuestas-deportivas/catalogo-servicios-api";
import { crearModuloResguardos } from "@apuestas-deportivas/resguardos-estado";
import type { EstadoConResguardos } from "@apuestas-deportivas/resguardos-estado";
import type { ServicioResguardos } from "@apuestas-deportivas/resguardos-servicios-api";
import {
  combineSlices,
  configureStore,
  createDynamicMiddleware,
  isPlain,
} from "@reduxjs/toolkit";

export interface Servicios {
  readonly eventos: ServicioEventos;
  readonly boletos: ServicioBoletos;
  readonly resguardos: ServicioResguardos;
}

export type EstadoConsola = EstadoConCatalogo &
  EstadoConBoleto &
  EstadoConResguardos;

export function crearStore(servicios: Servicios) {
  const raiz = combineSlices().withLazyLoadedSlices<EstadoConsola>();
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

  // Y después del boleto: los de los resguardos escuchan cuándo se confirma una apuesta.
  const resguardos = crearModuloResguardos(servicios.resguardos);
  raiz.inject(resguardos);
  dinamicos.addMiddleware(resguardos.middleware);

  return store;
}

export type Store = ReturnType<typeof crearStore>;
