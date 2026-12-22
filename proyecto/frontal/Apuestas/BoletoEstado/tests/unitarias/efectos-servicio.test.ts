// Los efectos que hablan con el servidor, sin servidor: el ServicioBoletos se sustituye por
// dobles de prueba. Cada prueba usa el doble más pobre que le vale:
//
//   dummy  un servicio que no se llama nunca: solo está para que el módulo se cree
//   stub   responde lo que la prueba le dice (un jugador, un rechazo) y nada más
//   spy    además de responder, apunta con qué se le llamó, y la prueba lo mira
//
// El módulo recibe el servicio al crearse: por eso se puede cambiar sin tocar nada suyo.
import {
  BoletoRechazadoError,
  ServicioBoletosNoDisponibleError,
  type BoletoFormalizado,
  type Jugador,
  type ServicioBoletos,
} from "@apuestas-deportivas/boleto-servicios-api";
import { expect } from "chai";
import sinon from "sinon";
import { apuestaDeServidor } from "../../src/efectos.js";
import {
  elegirSeleccion,
  seleccionarApostadas,
  seleccionarAviso,
  seleccionarGuardados,
  seleccionarImporte,
  seleccionarJugador,
  seleccionarLineas,
  seleccionarTextoSaldo,
  solicitarApuestas,
  solicitarJugador,
  validarBoleto,
} from "../../src/index.js";
import { APUESTA, linea } from "./datos.js";
import { crearStore } from "./store-de-prueba.js";

const JUGADOR: Jugador = {
  id: "j-1",
  nombre: "Lucía",
  apellidos: "Prueba",
  estado: "activo",
  saldo: 120.5,
};

const BOLETO: BoletoFormalizado = {
  id: "b-servidor",
  tipo: "combinada",
  importe: 10,
  cuotaTotal: 1.85,
  totalApostado: 10,
  ganancia: 18.5,
  formalizadoEn: new Date("2030-05-11T18:00:00Z"),
  lineas: [
    {
      seleccionId: "a",
      mercadoId: "m1",
      eventoId: "e1",
      descripcion: "Selección a",
      evento: "Real Madrid – Betis",
      cuota: 1.85,
    },
  ],
};

// Los tres métodos, cada uno con un stub que por defecto responde bien. Cada prueba cambia
// el que le interesa.
function servicioDoble() {
  return {
    obtenerJugador: sinon.stub<[], Promise<Jugador>>().resolves(JUGADOR),
    listarBoletos: sinon
      .stub<[], Promise<readonly BoletoFormalizado[]>>()
      .resolves([BOLETO]),
    formalizarBoleto: sinon
      .stub<
        Parameters<ServicioBoletos["formalizarBoleto"]>,
        Promise<BoletoFormalizado>
      >()
      .resolves(BOLETO),
  } satisfies ServicioBoletos;
}

// Los efectos son asíncronos: se les deja terminar antes de mirar el estado.
const asentar = () => new Promise((resolver) => setImmediate(resolver));

describe("los efectos del boleto con servicio", () => {
  describe("el jugador", () => {
    it("al pedirlo, guarda quién es y cuánto tiene (stub)", async () => {
      const { store, estado } = crearStore({ servicio: servicioDoble() });

      store.dispatch(solicitarJugador());
      await asentar();

      expect(seleccionarJugador(estado())).to.deep.equal({
        nombre: "Lucía",
        saldo: 120.5,
      });
      expect(seleccionarTextoSaldo(estado())).to.equal("120,50\u00a0€");
    });

    it("si el servicio no responde, lo avisa y el jugador sigue sin saberse (stub)", async () => {
      const servicio = servicioDoble();
      servicio.obtenerJugador.rejects(
        new ServicioBoletosNoDisponibleError("caído"),
      );
      const { store, estado } = crearStore({ servicio });

      store.dispatch(solicitarJugador());
      await asentar();

      expect(seleccionarJugador(estado())).to.equal(null);
      expect(seleccionarAviso(estado())).to.equal(
        "No hemos podido consultar tu saldo.",
      );
    });
  });

  describe("las apuestas que ya tenía", () => {
    it("las trae con los mismos textos que si se hubieran validado aquí (stub)", async () => {
      const { store, estado } = crearStore({ servicio: servicioDoble() });

      store.dispatch(solicitarApuestas());
      await asentar();

      expect(seleccionarGuardados(estado())).to.deep.equal([
        apuestaDeServidor(BOLETO),
      ]);
      expect(seleccionarGuardados(estado())[0]).to.include({
        id: "b-servidor",
        localizador: "b-servidor",
        textoTipo: "Simple",
        textoGanancia: "18,50\u00a0€",
      });
      expect(seleccionarApostadas(estado())).to.deep.equal(["a"]);
    });

    it("si el servicio no responde, lo avisa y no inventa ninguna (stub)", async () => {
      const servicio = servicioDoble();
      servicio.listarBoletos.rejects(new Error("sin red"));
      const { store, estado } = crearStore({ servicio });

      store.dispatch(solicitarApuestas());
      await asentar();

      expect(seleccionarGuardados(estado())).to.deep.equal([]);
      expect(seleccionarAviso(estado())).to.equal(
        "No hemos podido traer tus apuestas.",
      );
    });
  });

  describe("validar", () => {
    it("manda al servidor el importe y, de cada línea, la selección y la cuota que se vio (spy)", async () => {
      const servicio = servicioDoble();
      const { store } = crearStore({ servicio });

      store.dispatch(
        validarBoleto({
          ...APUESTA,
          importe: 20,
          lineas: [linea("a", "m1", 1.85), linea("b", "m2", 2.1)],
        }),
      );
      await asentar();

      sinon.assert.calledOnceWithExactly(servicio.formalizarBoleto, {
        importe: 20,
        lineas: [
          { seleccionId: "a", cuota: 1.85 },
          { seleccionId: "b", cuota: 2.1 },
        ],
      });
    });

    it("cuando el servidor la acepta, la apuesta queda confirmada con su localizador", async () => {
      const { store, estado } = crearStore({ servicio: servicioDoble() });
      store.dispatch(elegirSeleccion(linea("a")));

      store.dispatch(validarBoleto(APUESTA));
      // Antes de que conteste el servidor ya es una apuesta hecha, pero sin confirmar.
      expect(seleccionarGuardados(estado())[0]?.localizador).to.equal(
        undefined,
      );
      await asentar();

      expect(seleccionarGuardados(estado())).to.have.length(1);
      expect(seleccionarGuardados(estado())[0]?.localizador).to.equal(
        "b-servidor",
      );
      expect(seleccionarAviso(estado())).to.equal(null);
    });

    it("después vuelve a pedir el saldo: el que manda es el del servidor (spy)", async () => {
      const servicio = servicioDoble();
      const { store } = crearStore({ servicio });

      store.dispatch(validarBoleto(APUESTA));
      await asentar();

      sinon.assert.calledOnce(servicio.obtenerJugador);
      sinon.assert.callOrder(
        servicio.formalizarBoleto,
        servicio.obtenerJugador,
      );
    });

    it("si la cuota ha cambiado, deshace la apuesta y devuelve el boleto con la cuota de ahora", async () => {
      const servicio = servicioDoble();
      servicio.formalizarBoleto.rejects(
        new BoletoRechazadoError("CuotaCambiada", "La cuota ya no es esa", {
          seleccionId: "a",
          cuotaVigente: 1.6,
        }),
      );
      const { store, estado } = crearStore({ servicio });
      store.dispatch(elegirSeleccion(linea("a")));

      store.dispatch(validarBoleto({ ...APUESTA, importe: 20 }));
      await asentar();

      expect(seleccionarGuardados(estado())).to.deep.equal([]);
      expect(seleccionarApostadas(estado())).to.deep.equal([]);
      expect(seleccionarLineas(estado())).to.deep.equal([
        { ...linea("a"), cuota: 1.6 },
      ]);
      expect(seleccionarImporte(estado())).to.equal(20);
      expect(seleccionarAviso(estado())).to.match(/^Una cuota ha cambiado/);
    });

    const RECHAZOS = [
      ["MercadoNoAdmiteApuestas", /ya no admite apuestas/],
      ["SaldoInsuficiente", /No tienes saldo suficiente/],
      ["JugadorNoPuedeApostar", /no puede apostar ahora mismo/],
      ["TodasLasSelecciones", /todas las selecciones de un mercado/],
      ["BoletoNoValido", /no se ha podido formalizar: el detalle/],
    ] as const;

    for (const [codigo, aviso] of RECHAZOS) {
      it(`si el servidor la rechaza por ${codigo}, la deshace y dice qué se puede hacer`, async () => {
        const servicio = servicioDoble();
        servicio.formalizarBoleto.rejects(
          new BoletoRechazadoError(codigo, "el detalle"),
        );
        const { store, estado } = crearStore({ servicio });

        store.dispatch(validarBoleto(APUESTA));
        await asentar();

        expect(seleccionarGuardados(estado())).to.deep.equal([]);
        expect(seleccionarLineas(estado())).to.deep.equal(APUESTA.lineas);
        expect(seleccionarAviso(estado())).to.match(aviso);
      });
    }

    it("si el servidor no responde, también la deshace: no se da por hecha una apuesta que no consta", async () => {
      const servicio = servicioDoble();
      servicio.formalizarBoleto.rejects(
        new ServicioBoletosNoDisponibleError("sin red"),
      );
      const { store, estado } = crearStore({ servicio });

      store.dispatch(validarBoleto(APUESTA));
      await asentar();

      expect(seleccionarGuardados(estado())).to.deep.equal([]);
      expect(seleccionarAviso(estado())).to.match(
        /^No hemos podido hablar con el servidor/,
      );
    });

    it("si mientras tanto el jugador ha empezado otro boleto, ese no se le pisa", async () => {
      const servicio = servicioDoble();
      servicio.formalizarBoleto.rejects(
        new BoletoRechazadoError("SaldoInsuficiente", "sin saldo"),
      );
      const { store, estado } = crearStore({ servicio });

      store.dispatch(validarBoleto(APUESTA));
      store.dispatch(elegirSeleccion(linea("otra", "m9")));
      await asentar();

      expect(seleccionarLineas(estado())).to.deep.equal([linea("otra", "m9")]);
    });
  });

  it("sin servicio, validar no llama a nadie ni confirma nada (dummy: no hay a quién)", async () => {
    const { store, estado } = crearStore();

    store.dispatch(validarBoleto(APUESTA));
    await asentar();

    expect(seleccionarGuardados(estado())).to.have.length(1);
    expect(seleccionarGuardados(estado())[0]?.localizador).to.equal(undefined);
    expect(seleccionarJugador(estado())).to.equal(null);
  });
});
