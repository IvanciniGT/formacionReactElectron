// Pruebas de sistema: la consola entera (proceso principal, puente y ventana), construida
// y arrancada, contra el backend de verdad. Lo que no se puede probar por partes: que
// Electron carga la ventana por su esquema, que el backend la deja pasar, que el puente
// llega al proceso principal y que de ahí sale un PDF de verdad.
//
// Necesitan: npm run build, y el backend en URL_BACKEND con sus datos de prueba.
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { arrancarConsola, URL_BACKEND, type Consola } from "./consola";

let consola: Consola;

beforeAll(async () => {
  consola = await arrancarConsola();
});
afterAll(async () => {
  await consola.cerrar();
});

const saldo = async () => {
  const texto = await consola.ventana.getByLabel("Saldo").innerText();
  return Number(texto.replace(/[^\d,]/g, "").replace(",", "."));
};

describe("la consola de sala, arrancada", () => {
  it("se abre desde su propio origen, no desde un fichero", () => {
    expect(consola.ventana.url()).toBe("consola://app/index.html");
  });

  it("enseña a quién atiende, con el saldo que dice el servidor", async () => {
    const jugador = (await (
      await fetch(`${URL_BACKEND}/v1/jugador`)
    ).json()) as { nombre: string; saldo: number };

    await expect
      .poll(() => consola.ventana.getByText(jugador.nombre).count())
      .toBeGreaterThan(0);
    await expect.poll(saldo).toBe(jugador.saldo);
  });

  it("enseña los eventos del servidor, con cuotas a las que apostar", async () => {
    const libres = consola.ventana.locator(
      'main button[data-estado="LIBRE"]:not([disabled])',
    );

    await expect
      .poll(() => libres.count(), { timeout: 20_000 })
      .toBeGreaterThan(0);
  });

  it("dice con qué imprime: lo sabe el proceso principal, y llega por el puente", async () => {
    await expect
      .poll(() => consola.ventana.getByLabel("Puesto").innerText())
      .toBe(`Impresora: PDF · Copias en ${consola.carpeta}`);
  });

  describe("la ventana es una página web y nada más", () => {
    it("no tiene Node", async () => {
      const tipos = await consola.ventana.evaluate(() => ({
        require: typeof (globalThis as Record<string, unknown>)["require"],
        process: typeof (globalThis as Record<string, unknown>)["process"],
        module: typeof (globalThis as Record<string, unknown>)["module"],
      }));

      expect(tipos).toEqual({
        require: "undefined",
        process: "undefined",
        module: "undefined",
      });
    });

    it("del puesto solo ve las funciones del puente", async () => {
      const puente = await consola.ventana.evaluate(() =>
        Object.keys(
          (globalThis as unknown as { consola: object }).consola,
        ).sort(),
      );

      expect(puente).toEqual([
        "consultarDispositivo",
        "emitirResguardo",
        "urlBackend",
      ]);
    });

    it("no puede abrir otras ventanas", async () => {
      const abierta = await consola.ventana.evaluate(
        () => window.open("https://example.com") !== null,
      );

      expect(abierta).toBe(false);
      expect(consola.aplicacion.windows()).toHaveLength(1);
    });

    it("no ejecuta código que no sea el suyo: lo para la política de contenido", async () => {
      // Un script escrito dentro de la página es lo que metería quien consiguiera colar
      // algo en ella. No depende de la red: o la política lo impide, o se ejecuta. (No se
      // prueba con eval: lo que evalúa Playwright va por las herramientas de desarrollo,
      // que están exentas de la política.)
      const resultado = await consola.ventana.evaluate(
        () =>
          new Promise<{ ejecutado: boolean; infraccion: string }>(
            (resolver) => {
              const global = globalThis as Record<string, unknown>;
              let infraccion = "";
              document.addEventListener("securitypolicyviolation", (evento) => {
                infraccion = evento.violatedDirective;
              });
              const guion = document.createElement("script");
              guion.textContent = "globalThis.colado = true;";
              document.head.append(guion);
              setTimeout(() => {
                resolver({ ejecutado: global["colado"] === true, infraccion });
              }, 200);
            },
          ),
      );

      expect(resultado.ejecutado).toBe(false);
      expect(resultado.infraccion).toContain("script-src");
    });

    it("por el puente no se puede escribir fuera de la carpeta de copias", async () => {
      const respuesta = await consola.ventana.evaluate(() =>
        (
          globalThis as unknown as {
            consola: { emitirResguardo(r: unknown): Promise<unknown> };
          }
        ).consola.emitirResguardo({
          localizador: "../../fuera",
          lineas: ["x"],
        }),
      );

      expect(respuesta).toMatchObject({ ok: false, motivo: "resguardo" });
      expect(await readdir(consola.carpeta)).toEqual([]);
    });
  });

  describe("apostar en el puesto", () => {
    it("al validar un boleto, el servidor cobra y sale el resguardo: el papel (PDF) y la copia de la sala", async () => {
      const { ventana, carpeta } = consola;
      const antes = await saldo();
      const cuota = ventana
        .locator('main button[data-estado="LIBRE"]:not([disabled])')
        .first();
      const seleccion = (await cuota.innerText()).split("\n")[0] ?? "";

      await cuota.click();
      await ventana
        .getByRole("button", { name: /^¡Mantén pulsado/ })
        .press("Enter");

      // El servidor ha cobrado los 10 € del importe.
      await expect.poll(saldo, { timeout: 20_000 }).toBe(antes - 10);

      await ventana
        .getByRole("button", { name: "Cortar y pedir otro" })
        .click();
      await ventana.getByRole("link", { name: /^Resguardos \(\d+\)$/ }).click();
      await expect
        .poll(() => ventana.getByText("Resguardo impreso en «PDF»").count(), {
          timeout: 20_000,
        })
        .toBe(1);

      // La copia de la sala: un texto con el localizador de nombre y lo apostado dentro.
      const copias = (await readdir(carpeta)).filter((f) => f.endsWith(".txt"));
      expect(copias).toHaveLength(1);
      const localizador = (copias[0] ?? "").replace(/\.txt$/, "");
      const copia = await readFile(join(carpeta, copias[0] ?? ""), "utf8");
      expect(copia).toContain(localizador);
      expect(copia).toContain(seleccion);
      expect(copia).toMatch(/Importe +10 €/);

      // El servidor tiene un boleto con ese mismo localizador.
      const boletos = (await (
        await fetch(`${URL_BACKEND}/v1/boletos`)
      ).json()) as { id: string }[];
      expect(boletos.map((b) => b.id)).toContain(localizador);

      // Y el papel: un PDF de verdad, hecho por Chromium.
      const pdf = await readFile(
        join(carpeta, "impresos", `${localizador}.pdf`),
      );
      expect(pdf.subarray(0, 5).toString("latin1")).toBe("%PDF-");
      expect(pdf.length).toBeGreaterThan(1000);
    });

    it("la apuesta se puede reimprimir desde la página de resguardos", async () => {
      const { ventana } = consola;

      await ventana.getByRole("button", { name: "Reimprimir" }).first().click();

      await expect
        .poll(() => ventana.getByText("Resguardo impreso en «PDF»").count())
        .toBe(1);
    });
  });
});
