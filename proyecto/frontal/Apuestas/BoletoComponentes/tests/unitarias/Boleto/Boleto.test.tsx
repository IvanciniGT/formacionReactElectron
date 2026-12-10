// El boleto en React, con relojes falsos: lo que pinta en cada estado, que sigue a las
// líneas que le dan, que validar es mantener pulsado, y a quién avisa.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Boleto } from "../../../src/Boleto/Boleto";
import { MS_PARA_VALIDAR } from "../../../src/Boleto/Boleto.MaquinaEstados";
import { AMBOS, EMPATE, GOLES, LOCAL } from "../datos";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const boleto = () => screen.getByRole("article", { name: "Boleto de apuesta" });
const estado = () => boleto().dataset.estado;
const botonValidar = () =>
  screen.getByRole("button", {
    name: /^(¡Mantén pulsado|¡Aguanta|Elige una cuota)/,
  });
// El valor de una fila de la cuenta, por su etiqueta.
const fila = (etiqueta: string) =>
  screen.getByText(etiqueta).parentElement?.querySelector("dd")?.textContent;
const mantenerPulsado = (ms: number) => {
  fireEvent.pointerDown(botonValidar());
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

describe("lo que pinta", () => {
  it("vacío: lo dice, y no se puede validar", () => {
    render(<Boleto lineas={[]} />);

    expect(estado()).toBe("VACIO");
    expect(boleto()).toHaveTextContent("Pulsa una cuota y sale impresa aquí.");
    expect(boleto()).toHaveTextContent("Sin selecciones");
    expect(fila("Total apostado")).toMatch(/^0,00\s€$/);
    expect(botonValidar()).toBeDisabled();
  });

  it("con líneas, desde el primer render: sin un fotograma vacío", () => {
    render(<Boleto lineas={[LOCAL, GOLES]} />);

    expect(estado()).toBe("ABIERTO");
    expect(boleto().dataset.tipo).toBe("combinada");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(fila("Doble")).toMatch(/^x\s3,89$/);
    expect(fila("Total apostado")).toMatch(/^10,00\s€$/);
    expect(fila("Puedes ganar")).toMatch(/^38,85\s€$/);
    expect(botonValidar()).toBeEnabled();
  });

  it("dos del mismo mercado: apuestas sueltas, y explica por qué", () => {
    render(<Boleto lineas={[LOCAL, EMPATE]} />);

    expect(boleto().dataset.tipo).toBe("simples");
    expect(boleto()).toHaveTextContent("Dos del mismo mercado no se combinan");
    expect(fila("Total apostado")).toMatch(/^20,00\s€$/);
    expect(fila("Ganas hasta")).toMatch(/^36,00\s€$/);
  });
});

describe("sigue a las líneas que le dan", () => {
  it("si cambian, cambia; con la misma lista en otro objeto, no hace nada", () => {
    const { rerender } = render(<Boleto lineas={[LOCAL]} />);

    rerender(<Boleto lineas={[LOCAL, GOLES, AMBOS]} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(boleto()).toHaveTextContent("Triple");

    rerender(<Boleto lineas={[]} />);
    expect(estado()).toBe("VACIO");
  });

  it("la × avisa con la selección, pero la línea no se quita sola", () => {
    const onQuitar = vi.fn();
    render(<Boleto lineas={[LOCAL, GOLES]} onQuitar={onQuitar} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Quitar Real Madrid del boleto" }),
    );

    expect(onQuitar).toHaveBeenCalledWith("local");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});

describe("el importe", () => {
  it("enseña el que le dan, y la cuenta sale con él; sin él, el del principio", () => {
    const { rerender } = render(<Boleto lineas={[LOCAL]} />);
    expect(fila("Importe")).toMatch(/10\s€/);

    rerender(<Boleto lineas={[LOCAL]} importe={20} />);

    expect(fila("Importe")).toMatch(/20\s€/);
    expect(fila("Puedes ganar")).toMatch(/^37,00\s€$/);
  });

  it("+ y − avisan, pero el boleto no cambia el importe él solo", () => {
    const onSubirImporte = vi.fn();
    const onBajarImporte = vi.fn();
    render(
      <Boleto
        lineas={[LOCAL]}
        onSubirImporte={onSubirImporte}
        onBajarImporte={onBajarImporte}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Más importe" }));
    fireEvent.click(screen.getByRole("button", { name: "Menos importe" }));

    expect(onSubirImporte).toHaveBeenCalledTimes(1);
    expect(onBajarImporte).toHaveBeenCalledTimes(1);
    expect(fila("Importe")).toMatch(/10\s€/);
  });

  it("en los extremos de la lista, el botón se apaga", () => {
    const { rerender } = render(<Boleto lineas={[LOCAL]} importe={100} />);
    expect(screen.getByRole("button", { name: "Más importe" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Menos importe" })).toBeEnabled();

    rerender(<Boleto lineas={[LOCAL]} importe={1} />);

    expect(screen.getByRole("button", { name: "Más importe" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Menos importe" }),
    ).toBeDisabled();
  });
});

describe("lo que dice el botón de validar", () => {
  it("vacío, invita a elegir; con líneas, enseña el premio; pulsado, pide aguantar", () => {
    const { rerender } = render(<Boleto lineas={[]} />);
    expect(botonValidar()).toHaveTextContent("Elige una cuota para jugar");

    rerender(<Boleto lineas={[LOCAL, GOLES]} />);
    expect(botonValidar().textContent).toMatch(
      /^¡Mantén pulsado y a por 38,85\s€!$/,
    );

    mantenerPulsado(1);
    expect(botonValidar()).toHaveTextContent("¡Aguanta, aguanta…!");

    fireEvent.pointerUp(botonValidar());
    expect(botonValidar().textContent).toMatch(/a por 38,85\s€!$/);
  });

  it("el premio del botón sigue al importe", () => {
    const { rerender } = render(<Boleto lineas={[LOCAL]} />);

    rerender(<Boleto lineas={[LOCAL]} importe={20} />);

    expect(botonValidar().textContent).toMatch(/a por 37,00\s€!$/);
  });
});

describe("validar", () => {
  it("manteniendo pulsado lo que toca: baja el sello, se valida y avisa con la apuesta", () => {
    const onValidar = vi.fn();
    render(<Boleto lineas={[LOCAL, GOLES]} onValidar={onValidar} />);

    mantenerPulsado(MS_PARA_VALIDAR - 1);
    expect(estado()).toBe("VALIDANDO");
    expect(screen.getByText("Validado").dataset.fase).toBe("bajando");
    expect(onValidar).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(estado()).toBe("VALIDADO");
    expect(screen.getByText("Validado").dataset.fase).toBe("puesto");
    expect(onValidar).toHaveBeenCalledTimes(1);
    expect(onValidar.mock.calls[0]?.[0]).toMatchObject({
      tipo: "combinada",
      lineas: [LOCAL, GOLES],
      importe: 10,
      cuotaTotal: 3.89,
      totalApostado: 10,
      ganancia: 38.85,
    });
  });

  it("con el botón pulsado nada cambia de tamaño: las líneas siguen con su ×", () => {
    render(<Boleto lineas={[LOCAL, GOLES]} />);

    mantenerPulsado(1);

    expect(estado()).toBe("VALIDANDO");
    expect(screen.getAllByRole("button", { name: /^Quitar/ })).toHaveLength(2);
  });

  it.each(["pointerUp", "pointerLeave", "pointerCancel"] as const)(
    "si se suelta antes (%s), no se valida ni avisa",
    (soltar) => {
      const onValidar = vi.fn();
      render(<Boleto lineas={[LOCAL]} onValidar={onValidar} />);
      mantenerPulsado(MS_PARA_VALIDAR - 1);

      fireEvent[soltar](botonValidar());
      act(() => {
        vi.advanceTimersByTime(MS_PARA_VALIDAR * 2);
      });

      expect(estado()).toBe("ABIERTO");
      expect(screen.queryByText("Validado")).not.toBeInTheDocument();
      expect(onValidar).not.toHaveBeenCalled();
    },
  );

  it.each(["Enter", " "])("con el teclado (%j) se valida en el acto", (key) => {
    const onValidar = vi.fn();
    render(<Boleto lineas={[LOCAL]} onValidar={onValidar} />);

    fireEvent.keyDown(botonValidar(), { key });

    expect(estado()).toBe("VALIDADO");
    expect(onValidar).toHaveBeenCalledTimes(1);
  });

  it("otra tecla no valida", () => {
    render(<Boleto lineas={[LOCAL]} />);

    fireEvent.keyDown(botonValidar(), { key: "a" });

    expect(estado()).toBe("ABIERTO");
  });

  it("avisa al onValidar que haya en ese momento, no al del primer render", () => {
    const viejo = vi.fn();
    const nuevo = vi.fn();
    const { rerender } = render(<Boleto lineas={[LOCAL]} onValidar={viejo} />);
    rerender(<Boleto lineas={[LOCAL]} onValidar={nuevo} />);

    mantenerPulsado(MS_PARA_VALIDAR);

    expect(viejo).not.toHaveBeenCalled();
    expect(nuevo).toHaveBeenCalledTimes(1);
  });
});

describe("validado", () => {
  const validar = (lineas = [LOCAL, GOLES]) => {
    const vista = render(<Boleto lineas={lineas} />);
    fireEvent.keyDown(botonValidar(), { key: "Enter" });
    return vista;
  };

  it("queda sellado: sin ×, sin cambiar el importe, y con el botón de cortar", () => {
    validar();

    expect(
      screen.queryByRole("button", { name: /Quitar/ }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Más importe" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Menos importe" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", {
        name: /^(¡Mantén pulsado|¡Aguanta|Elige una cuota)/,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cortar y pedir otro" }),
    ).toBeInTheDocument();
  });

  it("conserva lo que se apostó aunque fuera cambien las selecciones", () => {
    const { rerender } = validar();

    rerender(<Boleto lineas={[]} />);

    expect(estado()).toBe("VALIDADO");
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(fila("Puedes ganar")).toMatch(/^38,85\s€$/);
  });

  it("al cortar, el boleto nuevo coge las selecciones que haya entonces", () => {
    const { rerender } = validar();
    rerender(<Boleto lineas={[AMBOS]} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Cortar y pedir otro" }),
    );

    expect(estado()).toBe("ABIERTO");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(boleto()).toHaveTextContent("Marcan los dos");
  });

  it("al cortar avisa, una vez: el cortado hay que guardarlo", () => {
    const onCortar = vi.fn();
    render(<Boleto lineas={[LOCAL]} onCortar={onCortar} />);
    fireEvent.keyDown(botonValidar(), { key: "Enter" });
    expect(onCortar).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: "Cortar y pedir otro" }),
    );

    expect(onCortar).toHaveBeenCalledTimes(1);
  });

  it("cada corte deja papel nuevo: el ticket es otro elemento, y pasa la cuchilla", () => {
    const papel = () => boleto().querySelector("[data-tiron]");
    const cuchillas = () => boleto().querySelectorAll("[class*='cuchilla']");
    validar();
    const sellado = papel();
    expect(cuchillas()).toHaveLength(0);

    fireEvent.click(
      screen.getByRole("button", { name: "Cortar y pedir otro" }),
    );

    expect(papel()).not.toBe(sellado);
    expect(cuchillas()).toHaveLength(1);
  });

  it("al cortar sin selecciones fuera, queda vacío", () => {
    const { rerender } = validar();
    rerender(<Boleto lineas={[]} />);

    fireEvent.click(
      screen.getByRole("button", { name: "Cortar y pedir otro" }),
    );

    expect(estado()).toBe("VACIO");
  });
});

describe("el ciclo de vida", () => {
  it("en StrictMode (montar, desmontar, montar) acaba vivo y funciona", () => {
    const onValidar = vi.fn();
    render(
      <StrictMode>
        <Boleto lineas={[LOCAL]} onValidar={onValidar} />
      </StrictMode>,
    );
    expect(estado()).toBe("ABIERTO");

    mantenerPulsado(MS_PARA_VALIDAR);

    expect(estado()).toBe("VALIDADO");
    expect(onValidar).toHaveBeenCalledTimes(1);
  });

  it("al desmontarse con el botón pulsado, no queda ningún temporizador ni avisa", () => {
    const onValidar = vi.fn();
    const { unmount } = render(
      <Boleto lineas={[LOCAL]} onValidar={onValidar} />,
    );
    mantenerPulsado(1);

    unmount();
    vi.advanceTimersByTime(MS_PARA_VALIDAR * 2);

    expect(vi.getTimerCount()).toBe(0);
    expect(onValidar).not.toHaveBeenCalled();
  });
});
