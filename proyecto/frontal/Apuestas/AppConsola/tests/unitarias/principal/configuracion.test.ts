// La configuración del puesto, leída del entorno. Es una función pura: se le da un
// entorno de mentira y se mira qué sale.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ConfiguracionNoValidaError,
  leerConfiguracion,
} from "../../../src/principal/configuracion";

const DOCUMENTOS = join("/", "casa", "documentos");

describe("leerConfiguracion", () => {
  it("sin nada en el entorno, lo de un puesto de pruebas: el backend local y el papel en PDF", () => {
    expect(leerConfiguracion({}, DOCUMENTOS)).toEqual({
      urlBackend: "http://localhost:5080",
      carpetaDeCopias: join(DOCUMENTOS, "Apuestas", "resguardos"),
      impresora: "pdf",
      nombreImpresora: null,
      urlVentana: null,
    });
  });

  it("con todo puesto, lo que diga el entorno", () => {
    const configuracion = leerConfiguracion(
      {
        CONSOLA_URL_BACKEND: "https://apuestas.ejemplo:8443/",
        CONSOLA_CARPETA: "/sala/copias",
        CONSOLA_IMPRESORA: "sistema",
        CONSOLA_NOMBRE_IMPRESORA: " Térmica del mostrador ",
        CONSOLA_URL_VENTANA: "http://127.0.0.1:5174/",
      },
      DOCUMENTOS,
    );

    expect(configuracion).toEqual({
      // Sin la barra del final: es un origen.
      urlBackend: "https://apuestas.ejemplo:8443",
      carpetaDeCopias: "/sala/copias",
      impresora: "sistema",
      nombreImpresora: "Térmica del mostrador",
      urlVentana: "http://127.0.0.1:5174",
    });
  });

  it("una variable vacía es como si no estuviera", () => {
    const configuracion = leerConfiguracion(
      { CONSOLA_URL_BACKEND: "  ", CONSOLA_CARPETA: "", CONSOLA_IMPRESORA: "" },
      DOCUMENTOS,
    );

    expect(configuracion.urlBackend).toBe("http://localhost:5080");
    expect(configuracion.impresora).toBe("pdf");
  });

  it.each([
    [
      "CONSOLA_URL_BACKEND",
      "no es una url",
      /CONSOLA_URL_BACKEND no es una URL/,
    ],
    ["CONSOLA_URL_BACKEND", "file:///etc/passwd", /tiene que ser http o https/],
    ["CONSOLA_URL_VENTANA", "consola://otra", /tiene que ser http o https/],
    ["CONSOLA_IMPRESORA", "fax", /tiene que ser «pdf» o «sistema»: «fax»/],
  ])("%s=%s no vale, y dice por qué", (variable, valor, mensaje) => {
    const leer = () => leerConfiguracion({ [variable]: valor }, DOCUMENTOS);

    expect(leer).toThrow(ConfiguracionNoValidaError);
    expect(leer).toThrow(mensaje);
  });
});
