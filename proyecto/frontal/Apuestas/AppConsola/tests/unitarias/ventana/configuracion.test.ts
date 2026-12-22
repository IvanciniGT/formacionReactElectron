// La configuración de la ventana sale de un solo dato: dónde está el backend.
import { describe, expect, it } from "vitest";
import { crearConfiguracion } from "../../../src/ventana/configuracion";

describe("crearConfiguracion", () => {
  it("los dos servicios hablan con el backend que diga el proceso principal", () => {
    const configuracion = crearConfiguracion("http://backend:8080");

    expect(configuracion.eventos.urlBase).toBe("http://backend:8080");
    expect(configuracion.boletos.urlBase).toBe("http://backend:8080");
  });

  it("si se cae la conexión, se reintenta cada vez con más calma", () => {
    const esperas =
      crearConfiguracion("http://backend").eventos.esperasReconexionMs;

    expect(esperas).toEqual([...esperas].sort((a, b) => a - b));
    expect(esperas.length).toBeGreaterThan(1);
  });
});
