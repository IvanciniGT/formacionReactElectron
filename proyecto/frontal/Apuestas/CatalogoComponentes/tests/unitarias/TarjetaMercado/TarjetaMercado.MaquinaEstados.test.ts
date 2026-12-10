// La máquina de la tarjeta sin React: en qué estado tocan unos datos, lo que ya no se
// deshace, la regla de qué selecciones se pueden elegir, y lo del jugador con cada
// selección (elegida, apostada, apostable), que lo cambian las transiciones.
import type { Seleccion } from "@apuestas-deportivas/catalogo-servicios-api";
import { describe, expect, it } from "vitest";
import {
  alElegir,
  alQuitar,
  alRecibir,
  alRecibirBoleto,
  EstadoMercadoTarjeta as E,
  MAQUINA_INICIAL,
  sePuedeElegir,
  situar,
  TransicionMercado as T,
  transicionar,
  type DatosMercado,
  type EntradaMercado,
  type MaquinaInternaDeEstados,
} from "../../../src/TarjetaMercado/TarjetaMercado.MaquinaEstados";

const sel = (
  id: string,
  resultado: Seleccion["resultado"] = null,
): Seleccion => ({
  id,
  descripcion: `Sel ${id}`,
  cuota: 2,
  cuotaInicial: 2,
  tendencia: "igual",
  resultado,
});

const mercado = (
  estado: DatosMercado["estado"],
  selecciones: readonly Seleccion[] = [sel("a"), sel("b"), sel("c")],
): DatosMercado => ({ descripcion: "Quién gana", estado, selecciones });

const en = (entrada: EntradaMercado) => alRecibir(MAQUINA_INICIAL, entrada);

describe("situar", () => {
  it("un estado por cada estado del mercado; cerrado, según haya resultado", () => {
    expect(situar(mercado("abierto"))).toBe(E.ABIERTO);
    expect(situar(mercado("suspendido"))).toBe(E.SUSPENDIDO);
    expect(situar(mercado("anulado"))).toBe(E.ANULADO);
    expect(situar(mercado("cerrado"))).toBe(E.CERRADO);
    expect(situar(mercado("cerrado", [sel("a"), sel("b", "perdedora")]))).toBe(
      E.RESUELTO,
    );
  });
});

describe("transicionar y alRecibir", () => {
  it("apunta la descripción y quién ganó", () => {
    const resuelto = en(
      mercado("cerrado", [sel("a", "ganadora"), sel("b", "perdedora")]),
    );

    expect(resuelto).toEqual({
      estado: E.RESUELTO,
      propiedades: {
        descripcion: "Quién gana",
        ganadoras: ["Sel a"],
        selecciones: [
          { id: "a", elegida: false, apostada: false, apostable: false },
          { id: "b", elegida: false, apostada: false, apostable: false },
        ],
      },
    });
  });

  it("no deja ir a un estado que los datos no dicen: lanza", () => {
    expect(() =>
      transicionar(MAQUINA_INICIAL, T.CERRAR, { datos: mercado("abierto") }),
    ).toThrow("cerrar no se puede hacer desde SIN_DATOS");
  });

  it("abierto y suspendido van y vienen", () => {
    const suspendido = alRecibir(en(mercado("abierto")), mercado("suspendido"));
    expect(suspendido.estado).toBe(E.SUSPENDIDO);
    expect(alRecibir(suspendido, mercado("abierto")).estado).toBe(E.ABIERTO);
  });

  it("cerrado no se reabre: solo llega el resultado, o se anula", () => {
    const cerrado = en(mercado("cerrado"));

    expect(alRecibir(cerrado, mercado("abierto"))).toBe(cerrado);
    expect(alRecibir(cerrado, mercado("suspendido"))).toBe(cerrado);
    expect(
      alRecibir(cerrado, mercado("cerrado", [sel("a", "ganadora")])).estado,
    ).toBe(E.RESUELTO);
    expect(alRecibir(cerrado, mercado("anulado")).estado).toBe(E.ANULADO);
  });

  it("resuelto y anulado son finales, pero resuelto se entera de más resultados", () => {
    const resuelto = en(mercado("cerrado", [sel("a", "ganadora")]));
    const anulado = en(mercado("anulado"));

    for (const viejo of [
      mercado("abierto"),
      mercado("suspendido"),
      mercado("cerrado"),
    ]) {
      expect(alRecibir(resuelto, viejo)).toBe(resuelto);
      expect(alRecibir(anulado, viejo)).toBe(anulado);
    }
    expect(alRecibir(resuelto, mercado("anulado"))).toBe(resuelto);
    expect(alRecibir(anulado, mercado("cerrado", [sel("a", "ganadora")]))).toBe(
      anulado,
    );

    const mas = alRecibir(
      resuelto,
      mercado("cerrado", [sel("a", "ganadora"), sel("b", "ganadora")]),
    );
    expect(mas.propiedades.ganadoras).toEqual(["Sel a", "Sel b"]);
  });

  it("no encontrado olvida lo que sabía, desde cualquier estado, y se puede volver", () => {
    const perdido = alRecibir(en(mercado("anulado")), {
      estado: "noEncontrado",
    });

    expect(perdido).toEqual({
      estado: E.NO_ENCONTRADO,
      propiedades: { descripcion: null, ganadoras: [], selecciones: [] },
    });
    expect(alRecibir(perdido, { estado: "noEncontrado" })).toBe(perdido);
    expect(alRecibir(perdido, mercado("abierto")).estado).toBe(E.ABIERTO);
  });
});

describe("sePuedeElegir: nunca todas", () => {
  const tres = [sel("a"), sel("b"), sel("c")];

  it("sin nada elegido, cualquiera", () => {
    for (const s of tres)
      expect(sePuedeElegir(E.ABIERTO, tres, [], s.id)).toBe(true);
  });

  it("con todas menos una elegidas, la que falta no; las elegidas sí, para quitarlas", () => {
    const elegidas = ["a", "b"];
    expect(sePuedeElegir(E.ABIERTO, tres, elegidas, "c")).toBe(false);
    expect(sePuedeElegir(E.ABIERTO, tres, elegidas, "a")).toBe(true);
    expect(sePuedeElegir(E.ABIERTO, tres, ["a"], "c")).toBe(true);
  });

  it("las elegidas de otros mercados no cuentan", () => {
    expect(sePuedeElegir(E.ABIERTO, tres, ["a", "x", "y"], "c")).toBe(true);
  });

  it("de dos, solo una", () => {
    const dos = [sel("si"), sel("no")];
    expect(sePuedeElegir(E.ABIERTO, dos, ["si"], "no")).toBe(false);
  });

  it("un mercado de una sola selección: esa se puede elegir", () => {
    expect(sePuedeElegir(E.ABIERTO, [sel("a")], [], "a")).toBe(true);
  });

  it("si no está abierto, ninguna", () => {
    for (const estado of [E.SUSPENDIDO, E.CERRADO, E.RESUELTO, E.ANULADO])
      expect(sePuedeElegir(estado, tres, [], "a")).toBe(false);
  });
});

describe("lo del jugador, selección a selección", () => {
  // Los ids de las que cumplen algo, para leer las pruebas de un vistazo.
  const las = (
    maquina: MaquinaInternaDeEstados,
    que: "elegida" | "apostada" | "apostable",
  ) => maquina.propiedades.selecciones.filter((s) => s[que]).map((s) => s.id);

  const abierto = () => en(mercado("abierto"));

  it("al abrir: una entrada por selección, todas apostables y ninguna elegida", () => {
    const maquina = abierto();

    expect(maquina.propiedades.selecciones.map((s) => s.id)).toEqual([
      "a",
      "b",
      "c",
    ]);
    expect(las(maquina, "apostable")).toEqual(["a", "b", "c"]);
    expect(las(maquina, "elegida")).toEqual([]);
  });

  it("elegir marca la selección, y la última que falta deja de ser apostable", () => {
    const una = alElegir(abierto(), "a");
    expect(las(una, "elegida")).toEqual(["a"]);
    expect(las(una, "apostable")).toEqual(["a", "b", "c"]);

    const dos = alElegir(una, "b");
    expect(dos.estado).toBe(E.ABIERTO);
    expect(las(dos, "elegida")).toEqual(["a", "b"]);
    expect(las(dos, "apostable")).toEqual(["a", "b"]);
  });

  it("nunca todas: la guarda no deja elegir la última, ni pidiéndolo a la fuerza", () => {
    const dos = alElegir(alElegir(abierto(), "a"), "b");

    expect(alElegir(dos, "c")).toBe(dos);
    expect(() => transicionar(dos, T.ELEGIR, { seleccionId: "c" })).toThrow(
      "elegir no se puede hacer desde ABIERTO",
    );
  });

  it("no se elige dos veces la misma, ni una que no es de este mercado", () => {
    const una = alElegir(abierto(), "a");

    expect(alElegir(una, "a")).toBe(una);
    expect(alElegir(una, "de-otro-mercado")).toBe(una);
  });

  it("quitar desmarca y libera la que estaba bloqueada; quitar una no elegida no hace nada", () => {
    const dos = alElegir(alElegir(abierto(), "a"), "b");

    const una = alQuitar(dos, "a");
    expect(las(una, "elegida")).toEqual(["b"]);
    expect(las(una, "apostable")).toEqual(["a", "b", "c"]);
    expect(alQuitar(una, "a")).toBe(una);
  });

  it("suspendido: ninguna es apostable y no se elige, pero sí se quita, sin cambiar de estado", () => {
    const suspendido = alRecibir(
      alElegir(abierto(), "a"),
      mercado("suspendido"),
    );
    expect(las(suspendido, "apostable")).toEqual([]);
    expect(las(suspendido, "elegida")).toEqual(["a"]);
    expect(alElegir(suspendido, "b")).toBe(suspendido);

    const quitada = alQuitar(suspendido, "a");
    expect(quitada.estado).toBe(E.SUSPENDIDO);
    expect(las(quitada, "elegida")).toEqual([]);
  });

  it("al volver a abrir, vuelven a ser apostables según lo elegido", () => {
    const dos = alElegir(alElegir(abierto(), "a"), "b");
    const otraVez = alRecibir(
      alRecibir(dos, mercado("suspendido")),
      mercado("abierto"),
    );

    expect(las(otraVez, "apostable")).toEqual(["a", "b"]);
  });

  it("cerrado: no se elige ni se quita; lo elegido se queda como estaba", () => {
    const cerrado = alRecibir(alElegir(abierto(), "a"), mercado("cerrado"));

    expect(las(cerrado, "elegida")).toEqual(["a"]);
    expect(las(cerrado, "apostable")).toEqual([]);
    expect(alQuitar(cerrado, "a")).toBe(cerrado);
    expect(alElegir(cerrado, "b")).toBe(cerrado);
  });

  it("las apostadas llegan de fuera y cuentan como cubiertas; las de otros mercados, no", () => {
    const maquina = alElegir(
      alRecibirBoleto(abierto(), { apostadas: ["a", "de-otro-mercado"] }),
      "b",
    );

    expect(las(maquina, "apostada")).toEqual(["a"]);
    // a se puede volver a elegir (apostar otra vez a lo mismo); c completaría todas.
    expect(las(maquina, "apostable")).toEqual(["a", "b"]);
    expect(alElegir(maquina, "c")).toBe(maquina);
  });

  it("lo que no viene en el boleto se queda como estaba", () => {
    const elegida = alElegir(abierto(), "a");

    const conApuestas = alRecibirBoleto(elegida, { apostadas: ["b"] });

    expect(las(conApuestas, "elegida")).toEqual(["a"]);
    expect(las(conApuestas, "apostada")).toEqual(["b"]);
  });

  it("quien lleva el boleto manda: cambia las elegidas, y hasta puede traerlas todas", () => {
    const elegida = alElegir(abierto(), "a");

    expect(las(alRecibirBoleto(elegida, { elegidas: [] }), "elegida")).toEqual(
      [],
    );
    const todas = alRecibirBoleto(elegida, { elegidas: ["a", "b", "c"] });
    expect(las(todas, "elegida")).toEqual(["a", "b", "c"]);
  });

  it("si llegan datos nuevos del mercado, cada selección conserva lo suyo y las nuevas entran limpias", () => {
    const antes = alRecibirBoleto(alElegir(abierto(), "a"), {
      apostadas: ["b"],
    });

    const despues = alRecibir(
      antes,
      mercado("abierto", [sel("a"), sel("b"), sel("c"), sel("d")]),
    );

    expect(las(despues, "elegida")).toEqual(["a"]);
    expect(las(despues, "apostada")).toEqual(["b"]);
    // Con cuatro, cubiertas dos, quedan dos por cubrir: las dos se pueden elegir.
    expect(las(despues, "apostable")).toEqual(["a", "b", "c", "d"]);
  });

  it("si el mercado se pierde, se olvida también lo del jugador", () => {
    const perdido = alRecibir(alElegir(abierto(), "a"), {
      estado: "noEncontrado",
    });

    expect(perdido.propiedades.selecciones).toEqual([]);
    expect(las(alRecibir(perdido, mercado("abierto")), "elegida")).toEqual([]);
  });
});
