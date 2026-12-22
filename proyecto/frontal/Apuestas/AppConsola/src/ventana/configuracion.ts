// La configuración de la ventana. Lo único que cambia de un puesto a otro es dónde está el
// backend, y eso no lo decide la ventana: se lo da el proceso principal por el puente.
import type { ConfiguracionServicioBoletos } from "@apuestas-deportivas/boleto-servicios-api";
import type { ConfiguracionServicioEventos } from "@apuestas-deportivas/catalogo-servicios-api";

// Cada cuánto se vuelve a pedir el listado: en él las cuotas no llegan en tiempo real.
export const REFRESCO_LISTADO_MS = 5000;

export interface Configuracion {
  readonly eventos: ConfiguracionServicioEventos;
  readonly boletos: ConfiguracionServicioBoletos;
}

export function crearConfiguracion(urlBackend: string): Configuracion {
  return {
    eventos: {
      urlBase: urlBackend,
      tiempoMaximoPeticionMs: 8000,
      // Un puesto está abierto todo el día: si se cae la red, que vuelva pronto.
      esperasReconexionMs: [1000, 2000, 5000, 10000],
      nivelDeRegistro: "aviso",
    },
    boletos: { urlBase: urlBackend, tiempoMaximoPeticionMs: 8000 },
  };
}
