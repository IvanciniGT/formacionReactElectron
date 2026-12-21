import type { CrearServicioBoletos } from "@apuestas-deportivas/boleto-servicios-api";
import { ServicioBoletosHttp } from "./servicio-boletos-http.js";

export { ServicioBoletosHttp } from "./servicio-boletos-http.js";

// La fábrica que define la API, con fetch. La configuración la pone la aplicación.
export const crearServicioBoletos: CrearServicioBoletos = (configuracion) =>
  new ServicioBoletosHttp(configuracion);
