// La bandeja en React: los resguardos que asoman, y volver a ver un boleto guardado.
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BandejaBoletos } from "../../../src/BandejaBoletos/BandejaBoletos";
import { EMPATE, guardada, LOCAL } from "../datos";

const bandeja = () => screen.getByRole("region", { name: "Boletos guardados" });
const resguardos = () =>
  within(bandeja()).getAllByRole("button", { name: /^Ver el boleto/ });

describe("BandejaBoletos", () => {
  it("sin boletos guardados no pinta nada", () => {
    const { container } = render(<BandejaBoletos apuestas={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("un resguardo por boleto, diciendo qué apuesta era y cuánto se puede ganar", () => {
    render(
      <BandejaBoletos
        apuestas={[guardada("2", [LOCAL, EMPATE]), guardada("1")]}
      />,
    );

    expect(bandeja().dataset.estado).toBe("CERRADA");
    expect(screen.getByRole("heading")).toHaveTextContent("Mis boletos · 2");
    expect(resguardos()).toHaveLength(2);
    expect(resguardos()[0]?.getAttribute("aria-label")).toMatch(
      /^Ver el boleto: 2 simples, ganas hasta 36,00\s€$/,
    );
    expect(resguardos()[1]).toHaveTextContent("Doble");
  });

  it("asoman tres como mucho, y dice cuántos hay debajo", () => {
    render(
      <BandejaBoletos
        apuestas={["5", "4", "3", "2", "1"].map((id) => guardada(id))}
      />,
    );

    expect(resguardos()).toHaveLength(3);
    expect(bandeja()).toHaveTextContent("y 2 más debajo");
  });

  it("al pulsar un resguardo se enseña el boleto entero, sellado; y se vuelve a guardar", () => {
    render(
      <BandejaBoletos
        apuestas={[guardada("2", [LOCAL, EMPATE]), guardada("1")]}
      />,
    );

    fireEvent.click(resguardos()[1] as HTMLElement);

    const visor = screen.getByRole("dialog", { name: "Boleto guardado" });
    expect(bandeja().dataset.estado).toBe("ABIERTA");
    expect(
      within(visor).getByRole("article", { name: "Boleto validado" }),
    ).toHaveTextContent("Doble");
    expect(within(visor).getAllByRole("listitem")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: "Volver a guardarlo" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(bandeja().dataset.estado).toBe("CERRADA");
  });

  it("cuando cae otro boleto, aparece su resguardo el primero", () => {
    const { rerender } = render(<BandejaBoletos apuestas={[guardada("1")]} />);

    rerender(
      <BandejaBoletos
        apuestas={[guardada("2", [LOCAL, EMPATE]), guardada("1")]}
      />,
    );

    expect(resguardos()).toHaveLength(2);
    expect(resguardos()[0]).toHaveTextContent("2 simples");
    expect(screen.getByRole("heading")).toHaveTextContent("Mis boletos · 2");
  });

  it("con la misma lista en otro objeto, el que se enseñaba sigue abierto", () => {
    const { rerender } = render(<BandejaBoletos apuestas={[guardada("1")]} />);
    fireEvent.click(resguardos()[0] as HTMLElement);

    rerender(<BandejaBoletos apuestas={[guardada("1")]} />);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
