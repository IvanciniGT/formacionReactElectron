import { expect } from "chai";
import {
  cambioRecibido,
  evento,
  eventoCargado,
  eventoPedido,
  grupoAbierto,
  mercadosCargados,
} from "../../src/evento/evento.js";
import type { EstadoEvento as EstadoEventoCambio } from "@apuestas-deportivas/catalogo-servicios-api";
import type { EstadoEvento } from "../../src/estado.js";
import { INSTANTE, detalle, mercado } from "./datos.js";

// Un reducer es una función: estado y evento entran, estado nuevo sale. Sin store.
const tras = (...acciones: Parameters<typeof evento.reducer>[1][]) =>
  acciones.reduce<EstadoEvento>(
    evento.reducer,
    evento.reducer(undefined, { type: "" }),
  );

describe("evento", () => {
  const abierto = [
    eventoPedido("e1"),
    eventoCargado(detalle()),
    grupoAbierto("principales"),
    mercadosCargados([mercado("m1"), mercado("m2")]),
  ];

  it("al pedirlo se marca que se carga; al llegar, queda el detalle", () => {
    expect(tras(eventoPedido("e1")).carga).to.equal("cargando");
    const estado = tras(eventoPedido("e1"), eventoCargado(detalle()));
    expect(estado.carga).to.equal("listo");
    expect(estado.detalle?.nombre).to.equal("Evento e1");
  });

  it("un cambio de cuota llega al principal y al mismo mercado en el grupo", () => {
    const estado = tras(
      ...abierto,
      cambioRecibido({
        tipo: "cuotas",
        marca: "11",
        instante: INSTANTE,
        cuotas: [
          {
            mercadoId: "m1",
            seleccionId: "m1-1",
            cuota: 1.5,
            tendencia: "baja",
          },
        ],
        mercados: [],
      }),
    );
    expect(estado.detalle?.mercadoPrincipal?.selecciones[0]).to.include({
      cuota: 1.5,
      tendencia: "baja",
    });
    expect(estado.mercados[0]?.selecciones[0]).to.include({
      cuota: 1.5,
      tendencia: "baja",
    });
    expect(estado.mercados[1]?.selecciones[0]?.cuota).to.equal(2);
    expect(estado.detalle?.marca).to.equal("11");
  });

  it("un mercado suspendido no admite apuestas; uno cerrado se queda, con sus resultados", () => {
    const estado = tras(
      ...abierto,
      cambioRecibido({
        tipo: "cuotas",
        marca: "11",
        instante: INSTANTE,
        cuotas: [],
        mercados: [
          { mercadoId: "m2", estado: "suspendido", resultados: [] },
          {
            mercadoId: "m1",
            estado: "cerrado",
            resultados: [{ seleccionId: "m1-1", resultado: "ganadora" }],
          },
        ],
      }),
    );
    expect(
      estado.mercados.map((m) => [m.id, m.estado, m.seAdmitenApuestas]),
    ).to.deep.equal([
      ["m1", "cerrado", false],
      ["m2", "suspendido", false],
    ]);
    expect(
      estado.detalle?.mercadoPrincipal?.selecciones.map((s) => s.resultado),
    ).to.deep.equal(["ganadora", null]);
  });

  it("el estado del evento: en juego está en directo; los demás se quedan en el detalle", () => {
    const cambio = (
      estado: EstadoEventoCambio,
      nuevoComienzo: Date | null = null,
    ) =>
      cambioRecibido({
        tipo: "estado",
        marca: "11",
        instante: INSTANTE,
        estado,
        nuevoComienzo,
      });
    expect(tras(...abierto, cambio("enJuego")).detalle).to.include({
      estado: "enJuego",
      enDirecto: true,
    });

    const finalizado = tras(
      ...abierto,
      cambio("enJuego"),
      cambio("finalizado"),
    );
    expect(finalizado.detalle).to.include({
      estado: "finalizado",
      enDirecto: false,
    });

    const nueva = new Date("2030-05-18T16:00:00Z");
    const aplazado = tras(...abierto, cambio("aplazado", nueva));
    expect(aplazado.detalle?.estado).to.equal("aplazado");
    expect(aplazado.detalle?.nuevoComienzo).to.deep.equal(nueva);
    expect(aplazado.detalle?.comienzo).to.deep.equal(detalle().comienzo);
  });

  it("al volver a pedir el mismo evento (recarga) se conserva el grupo; otro, no", () => {
    expect(tras(...abierto, eventoPedido("e1")).grupo).to.equal("principales");
    expect(tras(...abierto, eventoPedido("e2")).grupo).to.equal(undefined);
  });

  it("un cambio sin evento cargado no hace nada", () => {
    const estado = tras(
      cambioRecibido({
        tipo: "estado",
        marca: "1",
        instante: INSTANTE,
        estado: "enJuego",
        nuevoComienzo: null,
      }),
    );
    expect(estado.detalle).to.equal(undefined);
  });

  it("sin mercado principal, los cambios llegan igual a los del grupo", () => {
    const estado = tras(
      eventoPedido("e1"),
      eventoCargado({ ...detalle(), mercadoPrincipal: null }),
      grupoAbierto("principales"),
      mercadosCargados([mercado("m1")]),
      cambioRecibido({
        tipo: "cuotas",
        marca: "11",
        instante: INSTANTE,
        cuotas: [
          { mercadoId: "m1", seleccionId: "m1-2", cuota: 4, tendencia: "sube" },
        ],
        mercados: [],
      }),
    );
    expect(estado.mercados[0]?.selecciones[1]?.cuota).to.equal(4);
  });
});
