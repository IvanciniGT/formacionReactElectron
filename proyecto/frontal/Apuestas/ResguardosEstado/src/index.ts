// Lo que se inyecta
export { crearModuloResguardos, type ModuloResguardos } from "./modulo.js";
export type { OpcionesResguardos } from "./efectos.js";

// Las piezas del slice
export type * from "./estado.js";
export { reducerResguardos } from "./reducer.js";
export * from "./acciones.js";
export * from "./selectores.js";

// Qué lleva escrito un resguardo y cómo se cuenta lo que le pasa: funciones puras
export * from "./resguardo.js";
export * from "./textos.js";
