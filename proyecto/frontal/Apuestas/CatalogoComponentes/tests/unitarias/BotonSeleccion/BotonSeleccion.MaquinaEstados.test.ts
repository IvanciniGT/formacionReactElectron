// La máquina sin React: en qué estado tocan unos datos (situar), y las reglas de
// transicionar: origen, guarda, qué cambia y lo que ya no se puede deshacer. Lo que el botón
// pinta y avisa se prueba en BotonSeleccion.test.tsx.
import { describe, expect, it } from "vitest";
import {
  alRecibir,
  EstadoSeleccion as E,
  MAQUINA_INICIAL,
  sePuede,
  situar,
  TransicionSeleccion as T,
  transicionar,
  type DatosSeleccion,
  type MaquinaInternaDeEstados,
} from "../../../src/BotonSeleccion/BotonSeleccion.MaquinaEstados";

const datos = (cambios: Partial<DatosSeleccion> = {}): DatosSeleccion => ({
  descripcion: "Sí",
  cuota: 2.5,
  tendencia: "igual",
  resultado: null,
  estadoMercado: "abierto",
  elegida: false,
  ...cambios,
});

// Llegar a un estado por el camino normal: con los datos que lo dicen.
const en = (cambios: Partial<DatosSeleccion>): MaquinaInternaDeEstados =>
  alRecibir(MAQUINA_INICIAL, datos(cambios));

describe("situar", () => {
  it.each<[string, Partial<DatosSeleccion>, E]>([
    ["abierta, sin más", {}, E.LIBRE],
    ["abierta y apostable", { apostable: true }, E.LIBRE],
    ["abierta, en el boleto", { elegida: true }, E.ELEGIDA],
    ["abierta, sería la última", { apostable: false }, E.BLOQUEADA],
    [
      "en el boleto manda sobre bloqueada",
      { elegida: true, apostable: false },
      E.ELEGIDA,
    ],
    ["suspendida", { estadoMercado: "suspendido" }, E.SUSPENDIDA],
    [
      "suspendida, en el boleto",
      { estadoMercado: "suspendido", elegida: true },
      E.SUSPENDIDA_ELEGIDA,
    ],
    ["cerrada sin resultado", { estadoMercado: "cerrado" }, E.PENDIENTE],
    [
      "ganadora",
      { estadoMercado: "cerrado", resultado: "ganadora" },
      E.GANADORA,
    ],
    [
      "perdedora",
      { estadoMercado: "cerrado", resultado: "perdedora", elegida: true },
      E.PERDEDORA,
    ],
    [
      "anulada en un mercado cerrado",
      { estadoMercado: "cerrado", resultado: "anulada" },
      E.ANULADA,
    ],
    ["el mercado anulado", { estadoMercado: "anulado" }, E.ANULADA],
  ])("%s", (_, cambios, estado) => {
    expect(situar(datos(cambios))).toBe(estado);
  });
});

describe("transicionar", () => {
  it("cambia estado y propiedades a la vez", () => {
    const nueva = transicionar(MAQUINA_INICIAL, T.ELEGIR, {
      datos: datos({ elegida: true, cuota: 3.1, apostada: true }),
    });

    expect(nueva).toEqual({
      estado: E.ELEGIDA,
      propiedades: {
        descripcion: "Sí",
        cuota: 3.1,
        tendencia: "igual",
        apostada: true,
      },
    });
  });

  it("no deja ir a un estado que los datos no dicen: lanza", () => {
    expect(() =>
      transicionar(MAQUINA_INICIAL, T.ELEGIR, { datos: datos() }),
    ).toThrow("elegir no se puede hacer desde SIN_DATOS");
  });

  it("se puede volver al mismo estado: así se actualiza la cuota", () => {
    const libre = en({});
    const nueva = alRecibir(libre, datos({ cuota: 2.2, tendencia: "baja" }));

    expect(nueva.estado).toBe(E.LIBRE);
    expect(nueva.propiedades).toMatchObject({ cuota: 2.2, tendencia: "baja" });
  });
});

describe("mientras el mercado no se cierra, los datos mandan", () => {
  it.each<[E, Partial<DatosSeleccion>]>([
    [E.LIBRE, { elegida: true }],
    [E.ELEGIDA, {}],
    [E.BLOQUEADA, {}],
    [E.SUSPENDIDA, { elegida: true }],
    [E.SUSPENDIDA_ELEGIDA, { estadoMercado: "abierto" }],
  ])("desde %s se va a donde digan", (_, cambios) => {
    const vivas: Partial<DatosSeleccion>[] = [
      {},
      { elegida: true },
      { apostable: false },
      { estadoMercado: "suspendido" },
      { estadoMercado: "suspendido", elegida: true },
    ];
    for (const desde of vivas) {
      const destino = situar(datos(cambios));
      expect(alRecibir(en(desde), datos(cambios)).estado).toBe(destino);
    }
  });
});

describe("cerrado el mercado, no hay vuelta atrás", () => {
  it("pendiente solo espera el resultado", () => {
    const pendiente = en({ estadoMercado: "cerrado" });

    expect(alRecibir(pendiente, datos()).estado).toBe(E.PENDIENTE);
    expect(
      alRecibir(pendiente, datos({ estadoMercado: "suspendido" })).estado,
    ).toBe(E.PENDIENTE);
    expect(
      alRecibir(
        pendiente,
        datos({ estadoMercado: "cerrado", resultado: "ganadora" }),
      ).estado,
    ).toBe(E.GANADORA);
  });

  it.each<[string, Partial<DatosSeleccion>]>([
    ["ganadora", { estadoMercado: "cerrado", resultado: "ganadora" }],
    ["perdedora", { estadoMercado: "cerrado", resultado: "perdedora" }],
    ["anulada", { estadoMercado: "anulado" }],
  ])("%s es final: un dato viejo no la mueve", (_, final) => {
    const maquina = en(final);
    for (const otro of [
      {},
      { elegida: true },
      { estadoMercado: "suspendido" as const },
      { estadoMercado: "cerrado" as const },
      { estadoMercado: "cerrado" as const, resultado: "ganadora" as const },
      { estadoMercado: "cerrado" as const, resultado: "perdedora" as const },
      { estadoMercado: "anulado" as const },
    ]) {
      const destino = situar(datos(otro));
      if (destino !== maquina.estado)
        expect(alRecibir(maquina, datos(otro))).toBe(maquina);
    }
  });

  it("en un estado final, se sigue enterando de que está apostada", () => {
    const ganadora = en({ estadoMercado: "cerrado", resultado: "ganadora" });

    const nueva = alRecibir(
      ganadora,
      datos({
        estadoMercado: "cerrado",
        resultado: "ganadora",
        apostada: true,
      }),
    );

    expect(nueva.estado).toBe(E.GANADORA);
    expect(nueva.propiedades.apostada).toBe(true);
  });
});

describe("sePuede", () => {
  it("mira el origen y la guarda, sin cambiar nada", () => {
    expect(sePuede(MAQUINA_INICIAL, T.QUEDAR_LIBRE, { datos: datos() })).toBe(
      true,
    );
    expect(sePuede(MAQUINA_INICIAL, T.CERRAR, { datos: datos() })).toBe(false);
    expect(
      sePuede(en({ estadoMercado: "anulado" }), T.CERRAR, {
        datos: datos({ estadoMercado: "cerrado" }),
      }),
    ).toBe(false);
  });
});
