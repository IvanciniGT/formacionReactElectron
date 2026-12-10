// Como el del catálogo: esta librería no crea ningún store, entrega el slice «boleto» para
// que quien la use lo inyecte en el suyo (raiz.inject(modulo)). No tiene efectos todavía:
// cuando validar mande la apuesta al servidor, irán aquí, como middleware.
import { reducerBoleto } from "./reducer.js";

export function crearModuloBoleto() {
  return {
    reducerPath: "boleto" as const,
    reducer: reducerBoleto,
  };
}

export type ModuloBoleto = ReturnType<typeof crearModuloBoleto>;
