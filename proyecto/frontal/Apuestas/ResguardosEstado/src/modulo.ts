// Como los demás: esta librería no crea ningún store, entrega el slice «resguardos» para
// que la aplicación lo inyecte en el suyo:
//   raiz.inject(modulo);
//   dinamicos.addMiddleware(modulo.middleware);
//
// Sus efectos leen el slice «boleto» y escuchan su confirmarApuesta: tiene que estar
// inyectado en el mismo store, y con servicio (sin él no se confirma nada).
import type { ServicioResguardos } from "@apuestas-deportivas/resguardos-servicios-api";
import { crearEfectosResguardos, type OpcionesResguardos } from "./efectos.js";
import { reducerResguardos } from "./reducer.js";

// A diferencia del boleto, aquí el servicio no es opcional: un resguardo que no sale por
// ningún sitio no es nada. Para probar, se le da el fake.
export function crearModuloResguardos(
  servicio: ServicioResguardos,
  opciones?: OpcionesResguardos,
) {
  return {
    reducerPath: "resguardos" as const,
    reducer: reducerResguardos,
    middleware: crearEfectosResguardos(servicio, opciones),
  };
}

export type ModuloResguardos = ReturnType<typeof crearModuloResguardos>;
