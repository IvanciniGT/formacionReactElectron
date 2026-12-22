// El fake también se prueba: si no cumple el contrato, todo lo que se pruebe contra él
// estará probado contra otra cosa.
import {
  ResguardoNoEmitidoError,
  ServicioResguardosNoDisponibleError,
  type Resguardo,
} from "@apuestas-deportivas/resguardos-servicios-api";
import { expect } from "chai";
import {
  DISPOSITIVO_DE_MENTIRA,
  ServicioResguardosEnMemoria,
} from "../../src/index.js";

const RESGUARDO: Resguardo = { localizador: "b-1", lineas: ["Uno", "Dos"] };
const AHORA = new Date("2030-05-11T18:00:00Z");

// Lo que lanza una promesa, para mirarlo. Si no lanza, la prueba falla aquí.
async function errorDe(promesa: Promise<unknown>): Promise<unknown> {
  try {
    await promesa;
  } catch (error) {
    return error;
  }
  throw new Error("Se esperaba un error y no lo ha habido");
}

describe("ServicioResguardosEnMemoria", () => {
  it("dice con qué dispositivo cuenta: el de mentira, o el que se le dé", async () => {
    const propio = { impresora: "Otra", carpetaDeCopias: "/otra" };

    expect(
      await new ServicioResguardosEnMemoria().consultarDispositivo(),
    ).to.equal(DISPOSITIVO_DE_MENTIRA);
    expect(
      await new ServicioResguardosEnMemoria(propio).consultarDispositivo(),
    ).to.equal(propio);
  });

  it("emitir imprime, guarda la copia y dice dónde y cuándo", async () => {
    const servicio = new ServicioResguardosEnMemoria(undefined, () => AHORA);

    const emitido = await servicio.emitir(RESGUARDO);

    expect(emitido).to.deep.equal({
      localizador: "b-1",
      impresora: "Impresora de mentira",
      copia: "/copias-de-mentira/b-1.txt",
      emitidoEn: AHORA,
    });
    expect(servicio.impresos).to.deep.equal([RESGUARDO]);
    expect(servicio.copias.get("b-1")).to.deep.equal(["Uno", "Dos"]);
  });

  it("sin reloj inyectado, la hora es la de ahora", async () => {
    const antes = Date.now();

    const emitido = await new ServicioResguardosEnMemoria().emitir(RESGUARDO);

    expect(emitido.emitidoEn.getTime()).to.be.at.least(antes);
  });

  it("un localizador que no puede ser un fichero no se emite", async () => {
    const servicio = new ServicioResguardosEnMemoria();

    const error = await errorDe(
      servicio.emitir({ ...RESGUARDO, localizador: "../fuera" }),
    );

    expect(error).to.be.instanceOf(ResguardoNoEmitidoError);
    expect((error as ResguardoNoEmitidoError).motivo).to.equal("resguardo");
    expect(servicio.impresos).to.deep.equal([]);
  });

  it("con la impresora averiada no sale papel ni se guarda copia", async () => {
    const servicio = new ServicioResguardosEnMemoria();
    servicio.averiar("impresora");

    const error = await errorDe(servicio.emitir(RESGUARDO));

    expect((error as ResguardoNoEmitidoError).motivo).to.equal("impresora");
    expect(servicio.impresos).to.deep.equal([]);
    expect(servicio.copias.size).to.equal(0);
  });

  it("con el disco averiado el papel sí sale, y lo que falta es la copia", async () => {
    const servicio = new ServicioResguardosEnMemoria();
    servicio.averiar("copia");

    const error = await errorDe(servicio.emitir(RESGUARDO));

    expect((error as ResguardoNoEmitidoError).motivo).to.equal("copia");
    expect(servicio.impresos).to.deep.equal([RESGUARDO]);
    expect(servicio.copias.size).to.equal(0);
  });

  it("con el servicio caído no contesta a nada", async () => {
    const servicio = new ServicioResguardosEnMemoria();
    servicio.averiar("servicio");

    expect(await errorDe(servicio.consultarDispositivo())).to.be.instanceOf(
      ServicioResguardosNoDisponibleError,
    );
    expect(await errorDe(servicio.emitir(RESGUARDO))).to.be.instanceOf(
      ServicioResguardosNoDisponibleError,
    );
  });

  it("reparado, vuelve a emitir", async () => {
    const servicio = new ServicioResguardosEnMemoria();
    servicio.averiar("impresora");
    servicio.reparar();

    await servicio.emitir(RESGUARDO);

    expect(servicio.impresos).to.have.length(1);
  });
});
