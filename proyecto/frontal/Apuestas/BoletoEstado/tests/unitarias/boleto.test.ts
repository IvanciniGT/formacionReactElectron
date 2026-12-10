// El slice «boleto» en un store de verdad, inyectado como lo hará la aplicación.
import { combineSlices, configureStore } from "@reduxjs/toolkit";
import { expect } from "chai";
import {
  crearModuloBoleto,
  elegirSeleccion,
  quitarSeleccion,
  seleccionarApostadas,
  seleccionarBoleto,
  seleccionarElegidas,
  seleccionarLineas,
  validarBoleto,
  vaciarBoleto,
  type EstadoConBoleto,
  type LineaBoleto,
} from "../../src/index.js";

const linea = (seleccionId: string, mercadoId = "m1"): LineaBoleto => ({
  seleccionId,
  mercadoId,
  descripcion: `Selección ${seleccionId}`,
  evento: "Real Madrid – Betis",
  cuota: 1.85,
});

function crearStore() {
  const raiz = combineSlices().withLazyLoadedSlices<EstadoConBoleto>();
  const store = configureStore({ reducer: raiz });
  raiz.inject(crearModuloBoleto());
  return { store, estado: () => store.getState() };
}

describe("el slice «boleto»", () => {
  it("recién inyectado todavía no está en el estado, y se lee como vacío", () => {
    const { estado } = crearStore();

    expect(estado().boleto).to.equal(undefined);
    expect(seleccionarBoleto(estado())).to.deep.equal({
      lineas: [],
      apostadas: [],
    });
    expect(seleccionarElegidas(estado())).to.deep.equal([]);
    expect(seleccionarApostadas(estado())).to.deep.equal([]);
  });

  it("elegir añade la línea, en el orden en que se eligen", () => {
    const { store, estado } = crearStore();

    store.dispatch(elegirSeleccion(linea("b")));
    store.dispatch(elegirSeleccion(linea("a")));

    expect(seleccionarLineas(estado())).to.deep.equal([linea("b"), linea("a")]);
    expect(seleccionarElegidas(estado())).to.deep.equal(["b", "a"]);
  });

  it("elegir dos veces la misma no la duplica", () => {
    const { store, estado } = crearStore();

    store.dispatch(elegirSeleccion(linea("a")));
    store.dispatch(elegirSeleccion(linea("a")));

    expect(seleccionarElegidas(estado())).to.deep.equal(["a"]);
  });

  it("quitar saca solo esa; quitar una que no está no hace nada", () => {
    const { store, estado } = crearStore();
    store.dispatch(elegirSeleccion(linea("a")));
    store.dispatch(elegirSeleccion(linea("b")));

    store.dispatch(quitarSeleccion("a"));
    store.dispatch(quitarSeleccion("no-esta"));

    expect(seleccionarElegidas(estado())).to.deep.equal(["b"]);
  });

  it("vaciar tira lo elegido, pero no lo ya apostado", () => {
    const { store, estado } = crearStore();
    store.dispatch(elegirSeleccion(linea("a")));
    store.dispatch(validarBoleto());
    store.dispatch(elegirSeleccion(linea("b")));

    store.dispatch(vaciarBoleto());

    expect(seleccionarElegidas(estado())).to.deep.equal([]);
    expect(seleccionarApostadas(estado())).to.deep.equal(["a"]);
  });

  it("validar pasa lo elegido a apostado y deja el boleto vacío", () => {
    const { store, estado } = crearStore();
    store.dispatch(elegirSeleccion(linea("a")));
    store.dispatch(elegirSeleccion(linea("b")));

    store.dispatch(validarBoleto());

    expect(seleccionarLineas(estado())).to.deep.equal([]);
    expect(seleccionarApostadas(estado())).to.deep.equal(["a", "b"]);
  });

  it("apostar otra vez a lo mismo no lo repite entre lo apostado", () => {
    const { store, estado } = crearStore();
    store.dispatch(elegirSeleccion(linea("a")));
    store.dispatch(validarBoleto());
    store.dispatch(elegirSeleccion(linea("a")));
    store.dispatch(elegirSeleccion(linea("b")));

    store.dispatch(validarBoleto());

    expect(seleccionarApostadas(estado())).to.deep.equal(["a", "b"]);
  });

  it("los ids de lo elegido son la misma lista mientras no cambie el boleto", () => {
    const { store, estado } = crearStore();
    store.dispatch(elegirSeleccion(linea("a")));

    const antes = seleccionarElegidas(estado());
    expect(seleccionarElegidas(estado())).to.equal(antes);

    store.dispatch(elegirSeleccion(linea("b")));
    expect(seleccionarElegidas(estado())).to.not.equal(antes);
  });
});
