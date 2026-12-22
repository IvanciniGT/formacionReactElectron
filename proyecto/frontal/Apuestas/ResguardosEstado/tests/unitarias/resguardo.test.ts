// Lo que lleva escrito el papel, línea a línea.
import { expect } from "chai";
import { ANCHO_RESGUARDO, componerResguardo } from "../../src/index.js";
import { guardada, VALIDADA } from "./datos.js";

describe("componerResguardo", () => {
  it("el resguardo de una doble, entero", () => {
    const lineas = componerResguardo(guardada("1"), "LOC-123");

    expect(lineas).to.deep.equal([
      "           APUESTAS DEPORTIVAS",
      "           Resguardo de apuesta",
      "------------------------------------------",
      "Localizador:",
      "LOC-123",
      "11 may 2030, 19:04",
      "------------------------------------------",
      "Real Madrid – Betis",
      "Resultado final · Real Madrid         1,85",
      "Barcelona – Sevilla",
      "Total de goles · Más de 2,5           2,10",
      "------------------------------------------",
      "Doble                               x 3,89",
      "Importe                               10 €",
      "Total apostado                     10,00 €",
      "Puedes ganar                       38,85 €",
      "------------------------------------------",
      "         Conserva este resguardo",
    ]);
  });

  it("ninguna línea se sale del papel, por largo que sea lo que haya que decir", () => {
    const apuesta = {
      ...guardada("1"),
      lineas: [
        {
          ...VALIDADA.lineas[0]!,
          evento: "Un partido con un nombre larguísimo que no cabe en el rollo",
          descripcion: "Un mercado larguísimo · con una selección larguísima",
        },
      ],
    };

    const lineas = componerResguardo(apuesta, "L".repeat(64));

    for (const linea of lineas) {
      expect(linea.length).to.be.at.most(ANCHO_RESGUARDO);
    }
  });

  it("el localizador sale entero: es lo que identifica la apuesta, y recortado no sirve", () => {
    const uuid = "cfa57db9-155f-4db1-9ec2-2ad1e34b2de2";
    const largo = "L".repeat(50);

    expect(componerResguardo(guardada("1"), uuid)).to.include(uuid);
    expect(componerResguardo(guardada("1"), largo).join("")).to.include(largo);
  });

  it("lo que se recorta es el texto, nunca la cuota", () => {
    const apuesta = {
      ...guardada("1"),
      lineas: [
        {
          ...VALIDADA.lineas[0]!,
          descripcion: "Un mercado larguísimo · con una selección larguísima",
        },
      ],
    };

    const lineas = componerResguardo(apuesta, "LOC");

    expect(lineas).to.include("Un mercado larguísimo · con una sele… 1,85");
  });

  it("sin espacios de no separación: una impresora de tickets no los conoce", () => {
    const texto = componerResguardo(guardada("1"), "LOC").join("\n");

    expect(texto).not.to.match(/[\u00a0\u202f]/u);
  });

  it("la hora es la de la sala, se imprima donde se imprima", () => {
    // En invierno Madrid va una hora por delante de UTC, no dos.
    const enInvierno = {
      ...guardada("1"),
      instanteMs: Date.parse("2030-01-11T17:04:00Z"),
    };

    expect(componerResguardo(enInvierno, "LOC")[5]).to.equal(
      "11 ene 2030, 18:04",
    );
  });

  it("con otro ancho, se ajusta a él", () => {
    const lineas = componerResguardo(guardada("1"), "LOC", 32);

    expect(lineas[2]).to.equal("-".repeat(32));
    expect(lineas).to.include("Importe                     10 €");
  });
});
