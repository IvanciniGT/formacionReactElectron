// El panel contra el store de verdad: las líneas salen del slice «boleto», y quitar,
// validar y tirar el boleto vuelven a él.
import {
  elegirSeleccion,
  seleccionarApostadas,
  seleccionarElegidas,
  seleccionarGuardados,
  seleccionarImporte,
} from "@apuestas-deportivas/boleto-estado";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { Provider } from "react-redux";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { crearStoreDePrueba } from "../../../dobles/store-de-prueba";
import { PanelBoletoConectado } from "../../../src/PanelBoletoConectado/PanelBoletoConectado";
import { GOLES, LOCAL } from "../datos";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function montar(props: Parameters<typeof PanelBoletoConectado>[0] = {}) {
  const store = crearStoreDePrueba();
  const vista = render(
    <Provider store={store}>
      <PanelBoletoConectado {...props} />
    </Provider>,
  );
  const despachar = (accion: Parameters<typeof store.dispatch>[0]) => {
    act(() => {
      store.dispatch(accion);
    });
  };
  return { store, despachar, ...vista };
}

const panel = () =>
  screen.getByRole("complementary", { name: "Boleto", hidden: true });

describe("PanelBoletoConectado", () => {
  it("con el boleto del store vacío, escondido", () => {
    montar();

    expect(panel().dataset.estado).toBe("OCULTO");
  });

  it("al elegir una selección en el store, sale con ella impresa", () => {
    const { despachar } = montar();

    despachar(elegirSeleccion(LOCAL));
    despachar(elegirSeleccion(GOLES));

    expect(panel().dataset.estado).toBe("VISIBLE");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(panel()).toHaveTextContent("Doble");
  });

  it("la × de una línea la quita del store", () => {
    const { store, despachar } = montar();
    despachar(elegirSeleccion(LOCAL));
    despachar(elegirSeleccion(GOLES));

    fireEvent.click(
      screen.getByRole("button", { name: "Quitar Real Madrid del boleto" }),
    );

    expect(seleccionarElegidas(store.getState())).toEqual(["goles"]);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });

  it("al validar: avisa con la apuesta entera, lo elegido pasa a apostado y el ticket sigue sellado", () => {
    const onValidar = vi.fn();
    const { store, despachar } = montar({ onValidar });
    despachar(elegirSeleccion(LOCAL));
    despachar(elegirSeleccion(GOLES));

    fireEvent.keyDown(
      screen.getByRole("button", {
        name: /^(¡Mantén pulsado|¡Aguanta|Elige una cuota)/,
      }),
      { key: "Enter" },
    );

    expect(onValidar).toHaveBeenCalledTimes(1);
    expect(onValidar.mock.calls[0]?.[0]).toMatchObject({
      tipo: "combinada",
      lineas: [LOCAL, GOLES],
      ganancia: 38.85,
    });
    expect(seleccionarElegidas(store.getState())).toEqual([]);
    expect(seleccionarApostadas(store.getState())).toEqual(["local", "goles"]);
    // El store ya no tiene líneas, pero el ticket validado enseña lo que se apostó.
    expect(
      screen.getByRole("article", { name: "Boleto de apuesta" }).dataset.estado,
    ).toBe("VALIDADO");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("al validar ya es una apuesta hecha en el store; a la bandeja no cae hasta que se corta", () => {
    const { store, despachar } = montar();
    despachar(elegirSeleccion(LOCAL));
    despachar(elegirSeleccion(GOLES));
    fireEvent.keyDown(
      screen.getByRole("button", { name: /^¡Mantén pulsado/ }),
      { key: "Enter" },
    );
    expect(seleccionarGuardados(store.getState())).toHaveLength(1);
    expect(seleccionarGuardados(store.getState())[0]?.textoTipo).toBe("Doble");
    // Sigue colgando de la impresora: todavía no está entre los guardados que se enseñan.
    expect(
      screen.queryByRole("region", { name: "Boletos guardados" }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Cortar y pedir otro" }),
    );

    expect(seleccionarGuardados(store.getState())).toHaveLength(1);
    expect(
      screen.getByRole("article", { name: "Boleto de apuesta" }).dataset.estado,
    ).toBe("VACIO");

    fireEvent.click(
      screen.getByRole("button", { name: /^Ver el boleto: Doble/ }),
    );

    expect(
      screen.getByRole("article", { name: "Boleto validado" }),
    ).toHaveTextContent("Más de 2,5 goles");
  });

  it("el importe es el del store: + y − lo cambian allí, y el ticket lo sigue", () => {
    const { store, despachar } = montar();
    despachar(elegirSeleccion(LOCAL));

    fireEvent.click(screen.getByRole("button", { name: "Más importe" }));

    expect(seleccionarImporte(store.getState())).toBe(20);
    expect(panel().textContent).toMatch(/Puedes ganar37,00\s€/);

    fireEvent.click(screen.getByRole("button", { name: "Menos importe" }));
    fireEvent.click(screen.getByRole("button", { name: "Menos importe" }));

    expect(seleccionarImporte(store.getState())).toBe(5);
  });

  it("tras validar, el boleto nuevo vuelve al importe del principio", () => {
    const { store, despachar } = montar();
    despachar(elegirSeleccion(LOCAL));
    fireEvent.click(screen.getByRole("button", { name: "Más importe" }));

    fireEvent.keyDown(
      screen.getByRole("button", { name: /^¡Mantén pulsado/ }),
      { key: "Enter" },
    );

    expect(seleccionarGuardados(store.getState())[0]?.importe).toBe(20);
    expect(seleccionarImporte(store.getState())).toBe(10);
  });

  it("si el jugador se va y tira el boleto: se vacía en el store y se avisa", () => {
    const onDescartar = vi.fn();
    const store = crearStoreDePrueba();
    store.dispatch(elegirSeleccion(LOCAL));
    render(
      <Provider store={store}>
        <PanelBoletoConectado saliendo onDescartar={onDescartar} />
      </Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Tirar el boleto" }));

    expect(seleccionarElegidas(store.getState())).toEqual([]);
    expect(onDescartar).toHaveBeenCalledTimes(1);
  });

  it("si se queda, avisa y el boleto sigue como estaba", () => {
    const onQuedarse = vi.fn();
    const store = crearStoreDePrueba();
    store.dispatch(elegirSeleccion(LOCAL));
    render(
      <Provider store={store}>
        <PanelBoletoConectado saliendo onQuedarse={onQuedarse} />
      </Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Me quedo" }));

    expect(onQuedarse).toHaveBeenCalledTimes(1);
    expect(seleccionarElegidas(store.getState())).toEqual(["local"]);
  });
});
