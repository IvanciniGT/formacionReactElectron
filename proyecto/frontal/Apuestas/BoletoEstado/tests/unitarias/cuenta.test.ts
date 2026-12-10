// Las cuentas de un boleto, caso a caso.
import { expect } from "chai";
import {
  calcularCuenta,
  importeVecino,
  IMPORTE_INICIAL,
  IMPORTES,
} from "../../src/index.js";
import { linea } from "./datos.js";

// Las dos primeras, del mismo mercado.
const LOCAL = linea("local", "m-resultado", 1.85);
const EMPATE = linea("empate", "m-resultado", 3.6);
const GOLES = linea("goles", "m-goles", 2.1);
const AMBOS = linea("ambos", "m-ambos", 1.8);

describe("calcularCuenta", () => {
  it("sin líneas: ni tipo ni dinero", () => {
    expect(calcularCuenta([], 10)).to.deep.equal({
      tipo: null,
      cuotaTotal: null,
      totalApostado: 0,
      ganancia: 0,
    });
  });

  it("una línea: una combinada de una, a su cuota", () => {
    expect(calcularCuenta([LOCAL], 10)).to.deep.equal({
      tipo: "combinada",
      cuotaTotal: 1.85,
      totalApostado: 10,
      ganancia: 18.5,
    });
  });

  it("de mercados distintos: las cuotas se multiplican y se apuesta una vez", () => {
    expect(calcularCuenta([LOCAL, GOLES], 10)).to.deep.equal({
      tipo: "combinada",
      cuotaTotal: 3.89,
      totalApostado: 10,
      // 1,85 × 2,1 × 10, al céntimo: en coma flotante sale 38,850000000000001.
      ganancia: 38.85,
    });
    expect(calcularCuenta([LOCAL, GOLES, AMBOS], 20)).to.include({
      totalApostado: 20,
      ganancia: 139.86,
    });
  });

  it("dos del mismo mercado: simples, una apuesta por línea", () => {
    expect(calcularCuenta([LOCAL, EMPATE], 10)).to.deep.equal({
      tipo: "simples",
      cuotaTotal: null,
      totalApostado: 20,
      // De las dos solo puede ganar una: lo máximo es la mejor cuota, la del empate.
      ganancia: 36,
    });
  });

  it("en simples, lo máximo es la mejor cuota de cada mercado", () => {
    expect(calcularCuenta([LOCAL, EMPATE, GOLES], 10)).to.include({
      tipo: "simples",
      totalApostado: 30,
      // 3,6 × 10 del primer mercado y 2,1 × 10 del segundo.
      ganancia: 57,
    });
  });
});

describe("los importes", () => {
  it("el inicial es uno de la lista", () => {
    expect(IMPORTES).to.include(IMPORTE_INICIAL);
  });

  it("el vecino es el siguiente o el anterior; null en los extremos", () => {
    expect(importeVecino(10, 1)).to.equal(20);
    expect(importeVecino(10, -1)).to.equal(5);
    expect(importeVecino(1, -1)).to.equal(null);
    expect(importeVecino(100, 1)).to.equal(null);
  });
});
