import type {
  BoletoServidor,
  JugadorServidor,
  ProblemaServidor,
} from "@apuestas-deportivas/api-modelos-servidor";
import {
  BoletoRechazadoError,
  ServicioBoletosNoDisponibleError,
  type BoletoFormalizado,
  type CodigoRechazo,
  type ConfiguracionServicioBoletos,
  type Jugador,
  type NuevoBoleto,
  type ServicioBoletos,
} from "@apuestas-deportivas/boleto-servicios-api";
import { aBoleto, aJugador, aNuevoBoletoServidor } from "./mappers.js";

// Los códigos con los que el servidor rechaza un boleto. Cualquier otro error (un 500, un
// 404 de un jugador que no existe) no es culpa del boleto: el servicio no está disponible.
const RECHAZOS: ReadonlySet<string> = new Set<CodigoRechazo>([
  "CuotaCambiada",
  "MercadoNoAdmiteApuestas",
  "SaldoInsuficiente",
  "JugadorNoPuedeApostar",
  "SeleccionNoEncontrada",
  "SeleccionRepetida",
  "TodasLasSelecciones",
  "BoletoNoValido",
  "PeticionNoValida",
]);

const esRechazo = (codigo: string): codigo is CodigoRechazo =>
  RECHAZOS.has(codigo);

export class ServicioBoletosHttp implements ServicioBoletos {
  private readonly urlBase: string;

  constructor(private readonly configuracion: ConfiguracionServicioBoletos) {
    // Sin la barra final, para pegarle rutas sin que queden dos.
    this.urlBase = configuracion.urlBase.replace(/\/$/, "");
  }

  async obtenerJugador(): Promise<Jugador> {
    return aJugador(await this.pedir<JugadorServidor>("/v1/jugador"));
  }

  async listarBoletos(): Promise<readonly BoletoFormalizado[]> {
    const boletos = await this.pedir<readonly BoletoServidor[]>("/v1/boletos");
    return boletos.map(aBoleto);
  }

  async formalizarBoleto(nuevo: NuevoBoleto): Promise<BoletoFormalizado> {
    const boleto = await this.pedir<BoletoServidor>("/v1/boletos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(aNuevoBoletoServidor(nuevo)),
    });
    return aBoleto(boleto);
  }

  private async pedir<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
    let respuesta: Response;
    try {
      respuesta = await fetch(this.urlBase + ruta, {
        ...opciones,
        signal: AbortSignal.timeout(this.configuracion.tiempoMaximoPeticionMs),
      });
    } catch (causa) {
      throw new ServicioBoletosNoDisponibleError(
        "No se ha podido hablar con el servidor.",
        { cause: causa },
      );
    }
    // Lo que llega del servidor tiene la forma del contrato: es de quien nos fiamos.
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    if (respuesta.ok) return (await respuesta.json()) as T;

    const problema = await leerProblema(respuesta);
    if (problema !== null && esRechazo(problema.codigo)) {
      throw new BoletoRechazadoError(
        problema.codigo,
        problema.detail ?? problema.title,
        {
          seleccionId: problema.seleccionId ?? undefined,
          mercadoId: problema.mercadoId ?? undefined,
          cuotaVigente: problema.cuotaVigente ?? undefined,
        },
      );
    }
    throw new ServicioBoletosNoDisponibleError(
      `El servidor ha respondido ${String(respuesta.status)}.`,
    );
  }
}

// null si la respuesta no trae un problema del contrato (un 502 de un proxy, por ejemplo).
async function leerProblema(
  respuesta: Response,
): Promise<ProblemaServidor | null> {
  try {
    const cuerpo: unknown = await respuesta.json();
    if (
      typeof cuerpo === "object" &&
      cuerpo !== null &&
      "codigo" in cuerpo &&
      typeof cuerpo.codigo === "string"
    ) {
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
      return cuerpo as ProblemaServidor;
    }
    return null;
  } catch {
    return null;
  }
}
