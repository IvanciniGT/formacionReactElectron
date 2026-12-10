// La tarjeta en React: lo que dice en cada estado, lo que le da a cada botón (elegida,
// apostable, apostada) y a quién avisa.
import type {
  Mercado,
  Seleccion,
} from "@apuestas-deportivas/catalogo-servicios-api";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TarjetaMercado } from "../../../src/TarjetaMercado/TarjetaMercado";

const sel = (
  id: string,
  descripcion: string,
  resultado: Seleccion["resultado"] = null,
): Seleccion => ({
  id,
  descripcion,
  cuota: 2,
  cuotaInicial: 2,
  tendencia: "igual",
  resultado,
});

const QUIEN_GANA: Mercado = {
  id: "m",
  tipo: "1x2",
  grupo: "principales",
  descripcion: "Quién gana",
  estado: "abierto",
  seAdmitenApuestas: true,
  selecciones: [sel("1", "Local"), sel("x", "Empate"), sel("2", "Visitante")],
};

const tarjeta = () => document.querySelector<HTMLElement>("section");
const estadoDe = (descripcion: string) =>
  screen.getByRole("button", { name: new RegExp(descripcion) }).dataset.estado;

describe("lo que dice", () => {
  it("abierto: el nombre y las selecciones, sin aviso", () => {
    render(<TarjetaMercado {...QUIEN_GANA} />);

    expect(tarjeta()?.dataset.estado).toBe("ABIERTO");
    expect(screen.getByRole("heading")).toHaveTextContent("Quién gana");
    expect(
      within(screen.getByRole("group", { name: "Quién gana" })).getAllByRole(
        "button",
      ),
    ).toHaveLength(3);
  });

  it.each<[Partial<Mercado>, string, string]>([
    [{ estado: "suspendido" }, "SUSPENDIDO", "Suspendido"],
    [{ estado: "cerrado" }, "CERRADO", "Cerrado · pendiente de resultado"],
    [
      {
        estado: "cerrado",
        selecciones: [
          sel("1", "Local", "ganadora"),
          sel("x", "Empate", "perdedora"),
        ],
      },
      "RESUELTO",
      "Ganó: Local",
    ],
    [
      {
        estado: "cerrado",
        selecciones: [
          sel("1", "Local", "ganadora"),
          sel("x", "Empate", "ganadora"),
        ],
      },
      "RESUELTO",
      "Ganó: Local y Empate",
    ],
    [
      {
        estado: "cerrado",
        selecciones: [sel("1", "Local", "perdedora")],
      },
      "RESUELTO",
      "Resuelto · sin ganadora",
    ],
    [{ estado: "anulado" }, "ANULADO", "Anulado · se devuelve lo apostado"],
  ])("%o: %s", (cambios, estado, texto) => {
    render(<TarjetaMercado {...QUIEN_GANA} {...cambios} />);

    expect(tarjeta()?.dataset.estado).toBe(estado);
    expect(tarjeta()).toHaveTextContent(texto);
  });

  it("no encontrado: solo lo dice", () => {
    render(<TarjetaMercado estado="noEncontrado" />);

    expect(tarjeta()?.dataset.estado).toBe("NO_ENCONTRADO");
    expect(tarjeta()).toHaveTextContent("Mercado no disponible");
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});

describe("lo que le da a cada botón", () => {
  it("elegida, apostada, y bloqueada la última que falta", () => {
    render(
      <TarjetaMercado
        {...QUIEN_GANA}
        elegidas={["1", "x", "de-otro-mercado"]}
        apostadas={["1"]}
      />,
    );

    expect(estadoDe("Local")).toBe("ELEGIDA");
    expect(estadoDe("Empate")).toBe("ELEGIDA");
    expect(estadoDe("Visitante")).toBe("BLOQUEADA");
    expect(screen.getByRole("button", { name: /Local/ }).dataset.apostada).toBe(
      "true",
    );
  });

  it("lo ya apostado cuenta como elegido: tampoco se puede cubrir todo en varias veces", () => {
    render(
      <TarjetaMercado {...QUIEN_GANA} elegidas={["x"]} apostadas={["1"]} />,
    );

    expect(estadoDe("Local")).toBe("LIBRE");
    expect(estadoDe("Empate")).toBe("ELEGIDA");
    expect(estadoDe("Visitante")).toBe("BLOQUEADA");
  });

  it("los botones ven el estado del mercado y sus resultados", () => {
    render(
      <TarjetaMercado
        {...QUIEN_GANA}
        estado="cerrado"
        selecciones={[
          sel("1", "Local", "ganadora"),
          sel("x", "Empate", "perdedora"),
          sel("2", "Visitante", "perdedora"),
        ]}
      />,
    );

    expect(estadoDe("Local")).toBe("GANADORA");
    expect(estadoDe("Empate")).toBe("PERDEDORA");
  });

  it("si la tarjeta ignora un dato viejo, sus botones también", () => {
    const resuelto = {
      ...QUIEN_GANA,
      estado: "cerrado" as const,
      selecciones: [sel("1", "Local", "ganadora"), sel("x", "Empate")],
    };
    const { rerender } = render(<TarjetaMercado {...resuelto} />);

    rerender(
      <TarjetaMercado
        {...QUIEN_GANA}
        selecciones={[sel("1", "Local"), sel("x", "Empate")]}
      />,
    );

    expect(tarjeta()?.dataset.estado).toBe("RESUELTO");
    expect(estadoDe("Local")).toBe("GANADORA");
    // Empate llega sin resultado, pero el mercado, para sus botones, sigue cerrado.
    expect(estadoDe("Empate")).toBe("PENDIENTE");
  });
});

describe("un botón que nace con un dato viejo", () => {
  it("ve el mercado como lo ve la tarjeta, no como dice el dato", () => {
    const { rerender } = render(
      <TarjetaMercado
        {...QUIEN_GANA}
        estado="cerrado"
        selecciones={[sel("1", "Local", "ganadora"), sel("x", "Empate")]}
      />,
    );

    // Una respuesta vieja: el mercado abierto, y con una selección que no se veía.
    rerender(<TarjetaMercado {...QUIEN_GANA} />);

    expect(tarjeta()?.dataset.estado).toBe("RESUELTO");
    expect(estadoDe("Visitante")).toBe("PENDIENTE");
  });
});

describe("al pulsar", () => {
  it("avisa con el id de la selección, para elegir o para quitar", () => {
    const onElegir = vi.fn();
    const onQuitar = vi.fn();
    render(
      <TarjetaMercado
        {...QUIEN_GANA}
        elegidas={["x"]}
        onElegir={onElegir}
        onQuitar={onQuitar}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Local/ }));
    fireEvent.click(screen.getByRole("button", { name: /Empate/ }));

    expect(onElegir).toHaveBeenCalledWith("1");
    expect(onQuitar).toHaveBeenCalledWith("x");
  });

  it("sin nadie que lleve el boleto, la tarjeta se basta: marca y desmarca ella", () => {
    render(<TarjetaMercado {...QUIEN_GANA} />);

    fireEvent.click(screen.getByRole("button", { name: /Local/ }));
    expect(estadoDe("Local")).toBe("ELEGIDA");

    fireEvent.click(screen.getByRole("button", { name: /Local/ }));
    expect(estadoDe("Local")).toBe("LIBRE");
  });

  it("nunca todas: al elegir la penúltima, la última se bloquea sola y ya no avisa", () => {
    const onElegir = vi.fn();
    render(<TarjetaMercado {...QUIEN_GANA} onElegir={onElegir} />);

    fireEvent.click(screen.getByRole("button", { name: /Local/ }));
    fireEvent.click(screen.getByRole("button", { name: /Empate/ }));
    expect(estadoDe("Visitante")).toBe("BLOQUEADA");

    fireEvent.click(screen.getByRole("button", { name: /Visitante/ }));

    expect(estadoDe("Visitante")).toBe("BLOQUEADA");
    expect(onElegir.mock.calls).toEqual([["1"], ["x"]]);
  });

  it("al quitar una, la bloqueada se libera y se puede elegir", () => {
    const onQuitar = vi.fn();
    render(<TarjetaMercado {...QUIEN_GANA} onQuitar={onQuitar} />);
    fireEvent.click(screen.getByRole("button", { name: /Local/ }));
    fireEvent.click(screen.getByRole("button", { name: /Empate/ }));

    fireEvent.click(screen.getByRole("button", { name: /Local/ }));

    expect(onQuitar).toHaveBeenCalledWith("1");
    expect(estadoDe("Local")).toBe("LIBRE");
    expect(estadoDe("Visitante")).toBe("LIBRE");
  });

  it("las apostadas que llegan después cuentan: bloquean la que completaría todas", () => {
    const { rerender } = render(<TarjetaMercado {...QUIEN_GANA} />);
    fireEvent.click(screen.getByRole("button", { name: /Local/ }));
    expect(estadoDe("Visitante")).toBe("LIBRE");

    rerender(<TarjetaMercado {...QUIEN_GANA} apostadas={["x"]} />);

    expect(estadoDe("Local")).toBe("ELEGIDA");
    expect(estadoDe("Visitante")).toBe("BLOQUEADA");
  });

  it("quien lleva el boleto puede vaciarlo desde fuera", () => {
    const { rerender } = render(
      <TarjetaMercado {...QUIEN_GANA} elegidas={[]} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Local/ }));
    rerender(<TarjetaMercado {...QUIEN_GANA} elegidas={["1"]} />);
    expect(estadoDe("Local")).toBe("ELEGIDA");

    rerender(<TarjetaMercado {...QUIEN_GANA} elegidas={[]} />);

    expect(estadoDe("Local")).toBe("LIBRE");
  });

  it("si el mercado cambia (otra cuota), lo elegido en la tarjeta se conserva", () => {
    const { rerender } = render(<TarjetaMercado {...QUIEN_GANA} />);
    fireEvent.click(screen.getByRole("button", { name: /Local/ }));

    rerender(
      <TarjetaMercado
        {...QUIEN_GANA}
        selecciones={QUIEN_GANA.selecciones.map((s) => ({ ...s, cuota: 3 }))}
      />,
    );

    expect(estadoDe("Local")).toBe("ELEGIDA");
  });

  it("al quitar una elegida, la bloqueada se libera", () => {
    const { rerender } = render(
      <TarjetaMercado {...QUIEN_GANA} elegidas={["1", "x"]} />,
    );
    expect(estadoDe("Visitante")).toBe("BLOQUEADA");

    rerender(<TarjetaMercado {...QUIEN_GANA} elegidas={["1"]} />);

    expect(estadoDe("Visitante")).toBe("LIBRE");
  });
});
