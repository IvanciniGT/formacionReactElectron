// Las reglas que separan la ventana del resto del sistema. Lo que aquí se deje pasar de
// más es un agujero, así que cada prueba es un intento de colarse.
import { join, sep } from "node:path";
import { describe, expect, it } from "vitest";
import {
  esDelOrigen,
  ficheroDeLaVentana,
  ORIGEN_VENTANA,
  politicaDeContenido,
} from "../../../src/principal/seguridad";

const CARPETA = join(sep, "consola", "dist", "ventana");

describe("esDelOrigen", () => {
  it.each([
    ["consola://app/index.html", ORIGEN_VENTANA],
    ["consola://app/index.html#/resguardos", ORIGEN_VENTANA],
    ["http://127.0.0.1:5174/src/main.tsx", "http://127.0.0.1:5174"],
  ])("%s es de %s", (direccion, origen) => {
    expect(esDelOrigen(direccion, origen)).toBe(true);
  });

  it.each([
    ["consola://otra/index.html", ORIGEN_VENTANA],
    ["https://app/index.html", ORIGEN_VENTANA],
    ["file:///consola/dist/ventana/index.html", ORIGEN_VENTANA],
    ["http://127.0.0.1:9999/", "http://127.0.0.1:5174"],
    ["https://sitio.malo/consola://app", ORIGEN_VENTANA],
    ["about:blank", ORIGEN_VENTANA],
    ["esto no es una dirección", ORIGEN_VENTANA],
    ["", ORIGEN_VENTANA],
  ])("%s no es de %s", (direccion, origen) => {
    expect(esDelOrigen(direccion, origen)).toBe(false);
  });
});

describe("ficheroDeLaVentana", () => {
  it("la raíz es la página", () => {
    expect(ficheroDeLaVentana("consola://app/", CARPETA)).toBe(
      join(CARPETA, "index.html"),
    );
  });

  it("lo demás, el fichero de ese nombre dentro de la carpeta, sin lo que va detrás de # o ?", () => {
    expect(
      ficheroDeLaVentana("consola://app/assets/index-abc.js?v=1#x", CARPETA),
    ).toBe(join(CARPETA, "assets", "index-abc.js"));
  });

  it("un nombre con espacios u otros caracteres llega como es", () => {
    expect(ficheroDeLaVentana("consola://app/mi%20fichero.css", CARPETA)).toBe(
      join(CARPETA, "mi fichero.css"),
    );
  });

  // Los «..» escritos tal cual los resuelve la propia dirección antes de llegar aquí, y se
  // quedan dentro. Lo que se mira es lo único que importa: que el fichero esté en la carpeta.
  it.each([
    "consola://app/../../etc/passwd",
    "consola://app/%2e%2e/%2e%2e/etc/passwd",
    "consola://app/assets/..%2f..%2f..%2fsecreto.txt",
    "consola://app/..%2f..%2fetc%2fpasswd",
    "consola://app/%2e%2e",
  ])("%s no se sale de la carpeta", (direccion) => {
    const fichero = ficheroDeLaVentana(direccion, CARPETA);

    expect(fichero === null || fichero.startsWith(CARPETA + sep)).toBe(true);
  });

  it("los «..» escondidos tras un %2f, que la dirección no resuelve, no se sirven", () => {
    expect(
      ficheroDeLaVentana("consola://app/..%2f..%2fetc%2fpasswd", CARPETA),
    ).toBeNull();
  });

  it("de otro sitio no se sirve nada", () => {
    expect(ficheroDeLaVentana("consola://otra/index.html", CARPETA)).toBeNull();
    expect(ficheroDeLaVentana("file:///etc/passwd", CARPETA)).toBeNull();
  });

  it("una dirección mal escrita no se sirve", () => {
    expect(ficheroDeLaVentana("consola://app/%E0%A4%A", CARPETA)).toBeNull();
  });
});

describe("politicaDeContenido", () => {
  it("solo su propio código, y de fuera solo el backend, por HTTP y por WebSocket", () => {
    const politica = politicaDeContenido("http://localhost:5080");

    expect(politica).toContain("default-src 'self'");
    expect(politica).toContain("script-src 'self'");
    expect(politica).toContain(
      "connect-src 'self' http://localhost:5080 ws://localhost:5080",
    );
    expect(politica).toContain("object-src 'none'");
  });

  it("con un backend por https, el WebSocket también va cifrado", () => {
    expect(politicaDeContenido("https://apuestas.ejemplo")).toContain(
      "connect-src 'self' https://apuestas.ejemplo wss://apuestas.ejemplo",
    );
  });

  it("no deja ejecutar scripts en línea ni evaluar texto", () => {
    const scripts = politicaDeContenido("http://localhost:5080")
      .split("; ")
      .find((regla) => regla.startsWith("script-src"));

    expect(scripts).toBe("script-src 'self'");
  });
});
