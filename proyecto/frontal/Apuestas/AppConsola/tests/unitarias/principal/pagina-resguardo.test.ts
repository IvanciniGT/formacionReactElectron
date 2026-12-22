// El resguardo hecho página para que Chromium lo imprima.
import { describe, expect, it } from "vitest";
import {
  direccionDePagina,
  paginaDeResguardo,
} from "../../../src/principal/resguardos/pagina-resguardo";

describe("paginaDeResguardo", () => {
  it("las líneas van tal cual, una debajo de otra y con letra de ancho fijo", () => {
    const pagina = paginaDeResguardo({
      localizador: "b-1",
      lineas: ["   APUESTAS", "Importe   10 €"],
    });

    expect(pagina).toContain("<pre>   APUESTAS\nImporte   10 €</pre>");
    expect(pagina).toContain("monospace");
    expect(pagina).toContain("<title>Resguardo b-1</title>");
  });

  it("el papel es un rollo de 80 mm", () => {
    expect(paginaDeResguardo({ localizador: "b-1", lineas: [] })).toContain(
      "@page { size: 80mm auto;",
    );
  });

  it("lo que venga con forma de etiqueta se imprime como texto: no se ejecuta ni se interpreta", () => {
    const pagina = paginaDeResguardo({
      localizador: "<b>",
      lineas: [`<script>alert("x")</script> & 'más'`],
    });

    expect(pagina).not.toContain("<script>");
    expect(pagina).toContain(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;más&#39;",
    );
    expect(pagina).toContain("<title>Resguardo &lt;b&gt;</title>");
  });
});

describe("direccionDePagina", () => {
  it("la página entera cabe en una dirección, con sus acentos y su símbolo del euro", () => {
    const direccion = direccionDePagina("<pre>10 € · Más</pre>");

    expect(direccion.startsWith("data:text/html;charset=utf-8,")).toBe(true);
    expect(decodeURIComponent(direccion.split(",")[1] ?? "")).toBe(
      "<pre>10 € · Más</pre>",
    );
  });
});
