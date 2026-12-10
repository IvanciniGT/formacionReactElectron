// La línea en React: lo que pinta y a quién avisa.
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LineaBoleto } from "../../../src/LineaBoleto/LineaBoleto";

describe("LineaBoleto", () => {
  it("pinta la selección, su partido y la cuota con dos decimales", () => {
    render(
      <LineaBoleto
        descripcion="Más de 2,5 goles"
        evento="Barcelona – Sevilla"
        cuota={2.1}
      />,
    );

    expect(screen.getByText("Más de 2,5 goles")).toBeInTheDocument();
    expect(screen.getByText("Barcelona – Sevilla")).toBeInTheDocument();
    expect(screen.getByText("2,10")).toBeInTheDocument();
  });

  it("al pulsar la ×, avisa; el botón dice qué quita", () => {
    const onQuitar = vi.fn();
    render(
      <LineaBoleto
        descripcion="Empate"
        evento="Real Madrid – Betis"
        cuota={3.6}
        onQuitar={onQuitar}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Quitar Empate del boleto" }),
    );

    expect(onQuitar).toHaveBeenCalledTimes(1);
  });

  it("si no es quitable, no lleva ×", () => {
    render(
      <LineaBoleto
        descripcion="Empate"
        evento="Real Madrid – Betis"
        cuota={3.6}
        quitable={false}
      />,
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
