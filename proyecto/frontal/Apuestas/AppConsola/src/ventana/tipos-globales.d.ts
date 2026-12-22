// Lo que el puente deja en la ventana. Puede faltar: si la página se abre en un navegador
// cualquiera, no hay consola detrás.
import type { PuenteConsola } from "../contrato/puente";

declare global {
  interface Window {
    readonly consola?: PuenteConsola;
  }
}
