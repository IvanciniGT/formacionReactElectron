// Lo que el proceso principal contesta a la ventana, sin Electron: en vez de ipcMain se le
// da un registro de mentira que guarda los manejadores, y la prueba los llama como los
// llamaría Electron. El servicio es el fake en memoria.
//
// Es la frontera de confianza: la mitad de las pruebas son de lo que NO se deja pasar.
import { ServicioResguardosEnMemoria } from "@apuestas-deportivas/resguardos-servicios-fake";
import { describe, expect, it, vi } from "vitest";
import { CANALES } from "../../../src/contrato/puente";
import {
  esResguardo,
  registrarCanales,
  RemitenteNoAutorizadoError,
  type Manejador,
  type QuienLlama,
} from "../../../src/principal/canales";

const AHORA = new Date("2030-05-11T18:00:00Z");
const LA_CONSOLA: QuienLlama = {
  senderFrame: { url: "consola://app/index.html" },
};
const RESGUARDO = { localizador: "b-1", lineas: ["Uno", "Dos"] };

function montar() {
  const servicio = new ServicioResguardosEnMemoria(undefined, () => AHORA);
  const manejadores = new Map<string, Manejador>();
  registrarCanales(
    { handle: (canal, manejador) => manejadores.set(canal, manejador) },
    servicio,
    (direccion) => direccion.startsWith("consola://app/"),
  );
  // Como lo hace Electron: llama al manejador del canal con quién llama y lo que manda.
  const invocar = (canal: string, quien: QuienLlama, ...datos: unknown[]) => {
    const manejador = manejadores.get(canal);
    if (!manejador) throw new Error(`Nadie contesta en «${canal}»`);
    return Promise.resolve().then(() => manejador(quien, ...datos));
  };
  return { servicio, manejadores, invocar };
}

describe("los canales del proceso principal", () => {
  it("se registra uno por cada función del puente, y ninguno más", () => {
    const { manejadores } = montar();

    expect([...manejadores.keys()].sort()).toEqual(
      Object.values(CANALES).sort(),
    );
  });

  it("consultar el dispositivo devuelve el del servicio", async () => {
    const { invocar } = montar();

    expect(await invocar(CANALES.consultarDispositivo, LA_CONSOLA)).toEqual({
      impresora: "Impresora de mentira",
      carpetaDeCopias: "/copias-de-mentira",
    });
  });

  it("emitir devuelve lo emitido como datos que se pueden copiar: el instante, en milisegundos", async () => {
    const { invocar, servicio } = montar();

    const respuesta = await invocar(
      CANALES.emitirResguardo,
      LA_CONSOLA,
      RESGUARDO,
    );

    expect(respuesta).toEqual({
      ok: true,
      emitido: {
        localizador: "b-1",
        impresora: "Impresora de mentira",
        copia: "/copias-de-mentira/b-1.txt",
        emitidoEnMs: AHORA.getTime(),
      },
    });
    // Lo que cruza de proceso tiene que sobrevivir a una copia.
    expect(structuredClone(respuesta)).toEqual(respuesta);
    expect(servicio.impresos).toEqual([RESGUARDO]);
  });

  it.each(["impresora", "copia"] as const)(
    "un fallo previsto (%s) vuelve como respuesta, no como error: un error perdería su clase al cruzar",
    async (averia) => {
      const { invocar, servicio } = montar();
      servicio.averiar(averia);

      const respuesta = await invocar(
        CANALES.emitirResguardo,
        LA_CONSOLA,
        RESGUARDO,
      );

      expect(respuesta).toMatchObject({ ok: false, motivo: averia });
    },
  );

  it("un fallo imprevisto sí sale como error", async () => {
    const { invocar, servicio } = montar();
    servicio.averiar("servicio");

    await expect(
      invocar(CANALES.emitirResguardo, LA_CONSOLA, RESGUARDO),
    ).rejects.toThrow("El servicio no contesta.");
  });

  describe("a quién se contesta", () => {
    it.each([
      ["otra página", { senderFrame: { url: "https://sitio.malo/" } }],
      ["un fichero del disco", { senderFrame: { url: "file:///tmp/x.html" } }],
      ["un marco que ya no existe", { senderFrame: null }],
    ])("a %s no se le contesta nada", async (_quien, quien) => {
      const { invocar, servicio } = montar();
      const emitir = vi.spyOn(servicio, "emitir");

      await expect(
        invocar(CANALES.consultarDispositivo, quien),
      ).rejects.toThrow(RemitenteNoAutorizadoError);
      await expect(
        invocar(CANALES.emitirResguardo, quien, RESGUARDO),
      ).rejects.toThrow(RemitenteNoAutorizadoError);
      expect(emitir).not.toHaveBeenCalled();
    });
  });

  describe("lo que manda la ventana se comprueba antes de usarlo", () => {
    it.each([
      ["nada", undefined],
      ["un texto", "b-1"],
      ["null", null],
      ["sin localizador", { lineas: [] }],
      ["un localizador que no es texto", { localizador: 7, lineas: [] }],
      ["sin líneas", { localizador: "b-1" }],
      ["líneas que no son una lista", { localizador: "b-1", lineas: "Uno" }],
      ["una línea que no es texto", { localizador: "b-1", lineas: ["Uno", 2] }],
      [
        "demasiadas líneas",
        { localizador: "b-1", lineas: Array<string>(201).fill("x") },
      ],
      [
        "una línea larguísima",
        { localizador: "b-1", lineas: ["x".repeat(201)] },
      ],
    ])("%s no es un resguardo: no llega al servicio", async (_que, dato) => {
      const { invocar, servicio } = montar();

      const respuesta = await invocar(
        CANALES.emitirResguardo,
        LA_CONSOLA,
        dato,
      );

      expect(esResguardo(dato)).toBe(false);
      expect(respuesta).toMatchObject({ ok: false, motivo: "resguardo" });
      expect(servicio.impresos).toEqual([]);
    });

    it("un localizador con forma de ruta lo para el servicio, que es quien toca el disco", async () => {
      const { invocar, servicio } = montar();

      const respuesta = await invocar(CANALES.emitirResguardo, LA_CONSOLA, {
        localizador: "../../fuera",
        lineas: [],
      });

      expect(respuesta).toMatchObject({ ok: false, motivo: "resguardo" });
      expect(servicio.impresos).toEqual([]);
    });

    it("un resguardo en el límite sí vale", () => {
      expect(
        esResguardo({
          localizador: "b-1",
          lineas: Array<string>(200).fill("x".repeat(200)),
        }),
      ).toBe(true);
    });
  });
});
