// La copia en disco, sin disco: se le da un doble que apunta lo que se le pide escribir
// (un spy). Con el disco de verdad se prueba en tests/integracion.
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
  ArchivoEnDisco,
  type Disco,
} from "../../../src/principal/resguardos/archivo-en-disco";

function discoEspia() {
  return {
    mkdir: vi.fn<Disco["mkdir"]>(() => Promise.resolve(undefined)),
    writeFile: vi.fn<Disco["writeFile"]>(() => Promise.resolve()),
  };
}

const CARPETA = join("/", "sala", "copias");

describe("ArchivoEnDisco", () => {
  it("guarda el texto en un fichero con el localizador de nombre, y dice cuál", async () => {
    const disco = discoEspia();

    const fichero = await new ArchivoEnDisco(CARPETA, disco).guardar({
      localizador: "b-1",
      lineas: ["Uno", "Dos"],
    });

    expect(fichero).toBe(join(CARPETA, "b-1.txt"));
    expect(disco.writeFile).toHaveBeenCalledExactlyOnceWith(
      join(CARPETA, "b-1.txt"),
      "Uno\nDos\n",
      "utf8",
    );
  });

  it("antes se asegura de que la carpeta existe, con todas las de encima", async () => {
    const disco = discoEspia();

    await new ArchivoEnDisco(CARPETA, disco).guardar({
      localizador: "b-1",
      lineas: [],
    });

    expect(disco.mkdir).toHaveBeenCalledExactlyOnceWith(CARPETA, {
      recursive: true,
    });
    expect(disco.mkdir.mock.invocationCallOrder[0]).toBeLessThan(
      disco.writeFile.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it("si la carpeta no se puede crear, no intenta escribir y el error sale tal cual", async () => {
    const disco = discoEspia();
    const sinPermiso = new Error("EACCES");
    disco.mkdir.mockRejectedValue(sinPermiso);

    await expect(
      new ArchivoEnDisco(CARPETA, disco).guardar({
        localizador: "b-1",
        lineas: [],
      }),
    ).rejects.toBe(sinPermiso);
    expect(disco.writeFile).not.toHaveBeenCalled();
  });

  it("dice cuál es su carpeta", () => {
    expect(new ArchivoEnDisco(CARPETA).carpeta).toBe(CARPETA);
  });
});
