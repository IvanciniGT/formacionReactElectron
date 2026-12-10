import { expect } from "chai";
import {
  inicialEvento,
  inicialListado,
  type EstadoCatalogo,
  type EstadoConCatalogo,
} from "../../src/estado.js";
import {
  seleccionarCargandoEventos,
  seleccionarCargaEvento,
  seleccionarDesfaseRelojPorId,
  seleccionarEnVivo,
  seleccionarEventoPorId,
  seleccionarEvento,
  seleccionarEventosPorSaber,
  seleccionarGrupos,
  seleccionarMercadoPorId,
  seleccionarMercadosConApuestas,
  seleccionarMercadosPorSaber,
  seleccionarNombreEventoDeMercado,
} from "../../src/selectores.js";
import {
  seleccionarCargaCatalogo,
  seleccionarErrorCatalogo,
  seleccionarEventos,
} from "../../src/selectores.js";
import { detalle, mercado } from "./datos.js";

// Solo la parte del estado que lee cada prueba: el resto no importa.
const con = (catalogo: Partial<EstadoCatalogo>) =>
  ({ catalogo }) as EstadoConCatalogo;
const conMercados = (mercados: EstadoCatalogo["evento"]["mercados"]) =>
  con({ evento: { mercados } as EstadoCatalogo["evento"] });

describe("selectores", () => {
  it("los mercados con apuestas, memorizado: con los mismos mercados, la misma lista", () => {
    const suspendido = { ...mercado("m2"), seAdmitenApuestas: false };
    const estado = conMercados([mercado("m1"), suspendido]);
    const primera = seleccionarMercadosConApuestas(estado);
    expect(primera.map((m) => m.id)).to.deep.equal(["m1"]);
    expect(seleccionarMercadosConApuestas({ ...estado })).to.equal(primera);
  });

  it("sin evento, siempre la misma lista vacía de grupos", () => {
    const sinEvento = con({ evento: {} as EstadoCatalogo["evento"] });
    expect(seleccionarGrupos(sinEvento)).to.deep.equal([]);
    expect(seleccionarGrupos(sinEvento)).to.equal(
      seleccionarGrupos({ ...sinEvento }),
    );
  });

  it("los simples devuelven lo que hay en el estado, tal cual", () => {
    const evento = detalle();
    const estado = con({
      listado: {
        eventos: [evento],
        desfaseRelojMs: 0,
        carga: "listo",
        filtro: {},
      },
      evento: {
        detalle: evento,
        desfaseRelojMs: 0,
        carga: "listo",
        enVivo: true,
        mercados: [],
        cargaMercados: "inactivo",
      },
    });
    expect(seleccionarEventos(estado)).to.equal(
      estado.catalogo?.listado.eventos,
    );
    expect(seleccionarCargaCatalogo(estado)).to.equal("listo");
    expect(seleccionarErrorCatalogo(estado)).to.equal(undefined);
    expect(
      seleccionarErrorCatalogo(
        con({
          listado: {
            eventos: [],
            desfaseRelojMs: 0,
            carga: "error",
            filtro: {},
            error: "sin red",
          },
        }),
      ),
    ).to.equal("sin red");
    expect(seleccionarEvento(estado)).to.equal(evento);
    expect(seleccionarCargaEvento(estado)).to.equal("listo");
    expect(seleccionarEnVivo(estado)).to.equal(true);
    expect(seleccionarGrupos(estado)).to.equal(evento.grupos);
  });

  describe("un evento por su id", () => {
    const listado = (eventos: ReturnType<typeof detalle>[]) => ({
      eventos,
      desfaseRelojMs: 1000,
      carga: "listo" as const,
      filtro: {},
    });
    const abierto = (evento: ReturnType<typeof detalle>) => ({
      detalle: evento,
      desfaseRelojMs: 2000,
      carga: "listo" as const,
      enVivo: true,
      mercados: [],
      cargaMercados: "inactivo" as const,
    });

    it("del listado, con el desfase del listado", () => {
      const e2 = detalle("e2");
      const estado = con({
        listado: listado([detalle("e1"), e2]),
        evento: inicialEvento,
      });

      expect(seleccionarEventoPorId(estado, "e2")).to.equal(e2);
      expect(seleccionarDesfaseRelojPorId(estado, "e2")).to.equal(1000);
    });

    it("si es el abierto, el abierto (que está al día), con su desfase", () => {
      const delListado = detalle("e1");
      const alDia = { ...detalle("e1"), estado: "enJuego" as const };
      const estado = con({
        listado: listado([delListado]),
        evento: abierto(alDia),
      });

      expect(seleccionarEventoPorId(estado, "e1")).to.equal(alDia);
      expect(seleccionarDesfaseRelojPorId(estado, "e1")).to.equal(2000);
    });

    it("si no está en ninguno, undefined", () => {
      const estado = con({
        listado: listado([detalle("e1")]),
        evento: abierto(detalle("e2")),
      });

      expect(seleccionarEventoPorId(estado, "e3")).to.equal(undefined);
      expect(
        seleccionarEventoPorId(
          con({ listado: inicialListado, evento: inicialEvento }),
          "e3",
        ),
      ).to.equal(undefined);
    });

    it("un mercado: primero el del evento abierto (al día), después el del listado", () => {
      const delListado = { ...detalle("e1"), mercadoPrincipal: mercado("p1") };
      const delOtro = { ...detalle("e2"), mercadoPrincipal: mercado("p2") };
      const alDia = { ...mercado("p1"), estado: "suspendido" as const };
      const estado = con({
        listado: listado([delListado, delOtro]),
        evento: {
          ...abierto({ ...detalle("e1"), mercadoPrincipal: alDia }),
          mercados: [mercado("g1")],
        },
      });

      expect(seleccionarMercadoPorId(estado, "p1")).to.equal(alDia);
      expect(seleccionarMercadoPorId(estado, "g1")?.id).to.equal("g1");
      expect(seleccionarMercadoPorId(estado, "p2")).to.equal(
        delOtro.mercadoPrincipal,
      );
      expect(seleccionarMercadoPorId(estado, "nada")).to.equal(undefined);
      expect(
        seleccionarMercadoPorId(
          con({
            listado: listado([{ ...detalle("e3"), mercadoPrincipal: null }]),
            evento: inicialEvento,
          }),
          "nada",
        ),
      ).to.equal(undefined);
    });

    it("mientras se carga el listado o un evento, se está cargando", () => {
      const cargando = { ...listado([]), carga: "cargando" as const };
      expect(
        seleccionarCargandoEventos(
          con({ listado: cargando, evento: inicialEvento }),
        ),
      ).to.equal(true);
      expect(
        seleccionarCargandoEventos(
          con({
            listado: listado([]),
            evento: { ...abierto(detalle("e1")), carga: "cargando" },
          }),
        ),
      ).to.equal(true);
      expect(
        seleccionarCargandoEventos(
          con({ listado: listado([]), evento: abierto(detalle("e1")) }),
        ),
      ).to.equal(false);
    });
  });

  describe("si todavía no se puede saber si algo existe", () => {
    const cargas = (
      listado: EstadoCatalogo["listado"]["carga"],
      evento: EstadoCatalogo["evento"]["carga"],
      cargaMercados: EstadoCatalogo["evento"]["cargaMercados"] = "inactivo",
    ) =>
      con({
        listado: { ...inicialListado, carga: listado },
        evento: { ...inicialEvento, carga: evento, cargaMercados },
      });

    it("sin nada pedido, no se sabe: ni de eventos ni de mercados", () => {
      expect(
        seleccionarEventosPorSaber(cargas("inactivo", "inactivo")),
      ).to.equal(true);
      expect(
        seleccionarMercadosPorSaber(cargas("inactivo", "inactivo")),
      ).to.equal(true);
      expect(seleccionarEventosPorSaber({})).to.equal(true);
    });

    it("mientras se trae el listado o un evento, tampoco", () => {
      expect(seleccionarEventosPorSaber(cargas("cargando", "listo"))).to.equal(
        true,
      );
      expect(seleccionarEventosPorSaber(cargas("listo", "cargando"))).to.equal(
        true,
      );
    });

    it("con lo pedido ya llegado (o fallado), ya se sabe", () => {
      expect(seleccionarEventosPorSaber(cargas("listo", "inactivo"))).to.equal(
        false,
      );
      expect(seleccionarEventosPorSaber(cargas("error", "listo"))).to.equal(
        false,
      );
    });

    it("de un mercado, además, mientras llegan los de su grupo", () => {
      expect(
        seleccionarMercadosPorSaber(cargas("listo", "listo", "cargando")),
      ).to.equal(true);
      expect(
        seleccionarEventosPorSaber(cargas("listo", "listo", "cargando")),
      ).to.equal(false);
      expect(
        seleccionarMercadosPorSaber(cargas("listo", "listo", "listo")),
      ).to.equal(false);
    });
  });

  describe("el nombre del partido de un mercado", () => {
    const abierto = {
      ...detalle("e1"),
      mercadoPrincipal: mercado("principal"),
    };
    const delListado = { ...detalle("e2"), mercadoPrincipal: mercado("otro") };
    const estado = con({
      listado: { ...inicialListado, eventos: [delListado] },
      evento: { ...inicialEvento, detalle: abierto, mercados: [mercado("m7")] },
    });

    it("el del evento abierto, por su mercado principal o por los del grupo que se ve", () => {
      expect(seleccionarNombreEventoDeMercado(estado, "principal")).to.equal(
        "Evento e1",
      );
      expect(seleccionarNombreEventoDeMercado(estado, "m7")).to.equal(
        "Evento e1",
      );
    });

    it("el del listado que lo tiene como mercado principal", () => {
      expect(seleccionarNombreEventoDeMercado(estado, "otro")).to.equal(
        "Evento e2",
      );
    });

    it("null si ningún partido lo tiene, o si no hay catálogo", () => {
      expect(seleccionarNombreEventoDeMercado(estado, "no-esta")).to.equal(
        null,
      );
      expect(seleccionarNombreEventoDeMercado({}, "m7")).to.equal(null);
    });
  });
});
