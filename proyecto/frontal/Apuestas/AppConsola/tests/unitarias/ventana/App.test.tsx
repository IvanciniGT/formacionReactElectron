// La ventana entera, montada como la monta la consola, con los tres servicios de dobles.
// Aquí no se prueban los componentes del catálogo ni del boleto (tienen sus pruebas en sus
// paquetes) sino lo que es de esta aplicación: que los junta bien, sus páginas y lo que
// añade, los resguardos.
import {
  BoletoRechazadoError,
  ServicioBoletosNoDisponibleError,
} from "@apuestas-deportivas/boleto-servicios-api";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { App } from "../../../src/ventana/App/App";
import { boleto, crearServicios } from "./dobles";

beforeEach(() => {
  // El enrutador guarda dónde está en la dirección: cada prueba empieza en los eventos.
  window.location.hash = "";
});

function montar(
  preparar: (servicios: ReturnType<typeof crearServicios>) => void = () =>
    undefined,
) {
  const servicios = crearServicios();
  preparar(servicios);
  render(<App servicios={servicios} />);
  return servicios;
}

// El evento del listado, por su nombre.
const eventoMadrid = () =>
  screen.findByRole("article", { name: "Real Madrid – Betis" });

async function elegirMadrid() {
  const evento = await eventoMadrid();
  fireEvent.click(within(evento).getByRole("button", { name: /^Real Madrid/ }));
}

function validar() {
  fireEvent.keyDown(screen.getByRole("button", { name: /^¡Mantén pulsado/ }), {
    key: "Enter",
  });
}

const irAResguardos = () => {
  fireEvent.click(screen.getByRole("link", { name: /^Resguardos/ }));
};

describe("la ventana de la consola", () => {
  describe("al abrir", () => {
    it("dice a quién se atiende y cuánto tiene", async () => {
      montar();

      expect(await screen.findByText("Ana")).toBeInTheDocument();
      expect(screen.getByLabelText("Saldo")).toHaveTextContent(/^500,00\s€$/);
    });

    it("enseña los eventos del catálogo, cada uno con su mercado principal", async () => {
      montar();

      const evento = await eventoMadrid();
      expect(
        within(evento).getByRole("button", { name: /^Betis/ }),
      ).toBeEnabled();
      expect(
        within(
          screen.getByRole("article", { name: "Athletic – Valencia" }),
        ).getByText("Sin cuotas todavía."),
      ).toBeInTheDocument();
    });

    it("dice con qué impresora cuenta el puesto, que se lo ha dicho el servicio de resguardos", async () => {
      montar();

      expect(
        await screen.findByText(
          "Impresora: Impresora de mentira · Copias en /copias-de-mentira",
        ),
      ).toBeInTheDocument();
    });

    it("si el puesto no responde, lo dice en vez de la impresora", async () => {
      montar(({ resguardos }) => {
        resguardos.averiar("servicio");
      });

      expect(
        await screen.findByText(
          "No se sabe qué impresora hay: el puesto no responde.",
        ),
      ).toBeInTheDocument();
    });

    it("mientras llegan los eventos, lo dice; si no hay ninguno, también", async () => {
      montar(({ eventos }) => {
        eventos.listarEventos.mockResolvedValue({
          eventos: [],
          pagina: 1,
          tamano: 20,
          total: 0,
          hayMas: false,
          marca: "1",
          instante: new Date(),
        });
      });

      expect(screen.getByText("Cargando eventos…")).toBeInTheDocument();
      expect(
        await screen.findByText("No hay eventos ahora."),
      ).toBeInTheDocument();
    });

    it("si el catálogo no responde, se avisa en la página", async () => {
      montar(({ eventos }) => {
        eventos.listarEventos.mockRejectedValue(new Error("sin red"));
      });

      expect(await screen.findByRole("alert")).toBeInTheDocument();
      expect(screen.queryByRole("article", { name: /Madrid/ })).toBeNull();
    });

    it("si no se puede saber el saldo, se avisa, y el aviso se quita al darse por enterado", async () => {
      montar(({ boletos }) => {
        boletos.obtenerJugador.mockRejectedValue(
          new ServicioBoletosNoDisponibleError("caído"),
        );
      });

      const aviso = await screen.findByText(
        "No hemos podido consultar tu saldo.",
      );
      expect(screen.getByLabelText("Saldo")).toHaveTextContent("—");

      fireEvent.click(screen.getByRole("button", { name: "Entendido" }));

      expect(aviso).not.toBeInTheDocument();
    });
  });

  describe("apostar", () => {
    it("al validar, el boleto se formaliza en el servidor y su resguardo sale solo", async () => {
      const { boletos, resguardos } = montar();
      await elegirMadrid();

      validar();

      await screen.findByRole("link", { name: "Resguardos (1)" });
      expect(boletos.formalizarBoleto).toHaveBeenCalledExactlyOnceWith({
        importe: 10,
        lineas: [{ seleccionId: "s-local", cuota: 1.85 }],
      });
      await expect
        .poll(() => resguardos.impresos.map((r) => r.localizador))
        .toEqual(["loc-nuevo"]);
      expect(resguardos.impresos[0]?.lineas).toContain("loc-nuevo");
      expect(resguardos.copias.has("loc-nuevo")).toBe(true);
    });

    it("si el servidor rechaza el boleto, no sale ningún papel y se dice por qué", async () => {
      const { resguardos } = montar(({ boletos }) => {
        boletos.formalizarBoleto.mockRejectedValue(
          new BoletoRechazadoError("SaldoInsuficiente", "sin saldo"),
        );
      });
      await elegirMadrid();

      validar();

      expect(
        await screen.findByText(/^No tienes saldo suficiente/),
      ).toBeInTheDocument();
      expect(resguardos.impresos).toEqual([]);
      expect(
        screen.getByRole("link", { name: "Resguardos" }),
      ).toBeInTheDocument();
    });
  });

  describe("la página de resguardos", () => {
    it("sin apuestas, lo dice", async () => {
      montar();
      await eventoMadrid();

      irAResguardos();

      expect(
        await screen.findByText("Todavía no se ha hecho ninguna apuesta."),
      ).toBeInTheDocument();
    });

    it("una apuesta de otro día está sin imprimir aquí, y se puede imprimir", async () => {
      const { resguardos } = montar(({ boletos }) => {
        boletos.listarBoletos.mockResolvedValue([boleto("loc-ayer")]);
      });
      await screen.findByRole("link", { name: "Resguardos (1)" });

      irAResguardos();

      expect(
        await screen.findByRole("article", { name: "Boleto validado" }),
      ).toHaveTextContent("Resultado final · Real Madrid");
      expect(screen.getByRole("status")).toHaveTextContent(
        "Sin imprimir en este puesto",
      );

      fireEvent.click(
        screen.getByRole("button", { name: "Imprimir resguardo" }),
      );

      expect(
        await screen.findByText("Resguardo impreso en «Impresora de mentira»"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("/copias-de-mentira/loc-ayer.txt"),
      ).toBeInTheDocument();
      expect(resguardos.impresos).toHaveLength(1);
    });

    it("ya impreso, se puede reimprimir: sale otro papel", async () => {
      const { resguardos } = montar(({ boletos }) => {
        boletos.listarBoletos.mockResolvedValue([boleto("loc-ayer")]);
      });
      await screen.findByRole("link", { name: "Resguardos (1)" });
      irAResguardos();
      fireEvent.click(
        await screen.findByRole("button", { name: "Imprimir resguardo" }),
      );

      fireEvent.click(
        await screen.findByRole("button", { name: "Reimprimir" }),
      );

      await expect.poll(() => resguardos.impresos).toHaveLength(2);
    });

    it("si la impresora falla, lo dice y deja reintentar; arreglada, sale", async () => {
      const { resguardos } = montar(({ boletos, resguardos: servicio }) => {
        boletos.listarBoletos.mockResolvedValue([boleto("loc-ayer")]);
        servicio.averiar("impresora");
      });
      await screen.findByRole("link", { name: "Resguardos (1)" });
      irAResguardos();
      fireEvent.click(
        await screen.findByRole("button", { name: "Imprimir resguardo" }),
      );

      const reintentar = await screen.findByRole("button", {
        name: "Reintentar",
      });
      expect(screen.getByRole("status")).toHaveTextContent(
        /^No ha salido el resguardo/,
      );
      expect(screen.queryByText(/^Copia:/)).toBeNull();

      resguardos.reparar();
      fireEvent.click(reintentar);

      expect(
        await screen.findByText("Resguardo impreso en «Impresora de mentira»"),
      ).toBeInTheDocument();
    });

    it("mientras la impresora no contesta, el botón no se puede volver a pulsar", async () => {
      montar(({ boletos, resguardos }) => {
        boletos.listarBoletos.mockResolvedValue([boleto("loc-ayer")]);
        // Un stub encima del fake: esta vez no contesta nunca.
        resguardos.emitir = () => new Promise(() => undefined);
      });
      await screen.findByRole("link", { name: "Resguardos (1)" });
      irAResguardos();

      fireEvent.click(
        await screen.findByRole("button", { name: "Imprimir resguardo" }),
      );

      expect(
        await screen.findByRole("button", { name: "Imprimiendo…" }),
      ).toBeDisabled();
    });
  });

  describe("irse con un boleto a medias", () => {
    it("al ir a los resguardos, se pregunta; si se queda, sigue donde estaba y con su boleto", async () => {
      montar();
      await elegirMadrid();

      irAResguardos();
      fireEvent.click(await screen.findByRole("button", { name: "Me quedo" }));

      expect(await eventoMadrid()).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: /Quitar .* del boleto/ }),
      ).toBeInTheDocument();
    });

    it("si tira el boleto, se va a donde iba", async () => {
      montar();
      await elegirMadrid();

      irAResguardos();
      fireEvent.click(
        await screen.findByRole("button", { name: "Tirar el boleto" }),
      );

      expect(
        await screen.findByRole("heading", { name: "Resguardos" }),
      ).toBeInTheDocument();
    });
  });

  describe("la página de un evento", () => {
    const abrirMadrid = async () => {
      const evento = await eventoMadrid();
      fireEvent.click(
        within(evento).getByRole("link", { name: "Ver todos los mercados" }),
      );
    };

    it("enseña el evento con sus grupos, y abre el primero", async () => {
      const { eventos } = montar();

      await abrirMadrid();

      expect(
        await screen.findByRole("heading", {
          level: 1,
          name: "Real Madrid – Betis",
        }),
      ).toBeInTheDocument();
      expect(eventos.obtenerEvento).toHaveBeenCalledWith("e-madrid");
      const grupos = screen.getByRole("navigation", {
        name: "Grupos de mercados",
      });
      expect(
        await within(grupos).findByRole("button", {
          name: "Principales (1)",
          current: "page",
        }),
      ).toBeInTheDocument();
      expect(await screen.findByText("Resultado final")).toBeInTheDocument();
    });

    it("al abrir otro grupo, enseña sus mercados", async () => {
      montar();
      await abrirMadrid();

      fireEvent.click(await screen.findByRole("button", { name: "Goles (1)" }));

      expect(await screen.findByText("Total de goles")).toBeInTheDocument();
    });

    it("desde ella se vuelve al listado", async () => {
      montar();
      await abrirMadrid();

      fireEvent.click(
        await screen.findByRole("link", { name: "← Todos los eventos" }),
      );

      expect(
        await screen.findByRole("heading", { name: "Eventos" }),
      ).toBeInTheDocument();
    });

    it("si el evento no se puede traer, lo dice", async () => {
      montar(({ eventos }) => {
        eventos.obtenerEvento.mockRejectedValue(new Error("no está"));
      });

      await abrirMadrid();

      expect(
        await screen.findByText("No se ha podido traer este evento."),
      ).toBeInTheDocument();
    });
  });
});
