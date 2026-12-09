// Relojes falsos: la píldora depende de la hora, y así cada prueba decide qué hora es y
// cuánto pasa. Las fechas se crean en hora local, como las ve el jugador. Las cuentas
// finas del reloj están en relojPildora.test.ts; aquí, que la píldora las sigue sola.
import { act, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PildoraEstadoEvento,
  type PropsPildoraEstadoEvento,
} from "../../../src/PildoraEstadoEvento/PildoraEstadoEvento";

const SEGUNDO = 1000;
const MINUTO = 60 * SEGUNDO;
const HORA = 60 * MINUTO;

// Como en dia9.md: estamos a 10 de diciembre (jueves), a las 20:00.
const AHORA = new Date(2026, 11, 10, 20, 0);
const en = (ms: number) => new Date(AHORA.getTime() + ms);

function pildora() {
  const elemento = document.querySelector<HTMLElement>("[data-estado]");
  if (elemento === null) throw new Error("No se ha pintado la píldora");
  return { estado: elemento.dataset.estado, texto: elemento.textContent };
}

function pasar(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

// Pasar hasta una hora concreta.
function hasta(fecha: Date) {
  pasar(fecha.getTime() - Date.now());
}

function pintar(props: PropsPildoraEstadoEvento) {
  return render(<PildoraEstadoEvento {...props} />);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(AHORA);
});

afterEach(() => {
  vi.useRealTimers();
});

describe("PildoraEstadoEvento: programado y lejos, un estado por forma de decir el día", () => {
  it.each([
    ["MANANA", new Date(2026, 11, 11, 18, 0), "Mañana a las 18:00"],
    ["MANANA", new Date(2026, 11, 11, 4, 0), "Mañana a las 04:00"],
    ["ESTA_SEMANA", new Date(2026, 11, 13, 20, 0), "El domingo a las 20:00"],
    ["ESTE_MES", new Date(2026, 11, 17, 22, 0), "El día 17 a las 22:00"],
    ["OTRO_MES", new Date(2027, 0, 5, 20, 0), "El 5 de enero a las 20:00"],
  ])("%s: «%s»", (estado, comienzo, texto) => {
    pintar({ estado: "programado", comienzo });

    expect(pildora()).toEqual({ estado, texto });
    expect(screen.getByText(texto).tagName).toBe("TIME");
    expect(screen.getByText(texto)).toHaveAttribute(
      "datetime",
      comienzo.toISOString(),
    );
  });

  it("HOY, si faltan más de 6 horas: «Hoy a las…»", () => {
    vi.setSystemTime(new Date(2026, 11, 10, 10, 0));

    pintar({ estado: "programado", comienzo: AHORA });

    expect(pildora()).toEqual({ estado: "HOY", texto: "Hoy a las 20:00" });
  });

  it("cambia de estado a medianoche, ni un milisegundo antes", () => {
    pintar({ estado: "programado", comienzo: new Date(2026, 11, 12, 20, 0) });
    expect(pildora().estado).toBe("ESTA_SEMANA");

    hasta(new Date(2026, 11, 11, 0, 0, 0, -1));
    expect(pildora().estado).toBe("ESTA_SEMANA");

    pasar(1);
    expect(pildora()).toEqual({
      estado: "MANANA",
      texto: "Mañana a las 20:00",
    });

    hasta(new Date(2026, 11, 12, 0, 0));
    expect(pildora()).toEqual({ estado: "HOY", texto: "Hoy a las 20:00" });
  });

  it("y a 6 horas de empezar, pasa a la cuenta atrás", () => {
    pintar({ estado: "programado", comienzo: en(6 * HORA + MINUTO) });
    expect(pildora().estado).toBe("MANANA");

    pasar(MINUTO - 1);
    expect(pildora().estado).toBe("MANANA");

    pasar(1);
    expect(pildora()).toEqual({
      estado: "CUENTA_ATRAS_HORAS",
      texto: "Empieza en 6 horas",
    });
  });

  it("de otro mes pasa a este mes al cambiar de mes", () => {
    pintar({ estado: "programado", comienzo: new Date(2027, 0, 20, 20, 0) });
    expect(pildora().estado).toBe("OTRO_MES");

    hasta(new Date(2027, 0, 1, 0, 0));

    expect(pildora()).toEqual({
      estado: "ESTE_MES",
      texto: "El día 20 a las 20:00",
    });
  });
});

describe("PildoraEstadoEvento: cuenta atrás", () => {
  it.each([
    ["CUENTA_ATRAS_HORAS", 2 * HORA + 15 * MINUTO, "Empieza en 2 h 15 min"],
    ["CUENTA_ATRAS_HORAS", 2 * HORA, "Empieza en 2 horas"],
    ["CUENTA_ATRAS_HORAS", HORA, "Empieza en 1 hora"],
    ["CUENTA_ATRAS_MINUTOS", 34 * MINUTO, "Empieza en 34 minutos"],
    [
      "CUENTA_ATRAS_MINUTOS",
      29 * MINUTO + 59 * SEGUNDO,
      "Empieza en 30 minutos",
    ],
    ["CUENTA_ATRAS_MINUTOS", MINUTO, "Empieza en 1 minuto"],
    ["ULTIMO_MINUTO", 20 * SEGUNDO, "Empieza en menos de un minuto"],
  ])("%s, faltando %i ms: «%s»", (estado, faltan, texto) => {
    pintar({ estado: "programado", comienzo: en(faltan) });

    expect(pildora()).toEqual({ estado, texto });
  });

  it("baja un minuto justo cuando toca: con 29 min 30 s todavía dice 30", () => {
    pintar({ estado: "programado", comienzo: en(30 * MINUTO) });

    pasar(30 * SEGUNDO);
    expect(pildora().texto).toBe("Empieza en 30 minutos");

    pasar(1);
    expect(pildora().texto).toBe("Empieza en 29 minutos");
  });

  it("de horas a minutos, al bajar de una hora", () => {
    pintar({ estado: "programado", comienzo: en(61 * MINUTO) });
    expect(pildora().texto).toBe("Empieza en 1 h 1 min");

    pasar(90 * SEGUNDO);
    expect(pildora()).toEqual({
      estado: "CUENTA_ATRAS_HORAS",
      texto: "Empieza en 1 hora",
    });

    pasar(1);
    expect(pildora()).toEqual({
      estado: "CUENTA_ATRAS_MINUTOS",
      texto: "Empieza en 59 minutos",
    });
  });

  it("y hasta el final: último minuto, debería estar empezando, con retraso", () => {
    pintar({ estado: "programado", comienzo: en(MINUTO) });

    pasar(30 * SEGUNDO + 1);
    expect(pildora()).toEqual({
      estado: "ULTIMO_MINUTO",
      texto: "Empieza en menos de un minuto",
    });

    hasta(en(MINUTO));
    expect(pildora()).toEqual({
      estado: "DEBERIA_EMPEZAR",
      texto: "Debería estar empezando",
    });

    pasar(MINUTO);
    expect(pildora()).toEqual({
      estado: "CON_RETRASO",
      texto: "Debía empezar hace 1 minuto",
    });

    pasar(2 * MINUTO);
    expect(pildora().texto).toBe("Debía empezar hace 3 minutos");
  });

  it("si un temporizador vence tarde (pestaña dormida), dice la hora de verdad", () => {
    pintar({ estado: "programado", comienzo: en(30 * MINUTO) });

    // El reloj avanza 10 minutos sin que venza nada, como en una pestaña en segundo plano.
    vi.setSystemTime(en(10 * MINUTO));
    pasar(30 * SEGUNDO + 1);

    expect(pildora().texto).toBe("Empieza en 19 minutos");
  });

  it("si llega programado pero ya debería haber empezado, entra directamente con retraso", () => {
    pintar({ estado: "programado", comienzo: en(-MINUTO) });

    expect(pildora()).toEqual({
      estado: "CON_RETRASO",
      texto: "Debía empezar hace 1 minuto",
    });
  });

  it("lleva un único temporizador, no uno por cada cosa que puede cambiar", () => {
    pintar({ estado: "programado", comienzo: en(30 * MINUTO) });
    expect(vi.getTimerCount()).toBe(1);

    pasar(10 * MINUTO);

    expect(vi.getTimerCount()).toBe(1);
  });
});

describe("PildoraEstadoEvento: el reloj del servidor", () => {
  it("cuenta con la hora del servidor, no con la del navegador", () => {
    // El servidor va 10 minutos por delante: para él son las 20:10.
    pintar({
      estado: "programado",
      comienzo: en(30 * MINUTO),
      desfaseMs: 10 * MINUTO,
    });

    expect(pildora().texto).toBe("Empieza en 20 minutos");
  });

  it("y sigue contando con ella después, hasta el retraso", () => {
    pintar({
      estado: "programado",
      comienzo: en(30 * MINUTO),
      desfaseMs: 10 * MINUTO,
    });

    pasar(5 * MINUTO);
    expect(pildora().texto).toBe("Empieza en 15 minutos");

    pasar(15 * MINUTO);
    expect(pildora().estado).toBe("DEBERIA_EMPEZAR");
  });

  it("sin desfase, se fía del navegador", () => {
    pintar({ estado: "programado", comienzo: en(30 * MINUTO) });

    expect(pildora().texto).toBe("Empieza en 30 minutos");
  });
});

describe("PildoraEstadoEvento: lo que manda el backend", () => {
  it("sigue el partido: empieza, se interrumpe, se reanuda y termina", () => {
    const comienzo = en(MINUTO);
    const { rerender } = pintar({ estado: "programado", comienzo });
    const pasarA = (estado: "enJuego" | "interrumpido" | "finalizado") => {
      rerender(<PildoraEstadoEvento estado={estado} comienzo={comienzo} />);
      return pildora();
    };

    expect(pasarA("enJuego")).toEqual({
      estado: "EN_JUEGO",
      texto: "En juego",
    });
    expect(pasarA("interrumpido")).toEqual({
      estado: "INTERRUMPIDO",
      texto: "Interrumpido",
    });
    expect(pasarA("enJuego").estado).toBe("EN_JUEGO");
    expect(pasarA("finalizado")).toEqual({
      estado: "FINALIZADO",
      texto: "Finalizado",
    });
  });

  it("al empezar deja de contar: no queda ningún temporizador", () => {
    const comienzo = en(2 * MINUTO);
    const { rerender } = pintar({ estado: "programado", comienzo });

    rerender(<PildoraEstadoEvento estado="enJuego" comienzo={comienzo} />);

    expect(vi.getTimerCount()).toBe(0);
    pasar(5 * MINUTO);
    expect(pildora().estado).toBe("EN_JUEGO");
  });

  it.each([
    ["en juego", "enJuego", "EN_JUEGO", "En juego"],
    ["interrumpido", "interrumpido", "INTERRUMPIDO", "Interrumpido"],
    ["finalizado", "finalizado", "FINALIZADO", "Finalizado"],
    ["cancelado", "cancelado", "CANCELADO", "Cancelado"],
    ["aplazado", "aplazado", "APLAZADO", "Aplazado"],
  ] as const)("llega ya %s", (_caso, estadoEvento, estadoPildora, texto) => {
    pintar({ estado: estadoEvento, comienzo: en(-HORA) });

    expect(pildora()).toEqual({ estado: estadoPildora, texto });
  });

  it("un aplazado con fecha nueva la dice, y a medianoche cambia de estado y de texto", () => {
    const nuevoComienzo = new Date(2026, 11, 11, 18, 0);
    pintar({ estado: "aplazado", comienzo: en(HORA), nuevoComienzo });

    expect(pildora()).toEqual({
      estado: "APLAZADO_HASTA_MANANA",
      texto: "Aplazado · mañana a las 18:00",
    });
    expect(screen.getByText(pildora().texto)).toHaveAttribute(
      "datetime",
      nuevoComienzo.toISOString(),
    );

    hasta(new Date(2026, 11, 11, 0, 0));

    expect(pildora()).toEqual({
      estado: "APLAZADO_HASTA_HOY",
      texto: "Aplazado · hoy a las 18:00",
    });
  });

  it("y lo sigue haciendo cada medianoche", () => {
    pintar({
      estado: "aplazado",
      comienzo: en(HORA),
      nuevoComienzo: new Date(2026, 11, 13, 18, 0),
    });
    expect(pildora()).toEqual({
      estado: "APLAZADO_HASTA_ESTA_SEMANA",
      texto: "Aplazado · el domingo a las 18:00",
    });

    hasta(new Date(2026, 11, 12, 0, 0));
    expect(pildora().estado).toBe("APLAZADO_HASTA_MANANA");

    hasta(new Date(2026, 11, 13, 0, 0));
    expect(pildora().estado).toBe("APLAZADO_HASTA_HOY");
  });

  it("si el aplazado pierde la fecha nueva, vuelve a decir solo «Aplazado»", () => {
    const comienzo = en(HORA);
    const { rerender } = pintar({
      estado: "aplazado",
      comienzo,
      nuevoComienzo: new Date(2026, 11, 11, 18, 0),
    });

    rerender(<PildoraEstadoEvento estado="aplazado" comienzo={comienzo} />);

    expect(pildora()).toEqual({ estado: "APLAZADO", texto: "Aplazado" });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("si el backend cambia la hora de comienzo, la píldora se recoloca", () => {
    const { rerender } = pintar({
      estado: "programado",
      comienzo: en(8 * HORA),
    });
    expect(pildora().estado).toBe("MANANA");

    rerender(
      <PildoraEstadoEvento estado="programado" comienzo={en(20 * MINUTO)} />,
    );

    expect(pildora()).toEqual({
      estado: "CUENTA_ATRAS_MINUTOS",
      texto: "Empieza en 20 minutos",
    });
    expect(vi.getTimerCount()).toBe(1);
  });

  it("un aplazado que vuelve con fecha vuelve a ser un evento por jugar", () => {
    const { rerender } = pintar({ estado: "aplazado", comienzo: en(-HORA) });

    rerender(
      <PildoraEstadoEvento estado="programado" comienzo={en(10 * MINUTO)} />,
    );

    expect(pildora().estado).toBe("CUENTA_ATRAS_MINUTOS");
  });

  it("ignora datos que llegan tarde: de finalizado no se vuelve a programado", () => {
    const comienzo = en(-2 * HORA);
    const { rerender } = pintar({ estado: "finalizado", comienzo });

    rerender(<PildoraEstadoEvento estado="programado" comienzo={comienzo} />);

    expect(pildora().estado).toBe("FINALIZADO");
  });

  it("recibir otra vez el mismo estado no es un error", () => {
    const comienzo = en(-HORA);
    const { rerender } = pintar({ estado: "enJuego", comienzo });

    rerender(
      <PildoraEstadoEvento
        estado="enJuego"
        comienzo={comienzo}
        desfaseMs={MINUTO}
      />,
    );

    expect(pildora().estado).toBe("EN_JUEGO");
  });
});

describe("PildoraEstadoEvento: no encontrado", () => {
  it("lo dice, sin fecha", () => {
    pintar({ estado: "noEncontrado" });

    expect(pildora()).toEqual({
      estado: "NO_ENCONTRADO",
      texto: "No disponible",
    });
    expect(document.querySelector("time")).toBeNull();
  });

  it("si deja de estar, para de contar; y si vuelve, entra como la primera vez", () => {
    const { rerender } = pintar({
      estado: "programado",
      comienzo: en(10 * MINUTO),
    });

    rerender(<PildoraEstadoEvento estado="noEncontrado" />);
    expect(pildora().estado).toBe("NO_ENCONTRADO");
    expect(vi.getTimerCount()).toBe(0);

    rerender(<PildoraEstadoEvento estado="enJuego" comienzo={AHORA} />);
    expect(pildora().estado).toBe("EN_JUEGO");
  });
});

describe("PildoraEstadoEvento: su vida en el DOM", () => {
  it("al salir del DOM no deja ningún temporizador vivo", () => {
    const { unmount } = pintar({
      estado: "programado",
      comienzo: en(10 * MINUTO),
    });
    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("un aplazado con fecha tampoco", () => {
    const { unmount } = pintar({
      estado: "aplazado",
      comienzo: en(-HORA),
      nuevoComienzo: en(2 * 24 * HORA),
    });
    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("con StrictMode (montar, desmontar y volver a montar) sigue viva", () => {
    render(
      <StrictMode>
        <PildoraEstadoEvento estado="programado" comienzo={en(10 * MINUTO)} />
      </StrictMode>,
    );

    expect(pildora()).toEqual({
      estado: "CUENTA_ATRAS_MINUTOS",
      texto: "Empieza en 10 minutos",
    });
    expect(vi.getTimerCount()).toBe(1);
  });

  it("antes de tener datos (el primer render, sin efectos) no pinta texto", () => {
    // renderToStaticMarkup no ejecuta efectos: es justo lo que se ve antes de que la
    // máquina reciba los datos.
    const html = renderToStaticMarkup(
      <PildoraEstadoEvento estado="enJuego" comienzo={AHORA} />,
    );

    expect(html).toMatch(
      /^<span class="[^"]*" data-estado="SIN_DATOS"><\/span>$/,
    );
  });
});
