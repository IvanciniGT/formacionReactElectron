// El boleto guardado, vuelto a enseñar: lo que se apostó, sellado, y sin nada que tocar.
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BoletoSellado } from "../../../src/BoletoSellado/BoletoSellado";
import { EMPATE, guardada, LOCAL } from "../datos";

describe("BoletoSellado", () => {
  it("enseña las líneas y la cuenta como estaban al validar, con el sello", () => {
    render(<BoletoSellado apuesta={guardada("1")} />);

    const boleto = screen.getByRole("article", { name: "Boleto validado" });
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(boleto).toHaveTextContent("Real Madrid");
    expect(boleto).toHaveTextContent("Doble");
    expect(boleto.textContent).toMatch(/x\s3,89/);
    expect(boleto.textContent).toMatch(/Importe10\s€/);
    expect(boleto.textContent).toMatch(/Total apostado10,00\s€/);
    expect(boleto.textContent).toMatch(/Puedes ganar38,85\s€/);
    expect(boleto).toHaveTextContent("Validado");
  });

  it("uno de apuestas sueltas dice lo suyo", () => {
    render(<BoletoSellado apuesta={guardada("1", [LOCAL, EMPATE])} />);

    const boleto = screen.getByRole("article", { name: "Boleto validado" });
    expect(boleto.dataset.tipo).toBe("simples");
    expect(boleto.textContent).toMatch(/Ganas hasta36,00\s€/);
  });

  it("no tiene nada que pulsar: ni ×, ni importe, ni validar", () => {
    render(<BoletoSellado apuesta={guardada("1")} />);

    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
