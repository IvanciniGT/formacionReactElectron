// El panel en React, con relojes falsos: que sale y se esconde cuando toca, que escondido
// no se llega a él, y el aviso al irse.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PanelBoleto } from "../../../src/PanelBoleto/PanelBoleto";
import { MS_PARA_OCULTARSE } from "../../../src/PanelBoleto/PanelBoleto.MaquinaEstados";
import { GOLES, guardada, LOCAL } from "../datos";

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

// Con hidden: escondido es inert, y Testing Library entonces no lo cuenta.
const panel = () =>
  screen.getByRole("complementary", { name: "Boleto", hidden: true });
const pestana = () =>
  screen.getByRole("button", { name: /^Boleto/, hidden: true });
const estado = () => panel().dataset.estado;
const esperar = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

describe("salir y esconderse", () => {
  it("sin selecciones, nace escondido: inert, y con la pestaña para sacarlo", () => {
    render(<PanelBoleto lineas={[]} />);

    expect(estado()).toBe("OCULTO");
    expect(panel()).toHaveAttribute("inert");
    expect(pestana()).not.toHaveAttribute("inert");
    expect(pestana()).toHaveAttribute("aria-expanded", "false");
    expect(pestana()).toHaveTextContent("Boleto0");
  });

  it("con selecciones, a la vista desde el primer render, y con el boleto dentro", () => {
    render(<PanelBoleto lineas={[LOCAL]} />);

    expect(estado()).toBe("VISIBLE");
    expect(panel()).not.toHaveAttribute("inert");
    expect(pestana()).toHaveAttribute("inert");
    expect(
      screen.getByRole("article", { name: "Boleto de apuesta" }),
    ).toHaveTextContent("Real Madrid");
  });

  it("al llegar una selección sale solo, y a los 5 segundos se esconde solo", () => {
    const { rerender } = render(<PanelBoleto lineas={[]} />);

    rerender(<PanelBoleto lineas={[LOCAL]} />);
    expect(estado()).toBe("VISIBLE");
    expect(pestana()).toHaveTextContent("Boleto1");

    esperar(MS_PARA_OCULTARSE - 1);
    expect(estado()).toBe("VISIBLE");
    esperar(1);
    expect(estado()).toBe("OCULTO");
  });

  it("también sale al quitar una, aunque sea la última", () => {
    const { rerender } = render(<PanelBoleto lineas={[LOCAL]} />);
    esperar(MS_PARA_OCULTARSE);
    expect(estado()).toBe("OCULTO");

    rerender(<PanelBoleto lineas={[]} />);

    expect(estado()).toBe("VISIBLE");
  });

  it("con las mismas selecciones en otra lista no sale: no ha cambiado nada", () => {
    const { rerender } = render(<PanelBoleto lineas={[LOCAL]} />);
    esperar(MS_PARA_OCULTARSE);

    rerender(<PanelBoleto lineas={[{ ...LOCAL }]} />);

    expect(estado()).toBe("OCULTO");
  });

  it("a mano: la pestaña lo saca y la flecha lo esconde", () => {
    render(<PanelBoleto lineas={[]} />);

    fireEvent.click(pestana());
    expect(estado()).toBe("VISIBLE");

    fireEvent.click(screen.getByRole("button", { name: "Ocultar el boleto" }));
    expect(estado()).toBe("OCULTO");
  });
});

describe("mientras el jugador está con él", () => {
  it.each([
    ["el puntero encima", "pointerEnter", "pointerLeave"],
    ["el foco dentro", "focus", "blur"],
  ] as const)("con %s no se esconde; al dejarlo, sí", (_, entrar, salir) => {
    render(<PanelBoleto lineas={[LOCAL]} />);

    fireEvent[entrar](panel());
    esperar(MS_PARA_OCULTARSE * 3);
    expect(estado()).toBe("VISIBLE");

    fireEvent[salir](panel());
    esperar(MS_PARA_OCULTARSE);
    expect(estado()).toBe("OCULTO");
  });
});

describe("el boleto de dentro", () => {
  it("le pasa las líneas y sus avisos", () => {
    const onQuitar = vi.fn();
    const onValidar = vi.fn();
    render(
      <PanelBoleto
        lineas={[LOCAL, GOLES]}
        onQuitar={onQuitar}
        onValidar={onValidar}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Quitar Real Madrid del boleto" }),
    );
    fireEvent.keyDown(
      screen.getByRole("button", {
        name: /^(¡Mantén pulsado|¡Aguanta|Elige una cuota)/,
      }),
      { key: "Enter" },
    );

    expect(onQuitar).toHaveBeenCalledWith("local");
    expect(onValidar).toHaveBeenCalledTimes(1);
  });
});

describe("la bandeja", () => {
  it("sin boletos guardados no hay bandeja; con ellos, al pie del panel", () => {
    const { rerender } = render(<PanelBoleto lineas={[LOCAL]} />);
    expect(screen.queryByRole("region")).not.toBeInTheDocument();

    rerender(<PanelBoleto lineas={[LOCAL]} guardados={[guardada("1")]} />);

    expect(
      screen.getByRole("region", { name: "Boletos guardados" }),
    ).toHaveTextContent("Mis boletos · 1");
  });

  it("la apuesta recién validada no cae a la bandeja hasta que se corta el boleto", () => {
    const anterior = guardada("1");
    const nueva = guardada("2", [LOCAL]);
    const { rerender } = render(
      <PanelBoleto lineas={[LOCAL]} guardados={[anterior]} />,
    );
    fireEvent.keyDown(
      screen.getByRole("button", { name: /^¡Mantén pulsado/ }),
      { key: "Enter" },
    );
    // Quien lo usa la apunta entre las hechas, la primera.
    rerender(<PanelBoleto lineas={[]} guardados={[nueva, anterior]} />);

    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(
      "Mis boletos · 1",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Cortar y pedir otro" }),
    );

    expect(screen.getByRole("heading", { level: 3 })).toHaveTextContent(
      "Mis boletos · 2",
    );
  });

  it("le pasa al boleto el importe y sus avisos", () => {
    const onSubirImporte = vi.fn();
    render(
      <PanelBoleto
        lineas={[LOCAL]}
        importe={20}
        onSubirImporte={onSubirImporte}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Más importe" }));

    expect(panel().textContent).toMatch(/Importe.*20\s€/);
    expect(onSubirImporte).toHaveBeenCalledTimes(1);
  });

  it("al cortar el boleto validado, avisa", () => {
    const onCortar = vi.fn();
    render(<PanelBoleto lineas={[LOCAL]} onCortar={onCortar} />);
    fireEvent.keyDown(
      screen.getByRole("button", { name: /^¡Mantén pulsado/ }),
      { key: "Enter" },
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Cortar y pedir otro" }),
    );

    expect(onCortar).toHaveBeenCalledTimes(1);
  });
});

describe("el aviso al irse", () => {
  it("si el jugador se va con selecciones, sale a avisar aunque estuviera escondido", () => {
    const { rerender } = render(<PanelBoleto lineas={[LOCAL, GOLES]} />);
    esperar(MS_PARA_OCULTARSE);

    rerender(<PanelBoleto lineas={[LOCAL, GOLES]} saliendo />);

    expect(estado()).toBe("AVISANDO");
    expect(screen.getByRole("alert")).toHaveTextContent("¿Te vas sin validar?");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Tienes 2 selecciones en el boleto y aún no has apostado.",
    );
    esperar(MS_PARA_OCULTARSE * 3);
    expect(estado()).toBe("AVISANDO");
  });

  it("con una sola, lo dice en singular", () => {
    render(<PanelBoleto lineas={[LOCAL]} saliendo />);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Tienes 1 selección en el boleto",
    );
  });

  it("con el boleto vacío no avisa", () => {
    render(<PanelBoleto lineas={[]} saliendo />);

    expect(estado()).toBe("OCULTO");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("«Me quedo»: quita el aviso, avisa a quien lo usa y el panel sigue a la vista", () => {
    const onQuedarse = vi.fn();
    render(<PanelBoleto lineas={[LOCAL]} saliendo onQuedarse={onQuedarse} />);

    fireEvent.click(screen.getByRole("button", { name: "Me quedo" }));

    expect(onQuedarse).toHaveBeenCalledTimes(1);
    expect(estado()).toBe("VISIBLE");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("«Tirar el boleto»: avisa a quien lo usa y se esconde", () => {
    const onDescartar = vi.fn();
    render(<PanelBoleto lineas={[LOCAL]} saliendo onDescartar={onDescartar} />);

    fireEvent.click(screen.getByRole("button", { name: "Tirar el boleto" }));

    expect(onDescartar).toHaveBeenCalledTimes(1);
    expect(estado()).toBe("OCULTO");
  });

  it("si quien lo usa dice que ya no se va, el aviso se quita solo", () => {
    const { rerender } = render(<PanelBoleto lineas={[LOCAL]} saliendo />);

    rerender(<PanelBoleto lineas={[LOCAL]} saliendo={false} />);

    expect(estado()).toBe("VISIBLE");
  });
});

describe("el ciclo de vida", () => {
  it("en StrictMode acaba vivo: sale, se esconde solo y vuelve con la pestaña", () => {
    render(
      <StrictMode>
        <PanelBoleto lineas={[LOCAL]} />
      </StrictMode>,
    );
    expect(estado()).toBe("VISIBLE");

    esperar(MS_PARA_OCULTARSE);
    expect(estado()).toBe("OCULTO");

    fireEvent.click(pestana());
    expect(estado()).toBe("VISIBLE");
  });

  it("en StrictMode, sin selecciones, sigue escondido", () => {
    render(
      <StrictMode>
        <PanelBoleto lineas={[]} />
      </StrictMode>,
    );

    expect(estado()).toBe("OCULTO");
  });

  it("al desmontarse no queda ningún temporizador", () => {
    const { unmount } = render(<PanelBoleto lineas={[LOCAL]} />);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
