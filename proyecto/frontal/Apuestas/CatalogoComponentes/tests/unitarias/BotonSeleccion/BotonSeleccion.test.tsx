// El botón en React: qué pinta en cada estado, a quién avisa al pulsar, y que sigue a los
// datos cuando cambian (la cuota, el boleto, el mercado). Las reglas de la máquina, en
// BotonSeleccion.MaquinaEstados.test.ts.
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  BotonSeleccion,
  type PropsBotonSeleccion,
} from "../../../src/BotonSeleccion/BotonSeleccion";

const BASE: PropsBotonSeleccion = {
  descripcion: "Sí",
  cuota: 2.5,
  tendencia: "igual",
  resultado: null,
  estadoMercado: "abierto",
  elegida: false,
};

function boton() {
  return screen.getByRole("button");
}

describe("lo que pinta", () => {
  it("la descripción y la cuota con dos decimales, a la española", () => {
    render(<BotonSeleccion {...BASE} cuota={1.8} />);

    expect(boton().dataset.estado).toBe("LIBRE");
    expect(boton()).toHaveTextContent("Sí1,80");
    expect(boton()).toBeEnabled();
    expect(boton()).toHaveAttribute("aria-pressed", "false");
  });

  it.each<[Partial<PropsBotonSeleccion>, string, string, boolean]>([
    [{ elegida: true }, "ELEGIDA", "", true],
    [{ apostable: false }, "BLOQUEADA", "", false],
    [{ estadoMercado: "suspendido" }, "SUSPENDIDA", "Suspendida", false],
    [
      { estadoMercado: "suspendido", elegida: true },
      "SUSPENDIDA_ELEGIDA",
      "Suspendida",
      true,
    ],
    [{ estadoMercado: "cerrado" }, "PENDIENTE", "Pendiente", false],
    [
      { estadoMercado: "cerrado", resultado: "ganadora" },
      "GANADORA",
      "Ganadora",
      false,
    ],
    [
      { estadoMercado: "cerrado", resultado: "perdedora" },
      "PERDEDORA",
      "Perdedora",
      false,
    ],
    [{ estadoMercado: "anulado" }, "ANULADA", "Anulada", false],
  ])("%o: %s", (cambios, estado, etiqueta, pulsable) => {
    render(<BotonSeleccion {...BASE} {...cambios} />);

    expect(boton().dataset.estado).toBe(estado);
    expect(boton()).toHaveTextContent(`Sí2,50${etiqueta}`);
    if (pulsable) expect(boton()).toBeEnabled();
    else expect(boton()).toBeDisabled();
  });

  it("dice por qué no se puede elegir", () => {
    render(<BotonSeleccion {...BASE} apostable={false} />);

    expect(boton()).toHaveAttribute(
      "title",
      "No se pueden elegir todas las selecciones de un mercado",
    );
  });

  it("la tendencia, para el CSS", () => {
    render(<BotonSeleccion {...BASE} tendencia="sube" />);

    expect(boton().dataset.tendencia).toBe("sube");
  });

  it("si tiene dinero del jugador, lo marca, en cualquier estado", () => {
    render(
      <BotonSeleccion
        {...BASE}
        estadoMercado="cerrado"
        resultado="ganadora"
        apostada
      />,
    );

    expect(boton().dataset.apostada).toBe("true");
    expect(screen.getByText("Tu apuesta")).toBeInTheDocument();
  });

  it("sin dinero, ni marca ni texto", () => {
    render(<BotonSeleccion {...BASE} />);

    expect(boton().dataset.apostada).toBe("false");
    expect(screen.queryByText("Tu apuesta")).toBeNull();
  });
});

describe("al pulsar", () => {
  it("libre: avisa de que se quiere elegir, pero no se marca sola", () => {
    const onElegir = vi.fn();
    const onQuitar = vi.fn();
    render(
      <BotonSeleccion {...BASE} onElegir={onElegir} onQuitar={onQuitar} />,
    );

    fireEvent.click(boton());

    expect(onElegir).toHaveBeenCalledOnce();
    expect(onQuitar).not.toHaveBeenCalled();
    expect(boton().dataset.estado).toBe("LIBRE");
  });

  it.each([
    { elegida: true },
    { elegida: true, estadoMercado: "suspendido" as const },
  ])("elegida (%o): avisa de que se quiere quitar", (cambios) => {
    const onElegir = vi.fn();
    const onQuitar = vi.fn();
    render(
      <BotonSeleccion
        {...BASE}
        {...cambios}
        onElegir={onElegir}
        onQuitar={onQuitar}
      />,
    );

    fireEvent.click(boton());

    expect(onQuitar).toHaveBeenCalledOnce();
    expect(onElegir).not.toHaveBeenCalled();
  });

  it("sin avisos, pulsar no rompe nada", () => {
    render(<BotonSeleccion {...BASE} />);

    fireEvent.click(boton());

    expect(boton().dataset.estado).toBe("LIBRE");
  });

  it("deshabilitada, no avisa", () => {
    const onElegir = vi.fn();
    render(<BotonSeleccion {...BASE} apostable={false} onElegir={onElegir} />);

    fireEvent.click(boton());

    expect(onElegir).not.toHaveBeenCalled();
  });
});

describe("cuando cambian los datos", () => {
  it("quien lleva el boleto la marca, y la desmarca", () => {
    const { rerender } = render(<BotonSeleccion {...BASE} />);

    rerender(<BotonSeleccion {...BASE} elegida />);
    expect(boton().dataset.estado).toBe("ELEGIDA");
    expect(boton()).toHaveAttribute("aria-pressed", "true");

    rerender(<BotonSeleccion {...BASE} />);
    expect(boton().dataset.estado).toBe("LIBRE");
  });

  it("la cuota nueva se pinta y destella; la del principio, no", () => {
    const { rerender } = render(<BotonSeleccion {...BASE} />);
    const cuota = () => screen.getByText(/,\d\d$/);
    expect(cuota().dataset.cambiada).toBe("false");

    rerender(<BotonSeleccion {...BASE} cuota={2.2} tendencia="baja" />);

    expect(cuota()).toHaveTextContent("2,20");
    expect(cuota().dataset.cambiada).toBe("true");
    expect(boton().dataset.tendencia).toBe("baja");
  });

  it("cada cuota nueva es un elemento nuevo, para que el destello vuelva a empezar", () => {
    const { rerender } = render(<BotonSeleccion {...BASE} cuota={2.2} />);
    const antes = screen.getByText("2,20");

    rerender(<BotonSeleccion {...BASE} cuota={2.3} />);

    expect(screen.getByText("2,30")).not.toBe(antes);
  });

  it("un objeto nuevo con lo mismo no cambia nada", () => {
    const { rerender } = render(<BotonSeleccion {...BASE} elegida />);
    const antes = boton();

    rerender(<BotonSeleccion {...{ ...BASE }} elegida />);

    expect(boton()).toBe(antes);
    expect(boton().dataset.estado).toBe("ELEGIDA");
  });

  it("resuelta, un dato viejo que la dice abierta se ignora", () => {
    const { rerender } = render(
      <BotonSeleccion {...BASE} estadoMercado="cerrado" resultado="ganadora" />,
    );

    rerender(<BotonSeleccion {...BASE} />);

    expect(boton().dataset.estado).toBe("GANADORA");
  });
});
