// El slice «resguardos» en un store de verdad, con el servicio sustituido por dobles. Cada
// prueba usa el que le hace falta, y lo dice:
//
//   fake   ServicioResguardosEnMemoria: funciona de verdad, sin impresora. Lo normal
//   stub   responde lo que se le manda, cuando se le manda (para parar a mitad de emisión)
//   mock   lleva dentro lo que se espera que le pidan, y falla él si no se cumple
//   spy    apunta cómo se le llamó, para mirarlo después
import {
  recibirApuestas,
  validarBoleto,
  seleccionarGuardados,
} from "@apuestas-deportivas/boleto-estado";
import type { ServicioBoletos } from "@apuestas-deportivas/boleto-servicios-api";
import type {
  ResguardoEmitido,
  ServicioResguardos,
} from "@apuestas-deportivas/resguardos-servicios-api";
import { ServicioResguardosEnMemoria } from "@apuestas-deportivas/resguardos-servicios-fake";
import { expect } from "chai";
import sinon from "sinon";
import {
  emitirResguardo,
  seleccionarDispositivo,
  seleccionarResguardoDeApuesta,
  seleccionarResguardos,
  seleccionarTextoDispositivo,
  solicitarDispositivo,
  RESGUARDO_PENDIENTE,
} from "../../src/index.js";
import { FORMALIZADO, guardada, JUGADOR, VALIDADA } from "./datos.js";
import { crearStore } from "./store-de-prueba.js";

const asentar = () => new Promise((resolver) => setImmediate(resolver));

// Un store con unas apuestas ya hechas, como llegan del servidor al arrancar.
function conApuestas(servicio: ServicioResguardos, apuestas = [guardada("1")]) {
  const montaje = crearStore(servicio);
  montaje.store.dispatch(recibirApuestas(apuestas));
  return montaje;
}

describe("el slice «resguardos»", () => {
  it("recién inyectado se lee como vacío: sin dispositivo y todo pendiente", () => {
    const { estado } = crearStore(new ServicioResguardosEnMemoria());

    expect(estado().resguardos).to.equal(undefined);
    expect(seleccionarResguardos(estado())).to.deep.equal({
      dispositivo: null,
      textoDispositivo: "Buscando la impresora…",
      porApuesta: {},
    });
    expect(seleccionarResguardoDeApuesta(estado(), "la-que-sea")).to.equal(
      RESGUARDO_PENDIENTE,
    );
  });

  describe("el dispositivo", () => {
    it("al pedirlo, guarda con qué cuenta el puesto y cómo se dice (fake)", async () => {
      const { store, estado } = crearStore(new ServicioResguardosEnMemoria());

      store.dispatch(solicitarDispositivo());
      await asentar();

      expect(seleccionarDispositivo(estado())).to.deep.equal({
        impresora: "Impresora de mentira",
        carpetaDeCopias: "/copias-de-mentira",
      });
      expect(seleccionarTextoDispositivo(estado())).to.equal(
        "Impresora: Impresora de mentira · Copias en /copias-de-mentira",
      );
    });

    it("si el puesto no responde, lo dice (fake averiado)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      servicio.averiar("servicio");
      const { store, estado } = crearStore(servicio);

      store.dispatch(solicitarDispositivo());
      await asentar();

      expect(seleccionarDispositivo(estado())).to.equal(null);
      expect(seleccionarTextoDispositivo(estado())).to.equal(
        "No se sabe qué impresora hay: el puesto no responde.",
      );
    });
  });

  describe("emitir el resguardo de una apuesta", () => {
    it("saca por la impresora el papel de esa apuesta, con su localizador (fake)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      const { store } = conApuestas(servicio, [guardada("1"), guardada("2")]);

      store.dispatch(emitirResguardo("2"));
      await asentar();

      expect(servicio.impresos).to.have.length(1);
      expect(servicio.impresos[0]?.localizador).to.equal("loc-2");
      expect(servicio.impresos[0]?.lineas).to.include("loc-2");
      expect(servicio.impresos[0]?.lineas).to.include(
        "Puedes ganar                       38,85 €",
      );
    });

    it("al acabar queda emitido: dónde salió, dónde está la copia y que se puede reimprimir (fake)", async () => {
      const { store, estado } = conApuestas(new ServicioResguardosEnMemoria());

      store.dispatch(emitirResguardo("1"));
      await asentar();

      expect(seleccionarResguardoDeApuesta(estado(), "1")).to.deep.equal({
        fase: "emitido",
        texto: "Resguardo impreso en «Impresora de mentira»",
        copia: "/copias-de-mentira/loc-1.txt",
        textoAccion: "Reimprimir",
        sePuedeEmitir: true,
      });
    });

    it("mientras la impresora no contesta, está emitiendo y no se puede pedir otro (stub)", async () => {
      // Un stub cuya respuesta controla la prueba: no contesta hasta que se le diga.
      let contestar: (emitido: ResguardoEmitido) => void = () => undefined;
      const servicio: ServicioResguardos = {
        consultarDispositivo: sinon.stub(),
        emitir: sinon.stub().returns(
          new Promise<ResguardoEmitido>((resolver) => {
            contestar = resolver;
          }),
        ),
      };
      const { store, estado } = conApuestas(servicio);

      store.dispatch(emitirResguardo("1"));
      await asentar();

      expect(seleccionarResguardoDeApuesta(estado(), "1")).to.deep.equal({
        fase: "emitiendo",
        texto: "Imprimiendo el resguardo…",
        copia: null,
        textoAccion: "Imprimiendo…",
        sePuedeEmitir: false,
      });

      contestar({
        localizador: "loc-1",
        impresora: "Térmica",
        copia: "/c/loc-1.txt",
        emitidoEn: new Date(),
      });
      await asentar();

      expect(seleccionarResguardoDeApuesta(estado(), "1").fase).to.equal(
        "emitido",
      );
    });

    it("pulsar dos veces no saca dos papeles (mock)", async () => {
      // Un mock: la expectativa va dentro del doble, y es él quien dice si se cumplió.
      const servicio = new ServicioResguardosEnMemoria();
      const esperado = sinon.mock(servicio);
      esperado
        .expects("emitir")
        .once()
        .withArgs(sinon.match({ localizador: "loc-1" }))
        .returns(new Promise(() => undefined));
      const { store } = conApuestas(servicio);

      store.dispatch(emitirResguardo("1"));
      store.dispatch(emitirResguardo("1"));
      await asentar();

      esperado.verify();
    });

    it("cada apuesta lleva su cuenta: una fallida no toca a las demás (fake)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      const { store, estado } = conApuestas(servicio, [
        guardada("1"),
        guardada("2"),
      ]);
      store.dispatch(emitirResguardo("1"));
      await asentar();
      servicio.averiar("impresora");

      store.dispatch(emitirResguardo("2"));
      await asentar();

      expect(seleccionarResguardoDeApuesta(estado(), "1").fase).to.equal(
        "emitido",
      );
      expect(seleccionarResguardoDeApuesta(estado(), "2").fase).to.equal(
        "fallido",
      );
    });
  });

  describe("cuando no sale", () => {
    it("si falla la impresora: fallido, y se puede reintentar (fake averiado)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      servicio.averiar("impresora");
      const { store, estado } = conApuestas(servicio);

      store.dispatch(emitirResguardo("1"));
      await asentar();

      expect(seleccionarResguardoDeApuesta(estado(), "1")).to.deep.equal({
        fase: "fallido",
        texto:
          "No ha salido el resguardo: revisa la impresora y vuelve a intentarlo.",
        copia: null,
        textoAccion: "Reintentar",
        sePuedeEmitir: true,
      });
    });

    it("reintentar con la impresora arreglada lo emite (fake)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      servicio.averiar("impresora");
      const { store, estado } = conApuestas(servicio);
      store.dispatch(emitirResguardo("1"));
      await asentar();
      servicio.reparar();

      store.dispatch(emitirResguardo("1"));
      await asentar();

      expect(seleccionarResguardoDeApuesta(estado(), "1").fase).to.equal(
        "emitido",
      );
      expect(servicio.impresos).to.have.length(1);
    });

    it("si lo que falla es la copia: el papel está fuera, y eso no es lo mismo que fallar (fake averiado)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      servicio.averiar("copia");
      const { store, estado } = conApuestas(servicio);

      store.dispatch(emitirResguardo("1"));
      await asentar();

      expect(seleccionarResguardoDeApuesta(estado(), "1")).to.include({
        fase: "sinCopia",
        texto:
          "El resguardo ha salido, pero no se ha podido guardar la copia de la sala.",
        textoAccion: "Reimprimir",
      });
    });

    it("si el puesto no responde, tampoco hay resguardo y se dice por qué (fake averiado)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      servicio.averiar("servicio");
      const { store, estado } = conApuestas(servicio);

      store.dispatch(emitirResguardo("1"));
      await asentar();

      expect(seleccionarResguardoDeApuesta(estado(), "1")).to.include({
        fase: "fallido",
        texto: "El puesto no responde: no se ha podido imprimir el resguardo.",
      });
    });

    it("un localizador que no se puede imprimir lo rechaza el servicio, y se cuenta (fake)", async () => {
      const { store, estado } = conApuestas(new ServicioResguardosEnMemoria(), [
        guardada("1", "../fuera"),
      ]);

      store.dispatch(emitirResguardo("1"));
      await asentar();

      expect(seleccionarResguardoDeApuesta(estado(), "1").texto).to.equal(
        "Esta apuesta no tiene un localizador que se pueda imprimir.",
      );
    });

    it("de una apuesta sin confirmar no se da papel: ni se llama a la impresora (spy)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      const emitir = sinon.spy(servicio, "emitir");
      const { store, estado } = crearStore(servicio);
      // Validada aquí y sin servicio de boletos: nadie la va a confirmar.
      store.dispatch(validarBoleto(VALIDADA));
      const id = seleccionarGuardados(estado())[0]!.id;

      store.dispatch(emitirResguardo(id));
      await asentar();

      sinon.assert.notCalled(emitir);
      expect(seleccionarResguardoDeApuesta(estado(), id)).to.include({
        fase: "fallido",
        texto: "La apuesta todavía no está confirmada: aún no tiene resguardo.",
      });
    });

    it("de una apuesta que no existe no se apunta nada (spy)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      const emitir = sinon.spy(servicio, "emitir");
      const { store, estado } = conApuestas(servicio);

      store.dispatch(emitirResguardo("no-existe"));
      await asentar();

      sinon.assert.notCalled(emitir);
      expect(seleccionarResguardos(estado()).porApuesta).to.deep.equal({});
    });
  });

  describe("al confirmarse una apuesta", () => {
    // El servicio de boletos, de stub: acepta todo lo que se le mande.
    const boletos = (): ServicioBoletos => ({
      obtenerJugador: sinon.stub().resolves(JUGADOR),
      listarBoletos: sinon.stub().resolves([]),
      formalizarBoleto: sinon.stub().resolves(FORMALIZADO),
    });

    it("su resguardo sale solo, con el localizador que le ha dado el servidor (fake + stub)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      const { store, estado } = crearStore(servicio, { boletos: boletos() });

      store.dispatch(validarBoleto(VALIDADA));
      await asentar();
      await asentar();

      const id = seleccionarGuardados(estado())[0]!.id;
      expect(servicio.impresos.map((r) => r.localizador)).to.deep.equal([
        "loc-servidor",
      ]);
      expect(seleccionarResguardoDeApuesta(estado(), id).fase).to.equal(
        "emitido",
      );
    });

    it("si el servidor la rechaza, no sale ningún papel (fake + stub)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      const rechaza = boletos();
      rechaza.formalizarBoleto = sinon.stub().rejects(new Error("no"));
      const { store } = crearStore(servicio, { boletos: rechaza });

      store.dispatch(validarBoleto(VALIDADA));
      await asentar();
      await asentar();

      expect(servicio.impresos).to.deep.equal([]);
    });

    it("con el automático apagado, se queda pendiente hasta que se pida (fake + stub)", async () => {
      const servicio = new ServicioResguardosEnMemoria();
      const { store, estado } = crearStore(servicio, {
        boletos: boletos(),
        opciones: { automatico: false },
      });

      store.dispatch(validarBoleto(VALIDADA));
      await asentar();
      await asentar();

      const id = seleccionarGuardados(estado())[0]!.id;
      expect(servicio.impresos).to.deep.equal([]);
      expect(seleccionarResguardoDeApuesta(estado(), id)).to.equal(
        RESGUARDO_PENDIENTE,
      );

      store.dispatch(emitirResguardo(id));
      await asentar();

      expect(servicio.impresos).to.have.length(1);
    });
  });
});
