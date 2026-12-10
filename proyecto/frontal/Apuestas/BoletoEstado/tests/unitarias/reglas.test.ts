// La regla de «nunca todas», caso a caso.
import { expect } from "chai";
import { sePuedeElegir } from "../../src/index.js";

const TRES = ["a", "b", "c"];

describe("sePuedeElegir: nunca todas", () => {
  it("sin nada cubierto, cualquiera", () => {
    for (const id of TRES) expect(sePuedeElegir(TRES, [], id)).to.equal(true);
  });

  it("con todas menos una cubiertas, la que falta no; las cubiertas sí", () => {
    expect(sePuedeElegir(TRES, ["a", "b"], "c")).to.equal(false);
    expect(sePuedeElegir(TRES, ["a", "b"], "a")).to.equal(true);
    expect(sePuedeElegir(TRES, ["a"], "c")).to.equal(true);
  });

  it("las cubiertas de otros mercados no cuentan", () => {
    expect(sePuedeElegir(TRES, ["a", "x", "y"], "c")).to.equal(true);
  });

  it("de dos, solo una", () => {
    expect(sePuedeElegir(["si", "no"], ["si"], "no")).to.equal(false);
  });

  it("un mercado de una sola selección: esa se puede elegir", () => {
    expect(sePuedeElegir(["a"], [], "a")).to.equal(true);
  });

  it("una que no es de este mercado, nunca", () => {
    expect(sePuedeElegir(TRES, [], "de-otro")).to.equal(false);
    expect(sePuedeElegir(TRES, ["de-otro"], "de-otro")).to.equal(false);
  });
});
