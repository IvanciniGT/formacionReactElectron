// La tarjeta del catálogo enganchada al boleto, contra el store con los dos slices: lo que
// se pulsa en la tarjeta acaba en el boleto, y lo que se quita en el boleto, en la tarjeta.
import {
  seleccionarElegidas,
  seleccionarLineas,
  validarBoleto,
} from "@apuestas-deportivas/boleto-estado";
import {
  reducerCatalogo,
  type EstadoConCatalogo,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EVENTOS, GOLES, RESULTADO } from "../../../dobles/catalogo-de-ejemplo";
import { crearStoreDePrueba } from "../../../dobles/store-de-prueba";
import { PanelBoletoConectado } from "../../../src/PanelBoletoConectado/PanelBoletoConectado";
import { TarjetaMercadoConBoleto } from "../../../src/TarjetaMercadoConBoleto/TarjetaMercadoConBoleto";
import { seleccionarNombreEventoDeMercado } from "../../../src/TarjetaMercadoConBoleto/useTarjetaMercadoConBoleto";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function montar(conPanel = false) {
  const store = crearStoreDePrueba();
  render(
    <Provider store={store}>
      <TarjetaMercadoConBoleto mercadoId="m-resultado" />
      <TarjetaMercadoConBoleto mercadoId="m-goles" />
      {conPanel && <PanelBoletoConectado />}
    </Provider>,
  );
  return store;
}

const boton = (nombre: RegExp) => screen.getByRole("button", { name: nombre });
const estadoDe = (nombre: RegExp) => boton(nombre).dataset.estado;

describe("de la tarjeta al boleto", () => {
  it("al pulsar una cuota, hace la línea con lo que sabe el catálogo: mercado, partido y cuota", () => {
    const store = montar();

    fireEvent.click(boton(/Real Madrid/));

    expect(seleccionarLineas(store.getState())).toEqual([
      {
        seleccionId: "s-local",
        mercadoId: "m-resultado",
        descripcion: "Resultado final · Real Madrid",
        evento: "Real Madrid – Betis",
        cuota: 1.85,
      },
    ]);
    expect(estadoDe(/Real Madrid/)).toBe("ELEGIDA");
  });

  it("al volver a pulsarla, la quita del boleto", () => {
    const store = montar();
    fireEvent.click(boton(/Real Madrid/));

    fireEvent.click(boton(/Real Madrid/));

    expect(seleccionarElegidas(store.getState())).toEqual([]);
    expect(estadoDe(/Real Madrid/)).toBe("LIBRE");
  });

  it("nunca todas: la última de un mercado se bloquea y no llega al boleto", () => {
    const store = montar();

    fireEvent.click(boton(/Más de 2,5/));

    expect(estadoDe(/Menos de 2,5/)).toBe("BLOQUEADA");
    fireEvent.click(boton(/Menos de 2,5/));
    expect(seleccionarElegidas(store.getState())).toEqual(["s-mas"]);
  });

  it("lo ya apostado se ve en la tarjeta, y cuenta para la regla", () => {
    const store = montar();
    fireEvent.click(boton(/Más de 2,5/));

    act(() => {
      store.dispatch(validarBoleto());
    });

    expect(boton(/Más de 2,5/).dataset.apostada).toBe("true");
    expect(estadoDe(/Más de 2,5/)).toBe("LIBRE");
    expect(estadoDe(/Menos de 2,5/)).toBe("BLOQUEADA");
  });
});

describe("la tarjeta y el panel, juntos", () => {
  it("lo que se pulsa en la tarjeta sale impreso en el panel", () => {
    montar(true);

    fireEvent.click(boton(/^Real Madrid/));
    fireEvent.click(boton(/Más de 2,5/));

    const panel = screen.getByRole("complementary", { name: "Boleto" });
    expect(panel.dataset.estado).toBe("VISIBLE");
    expect(panel).toHaveTextContent("Resultado final · Real Madrid");
    expect(panel).toHaveTextContent("Total de goles · Más de 2,5");
    expect(panel).toHaveTextContent("Doble");
  });

  it("dos del mismo mercado: el boleto pasa a apuestas sueltas", () => {
    montar(true);

    fireEvent.click(boton(/^Real Madrid/));
    fireEvent.click(boton(/^Empate/));

    expect(
      screen.getByRole("article", { name: "Boleto de apuesta" }).dataset.tipo,
    ).toBe("simples");
    expect(estadoDe(/^Betis/)).toBe("BLOQUEADA");
  });

  it("la × del boleto desmarca el botón de la tarjeta y libera la bloqueada", () => {
    montar(true);
    fireEvent.click(boton(/Más de 2,5/));
    expect(estadoDe(/Menos de 2,5/)).toBe("BLOQUEADA");

    fireEvent.click(boton(/Quitar Total de goles · Más de 2,5 del boleto/));

    expect(estadoDe(/^Más de 2,5/)).toBe("LIBRE");
    expect(estadoDe(/Menos de 2,5/)).toBe("LIBRE");
  });
});

describe("seleccionarNombreEventoDeMercado", () => {
  const store = crearStoreDePrueba();

  it("el del listado que lo tiene como mercado principal", () => {
    expect(seleccionarNombreEventoDeMercado(store.getState(), "m-goles")).toBe(
      "Barcelona – Sevilla",
    );
  });

  it("null si ningún partido lo tiene", () => {
    expect(
      seleccionarNombreEventoDeMercado(store.getState(), "no-esta"),
    ).toBeNull();
    expect(seleccionarNombreEventoDeMercado({}, "m-goles")).toBeNull();
  });

  it("el del evento abierto, por su mercado principal o por los del grupo que se ve", () => {
    const base = reducerCatalogo(undefined, { type: "@@prueba/nada" });
    const [madrid] = EVENTOS;
    if (!madrid) throw new Error("faltan los eventos de ejemplo");
    const conEventoAbierto: EstadoConCatalogo = {
      catalogo: {
        ...base,
        evento: {
          ...base.evento,
          detalle: {
            ...madrid,
            nombre: "El partido abierto",
            mercadoPrincipal: RESULTADO,
            grupos: [],
            marca: "1",
            instante: new Date(),
          },
          mercados: [GOLES],
        },
      },
    };

    expect(
      seleccionarNombreEventoDeMercado(conEventoAbierto, "m-resultado"),
    ).toBe("El partido abierto");
    expect(seleccionarNombreEventoDeMercado(conEventoAbierto, "m-goles")).toBe(
      "El partido abierto",
    );
    expect(
      seleccionarNombreEventoDeMercado(conEventoAbierto, "otro"),
    ).toBeNull();
  });
});
