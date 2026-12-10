// La máquina de la bandeja sin React: qué asoma, y abrir y cerrar un boleto guardado.
import { describe, expect, it } from "vitest";
import {
  alAbrir,
  alCerrar,
  alRecibir,
  EstadoBandeja as E,
  MAQUINA_INICIAL,
  TransicionBandeja as T,
  transicionar,
} from "../../../src/BandejaBoletos/BandejaBoletos.MaquinaEstados";
import { guardada } from "../datos";

const cinco = ["5", "4", "3", "2", "1"].map((id) => guardada(id));
const con = (n: number) => alRecibir(MAQUINA_INICIAL, cinco.slice(0, n));

describe("lo que asoma", () => {
  it("sin boletos, vacía; y recibir ninguno otra vez no cambia nada", () => {
    expect(con(0)).toBe(MAQUINA_INICIAL);
    expect(MAQUINA_INICIAL.estado).toBe(E.VACIA);
  });

  it("con boletos, cerrada, con todos a la vista si caben y el título contándolos", () => {
    const { estado, propiedades } = con(2);

    expect(estado).toBe(E.CERRADA);
    expect(propiedades.aLaVista.map((a) => a.id)).toEqual(["5", "4"]);
    expect(propiedades.titulo).toBe("Mis boletos · 2");
    expect(propiedades.textoDebajo).toBe("");
  });

  it("si no caben, asoman los tres últimos y dice cuántos quedan debajo", () => {
    const { propiedades } = con(5);

    expect(propiedades.aLaVista.map((a) => a.id)).toEqual(["5", "4", "3"]);
    expect(propiedades.textoDebajo).toBe("y 2 más debajo");
    expect(propiedades.titulo).toBe("Mis boletos · 5");
  });

  it("al quedarse sin ninguno, vuelve a vacía", () => {
    expect(alRecibir(con(2), [])).toEqual(MAQUINA_INICIAL);
  });
});

describe("abrir y cerrar", () => {
  it("abrir enseña ese boleto, sin tocar la lista", () => {
    const abierta = alAbrir(con(3), "4");

    expect(abierta.estado).toBe(E.ABIERTA);
    expect(abierta.propiedades.abierta?.id).toBe("4");
    expect(abierta.propiedades.aLaVista).toHaveLength(3);
  });

  it("desde abierta se puede abrir otro: cambia el que se enseña", () => {
    const otra = alAbrir(alAbrir(con(3), "4"), "3");

    expect(otra.estado).toBe(E.ABIERTA);
    expect(otra.propiedades.abierta?.id).toBe("3");
  });

  it("uno que no está no se abre: la guarda", () => {
    const cerrada = con(2);

    expect(alAbrir(cerrada, "no-esta")).toBe(cerrada);
    expect(() => transicionar(cerrada, T.ABRIR, { id: "no-esta" })).toThrow(
      "abrir no se puede hacer desde CERRADA",
    );
  });

  it("vacía no se abre nada", () => {
    expect(alAbrir(MAQUINA_INICIAL, "1")).toBe(MAQUINA_INICIAL);
  });

  it("cerrar lo vuelve a guardar; cerrada, cerrar no hace nada", () => {
    const cerrada = alCerrar(alAbrir(con(2), "5"));

    expect(cerrada.estado).toBe(E.CERRADA);
    expect(cerrada.propiedades.abierta).toBeNull();
    expect(alCerrar(cerrada)).toBe(cerrada);
  });
});

describe("mientras enseña uno", () => {
  it("si cae otro boleto, la lista cambia por debajo y el que se enseña sigue abierto", () => {
    const abierta = alAbrir(con(2), "4");

    const despues = alRecibir(abierta, [guardada("6"), ...cinco.slice(0, 2)]);

    expect(despues.estado).toBe(E.ABIERTA);
    expect(despues.propiedades.abierta?.id).toBe("4");
    expect(despues.propiedades.titulo).toBe("Mis boletos · 3");
  });

  it("si se queda sin ninguno, se cierra y queda vacía", () => {
    expect(alRecibir(alAbrir(con(2), "4"), [])).toEqual(MAQUINA_INICIAL);
  });
});
