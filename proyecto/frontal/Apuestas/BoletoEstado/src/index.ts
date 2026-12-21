// Lo que se inyecta
export { crearModuloBoleto, type ModuloBoleto } from "./modulo.js";

// Las piezas del slice
export type * from "./estado.js";
export { reducerBoleto } from "./reducer.js";
export * from "./acciones.js";
export * from "./selectores.js";

// Las cuentas y las reglas: funciones puras, para quien pinte el boleto y los mercados
export * from "./cuenta.js";
export * from "./reglas.js";
export * from "./textos.js";
