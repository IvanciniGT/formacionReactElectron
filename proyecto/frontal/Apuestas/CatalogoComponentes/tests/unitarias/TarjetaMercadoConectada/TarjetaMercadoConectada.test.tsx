// La tarjeta conectada contra el store de prueba de verdad (el slice inyectado y el servicio
// en memoria): no se simula Redux, se usa.
import {
  recibirCambio,
  seleccionarCargaEvento,
  solicitarEvento,
  solicitarListadoEventos,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it, vi } from "vitest";
import { HORA_DE_LOS_DATOS } from "../../../dobles/comun/datos";
import { crearServicioEnMemoria } from "../../../dobles/comun/servicio-en-memoria";
import { crearStoreDePrueba } from "../../../dobles/comun/store-de-prueba";
import {
  TarjetaMercadoConectada,
  type PropsTarjetaMercadoConectada,
} from "../../../src/TarjetaMercadoConectada/TarjetaMercadoConectada";

function montar(props: PropsTarjetaMercadoConectada) {
  const store = crearStoreDePrueba(
    crearServicioEnMemoria({ reloj: () => HORA_DE_LOS_DATOS }),
  );
  const { container } = render(
    <Provider store={store}>
      <TarjetaMercadoConectada {...props} />
    </Provider>,
  );
  const pedir = (accion: Parameters<typeof store.dispatch>[0]) => {
    act(() => {
      store.dispatch(accion);
    });
  };
  const tarjeta = () =>
    waitFor(() => {
      const elemento = container.querySelector<HTMLElement>("section");
      if (!elemento) throw new Error("la tarjeta no se ha pintado");
      return elemento;
    });
  return { store, container, pedir, tarjeta };
}

describe("TarjetaMercadoConectada", () => {
  it("mientras no se ha pedido nada, o se está cargando, no pinta nada", () => {
    const { container, pedir } = montar({ mercadoId: "e1-1x2" });
    expect(container).toBeEmptyDOMElement();

    pedir(solicitarListadoEventos());
    expect(container).toBeEmptyDOMElement();
  });

  it("al llegar el listado, el mercado principal del evento, con el boleto que le dan", async () => {
    const onElegir = vi.fn();
    const { pedir, tarjeta } = montar({
      mercadoId: "e1-1x2",
      elegidas: ["e1-1", "e1-x"],
      onElegir,
    });

    pedir(solicitarListadoEventos());

    const elemento = await tarjeta();
    expect(elemento.dataset.estado).toBe("ABIERTO");
    expect(elemento).toHaveTextContent("Resultado final");
    const boton = (nombre: string) =>
      screen.getByRole("button", { name: new RegExp(`^${nombre}`) });
    expect(boton("1").dataset.estado).toBe("ELEGIDA");
    expect(boton("2").dataset.estado).toBe("BLOQUEADA");
    fireEvent.click(boton("1"));
    expect(onElegir).not.toHaveBeenCalled();
  });

  it("si no está en el listado, no está", async () => {
    const { pedir, tarjeta } = montar({ mercadoId: "no-existe" });

    pedir(solicitarListadoEventos());

    expect(await tarjeta()).toHaveTextContent("Mercado no disponible");
  });

  it("sigue al evento abierto: se cierra y se sabe quién ganó", async () => {
    const { store, pedir, tarjeta } = montar({ mercadoId: "e1-1x2" });
    pedir(solicitarEvento("e1"));
    await waitFor(() => {
      expect(seleccionarCargaEvento(store.getState())).toBe("listo");
    });
    expect((await tarjeta()).dataset.estado).toBe("ABIERTO");

    pedir(
      recibirCambio({
        tipo: "cuotas",
        marca: "2",
        instante: HORA_DE_LOS_DATOS,
        cuotas: [],
        mercados: [
          {
            mercadoId: "e1-1x2",
            estado: "cerrado",
            resultados: [
              { seleccionId: "e1-1", resultado: "ganadora" },
              { seleccionId: "e1-x", resultado: "perdedora" },
              { seleccionId: "e1-2", resultado: "perdedora" },
            ],
          },
        ],
      }),
    );

    const elemento = await tarjeta();
    expect(elemento.dataset.estado).toBe("RESUELTO");
    expect(elemento).toHaveTextContent("Ganó: 1");
  });
});
