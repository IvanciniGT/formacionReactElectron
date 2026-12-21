// Como el del catálogo: esta librería no crea ningún store, entrega el slice «boleto» para
// que quien la use lo inyecte en el suyo:
//   raiz.inject(modulo);                         // raiz = combineSlices(...)
//   dinamicos.addMiddleware(modulo.middleware);  // dinamicos = createDynamicMiddleware()
//
// Sus efectos leen el slice «catalogo»: tiene que estar inyectado en el mismo store.
import type { ServicioBoletos } from "@apuestas-deportivas/boleto-servicios-api";
import { crearEfectosBoleto } from "./efectos.js";
import { reducerBoleto } from "./reducer.js";

// Con un servicio, validar formaliza en el servidor y de él salen el saldo y las apuestas
// hechas. Sin él, el boleto vive solo en el navegador.
export function crearModuloBoleto(servicio?: ServicioBoletos) {
  return {
    reducerPath: "boleto" as const,
    reducer: reducerBoleto,
    middleware: crearEfectosBoleto(servicio),
  };
}

export type ModuloBoleto = ReturnType<typeof crearModuloBoleto>;
