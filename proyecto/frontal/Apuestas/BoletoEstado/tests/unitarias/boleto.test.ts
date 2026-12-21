// El slice «boleto» en un store de verdad, inyectado como lo hará la aplicación.
import { expect } from "chai";
import {
  bajarImporte,
  elegirSeleccion,
  IMPORTES,
  quitarSeleccion,
  seleccionarApostadas,
  seleccionarBoleto,
  seleccionarCuenta,
  seleccionarElegidas,
  seleccionarGuardados,
  seleccionarImporte,
  seleccionarLineas,
  subirImporte,
  validarBoleto,
  vaciarBoleto,
} from "../../src/index.js";
import { APUESTA, linea } from "./datos.js";
import { crearStore } from "./store-de-prueba.js";

describe("el slice «boleto»", () => {
  it("recién inyectado todavía no está en el estado, y se lee como vacío", () => {
    const { estado } = crearStore({ conCatalogo: false });

    expect(estado().boleto).to.equal(undefined);
    expect(seleccionarBoleto(estado())).to.deep.equal({
      lineas: [],
      importe: 10,
      apostadas: [],
      guardados: [],
      // Lo que pone el servidor: hasta que llega, no se sabe.
      jugador: null,
      aviso: null,
    });
    expect(seleccionarElegidas(estado())).to.deep.equal([]);
    expect(seleccionarApostadas(estado())).to.deep.equal([]);
    expect(seleccionarGuardados(estado())).to.deep.equal([]);
  });

  describe("las selecciones", () => {
    it("elegir añade la línea, en el orden en que se eligen", () => {
      const { store, estado } = crearStore();

      store.dispatch(elegirSeleccion(linea("b")));
      store.dispatch(elegirSeleccion(linea("a")));

      expect(seleccionarLineas(estado())).to.deep.equal([
        linea("b"),
        linea("a"),
      ]);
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

    it("vaciar tira lo elegido, pero no lo ya apostado ni las apuestas hechas", () => {
      const { store, estado } = crearStore();
      store.dispatch(elegirSeleccion(linea("a")));
      store.dispatch(validarBoleto(APUESTA));
      store.dispatch(elegirSeleccion(linea("b")));

      store.dispatch(vaciarBoleto());

      expect(seleccionarElegidas(estado())).to.deep.equal([]);
      expect(seleccionarApostadas(estado())).to.deep.equal(["a"]);
      expect(seleccionarGuardados(estado())).to.have.length(1);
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

  describe("el importe", () => {
    it("sube y baja por la lista", () => {
      const { store, estado } = crearStore();

      store.dispatch(subirImporte());
      expect(seleccionarImporte(estado())).to.equal(20);

      store.dispatch(bajarImporte());
      store.dispatch(bajarImporte());
      expect(seleccionarImporte(estado())).to.equal(5);
    });

    it("en los extremos se queda donde está", () => {
      const { store, estado } = crearStore();

      IMPORTES.forEach(() => store.dispatch(subirImporte()));
      expect(seleccionarImporte(estado())).to.equal(100);

      IMPORTES.forEach(() => store.dispatch(bajarImporte()));
      expect(seleccionarImporte(estado())).to.equal(1);
    });
  });

  describe("la cuenta del boleto actual", () => {
    it("sale de las líneas y del importe, y se rehace cuando cambian", () => {
      const { store, estado } = crearStore();
      store.dispatch(elegirSeleccion(linea("a", "m1", 1.85)));
      store.dispatch(elegirSeleccion(linea("b", "m2", 2.1)));

      expect(seleccionarCuenta(estado())).to.deep.equal({
        tipo: "combinada",
        cuotaTotal: 3.89,
        totalApostado: 10,
        ganancia: 38.85,
      });

      store.dispatch(subirImporte());
      expect(seleccionarCuenta(estado()).ganancia).to.equal(77.7);
    });

    it("es la misma mientras no cambien ni las líneas ni el importe", () => {
      const { store, estado } = crearStore();
      store.dispatch(elegirSeleccion(linea("a")));
      const antes = seleccionarCuenta(estado());

      store.dispatch(quitarSeleccion("no-esta"));

      expect(seleccionarCuenta(estado())).to.equal(antes);
    });
  });

  describe("validar", () => {
    it("lo elegido pasa a apostado, y queda un boleto nuevo: vacío y con el importe del principio", () => {
      const { store, estado } = crearStore();
      store.dispatch(elegirSeleccion(linea("a")));
      store.dispatch(elegirSeleccion(linea("b")));
      store.dispatch(subirImporte());

      store.dispatch(validarBoleto(APUESTA));

      expect(seleccionarLineas(estado())).to.deep.equal([]);
      expect(seleccionarImporte(estado())).to.equal(10);
      expect(seleccionarApostadas(estado())).to.deep.equal(["a", "b"]);
    });

    it("la apuesta se guarda entera, con un id y el instante", () => {
      const { store, estado } = crearStore();
      const antes = Date.now();

      store.dispatch(validarBoleto(APUESTA));

      const [guardada] = seleccionarGuardados(estado());
      expect(guardada).to.include({ tipo: "combinada", ganancia: 18.5 });
      expect(guardada?.lineas).to.deep.equal(APUESTA.lineas);
      expect(guardada?.id).to.be.a("string").and.not.equal("");
      expect(guardada?.instanteMs).to.be.at.least(antes);
    });

    it("las apuestas hechas van con la última delante, y cada una con su id", () => {
      const { store, estado } = crearStore();

      store.dispatch(validarBoleto({ ...APUESTA, textoTipo: "Primera" }));
      store.dispatch(validarBoleto({ ...APUESTA, textoTipo: "Segunda" }));

      const guardados = seleccionarGuardados(estado());
      expect(guardados.map((a) => a.textoTipo)).to.deep.equal([
        "Segunda",
        "Primera",
      ]);
      expect(guardados[0]?.id).to.not.equal(guardados[1]?.id);
    });

    it("apostar otra vez a lo mismo no lo repite entre lo apostado", () => {
      const { store, estado } = crearStore();
      store.dispatch(elegirSeleccion(linea("a")));
      store.dispatch(validarBoleto(APUESTA));
      store.dispatch(elegirSeleccion(linea("a")));
      store.dispatch(elegirSeleccion(linea("b")));

      store.dispatch(validarBoleto(APUESTA));

      expect(seleccionarApostadas(estado())).to.deep.equal(["a", "b"]);
    });
  });
});
