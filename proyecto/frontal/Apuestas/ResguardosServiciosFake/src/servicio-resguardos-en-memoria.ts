// Un ServicioResguardos de mentira (un FAKE): funciona de verdad, pero con atajos que no
// valen fuera de las pruebas. No imprime ni escribe en disco: apunta en una lista lo que
// se le pide emitir, y se le puede estropear la impresora o el disco para ver qué hace con
// ello quien lo usa.
//
// Se comporta como dice el contrato, que es lo que lo hace un fake y no un stub: valida el
// localizador, y si falla la impresora no guarda copia.
import {
  LOCALIZADOR_VALIDO,
  ResguardoNoEmitidoError,
  ServicioResguardosNoDisponibleError,
  type Dispositivo,
  type MotivoFallo,
  type Resguardo,
  type ResguardoEmitido,
  type ServicioResguardos,
} from "@apuestas-deportivas/resguardos-servicios-api";

// Lo que se le puede estropear: la impresora, el disco, o el servicio entero.
export type Averia = Exclude<MotivoFallo, "resguardo"> | "servicio";

export const DISPOSITIVO_DE_MENTIRA: Dispositivo = {
  impresora: "Impresora de mentira",
  carpetaDeCopias: "/copias-de-mentira",
};

export class ServicioResguardosEnMemoria implements ServicioResguardos {
  // Lo que ha salido por la «impresora», en orden.
  readonly impresos: Resguardo[] = [];
  // Las copias guardadas, por localizador.
  readonly copias = new Map<string, readonly string[]>();
  private averia: Averia | null = null;

  constructor(
    private readonly dispositivo: Dispositivo = DISPOSITIVO_DE_MENTIRA,
    // El reloj se inyecta: una prueba no puede depender de qué hora es.
    private readonly ahora: () => Date = () => new Date(),
  ) {}

  averiar(averia: Averia): void {
    this.averia = averia;
  }

  reparar(): void {
    this.averia = null;
  }

  consultarDispositivo(): Promise<Dispositivo> {
    if (this.averia === "servicio") return Promise.reject(this.sinServicio());
    return Promise.resolve(this.dispositivo);
  }

  emitir(resguardo: Resguardo): Promise<ResguardoEmitido> {
    // Lo que emitirYa lance dentro del ejecutor sale como promesa rechazada.
    return new Promise((resolver) => {
      resolver(this.emitirYa(resguardo));
    });
  }

  private emitirYa(resguardo: Resguardo): ResguardoEmitido {
    if (this.averia === "servicio") throw this.sinServicio();
    if (!LOCALIZADOR_VALIDO.test(resguardo.localizador)) {
      throw new ResguardoNoEmitidoError(
        "resguardo",
        "El localizador no es válido.",
      );
    }
    if (this.averia === "impresora") {
      throw new ResguardoNoEmitidoError(
        "impresora",
        "La impresora no responde.",
      );
    }
    this.impresos.push(resguardo);
    if (this.averia === "copia") {
      throw new ResguardoNoEmitidoError("copia", "No se ha podido guardar.");
    }
    this.copias.set(resguardo.localizador, resguardo.lineas);
    return {
      localizador: resguardo.localizador,
      impresora: this.dispositivo.impresora,
      copia: `${this.dispositivo.carpetaDeCopias}/${resguardo.localizador}.txt`,
      emitidoEn: this.ahora(),
    };
  }

  private sinServicio() {
    return new ServicioResguardosNoDisponibleError("El servicio no contesta.");
  }
}
