import { expect } from "chai";
import {
  recibirCambio,
  recibirEvento,
  solicitarEvento,
  abrirGrupo,
  recibirMercados,
} from "../../src/acciones.js";
import type { EstadoEvento } from "../../src/estado.js";
import { reducerEvento } from "../../src/reducer.js";
import {
  adelantado,
  detalle,
  DIEZ_MINUTOS,
  MARGEN_MS,
  mercado,
} from "./datos.js";

const aEstado = (
  estado: "enJuego" | "finalizado" | "aplazado",
  marca: string,
) =>
  recibirCambio({
    tipo: "estado",
    marca,
    instante: new Date(),
    estado,
    nuevoComienzo: null,
  });

// Un reducer es una función: estado y evento entran, estado nuevo sale. Sin store.
const tras = (...acciones: Parameters<typeof reducerEvento>[1][]) =>
  acciones.reduce<EstadoEvento>(
    reducerEvento,
    reducerEvento(undefined, { type: "" }),
  );

describe("evento", () => {
  const abierto = [
    solicitarEvento("e1"),
    recibirEvento(detalle()),
    abrirGrupo("principales"),
    recibirMercados([mercado("m1"), mercado("m2")]),
  ];

  it("al pedirlo se marca que se carga; al llegar, queda el detalle", () => {
    expect(tras(solicitarEvento("e1")).carga).to.equal("cargando");
    const estado = tras(solicitarEvento("e1"), recibirEvento(detalle()));
    expect(estado.carga).to.equal("listo");
    expect(estado.detalle?.nombre).to.equal("Evento e1");
  });

  it("un cambio de cuota llega al principal y al mismo mercado en el grupo", () => {
    const estado = tras(
      ...abierto,
      recibirCambio({
        tipo: "cuotas",
        marca: "11",
        instante: new Date(),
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
      recibirCambio({
        tipo: "cuotas",
        marca: "11",
        instante: new Date(),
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
    expect(estado.detalle?.mercadoPrincipal?.estado).to.equal("cerrado");
    expect(
      estado.detalle?.mercadoPrincipal?.selecciones.map((s) => s.resultado),
    ).to.deep.equal(["ganadora", null]);
  });

  it("los resultados que no vienen se olvidan: el cambio trae todos los que se saben", () => {
    const resultados = (
      marca: string,
      ...r: { seleccionId: string; resultado: "ganadora" | "perdedora" }[]
    ) =>
      recibirCambio({
        tipo: "cuotas",
        marca,
        instante: new Date(),
        cuotas: [],
        mercados: [{ mercadoId: "m2", estado: "cerrado", resultados: r }],
      });
    const estado = tras(
      ...abierto,
      resultados(
        "12",
        { seleccionId: "m2-1", resultado: "ganadora" },
        { seleccionId: "m2-2", resultado: "perdedora" },
      ),
      resultados("13", { seleccionId: "m2-2", resultado: "ganadora" }),
    );
    expect(
      estado.mercados
        .find((m) => m.id === "m2")
        ?.selecciones.map((s) => s.resultado),
    ).to.deep.equal([null, "ganadora"]);
  });

  it("el estado del evento: en juego está en directo; los demás se quedan en el evento", () => {
    const enJuego = tras(...abierto, aEstado("enJuego", "11"));
    expect(enJuego.detalle).to.include({ estado: "enJuego", enDirecto: true });

    const finalizado = tras(
      ...abierto,
      aEstado("enJuego", "11"),
      aEstado("finalizado", "12"),
    );
    expect(finalizado.detalle).to.include({
      estado: "finalizado",
      enDirecto: false,
      marca: "12",
    });
  });

  it("un aplazado con fecha nueva la guarda; si después cambia de estado, se olvida", () => {
    const nueva = new Date("2030-05-18T19:00:00Z");
    const aplazado = tras(
      ...abierto,
      recibirCambio({
        tipo: "estado",
        marca: "11",
        instante: new Date(),
        estado: "aplazado",
        nuevoComienzo: nueva,
      }),
    );
    expect(aplazado.detalle?.nuevoComienzo).to.deep.equal(nueva);

    const despues = tras(
      ...abierto,
      recibirCambio({
        tipo: "estado",
        marca: "11",
        instante: new Date(),
        estado: "aplazado",
        nuevoComienzo: nueva,
      }),
      aEstado("enJuego", "12"),
    );
    expect(despues.detalle?.nuevoComienzo).to.equal(null);
  });

  it("apunta cuánto va el reloj del servidor por delante, al cargar y con cada cambio", () => {
    const cargado = tras(
      solicitarEvento("e1"),
      recibirEvento({ ...detalle(), instante: adelantado() }),
    );
    expect(cargado.desfaseRelojMs).to.be.within(
      DIEZ_MINUTOS - MARGEN_MS,
      DIEZ_MINUTOS,
    );

    const conCambio = tras(
      solicitarEvento("e1"),
      recibirEvento(detalle()),
      recibirCambio({
        tipo: "estado",
        marca: "11",
        instante: adelantado(),
        estado: "enJuego",
        nuevoComienzo: null,
      }),
    );
    expect(conCambio.desfaseRelojMs).to.be.within(
      DIEZ_MINUTOS - MARGEN_MS,
      DIEZ_MINUTOS,
    );
  });

  it("al volver a pedir el mismo evento (recarga) se conserva el grupo; otro, no", () => {
    expect(tras(...abierto, solicitarEvento("e1")).grupo).to.equal(
      "principales",
    );
    expect(tras(...abierto, solicitarEvento("e2")).grupo).to.equal(undefined);
  });

  it("un cambio sin evento cargado no hace nada", () => {
    const estado = tras(aEstado("enJuego", "1"));
    expect(estado.detalle).to.equal(undefined);
    expect(estado.desfaseRelojMs).to.equal(0);
  });

  it("sin mercado principal, los cambios llegan igual a los del grupo", () => {
    const estado = tras(
      solicitarEvento("e1"),
      recibirEvento({ ...detalle(), mercadoPrincipal: null }),
      abrirGrupo("principales"),
      recibirMercados([mercado("m1")]),
      recibirCambio({
        tipo: "cuotas",
        marca: "11",
        instante: new Date(),
        cuotas: [
          { mercadoId: "m1", seleccionId: "m1-2", cuota: 4, tendencia: "sube" },
        ],
        mercados: [],
      }),
    );
    expect(estado.mercados[0]?.selecciones[1]?.cuota).to.equal(4);
  });
});
