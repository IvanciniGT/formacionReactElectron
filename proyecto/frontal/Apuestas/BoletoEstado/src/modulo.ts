// Como el del catálogo: esta librería no crea ningún store, entrega el slice «boleto» para
// que quien la use lo inyecte en el suyo:
//   raiz.inject(modulo);                         // raiz = combineSlices(...)
//   dinamicos.addMiddleware(modulo.middleware);  // dinamicos = createDynamicMiddleware()
//
// Sus efectos leen el slice «catalogo»: tiene que estar inyectado en el mismo store.
import { crearEfectosBoleto } from "./efectos.js";
import { reducerBoleto } from "./reducer.js";

export function crearModuloBoleto() {
  return {
    reducerPath: "boleto" as const,
    reducer: reducerBoleto,
    middleware: crearEfectosBoleto(),
  };
}

export type ModuloBoleto = ReturnType<typeof crearModuloBoleto>;
