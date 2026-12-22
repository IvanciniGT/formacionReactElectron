// Lo poco que este paquete tiene de código: los errores y la regla del localizador.
import { expect } from "chai";
import {
  LOCALIZADOR_VALIDO,
  ResguardoNoEmitidoError,
  ServicioResguardosNoDisponibleError,
} from "../../src/index.js";

describe("el contrato del servicio de resguardos", () => {
  it("un resguardo no emitido dice qué ha fallado y conserva la causa", () => {
    const causa = new Error("sin papel");

    const error = new ResguardoNoEmitidoError("impresora", "No hay papel", {
      cause: causa,
    });

    expect(error).to.be.instanceOf(Error);
    expect(error.name).to.equal("ResguardoNoEmitidoError");
    expect(error.motivo).to.equal("impresora");
    expect(error.message).to.equal("No hay papel");
    expect(error.cause).to.equal(causa);
  });

  it("que el servicio no esté es otro error, que se distingue por su clase", () => {
    const error = new ServicioResguardosNoDisponibleError("no contesta");

    expect(error.name).to.equal("ServicioResguardosNoDisponibleError");
    expect(error).not.to.be.instanceOf(ResguardoNoEmitidoError);
  });

  describe("el localizador, que acaba siendo un nombre de fichero", () => {
    for (const bueno of ["b-1", "7b1c0e52-4a3d-4f6e-9a21-5d8c3e9f0a11", "A9"]) {
      it(`«${bueno}» vale`, () => {
        expect(LOCALIZADOR_VALIDO.test(bueno)).to.equal(true);
      });
    }

    for (const malo of [
      "",
      "../fuera",
      "a/b",
      "a b",
      "a.txt",
      "x".repeat(65),
    ]) {
      it(`«${malo}» no vale`, () => {
        expect(LOCALIZADOR_VALIDO.test(malo)).to.equal(false);
      });
    }
  });
});
