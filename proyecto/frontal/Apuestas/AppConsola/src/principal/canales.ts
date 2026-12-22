// Lo que el proceso principal contesta a la ventana: un manejador por cada función del
// puente. Es la frontera de confianza de la consola: lo que llega por aquí viene de una
// página web, y se trata como lo que viene de fuera.
//
//   - solo se contesta a la ventana de la consola (por la dirección de quien llama)
//   - lo que manda se comprueba antes de usarlo, aunque TypeScript diga qué tipo tiene:
//     los tipos no cruzan de un proceso a otro
//   - los fallos previstos vuelven como datos; lo imprevisto, como error
import {
  ResguardoNoEmitidoError,
  type Resguardo,
  type ServicioResguardos,
} from "@apuestas-deportivas/resguardos-servicios-api";
import { CANALES, type RespuestaEmitir } from "../contrato/puente.js";

// Lo que se usa de ipcMain. Con su forma y no con su tipo: así las pruebas le dan uno de
// mentira y este fichero no importa Electron.
export interface QuienLlama {
  readonly senderFrame: { readonly url: string } | null;
}
export type Manejador = (quien: QuienLlama, ...datos: unknown[]) => unknown;
export interface RegistroDeCanales {
  handle(canal: string, manejador: Manejador): void;
}

// Un resguardo de un tamaño razonable: quien manda diez mil líneas no quiere un resguardo.
const MAXIMO_DE_LINEAS = 200;
const MAXIMO_POR_LINEA = 200;

export function esResguardo(valor: unknown): valor is Resguardo {
  if (typeof valor !== "object" || valor === null) return false;
  if (!("localizador" in valor) || typeof valor.localizador !== "string") {
    return false;
  }
  if (!("lineas" in valor) || !Array.isArray(valor.lineas)) return false;
  const lineas: readonly unknown[] = valor.lineas;
  return (
    lineas.length <= MAXIMO_DE_LINEAS &&
    lineas.every(
      (linea) => typeof linea === "string" && linea.length <= MAXIMO_POR_LINEA,
    )
  );
}

export class RemitenteNoAutorizadoError extends Error {
  override readonly name = "RemitenteNoAutorizadoError";
}

export function registrarCanales(
  registro: RegistroDeCanales,
  servicio: ServicioResguardos,
  esDeLaConsola: (direccion: string) => boolean,
): void {
  // Si en la ventana acabara cargada otra página (o un marco dentro de ella), no tiene
  // por qué poder imprimir ni saber qué hay en el disco.
  const soloLaConsola = (quien: QuienLlama) => {
    const direccion = quien.senderFrame?.url;
    if (direccion === undefined || !esDeLaConsola(direccion)) {
      throw new RemitenteNoAutorizadoError(
        "Solo la ventana de la consola puede usar el puesto.",
      );
    }
  };

  registro.handle(CANALES.consultarDispositivo, (quien) => {
    soloLaConsola(quien);
    return servicio.consultarDispositivo();
  });

  registro.handle(
    CANALES.emitirResguardo,
    async (quien, resguardo): Promise<RespuestaEmitir> => {
      soloLaConsola(quien);
      if (!esResguardo(resguardo)) {
        return {
          ok: false,
          motivo: "resguardo",
          detalle: "Lo que se pide imprimir no es un resguardo.",
        };
      }
      try {
        const emitido = await servicio.emitir(resguardo);
        return {
          ok: true,
          emitido: {
            localizador: emitido.localizador,
            impresora: emitido.impresora,
            copia: emitido.copia,
            emitidoEnMs: emitido.emitidoEn.getTime(),
          },
        };
      } catch (error) {
        if (error instanceof ResguardoNoEmitidoError) {
          return { ok: false, motivo: error.motivo, detalle: error.message };
        }
        throw error;
      }
    },
  );
}
