// Integración del proceso principal: lo que contesta a la ventana, el servicio y el disco
// DE VERDAD, juntos. Lo único que sigue siendo un doble es lo que necesita Electron: el
// registro de canales (en vez de ipcMain) y la impresora.
//
// Cada prueba trabaja en una carpeta temporal suya, que se borra al acabar.
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Resguardo } from "@apuestas-deportivas/resguardos-servicios-api";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CANALES, type RespuestaEmitir } from "../../src/contrato/puente";
import { registrarCanales, type Manejador } from "../../src/principal/canales";
import { ArchivoEnDisco } from "../../src/principal/resguardos/archivo-en-disco";
import type { Impresora } from "../../src/principal/resguardos/dispositivos";
import { ServicioResguardosLocal } from "../../src/principal/resguardos/servicio-resguardos-local";

const LA_CONSOLA = { senderFrame: { url: "consola://app/index.html" } };
const RESGUARDO: Resguardo = {
  localizador: "7b1c0e52-4a3d-4f6e-9a21-5d8c3e9f0a11",
  lineas: ["   APUESTAS DEPORTIVAS", "Atlético – Sevilla", "Importe   10 €"],
};

// Una impresora de mentira (un fake): «imprime» apuntando lo que le llega.
class ImpresoraDePrueba implements Impresora {
  readonly nombre = "De prueba";
  readonly impresos: Resguardo[] = [];
  imprimir(resguardo: Resguardo): Promise<void> {
    this.impresos.push(resguardo);
    return Promise.resolve();
  }
}

let temporal: string;
beforeEach(async () => {
  temporal = await mkdtemp(join(tmpdir(), "consola-integracion-"));
});
afterEach(async () => {
  await rm(temporal, { recursive: true, force: true });
});

// El proceso principal montado como lo monta principal.ts, y una forma de llamarle como
// le llama la ventana.
function montar(carpeta: string) {
  const impresora = new ImpresoraDePrueba();
  const manejadores = new Map<string, Manejador>();
  registrarCanales(
    { handle: (canal, manejador) => manejadores.set(canal, manejador) },
    new ServicioResguardosLocal(impresora, new ArchivoEnDisco(carpeta)),
    (direccion) => direccion.startsWith("consola://app/"),
  );
  const emitir = async (resguardo: unknown) =>
    (await manejadores.get(CANALES.emitirResguardo)?.(
      LA_CONSOLA,
      resguardo,
    )) as RespuestaEmitir;
  return { impresora, emitir };
}

describe("emitir un resguardo, con el disco de verdad", () => {
  it("deja la copia en la carpeta, con el localizador de nombre y el texto tal cual, acentos incluidos", async () => {
    const carpeta = join(temporal, "copias");
    const { emitir, impresora } = montar(carpeta);

    const respuesta = await emitir(RESGUARDO);

    const fichero = join(carpeta, `${RESGUARDO.localizador}.txt`);
    expect(respuesta).toMatchObject({ ok: true, emitido: { copia: fichero } });
    expect(await readFile(fichero, "utf8")).toBe(
      "   APUESTAS DEPORTIVAS\nAtlético – Sevilla\nImporte   10 €\n",
    );
    expect(impresora.impresos).toEqual([RESGUARDO]);
  });

  it("crea la carpeta si no existe, con las que haga falta por encima", async () => {
    const carpeta = join(temporal, "sala", "2030", "copias");
    const { emitir } = montar(carpeta);

    await emitir(RESGUARDO);

    expect(await readdir(carpeta)).toEqual([`${RESGUARDO.localizador}.txt`]);
  });

  it("reimprimir no duplica la copia: es la misma apuesta, y queda la última", async () => {
    const carpeta = join(temporal, "copias");
    const { emitir, impresora } = montar(carpeta);

    await emitir(RESGUARDO);
    await emitir({ ...RESGUARDO, lineas: ["Reimpreso"] });

    expect(await readdir(carpeta)).toHaveLength(1);
    expect(
      await readFile(join(carpeta, `${RESGUARDO.localizador}.txt`), "utf8"),
    ).toBe("Reimpreso\n");
    expect(impresora.impresos).toHaveLength(2);
  });

  it("si la carpeta no se puede usar, el papel ha salido y lo que se dice es que falta la copia", async () => {
    // Donde tendría que ir la carpeta hay un fichero: no se puede crear, lo intente quien
    // lo intente (quitar permisos no vale: en un contenedor las pruebas corren como root).
    const ocupada = join(temporal, "ocupada");
    await writeFile(ocupada, "no soy una carpeta");
    const { emitir, impresora } = montar(ocupada);

    const respuesta = await emitir(RESGUARDO);

    expect(respuesta).toMatchObject({ ok: false, motivo: "copia" });
    expect(impresora.impresos).toHaveLength(1);
  });

  it("un localizador con forma de ruta no escribe nada, ni dentro ni fuera de la carpeta", async () => {
    const carpeta = join(temporal, "copias");
    const { emitir, impresora } = montar(carpeta);

    const respuesta = await emitir({ localizador: "../fuera", lineas: ["x"] });

    expect(respuesta).toMatchObject({ ok: false, motivo: "resguardo" });
    expect(await readdir(temporal)).toEqual([]);
    expect(impresora.impresos).toEqual([]);
  });
});
