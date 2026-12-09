// La máquina de la tarjeta sin React: en qué estado tocan unos datos, lo que ya no se
// deshace, y la regla de qué selecciones se pueden elegir.
import type { Seleccion } from "@apuestas-deportivas/catalogo-servicios-api";
import { describe, expect, it } from "vitest";
import {
  alRecibir,
  EstadoMercadoTarjeta as E,
  MAQUINA_INICIAL,
  sePuedeElegir,
  situar,
  TransicionMercado as T,
  transicionar,
  type DatosMercado,
  type EntradaMercado,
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
      propiedades: { descripcion: "Quién gana", ganadoras: ["Sel a"] },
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
      propiedades: { descripcion: null, ganadoras: [] },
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
