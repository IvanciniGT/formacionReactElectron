// Un store anfitrión, solo para probar, con «boleto» y «resguardos» inyectados como lo
// hará la consola. El catálogo no hace falta: los efectos de aquí no lo leen.
import {
  crearModuloBoleto,
  type EstadoConBoleto,
} from "@apuestas-deportivas/boleto-estado";
import type { ServicioBoletos } from "@apuestas-deportivas/boleto-servicios-api";
import type { EstadoConCatalogo } from "@apuestas-deportivas/catalogo-estado-bueno";
import type { ServicioResguardos } from "@apuestas-deportivas/resguardos-servicios-api";
import {
  combineSlices,
  configureStore,
  createDynamicMiddleware,
} from "@reduxjs/toolkit";
import {
  crearModuloResguardos,
  type EstadoConResguardos,
  type OpcionesResguardos,
} from "../../src/index.js";

export function crearStore(
  resguardos: ServicioResguardos,
  {
    boletos,
    opciones,
  }: { boletos?: ServicioBoletos; opciones?: OpcionesResguardos } = {},
) {
  const raiz = combineSlices().withLazyLoadedSlices<
    EstadoConBoleto & EstadoConCatalogo & EstadoConResguardos
  >();
  const dinamicos = createDynamicMiddleware();
  const store = configureStore({
    reducer: raiz,
    middleware: (porDefecto) => porDefecto().prepend(dinamicos.middleware),
  });

  const boleto = crearModuloBoleto(boletos);
  raiz.inject(boleto);
  dinamicos.addMiddleware(boleto.middleware);
  const modulo = crearModuloResguardos(resguardos, opciones);
  raiz.inject(modulo);
  dinamicos.addMiddleware(modulo.middleware);

  return { store, estado: () => store.getState() };
}
