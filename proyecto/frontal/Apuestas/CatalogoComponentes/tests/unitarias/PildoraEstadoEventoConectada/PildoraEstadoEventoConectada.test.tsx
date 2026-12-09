// La píldora conectada contra el store de prueba de verdad (el slice inyectado y el servicio
// en memoria): no se simula Redux, se usa.
//
// El servicio en memoria contesta que en el servidor son las 18:00 del 11/5/2030, la hora de
// sus datos, con el reloj parado. Así lo que diga la píldora depende del desfase con el que
// se recibieron los datos, y no de cuándo se ejecute la prueba.
import {
  recibirCambio,
  seleccionarCargaEvento,
  solicitarEvento,
  solicitarListadoEventos,
} from "@apuestas-deportivas/catalogo-estado-bueno";
import { act, render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import { HORA_DE_LOS_DATOS } from "../../../dobles/comun/datos";
import { crearServicioEnMemoria } from "../../../dobles/comun/servicio-en-memoria";
import { crearStoreDePrueba } from "../../../dobles/comun/store-de-prueba";
import { EstadoPildora } from "../../../src/PildoraEstadoEvento/PildoraEstadoEvento.MaquinaEstados";
import { PildoraEstadoEventoConectada } from "../../../src/PildoraEstadoEventoConectada/PildoraEstadoEventoConectada";

function montar(eventoId: string) {
  const store = crearStoreDePrueba(
    crearServicioEnMemoria({ reloj: () => HORA_DE_LOS_DATOS }),
  );
  const { container } = render(
    <Provider store={store}>
      <PildoraEstadoEventoConectada eventoId={eventoId} />
    </Provider>,
  );
  const pedir = (accion: Parameters<typeof store.dispatch>[0]) => {
    act(() => {
      store.dispatch(accion);
    });
  };
  // La píldora en cuanto se pinte: el texto va dentro de un <time>, así que se busca por el
  // atributo que lleva el estado.
  const pildora = () =>
    waitFor(() => {
      const elemento = container.querySelector("[data-estado]");
      if (!elemento) throw new Error("la píldora no se ha pintado");
      return elemento;
    });
  return { store, container, pedir, pildora };
}

describe("PildoraEstadoEventoConectada", () => {
  it("mientras no se ha pedido nada no pinta nada: que no esté no quiere decir que no exista", () => {
    const { container } = montar("e1");

    expect(container).toBeEmptyDOMElement();
  });

  it("mientras carga no pinta nada; al llegar el listado, cuenta con la hora del servidor", async () => {
    const { container, pedir, pildora } = montar("e1");

    pedir(solicitarListadoEventos());
    expect(container).toBeEmptyDOMElement();

    // e1 empieza a las 19:00 y en el servidor son las 18:00. Con la hora del navegador
    // (años antes de 2030) diría la fecha, no la cuenta atrás.
    const elemento = await pildora();
    expect(elemento).toHaveTextContent("Empieza en 1 hora");
    expect(elemento).toHaveAttribute(
      "data-estado",
      EstadoPildora.CUENTA_ATRAS_HORAS,
    );
  });

  it("enseña el estado que diga el store: uno en juego, «En juego»", async () => {
    const { pedir, pildora } = montar("e2");

    pedir(solicitarListadoEventos());

    expect(await pildora()).toHaveTextContent("En juego");
  });

  it("si el listado ya ha llegado y el evento no está, «No disponible»", async () => {
    const { pedir, pildora } = montar("no-existe");

    pedir(solicitarListadoEventos());

    const elemento = await pildora();
    expect(elemento).toHaveTextContent("No disponible");
    expect(elemento).toHaveAttribute(
      "data-estado",
      EstadoPildora.NO_ENCONTRADO,
    );
  });

  it("si se abre un evento que no existe, «No disponible»", async () => {
    const { pedir, pildora } = montar("no-existe");

    pedir(solicitarEvento("no-existe"));

    expect(await pildora()).toHaveTextContent("No disponible");
  });

  it("manda el evento abierto, que es el que llega al día: un aplazamiento cambia la píldora", async () => {
    const { store, pedir, pildora } = montar("e1");
    pedir(solicitarListadoEventos());
    pedir(solicitarEvento("e1"));
    // Los cambios solo se aplican al evento abierto: hay que esperar a que esté.
    await waitFor(() => {
      expect(seleccionarCargaEvento(store.getState())).toBe("listo");
    });
    expect(await pildora()).toHaveTextContent("Empieza en 1 hora");

    // Llega por tiempo real al evento abierto; el listado sigue diciendo «programado».
    pedir(
      recibirCambio({
        tipo: "estado",
        marca: "2",
        instante: HORA_DE_LOS_DATOS,
        estado: "aplazado",
        nuevoComienzo: new Date("2030-05-18T19:00:00Z"),
      }),
    );

    const elemento = await pildora();
    expect(elemento).toHaveTextContent(/^Aplazado · /);
    expect(elemento).toHaveAttribute(
      "data-estado",
      EstadoPildora.APLAZADO_HASTA_ESTE_MES,
    );
  });
});
