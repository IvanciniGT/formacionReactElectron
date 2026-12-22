// El servicio de resguardos de la ventana, sin proceso principal: el puente es un objeto
// con dos funciones, y aquí es un stub. Lo que se prueba es la traducción: lo que el
// puente tuvo que aplanar para cruzar vuelve a ser lo que dice el contrato del servicio.
import {
  ResguardoNoEmitidoError,
  ServicioResguardosNoDisponibleError,
} from "@apuestas-deportivas/resguardos-servicios-api";
import { describe, expect, it, vi } from "vitest";
import type { PuenteConsola } from "../../../src/contrato/puente";
import { ServicioResguardosPuente } from "../../../src/ventana/servicios/servicio-resguardos-puente";

const RESGUARDO = { localizador: "b-1", lineas: ["Uno"] };

function puenteDoble() {
  return {
    urlBackend: "http://backend",
    consultarDispositivo: vi
      .fn<PuenteConsola["consultarDispositivo"]>()
      .mockResolvedValue({ impresora: "Térmica", carpetaDeCopias: "/copias" }),
    emitirResguardo: vi
      .fn<PuenteConsola["emitirResguardo"]>()
      .mockResolvedValue({
        ok: true,
        emitido: {
          localizador: "b-1",
          impresora: "Térmica",
          copia: "/copias/b-1.txt",
          emitidoEnMs: Date.parse("2030-05-11T18:00:00Z"),
        },
      }),
  };
}

describe("ServicioResguardosPuente", () => {
  it("el dispositivo es el que diga el proceso principal", async () => {
    const servicio = new ServicioResguardosPuente(puenteDoble());

    expect(await servicio.consultarDispositivo()).toEqual({
      impresora: "Térmica",
      carpetaDeCopias: "/copias",
    });
  });

  it("emitir manda el resguardo por el puente y devuelve lo emitido, con el instante otra vez como fecha", async () => {
    const puente = puenteDoble();

    const emitido = await new ServicioResguardosPuente(puente).emitir(
      RESGUARDO,
    );

    expect(puente.emitirResguardo).toHaveBeenCalledExactlyOnceWith(RESGUARDO);
    expect(emitido).toEqual({
      localizador: "b-1",
      impresora: "Térmica",
      copia: "/copias/b-1.txt",
      emitidoEn: new Date("2030-05-11T18:00:00Z"),
    });
  });

  it.each(["impresora", "copia", "resguardo"] as const)(
    "un fallo «%s», que llega como dato, vuelve a ser un error con su motivo",
    async (motivo) => {
      const puente = puenteDoble();
      puente.emitirResguardo.mockResolvedValue({
        ok: false,
        motivo,
        detalle: "el detalle",
      });

      const emitir = new ServicioResguardosPuente(puente).emitir(RESGUARDO);

      await expect(emitir).rejects.toBeInstanceOf(ResguardoNoEmitidoError);
      await expect(emitir).rejects.toMatchObject({
        motivo,
        message: "el detalle",
      });
    },
  );

  it("si el puente no contesta, lo que no hay es servicio, y se conserva por qué", async () => {
    const puente = puenteDoble();
    const causa = new Error("Remitente no autorizado");
    puente.consultarDispositivo.mockRejectedValue(causa);
    puente.emitirResguardo.mockRejectedValue(causa);
    const servicio = new ServicioResguardosPuente(puente);

    for (const promesa of [
      servicio.consultarDispositivo(),
      servicio.emitir(RESGUARDO),
    ]) {
      await expect(promesa).rejects.toBeInstanceOf(
        ServicioResguardosNoDisponibleError,
      );
      await expect(promesa).rejects.toMatchObject({ cause: causa });
    }
  });
});
