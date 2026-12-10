// El efecto que convierte una pulsación en un mercado del catálogo en una línea del boleto.
import { expect } from "chai";
import {
  elegirSeleccionDeMercado,
  seleccionarElegidas,
  seleccionarLineas,
  validarBoleto,
} from "../../src/index.js";
import { APUESTA } from "./datos.js";
import { crearStore } from "./store-de-prueba.js";

const pulsar = (mercadoId: string, seleccionId: string) =>
  elegirSeleccionDeMercado({ mercadoId, seleccionId });

describe("elegir una selección de un mercado del catálogo", () => {
  it("hace la línea con lo que sabe el catálogo: mercado, partido y cuota de ahora", () => {
    const { store, estado } = crearStore();

    store.dispatch(pulsar("m-resultado", "s-local"));

    expect(seleccionarLineas(estado())).to.deep.equal([
      {
        seleccionId: "s-local",
        mercadoId: "m-resultado",
        descripcion: "Resultado final · Real Madrid",
        evento: "Real Madrid – Betis",
        cuota: 1.85,
      },
    ]);
  });

  it("de mercados distintos, entran todas", () => {
    const { store, estado } = crearStore();

    store.dispatch(pulsar("m-resultado", "s-local"));
    store.dispatch(pulsar("m-goles", "s-mas"));

    expect(seleccionarElegidas(estado())).to.deep.equal(["s-local", "s-mas"]);
  });

  it("nunca todas: la última que falta de un mercado no entra", () => {
    const { store, estado } = crearStore();
    store.dispatch(pulsar("m-resultado", "s-local"));
    store.dispatch(pulsar("m-resultado", "s-empate"));

    store.dispatch(pulsar("m-resultado", "s-visitante"));
    store.dispatch(pulsar("m-goles", "s-mas"));
    store.dispatch(pulsar("m-goles", "s-menos"));

    expect(seleccionarElegidas(estado())).to.deep.equal([
      "s-local",
      "s-empate",
      "s-mas",
    ]);
  });

  it("lo ya apostado cuenta: no se cubre un mercado entero en dos veces", () => {
    const { store, estado } = crearStore();
    store.dispatch(pulsar("m-goles", "s-mas"));
    store.dispatch(validarBoleto(APUESTA));

    store.dispatch(pulsar("m-goles", "s-menos"));
    expect(seleccionarElegidas(estado())).to.deep.equal([]);

    // A lo que ya se apostó sí se puede volver a apostar.
    store.dispatch(pulsar("m-goles", "s-mas"));
    expect(seleccionarElegidas(estado())).to.deep.equal(["s-mas"]);
  });

  it("la que ya está en el boleto no vuelve a entrar", () => {
    const { store, estado } = crearStore();

    store.dispatch(pulsar("m-resultado", "s-local"));
    store.dispatch(pulsar("m-resultado", "s-local"));

    expect(seleccionarLineas(estado())).to.have.length(1);
  });

  it("de un mercado que no admite apuestas, ninguna", () => {
    const { store, estado } = crearStore();

    store.dispatch(pulsar("m-cerrado", "s-si"));

    expect(seleccionarLineas(estado())).to.deep.equal([]);
  });

  it("un mercado o una selección que el catálogo no tiene, tampoco", () => {
    const { store, estado } = crearStore();

    store.dispatch(pulsar("no-esta", "s-local"));
    store.dispatch(pulsar("m-resultado", "no-esta"));
    store.dispatch(pulsar("m-resultado", "s-mas"));

    expect(seleccionarLineas(estado())).to.deep.equal([]);
  });

  it("sin catálogo en el store no rompe: no entra nada", () => {
    const { store, estado } = crearStore({ conCatalogo: false });

    store.dispatch(pulsar("m-resultado", "s-local"));

    expect(seleccionarLineas(estado())).to.deep.equal([]);
  });
});
