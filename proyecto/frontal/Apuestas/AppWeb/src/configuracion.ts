// La configuración de la aplicación: lo único que cambia de un entorno a otro. Las
// librerías no deciden ninguno de estos valores: los reciben al crearse.
//
// La dirección del backend: en desarrollo (vite) es la del servidor arrancado en la máquina,
// o la que diga VITE_URL_BACKEND. Construida, la aplicación no lleva escrita ninguna: pide
// el API al mismo sitio que la sirve, y es el nginx de su imagen el que lo pasa al backend.
// Así una misma construcción vale para cualquier entorno.
import type { ConfiguracionServicioBoletos } from "@apuestas-deportivas/boleto-servicios-api";
import type { ConfiguracionServicioEventos } from "@apuestas-deportivas/catalogo-servicios-api";

const URL_EN_DESARROLLO = "http://localhost:5080";

function urlBackend(): string {
  const url: unknown = import.meta.env["VITE_URL_BACKEND"];
  if (typeof url === "string" && url !== "") return url;
  return import.meta.env.DEV ? URL_EN_DESARROLLO : window.location.origin;
}

export interface Configuracion {
  readonly eventos: ConfiguracionServicioEventos;
  readonly boletos: ConfiguracionServicioBoletos;
  // Cada cuánto se vuelve a pedir el listado: en él las cuotas no llegan en tiempo real
  // (eso es del evento abierto), y sin esto se quedarían como al entrar.
  readonly refrescoListadoMs: number;
}

export const configuracion: Configuracion = {
  eventos: {
    urlBase: urlBackend(),
    tiempoMaximoPeticionMs: 8000,
    esperasReconexionMs: import.meta.env.DEV
      ? [1000, 2000, 3000, 4000]
      : [1000, 10000, 30000, 60000],
    nivelDeRegistro: import.meta.env.DEV ? "informacion" : "aviso",
  },
  boletos: {
    urlBase: urlBackend(),
    tiempoMaximoPeticionMs: 8000,
  },
  refrescoListadoMs: 5000,
};
