// El servicio de boletos por HTTP, sin red: fetch es de la plataforma, y aquí se sustituye
// por un stub que responde lo que diría el servidor. Lo que se prueba es lo que es de
// este paquete: qué se pide, cómo se convierte lo que llega y qué error sale de cada
// respuesta.
//
//   stub   fetch responde lo que la prueba le dice (un 200, un 422, un fallo de red)
//   spy    el mismo fetch, mirado después: a qué dirección se llamó y con qué
import type { BoletoServidor } from "@apuestas-deportivas/api-modelos-servidor";
import {
  BoletoRechazadoError,
  ServicioBoletosNoDisponibleError,
} from "@apuestas-deportivas/boleto-servicios-api";
import { expect } from "chai";
import sinon from "sinon";
import { crearServicioBoletos } from "../../src/index.js";

const CONFIGURACION = {
  urlBase: "https://api.ejemplo/",
  tiempoMaximoPeticionMs: 1000,
};

const BOLETO: BoletoServidor = {
  id: "b-1",
  tipo: "combinada",
  importe: 10,
  cuotaTotal: 3.89,
  totalApostado: 10,
  gananciaPosible: 38.85,
  formalizadoEn: "2030-05-11T18:00:00Z",
  lineas: [
    {
      seleccionId: "s-1",
      mercadoId: "m-1",
      eventoId: "e-1",
      descripcion: "Quién gana · Gana el Madrid",
      evento: "Real Madrid - Betis",
      cuota: 1.85,
    },
  ],
  canalDeVenta: "web",
};

const respuesta = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const problema = (codigo: string, extra: object = {}) =>
  respuesta(
    { title: "El título", detail: "El detalle", status: 422, codigo, ...extra },
    422,
  );

async function errorDe(promesa: Promise<unknown>): Promise<unknown> {
  try {
    await promesa;
  } catch (error) {
    return error;
  }
  throw new Error("Se esperaba un error y no lo ha habido");
}

describe("ServicioBoletosHttp", () => {
  let pedir: sinon.SinonStub<Parameters<typeof fetch>, Promise<Response>>;

  beforeEach(() => {
    pedir = sinon.stub(globalThis, "fetch");
  });
  afterEach(() => {
    sinon.restore();
  });

  describe("el jugador", () => {
    it("lo pide a /v1/jugador y lo entrega con el modelo del frontal (stub + spy)", async () => {
      pedir.resolves(
        respuesta({
          id: "j-1",
          nombre: "Ana",
          apellidos: "Prueba",
          estado: "activo",
          saldo: 500,
          // Lo que el servidor añada y el frontal no conozca, no pasa.
          interno: "no pasa",
        }),
      );

      const jugador =
        await crearServicioBoletos(CONFIGURACION).obtenerJugador();

      expect(jugador).to.deep.equal({
        id: "j-1",
        nombre: "Ana",
        apellidos: "Prueba",
        estado: "activo",
        saldo: 500,
      });
      // Sin dos barras, aunque la dirección base acabe en una.
      expect(pedir.firstCall.args[0]).to.equal(
        "https://api.ejemplo/v1/jugador",
      );
    });

    it("la petición lleva una señal para poder cortarla (spy)", async () => {
      pedir.resolves(respuesta({}));

      await crearServicioBoletos(CONFIGURACION).obtenerJugador();

      expect(pedir.firstCall.args[1]?.signal).to.be.instanceOf(AbortSignal);
    });

    // Un servidor que no contesta nunca: solo termina cuando le cortan, como hace fetch
    // de verdad. Si el servicio no pusiera tiempo máximo, esta prueba no acabaría.
    it("si el servidor no contesta en el tiempo máximo, se corta y el servicio no está disponible (stub)", async () => {
      pedir.callsFake(
        (_direccion, opciones) =>
          new Promise<Response>((_resolver, rechazar) => {
            opciones?.signal?.addEventListener("abort", () => {
              rechazar(new DOMException("Tiempo agotado", "TimeoutError"));
            });
          }),
      );

      const error = await errorDe(
        crearServicioBoletos({
          ...CONFIGURACION,
          tiempoMaximoPeticionMs: 20,
        }).obtenerJugador(),
      );

      expect(error).to.be.instanceOf(ServicioBoletosNoDisponibleError);
    });
  });

  describe("los boletos del jugador", () => {
    it("los convierte: la fecha es una Date y lo que se puede ganar se llama ganancia", async () => {
      pedir.resolves(respuesta([BOLETO]));

      const boletos = await crearServicioBoletos(CONFIGURACION).listarBoletos();

      expect(pedir.firstCall.args[0]).to.equal(
        "https://api.ejemplo/v1/boletos",
      );
      expect(boletos).to.deep.equal([
        {
          id: "b-1",
          tipo: "combinada",
          importe: 10,
          cuotaTotal: 3.89,
          totalApostado: 10,
          ganancia: 38.85,
          formalizadoEn: new Date("2030-05-11T18:00:00Z"),
          lineas: BOLETO.lineas,
          canalDeVenta: "web",
        },
      ]);
    });

    it("unas simples no tienen cuota total: llega sin ella y aquí es null", async () => {
      const { cuotaTotal: _sin, ...simples } = BOLETO;
      pedir.resolves(respuesta([{ ...simples, tipo: "simples" }]));

      const boletos = await crearServicioBoletos(CONFIGURACION).listarBoletos();

      expect(boletos[0]?.cuotaTotal).to.equal(null);
    });

    it("un boleto de antes de que hubiera canal llega sin él y aquí es null", async () => {
      const { canalDeVenta: _sin, ...antiguo } = BOLETO;
      pedir.resolves(respuesta([antiguo]));

      const boletos = await crearServicioBoletos(CONFIGURACION).listarBoletos();

      expect(boletos[0]?.canalDeVenta).to.equal(null);
    });
  });

  describe("formalizar un boleto", () => {
    const NUEVO = {
      importe: 10,
      lineas: [{ seleccionId: "s-1", cuota: 1.85 }],
      canalDeVenta: "mobile",
    } as const;
    const SIN_CANAL = {
      importe: 10,
      lineas: [{ seleccionId: "s-1", cuota: 1.85 }],
    };

    it("lo manda por POST, en JSON, y devuelve el boleto formalizado (spy)", async () => {
      pedir.resolves(respuesta(BOLETO, 201));

      const boleto =
        await crearServicioBoletos(CONFIGURACION).formalizarBoleto(NUEVO);

      const [direccion, opciones] = pedir.firstCall.args;
      expect(direccion).to.equal("https://api.ejemplo/v1/boletos");
      expect(opciones?.method).to.equal("POST");
      expect(opciones?.headers).to.deep.equal({
        "Content-Type": "application/json",
      });
      expect(opciones?.body).to.equal(JSON.stringify(NUEVO));
      expect(boleto.id).to.equal("b-1");
      expect(boleto.ganancia).to.equal(38.85);
    });

    it("quien no informa el canal lo manda como null", async () => {
      pedir.resolves(respuesta(BOLETO, 201));

      await crearServicioBoletos(CONFIGURACION).formalizarBoleto(SIN_CANAL);

      expect(pedir.firstCall.args[1]?.body).to.equal(
        JSON.stringify({ ...SIN_CANAL, canalDeVenta: null }),
      );
    });

    it("si la cuota ha cambiado, el rechazo trae cuál y cuánto vale ahora (stub)", async () => {
      pedir.resolves(
        problema("CuotaCambiada", { seleccionId: "s-1", cuotaVigente: 1.6 }),
      );

      const error = await errorDe(
        crearServicioBoletos(CONFIGURACION).formalizarBoleto(NUEVO),
      );

      expect(error).to.be.instanceOf(BoletoRechazadoError);
      expect(error).to.deep.include({
        codigo: "CuotaCambiada",
        message: "El detalle",
        datos: { seleccionId: "s-1", mercadoId: undefined, cuotaVigente: 1.6 },
      });
    });

    for (const codigo of [
      "MercadoNoAdmiteApuestas",
      "SaldoInsuficiente",
      "JugadorNoPuedeApostar",
      "SeleccionNoEncontrada",
      "SeleccionRepetida",
      "TodasLasSelecciones",
      "BoletoNoValido",
      "PeticionNoValida",
    ]) {
      it(`un ${codigo} del servidor es un rechazo del boleto, con ese código`, async () => {
        pedir.resolves(problema(codigo));

        const error = await errorDe(
          crearServicioBoletos(CONFIGURACION).formalizarBoleto(NUEVO),
        );

        expect(error).to.be.instanceOf(BoletoRechazadoError);
        expect((error as BoletoRechazadoError).codigo).to.equal(codigo);
      });
    }

    it("sin detalle, el rechazo dice al menos el título", async () => {
      pedir.resolves(
        respuesta({ title: "El título", codigo: "BoletoNoValido" }, 422),
      );

      const error = await errorDe(
        crearServicioBoletos(CONFIGURACION).formalizarBoleto(NUEVO),
      );

      expect((error as Error).message).to.equal("El título");
    });
  });

  describe("cuando el servicio no está", () => {
    it("si no hay red, es que no está disponible, y se conserva la causa (stub)", async () => {
      const sinRed = new TypeError("fetch failed");
      pedir.rejects(sinRed);

      const error = await errorDe(
        crearServicioBoletos(CONFIGURACION).obtenerJugador(),
      );

      expect(error).to.be.instanceOf(ServicioBoletosNoDisponibleError);
      expect((error as Error).cause).to.equal(sinRed);
    });

    it("un problema con un código que no es del boleto no es culpa del boleto", async () => {
      pedir.resolves(problema("JugadorNoEncontrado"));

      const error = await errorDe(
        crearServicioBoletos(CONFIGURACION).obtenerJugador(),
      );

      expect(error).to.be.instanceOf(ServicioBoletosNoDisponibleError);
      expect((error as Error).message).to.equal(
        "El servidor ha respondido 422.",
      );
    });

    for (const [caso, cuerpo] of [
      ["no es JSON (la página de error de un proxy)", "<html>502</html>"],
      ["es JSON pero no un problema del contrato", '{"error":"algo"}'],
      ["trae un código que no es un texto", '{"codigo":7}'],
      ["es JSON pero no un objeto", "null"],
    ] as const) {
      it(`si la respuesta de error ${caso}, tampoco está disponible`, async () => {
        pedir.resolves(new Response(cuerpo, { status: 502 }));

        const error = await errorDe(
          crearServicioBoletos(CONFIGURACION).listarBoletos(),
        );

        expect(error).to.be.instanceOf(ServicioBoletosNoDisponibleError);
        expect((error as Error).message).to.equal(
          "El servidor ha respondido 502.",
        );
      });
    }
  });
});
