// Integración: el ServicioBoletosHttp contra el backend de verdad, en URL_BACKEND, con sus
// datos de prueba. Lo que las unitarias no pueden decir: que lo que este paquete cree que
// manda y recibe el servidor es lo que el servidor manda y recibe.
//
// Cada prueba hace sus apuestas y compara con cómo estaba antes: no cuenta con que el
// jugador tenga un saldo o unos boletos concretos.
import {
  BoletoRechazadoError,
  type ServicioBoletos,
} from "@apuestas-deportivas/boleto-servicios-api";
import { expect } from "chai";
import { crearServicioBoletos } from "../../src/index.js";

const URL_BACKEND = process.env["URL_BACKEND"] ?? "http://localhost:5080";

interface SeleccionAbierta {
  readonly id: string;
  readonly cuota: number;
}

// Una selección a la que se puede apostar ahora. El catálogo no es de este paquete: se
// pregunta al servidor directamente, lo justo para tener a qué apostar.
async function seleccionAbierta(): Promise<SeleccionAbierta> {
  const respuesta = await fetch(`${URL_BACKEND}/v1/eventos?estado=programado`);
  const pagina = (await respuesta.json()) as {
    elementos: {
      mercadoPrincipal: {
        estado: string;
        selecciones: SeleccionAbierta[];
      } | null;
    }[];
  };
  const mercado = pagina.elementos
    .map((evento) => evento.mercadoPrincipal)
    .find((principal) => principal?.estado === "abierto");
  const seleccion = mercado?.selecciones[0];
  if (!seleccion) throw new Error("El backend no tiene ningún mercado abierto");
  return seleccion;
}

async function errorDe(promesa: Promise<unknown>): Promise<unknown> {
  try {
    await promesa;
  } catch (error) {
    return error;
  }
  throw new Error("Se esperaba un error y no lo ha habido");
}

describe("ServicioBoletosHttp contra el backend", () => {
  let servicio: ServicioBoletos;

  before(() => {
    servicio = crearServicioBoletos({
      urlBase: URL_BACKEND,
      tiempoMaximoPeticionMs: 10000,
    });
  });

  it("el jugador de la sesión tiene nombre, un estado conocido y saldo", async () => {
    const jugador = await servicio.obtenerJugador();

    expect(jugador.id).to.be.a("string").and.not.equal("");
    expect(jugador.nombre).to.be.a("string").and.not.equal("");
    expect(["pendienteVerificacion", "activo", "bloqueado"]).to.include(
      jugador.estado,
    );
    expect(jugador.saldo).to.be.a("number");
  });

  it("formalizar cobra el importe y devuelve el boleto, que pasa a ser el primero de la lista", async () => {
    const seleccion = await seleccionAbierta();
    const antes = await servicio.obtenerJugador();

    const boleto = await servicio.formalizarBoleto({
      importe: 5,
      lineas: [{ seleccionId: seleccion.id, cuota: seleccion.cuota }],
    });

    expect(boleto.id).to.be.a("string").and.not.equal("");
    expect(boleto.importe).to.equal(5);
    expect(boleto.totalApostado).to.equal(5);
    expect(boleto.lineas).to.have.length(1);
    expect(boleto.lineas[0]).to.include({
      seleccionId: seleccion.id,
      cuota: seleccion.cuota,
    });
    // Lo que el servidor llama gananciaPosible: importe por cuota, al céntimo.
    expect(boleto.ganancia).to.be.closeTo(5 * seleccion.cuota, 0.005);
    expect(boleto.formalizadoEn).to.be.instanceOf(Date);
    expect(Number.isNaN(boleto.formalizadoEn.getTime())).to.equal(false);

    const despues = await servicio.obtenerJugador();
    expect(despues.saldo).to.be.closeTo(antes.saldo - 5, 0.005);
    const lista = await servicio.listarBoletos();
    expect(lista[0]).to.deep.equal(boleto);
    // Sin canal informado, el servidor no se inventa ninguno.
    expect(boleto.canalDeVenta).to.equal(null);
  });

  it("el canal de venta que se informa es el que el servidor guarda y devuelve", async () => {
    const seleccion = await seleccionAbierta();

    const boleto = await servicio.formalizarBoleto({
      importe: 5,
      lineas: [{ seleccionId: seleccion.id, cuota: seleccion.cuota }],
      // «web» y no «mobile»: mobile es el primer valor del enumerado del servidor, el
      // que saldría también si se perdiera por el camino.
      canalDeVenta: "web",
    });

    expect(boleto.canalDeVenta).to.equal("web");
    // Y no solo en la respuesta: al volver a pedirlo sigue ahí.
    const lista = await servicio.listarBoletos();
    expect(lista[0]?.id).to.equal(boleto.id);
    expect(lista[0]?.canalDeVenta).to.equal("web");
  });

  it("con una cuota que no es la de ahora, lo rechaza y dice cuál es la vigente; no cobra", async () => {
    const seleccion = await seleccionAbierta();
    const antes = await servicio.obtenerJugador();

    const error = await errorDe(
      servicio.formalizarBoleto({
        importe: 5,
        lineas: [{ seleccionId: seleccion.id, cuota: seleccion.cuota + 1 }],
      }),
    );

    expect(error).to.be.instanceOf(BoletoRechazadoError);
    expect(error).to.include({ codigo: "CuotaCambiada" });
    expect((error as BoletoRechazadoError).datos).to.include({
      seleccionId: seleccion.id,
      cuotaVigente: seleccion.cuota,
    });
    expect((await servicio.obtenerJugador()).saldo).to.equal(antes.saldo);
  });

  it("una selección que no existe la rechaza por su nombre", async () => {
    const error = await errorDe(
      servicio.formalizarBoleto({
        importe: 5,
        lineas: [
          { seleccionId: "00000000-0000-0000-0000-000000000000", cuota: 2 },
        ],
      }),
    );

    expect(error).to.be.instanceOf(BoletoRechazadoError);
    expect(error).to.include({ codigo: "SeleccionNoEncontrada" });
  });

  it("más importe del que tiene el jugador lo rechaza por saldo", async () => {
    const seleccion = await seleccionAbierta();
    const { saldo } = await servicio.obtenerJugador();

    const error = await errorDe(
      servicio.formalizarBoleto({
        importe: Math.ceil(saldo) + 1000,
        lineas: [{ seleccionId: seleccion.id, cuota: seleccion.cuota }],
      }),
    );

    expect(error).to.be.instanceOf(BoletoRechazadoError);
    // Por saldo, y no por cualquier otra cosa: con solo la clase, pasaría con cualquier rechazo.
    expect(error).to.include({ codigo: "SaldoInsuficiente" });
  });
});
