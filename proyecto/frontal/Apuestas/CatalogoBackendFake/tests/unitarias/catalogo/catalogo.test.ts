import { expect } from "chai";
import { Catalogo, CatalogoError } from "../../../src/catalogo/catalogo.js";
import type { DatosCatalogo } from "../../../src/catalogo/datos.js";

const FUTBOL = { id: "t-futbol", nombre: "Partido de fútbol" };
const TENIS = { id: "t-tenis", nombre: "Partido de tenis" };

function datos(): DatosCatalogo {
  return {
    grupos: { principales: "Principales", goles: "Goles" },
    tipos: [FUTBOL, TENIS],
    eventos: [
      {
        id: "e-tarde",
        nombre: "Tarde",
        tipoId: FUTBOL.id,
        comienzo: "2030-01-01T18:00:00Z",
        estado: "programado",
        mercados: [
          {
            id: "m-1x2",
            tipo: "1X2",
            grupo: "principales",
            descripcion: "Quién gana",
            estado: "abierto",
            principal: true,
            selecciones: [
              { id: "s-local", descripcion: "Local", cuota: 2.1 },
              { id: "s-empate", descripcion: "Empate", cuota: 3.4 },
            ],
          },
          {
            id: "m-goles",
            tipo: "MAS_MENOS",
            grupo: "goles",
            descripcion: "Más/menos",
            estado: "suspendido",
            selecciones: [{ id: "s-mas", descripcion: "Más", cuota: 1.8 }],
          },
          {
            id: "m-cerrado",
            tipo: "1X2_DESCANSO",
            grupo: "principales",
            descripcion: "Al descanso",
            estado: "cerrado",
            selecciones: [
              {
                id: "s-desc",
                descripcion: "Local",
                cuota: 2.8,
                resultado: "ganadora",
              },
              { id: "s-desc-x", descripcion: "Empate", cuota: 3.1 },
            ],
          },
        ],
      },
      {
        id: "e-manana",
        nombre: "Mañana",
        tipoId: FUTBOL.id,
        comienzo: "2030-01-01T10:00:00Z",
        estado: "enJuego",
        mercados: [],
      },
      {
        id: "e-acabado",
        nombre: "Acabado",
        tipoId: TENIS.id,
        comienzo: "2029-12-31T10:00:00Z",
        estado: "finalizado",
        mercados: [],
      },
    ],
  };
}

// La hora del servidor en las pruebas: el mediodía del día de los datos.
const AHORA = new Date("2030-01-01T12:00:00Z");
const DIA = 24 * 60 * 60 * 1000;

describe("Catalogo", () => {
  let catalogo: Catalogo;
  beforeEach(() => {
    catalogo = new Catalogo(datos(), 1000, () => AHORA);
  });

  describe("consultas", () => {
    it("lista los eventos en cualquier estado, por orden de comienzo, con su mercado principal", () => {
      const pagina = catalogo.listarEventos({ pagina: 1, tamano: 20 });

      expect(pagina.elementos.map((e) => e.nombre)).to.deep.equal([
        "Acabado",
        "Mañana",
        "Tarde",
      ]);
      expect(pagina.total).to.equal(3);
      expect(pagina.marca).to.equal("0");
      expect(pagina.elementos[1]?.mercadoPrincipal).to.equal(null);
      expect(pagina.elementos[2]?.mercadoPrincipal?.id).to.equal("m-1x2");
    });

    it("cada respuesta lleva la hora del servidor", () => {
      const instante = AHORA.toISOString();

      expect(
        catalogo.listarEventos({ pagina: 1, tamano: 1 }).instante,
      ).to.equal(instante);
      expect(catalogo.obtenerEvento("e-tarde").instante).to.equal(instante);
      expect(catalogo.listarMercados("e-tarde", "goles").instante).to.equal(
        instante,
      );
      expect(catalogo.cambiosDesde("e-tarde", 0)?.instante).to.equal(instante);
    });

    it("sin desde ni hasta, solo los que empiezan entre 30 días antes y 30 días después", () => {
      const listar = (ahora: Date) =>
        new Catalogo(datos(), 1000, () => ahora)
          .listarEventos({ pagina: 1, tamano: 20 })
          .elementos.map((e) => e.nombre);

      // «Tarde» empieza el 1 de enero a las 18:00.
      const justoA30Dias = new Date(
        new Date("2030-01-01T18:00:00Z").getTime() + 30 * DIA,
      );
      expect(listar(justoA30Dias)).to.deep.equal(["Tarde"]);
      expect(listar(new Date(justoA30Dias.getTime() + 1))).to.deep.equal([]);
      const a30DiasAntes = new Date(
        new Date("2029-12-31T10:00:00Z").getTime() - 30 * DIA,
      );
      expect(listar(a30DiasAntes)).to.deep.equal([]);
      expect(listar(new Date(a30DiasAntes.getTime() + 1))).to.deep.equal([
        "Acabado",
      ]);
    });

    it("el reloj se puede cambiar", () => {
      const otra = new Date("2030-01-02T00:00:00Z");
      catalogo.cambiarReloj(() => otra);

      expect(catalogo.instante).to.equal(otra.toISOString());
    });

    it("filtra por tipo, estado y fechas, y pagina", () => {
      const filtrar = (f: object) =>
        catalogo
          .listarEventos({ pagina: 1, tamano: 20, ...f })
          .elementos.map((e) => e.nombre);

      expect(filtrar({ tipo: TENIS.id })).to.deep.equal(["Acabado"]);
      expect(filtrar({ estado: "enJuego" })).to.deep.equal(["Mañana"]);
      expect(filtrar({ estado: "finalizado" })).to.deep.equal(["Acabado"]);
      expect(
        filtrar({ desde: new Date("2030-01-01T12:00:00Z") }),
      ).to.deep.equal(["Tarde"]);
      expect(
        filtrar({ hasta: new Date("2030-01-01T12:00:00Z") }),
      ).to.deep.equal(["Acabado", "Mañana"]);
      // Con desde o hasta, el otro extremo sigue siendo el de por defecto.
      expect(
        filtrar({ desde: new Date(AHORA.getTime() + 31 * DIA) }),
      ).to.deep.equal([]);
      const segunda = catalogo.listarEventos({ pagina: 2, tamano: 1 });
      expect(segunda.elementos.map((e) => e.nombre)).to.deep.equal(["Mañana"]);
      expect(segunda.total).to.equal(3);
    });

    it("solo ofrece tipos que tengan algún evento", () => {
      expect(catalogo.listarTipos()).to.deep.equal([FUTBOL, TENIS]);
      expect(
        new Catalogo({ ...datos(), eventos: [] }).listarTipos(),
      ).to.deep.equal([]);
    });

    it("el detalle cuenta los mercados de cada grupo, también los cerrados", () => {
      const detalle = catalogo.obtenerEvento("e-tarde");

      expect(detalle.grupos).to.deep.equal([
        { clave: "principales", nombre: "Principales", numeroMercados: 2 },
        { clave: "goles", nombre: "Goles", numeroMercados: 1 },
      ]);
      expect(detalle.marca).to.equal("0");
    });

    it("un grupo sin nombre configurado usa su clave", () => {
      const d = datos();
      const sinNombre = new Catalogo({ ...d, grupos: {} });

      expect(sinNombre.obtenerEvento("e-tarde").grupos[0]?.nombre).to.equal(
        "principales",
      );
    });

    it("da los mercados de un grupo con sus selecciones y la cuota inicial", () => {
      const { mercados } = catalogo.listarMercados("e-tarde", "goles");

      expect(mercados).to.deep.equal([
        {
          id: "m-goles",
          tipo: "MAS_MENOS",
          grupo: "goles",
          descripcion: "Más/menos",
          estado: "suspendido",
          selecciones: [
            {
              id: "s-mas",
              descripcion: "Más",
              cuota: 1.8,
              cuotaInicial: 1.8,
              tendencia: "igual",
              resultado: null,
            },
          ],
        },
      ]);
    });

    it("un mercado cerrado se sigue viendo, con los resultados que traigan los datos", () => {
      const cerrado = catalogo
        .listarMercados("e-tarde", "principales")
        .mercados.find((m) => m.id === "m-cerrado");

      expect(cerrado?.estado).to.equal("cerrado");
      expect(cerrado?.selecciones.map((s) => s.resultado)).to.deep.equal([
        "ganadora",
        null,
      ]);
    });

    it("un evento finalizado se ve; uno que no existe no se encuentra", () => {
      expect(catalogo.obtenerEvento("e-acabado").estado).to.equal("finalizado");
      expect(() => catalogo.obtenerEvento("no-existe"))
        .to.throw(CatalogoError)
        .with.property("codigo", "EventoNoEncontrado");
      expect(() => catalogo.listarMercados("no-existe", "goles")).to.throw(
        "EventoNoEncontrado: no hay ningún evento con id no-existe",
      );
      expect(catalogo.existeEvento("e-acabado")).to.equal(true);
      expect(catalogo.existeEvento("no-existe")).to.equal(false);
    });
  });

  describe("cambios", () => {
    it("cambiar una cuota calcula la tendencia, redondea a 2 decimales y avanza la marca", () => {
      catalogo.cambiarCuota("s-local", 1.954);
      expect(catalogo.marca).to.equal("1");
      expect(catalogo.cambiosDesde("e-tarde", 0)?.cuotas).to.deep.equal([
        {
          seleccionId: "s-local",
          mercadoId: "m-1x2",
          cuota: 1.95,
          tendencia: "baja",
        },
      ]);

      catalogo.cambiarCuota("s-local", 2.5);
      catalogo.cambiarCuota("s-empate", 3.4);
      const cuotas = catalogo.cambiosDesde("e-tarde", 0)?.cuotas ?? [];
      expect(
        cuotas.map((c) => [c.seleccionId, c.cuota, c.tendencia]),
      ).to.deep.equal([
        ["s-local", 2.5, "sube"],
        ["s-empate", 3.4, "igual"],
      ]);
    });

    it("la cuota inicial no cambia nunca", () => {
      catalogo.cambiarCuota("s-local", 1.5);

      const local = catalogo.listarMercados("e-tarde", "principales")
        .mercados[0]?.selecciones[0];
      expect(local).to.include({ cuota: 1.5, cuotaInicial: 2.1 });
    });

    it("no admite una cuota de 1 o menos", () => {
      expect(() => {
        catalogo.cambiarCuota("s-local", 1);
      }).to.throw(RangeError);
      expect(catalogo.marca).to.equal("0");
    });

    it("da solo lo que ha cambiado después de la marca, y solo de los mercados pedidos", () => {
      catalogo.cambiarCuota("s-local", 2.2);
      const marca = Number(catalogo.marca);
      catalogo.cambiarCuota("s-mas", 1.9);
      catalogo.cambiarEstadoMercado("m-1x2", "suspendido");

      const todo = catalogo.cambiosDesde("e-tarde", marca);
      expect(todo?.cuotas.map((c) => c.seleccionId)).to.deep.equal(["s-mas"]);
      expect(todo?.mercados).to.deep.equal([
        { mercadoId: "m-1x2", estado: "suspendido" },
      ]);
      expect(todo?.marca).to.equal("3");

      const soloGoles = catalogo.cambiosDesde(
        "e-tarde",
        marca,
        new Set(["m-goles"]),
      );
      expect(soloGoles?.cuotas.map((c) => c.seleccionId)).to.deep.equal([
        "s-mas",
      ]);
      expect(soloGoles?.mercados).to.deep.equal([]);
    });

    it("cerrar un mercado no decide nada: sin resultados todavía", () => {
      catalogo.cambiarEstadoMercado("m-goles", "cerrado");

      expect(catalogo.cambiosDesde("e-tarde", 0)?.mercados).to.deep.equal([
        { mercadoId: "m-goles", estado: "cerrado" },
      ]);
    });

    it("resolver un mercado lo cierra: ganan las dichas y pierden las demás", () => {
      catalogo.resolverMercado("m-1x2", ["s-empate"]);

      expect(catalogo.cambiosDesde("e-tarde", 0)?.mercados).to.deep.equal([
        {
          mercadoId: "m-1x2",
          estado: "cerrado",
          resultados: [
            { seleccionId: "s-local", resultado: "perdedora" },
            { seleccionId: "s-empate", resultado: "ganadora" },
          ],
        },
      ]);
      expect(catalogo.marca).to.equal("1");
    });

    it("no se puede dar por ganadora una selección de otro mercado", () => {
      expect(() => {
        catalogo.resolverMercado("m-1x2", ["s-mas"]);
      })
        .to.throw(CatalogoError)
        .with.property("codigo", "SeleccionNoEncontrada");
      expect(catalogo.marca).to.equal("0");
    });

    it("anular un mercado anula todas sus selecciones", () => {
      catalogo.cambiarEstadoMercado("m-1x2", "anulado");

      expect(
        catalogo.cambiosDesde("e-tarde", 0)?.mercados[0]?.resultados,
      ).to.deep.equal([
        { seleccionId: "s-local", resultado: "anulada" },
        { seleccionId: "s-empate", resultado: "anulada" },
      ]);
    });

    it("reabrir o suspender un mercado borra sus resultados, y cerrarlo los conserva", () => {
      const resultados = (id: string) =>
        catalogo
          .listarMercados("e-tarde", "principales")
          .mercados.find((m) => m.id === id)
          ?.selecciones.map((s) => s.resultado);

      catalogo.cambiarEstadoMercado("m-cerrado", "cerrado");
      expect(resultados("m-cerrado")).to.deep.equal(["ganadora", null]);

      catalogo.resolverMercado("m-1x2", ["s-local"]);
      catalogo.cambiarEstadoMercado("m-1x2", "abierto");
      expect(resultados("m-1x2")).to.deep.equal([null, null]);

      catalogo.cambiarEstadoMercado("m-cerrado", "suspendido");
      expect(resultados("m-cerrado")).to.deep.equal([null, null]);
    });

    it("un aplazado lleva su fecha nueva; con otro estado se olvida", () => {
      const oidos: unknown[] = [];
      catalogo.alCambiar((c) => oidos.push(c));
      const resumen = () =>
        catalogo
          .listarEventos({ pagina: 1, tamano: 20 })
          .elementos.find((e) => e.id === "e-tarde");

      catalogo.cambiarEstadoEvento(
        "e-tarde",
        "aplazado",
        "2030-01-08T18:00:00Z",
      );
      expect(resumen()).to.deep.include({
        estado: "aplazado",
        nuevaFechaHora: "2030-01-08T18:00:00Z",
        fechaHora: "2030-01-01T18:00:00Z",
      });
      expect(oidos[0]).to.deep.include({
        tipo: "evento",
        estado: "aplazado",
        nuevaFechaHora: "2030-01-08T18:00:00Z",
      });

      catalogo.cambiarEstadoEvento(
        "e-tarde",
        "programado",
        "2030-01-09T18:00:00Z",
      );
      expect(resumen()).to.not.have.property("nuevaFechaHora");
    });

    it("los cambios de estado del evento no van en los cambios de cuotas", () => {
      catalogo.cambiarEstadoEvento("e-tarde", "interrumpido");

      expect(catalogo.cambiosDesde("e-tarde", 0)).to.deep.include({
        cuotas: [],
        mercados: [],
      });
    });

    it("si todavía no ha cambiado nada, no hay cambios que dar", () => {
      expect(catalogo.cambiosDesde("e-tarde", 0)).to.deep.equal({
        marca: "0",
        instante: AHORA.toISOString(),
        cuotas: [],
        mercados: [],
      });
    });

    it("una marca más antigua que lo que se guarda no se puede responder", () => {
      const corto = new Catalogo(datos(), 2);
      corto.cambiarCuota("s-local", 2.2);
      corto.cambiarCuota("s-local", 2.3);
      corto.cambiarCuota("s-local", 2.4);

      expect(corto.cambiosDesde("e-tarde", 0)).to.equal(undefined);
      expect(corto.cambiosDesde("e-tarde", 1)?.cuotas).to.have.length(1);
    });

    it("el estado actual de todo, en formato de cambios", () => {
      const actual = catalogo.describirCambiosActuales("e-tarde");

      expect(actual.cuotas.map((c) => c.seleccionId)).to.deep.equal([
        "s-local",
        "s-empate",
        "s-mas",
        "s-desc",
        "s-desc-x",
      ]);
      expect(actual.mercados.map((m) => m.mercadoId)).to.deep.equal([
        "m-1x2",
        "m-goles",
        "m-cerrado",
      ]);
      expect(
        catalogo.describirCambiosActuales("e-tarde", new Set(["m-goles"]))
          .cuotas,
      ).to.have.length(1);
    });

    it("avisa a quien escucha, hasta que deja de escuchar", () => {
      const oidos: string[] = [];
      const dejar = catalogo.alCambiar((c) =>
        oidos.push(`${c.tipo}:${c.marca}`),
      );

      catalogo.cambiarCuota("s-local", 2.2);
      catalogo.cambiarEstadoEvento("e-tarde", "finalizado");
      dejar();
      catalogo.cambiarEstadoEvento("e-manana", "finalizado");

      expect(oidos).to.deep.equal(["cuota:1", "evento:2"]);
    });

    it("mueve una cuota al azar solo en mercados abiertos de eventos que se pueden apostar", () => {
      catalogo.moverUnaCuotaAlAzar(() => 0);

      expect(
        catalogo.cambiosDesde("e-tarde", 0)?.cuotas.map((c) => c.seleccionId),
      ).to.deep.equal(["s-local"]);
    });

    it("sin ningún mercado abierto, mover al azar no hace nada", () => {
      catalogo.cambiarEstadoMercado("m-1x2", "suspendido");
      const marca = catalogo.marca;

      catalogo.moverUnaCuotaAlAzar(() => 0);

      expect(catalogo.marca).to.equal(marca);
    });

    it("lo que no existe no se puede cambiar", () => {
      expect(() => {
        catalogo.cambiarCuota("no", 2);
      }).to.throw("SeleccionNoEncontrada");
      expect(() => {
        catalogo.cambiarEstadoMercado("no", "abierto");
      }).to.throw("MercadoNoEncontrado");
      expect(() => {
        catalogo.cambiarEstadoEvento("no", "enJuego");
      }).to.throw("EventoNoEncontrado");
    });
  });

  describe("búsquedas para las pruebas", () => {
    it("encuentra un evento por su nombre y una selección por su descripción", () => {
      expect(catalogo.buscarEventoPorNombre("Tarde")).to.equal("e-tarde");
      expect(
        catalogo.buscarMercadoPorDescripcion("e-tarde", "Más/menos"),
      ).to.equal("m-goles");
      expect(() =>
        catalogo.buscarMercadoPorDescripcion("e-tarde", "Otro"),
      ).to.throw("MercadoNoEncontrado");
      expect(() =>
        catalogo.buscarMercadoPorDescripcion("no-existe", "Otro"),
      ).to.throw("MercadoNoEncontrado");
      expect(
        catalogo.buscarSeleccionPorDescripcion("e-tarde", "Empate"),
      ).to.deep.equal({
        seleccionId: "s-empate",
        mercadoId: "m-1x2",
      });
      expect(() => catalogo.buscarEventoPorNombre("Otro")).to.throw(
        "EventoNoEncontrado",
      );
      expect(() =>
        catalogo.buscarSeleccionPorDescripcion("e-tarde", "Otra"),
      ).to.throw("SeleccionNoEncontrada");
      expect(() =>
        catalogo.buscarSeleccionPorDescripcion("no-existe", "Otra"),
      ).to.throw("SeleccionNoEncontrada");
    });

    it("no se puede cargar un evento con un tipo que no existe", () => {
      const d = datos();
      const roto = { ...d, eventos: [{ ...d.eventos[0]!, tipoId: "no" }] };

      expect(() => new Catalogo(roto)).to.throw("tiene un tipo que no existe");
    });
  });
});
