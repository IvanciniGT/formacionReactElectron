// El servicio de resguardos del proceso principal, sin impresora y sin disco: los dos son
// interfaces, y aquí se le dan dobles. Lo que se prueba es lo que es suyo: el orden
// (primero el papel, luego la copia) y qué error sale cuando falla cada cosa.
//
//   stub   una impresora o un archivo que responde lo que la prueba dice (vi.fn con
//          mockResolvedValue / mockRejectedValue)
//   spy    los mismos, mirados después: con qué se les llamó y en qué orden
//   dummy  un dispositivo que la prueba no espera que se use: si se usa, falla
import {
  ResguardoNoEmitidoError,
  type Resguardo,
} from "@apuestas-deportivas/resguardos-servicios-api";
import { describe, expect, it, vi } from "vitest";
import type {
  Archivo,
  Impresora,
} from "../../../src/principal/resguardos/dispositivos";
import { ServicioResguardosLocal } from "../../../src/principal/resguardos/servicio-resguardos-local";

const RESGUARDO: Resguardo = { localizador: "b-1", lineas: ["Uno", "Dos"] };
const AHORA = new Date("2030-05-11T18:00:00Z");

function dobles() {
  const orden: string[] = [];
  const impresora = {
    nombre: "Térmica",
    imprimir: vi.fn<Impresora["imprimir"]>(() => {
      orden.push("imprimir");
      return Promise.resolve();
    }),
  };
  const archivo = {
    carpeta: "/copias",
    guardar: vi.fn<Archivo["guardar"]>((resguardo) => {
      orden.push("guardar");
      return Promise.resolve(`/copias/${resguardo.localizador}.txt`);
    }),
  };
  return { impresora, archivo, orden };
}

// Un dispositivo que no se tiene que usar. Si alguien lo usa, la prueba se entera.
const NO_SE_USA = () => Promise.reject(new Error("Este doble no se usa"));

// El error con el que rechaza una promesa. Si no rechaza, la prueba falla.
async function errorDe(promesa: Promise<unknown>): Promise<unknown> {
  try {
    await promesa;
  } catch (error) {
    return error;
  }
  throw new Error("Se esperaba un error y no lo ha habido");
}

describe("ServicioResguardosLocal", () => {
  it("dice con qué dispositivos cuenta, sin usarlos (dummies)", async () => {
    const servicio = new ServicioResguardosLocal(
      { nombre: "Térmica", imprimir: NO_SE_USA },
      { carpeta: "/copias", guardar: NO_SE_USA },
    );

    expect(await servicio.consultarDispositivo()).toEqual({
      impresora: "Térmica",
      carpetaDeCopias: "/copias",
    });
  });

  it("emitir imprime y guarda el mismo resguardo, y dice dónde y cuándo (spies)", async () => {
    const { impresora, archivo } = dobles();
    const servicio = new ServicioResguardosLocal(
      impresora,
      archivo,
      () => AHORA,
    );

    const emitido = await servicio.emitir(RESGUARDO);

    expect(impresora.imprimir).toHaveBeenCalledExactlyOnceWith(RESGUARDO);
    expect(archivo.guardar).toHaveBeenCalledExactlyOnceWith(RESGUARDO);
    expect(emitido).toEqual({
      localizador: "b-1",
      impresora: "Térmica",
      copia: "/copias/b-1.txt",
      emitidoEn: AHORA,
    });
  });

  it("primero el papel y después la copia (spy)", async () => {
    const { impresora, archivo, orden } = dobles();

    await new ServicioResguardosLocal(impresora, archivo).emitir(RESGUARDO);

    expect(orden).toEqual(["imprimir", "guardar"]);
  });

  it("sin reloj inyectado, la hora es la de ahora", async () => {
    const { impresora, archivo } = dobles();
    const antes = Date.now();

    const emitido = await new ServicioResguardosLocal(
      impresora,
      archivo,
    ).emitir(RESGUARDO);

    expect(emitido.emitidoEn.getTime()).toBeGreaterThanOrEqual(antes);
  });

  it("si la impresora falla, no se guarda copia: no se ha entregado nada (stub + spy)", async () => {
    const { impresora, archivo } = dobles();
    const sinPapel = new Error("sin papel");
    impresora.imprimir.mockRejectedValue(sinPapel);

    const error = await errorDe(
      new ServicioResguardosLocal(impresora, archivo).emitir(RESGUARDO),
    );

    expect(error).toBeInstanceOf(ResguardoNoEmitidoError);
    expect(error).toMatchObject({
      motivo: "impresora",
      message: "No se ha podido imprimir en «Térmica».",
      cause: sinPapel,
    });
    expect(archivo.guardar).not.toHaveBeenCalled();
  });

  it("si falla el disco, el papel ya ha salido y el error dice que falta la copia (stub)", async () => {
    const { impresora, archivo } = dobles();
    const discoLleno = new Error("disco lleno");
    archivo.guardar.mockRejectedValue(discoLleno);

    const error = await errorDe(
      new ServicioResguardosLocal(impresora, archivo).emitir(RESGUARDO),
    );

    expect(error).toMatchObject({
      motivo: "copia",
      message: "No se ha podido guardar la copia en «/copias».",
      cause: discoLleno,
    });
    expect(impresora.imprimir).toHaveBeenCalledOnce();
  });

  it.each(["../fuera", "a/b", "", "con espacios", "x".repeat(65)])(
    "un localizador que no puede ser un fichero («%s») no llega ni a la impresora (dummies)",
    async (localizador) => {
      const servicio = new ServicioResguardosLocal(
        { nombre: "Térmica", imprimir: NO_SE_USA },
        { carpeta: "/copias", guardar: NO_SE_USA },
      );

      const error = await errorDe(
        servicio.emitir({ ...RESGUARDO, localizador }),
      );

      expect(error).toMatchObject({ motivo: "resguardo" });
    },
  );
});
