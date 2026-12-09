import {
  aCambioDeCuotas,
  aCambioDeEstado,
  aEvento,
  aEventoDetalle,
  aMercado,
  aMercadosDeGrupo,
  aPaginaEventos,
  aParametros,
} from "../../../src/mappers/mappers.js";
import { assert } from "chai";
import { eventoDetalle, expect, INSTANTE, mercado } from "../ayudas.js";

describe("mappers", () => {
  it("solo un mercado abierto admite apuestas", () => {
    expect(aMercado(mercado("abierto")).seAdmitenApuestas).to.equal(true);
    expect(aMercado(mercado("suspendido")).seAdmitenApuestas).to.equal(false);
    expect(aMercado(mercado("cerrado")).seAdmitenApuestas).to.equal(false);
    expect(aMercado(mercado("anulado")).seAdmitenApuestas).to.equal(false);
  });

  it("copia las selecciones con su cuota, su cuota inicial, su tendencia y su resultado", () => {
    expect(aMercado(mercado()).selecciones).to.deep.equal([
      {
        id: "s-local",
        descripcion: "Gana el Madrid",
        cuota: 2.1,
        cuotaInicial: 2.4,
        tendencia: "baja",
        resultado: null,
      },
    ]);
    const cerrado = mercado("cerrado");
    expect(
      aMercado({
        ...cerrado,
        selecciones: cerrado.selecciones.map((s) => ({
          ...s,
          resultado: "ganadora",
        })),
      }).selecciones[0]?.resultado,
    ).to.equal("ganadora");
  });

  it("el evento pasa la fecha a Date y dice si está en directo", () => {
    const evento = aEvento({ ...eventoDetalle(), estado: "enJuego" });

    expect(evento.comienzo).to.deep.equal(new Date("2030-05-11T19:00:00Z"));
    expect(evento.enDirecto).to.equal(true);
    expect(aEvento(eventoDetalle()).enDirecto).to.equal(false);
  });

  it("la fecha nueva de un aplazado, a Date; sin ella, null", () => {
    expect(
      aEvento({
        ...eventoDetalle(),
        estado: "aplazado",
        nuevaFechaHora: "2030-05-18T19:00:00Z",
      }).nuevoComienzo,
    ).to.deep.equal(new Date("2030-05-18T19:00:00Z"));
    assert.isNull(aEvento(eventoDetalle()).nuevoComienzo);
  });

  it("sin mercado principal, o si no viene, queda en null", () => {
    assert.isNull(
      aEvento({ ...eventoDetalle(), mercadoPrincipal: null }).mercadoPrincipal,
    );
    const { mercadoPrincipal: _, ...sinCampo } = eventoDetalle();
    assert.isNull(aEvento(sinCampo).mercadoPrincipal);
  });

  it("el detalle lleva sus grupos, su marca y su instante", () => {
    const detalle = aEventoDetalle(eventoDetalle());
    expect(detalle.instante).to.deep.equal(new Date(INSTANTE));

    expect(detalle.grupos).to.deep.equal([
      { clave: "goles", nombre: "Goles", numeroMercados: 2 },
    ]);
    expect(detalle.marca).to.equal("7");
    expect(detalle.mercadoPrincipal?.id).to.equal("m-1x2");
  });

  it("la página dice si hay más eventos después", () => {
    const pagina = (p: number, total: number) =>
      aPaginaEventos({
        elementos: [],
        pagina: p,
        tamano: 20,
        total,
        marca: "1",
        instante: INSTANTE,
      });

    expect(pagina(1, 21).hayMas).to.equal(true);
    expect(pagina(2, 40).hayMas).to.equal(false);
    expect(pagina(1, 0).hayMas).to.equal(false);
    expect(
      aPaginaEventos({
        elementos: [eventoDetalle()],
        pagina: 1,
        tamano: 20,
        total: 1,
        marca: "1",
        instante: INSTANTE,
      }).eventos,
    ).to.have.length(1);
    expect(pagina(1, 0).instante).to.deep.equal(new Date(INSTANTE));
  });

  it("los mercados de un grupo llevan su marca y su instante", () => {
    expect(
      aMercadosDeGrupo({
        marca: "9",
        instante: INSTANTE,
        mercados: [mercado()],
      }),
    ).to.deep.include({
      marca: "9",
      instante: new Date(INSTANTE),
    });
  });

  it("los cambios de cuotas: sin resultados, una lista vacía; con ellos, copiados", () => {
    expect(
      aCambioDeCuotas({
        eventoId: "e",
        marca: "5",
        instante: INSTANTE,
        cuotas: [
          { seleccionId: "s", mercadoId: "m", cuota: 1.95, tendencia: "baja" },
        ],
        mercados: [
          { mercadoId: "m", estado: "suspendido" },
          {
            mercadoId: "m2",
            estado: "cerrado",
            resultados: [{ seleccionId: "s2", resultado: "ganadora" }],
          },
        ],
      }),
    ).to.deep.equal({
      tipo: "cuotas",
      marca: "5",
      instante: new Date(INSTANTE),
      cuotas: [
        { seleccionId: "s", mercadoId: "m", cuota: 1.95, tendencia: "baja" },
      ],
      mercados: [
        { mercadoId: "m", estado: "suspendido", resultados: [] },
        {
          mercadoId: "m2",
          estado: "cerrado",
          resultados: [{ seleccionId: "s2", resultado: "ganadora" }],
        },
      ],
    });
  });

  it("el cambio de estado del evento", () => {
    expect(
      aCambioDeEstado({
        eventoId: "e",
        estado: "finalizado",
        marca: "8",
        instante: INSTANTE,
      }),
    ).to.deep.equal({
      tipo: "estado",
      marca: "8",
      instante: new Date(INSTANTE),
      estado: "finalizado",
      nuevoComienzo: null,
    });
  });

  it("el cambio a aplazado, con su fecha nueva", () => {
    expect(
      aCambioDeEstado({
        eventoId: "e",
        estado: "aplazado",
        nuevaFechaHora: "2030-05-18T19:00:00Z",
        marca: "9",
        instante: INSTANTE,
      }),
    ).to.deep.include({ nuevoComienzo: new Date("2030-05-18T19:00:00Z") });
  });

  it("el filtro solo manda lo que se indica, con las fechas en ISO", () => {
    expect(aParametros().toString()).to.equal("");
    expect(
      aParametros({
        tipo: "t-futbol",
        estado: "enJuego",
        desde: new Date("2030-01-01T00:00:00Z"),
        hasta: new Date("2030-01-02T00:00:00Z"),
        pagina: 2,
        tamano: 50,
      }).toString(),
    ).to.equal(
      "tipo=t-futbol&estado=enJuego&desde=2030-01-01T00%3A00%3A00.000Z&hasta=2030-01-02T00%3A00%3A00.000Z&pagina=2&tamano=50",
    );
  });
});
