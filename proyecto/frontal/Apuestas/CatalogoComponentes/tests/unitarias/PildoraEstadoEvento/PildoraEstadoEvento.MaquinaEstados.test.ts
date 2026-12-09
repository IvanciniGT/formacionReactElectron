// La máquina sin React: las reglas de transicionar (origen, guarda, qué cambia) y lo que el
// componente no deja provocar. Lo que la píldora enseña con el paso del tiempo se prueba en
// PildoraEstadoEvento.test.tsx.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  crearPildora,
  EstadoPildora,
  TransicionPildora as T,
  type DatosPildora,
} from "../../../src/PildoraEstadoEvento/PildoraEstadoEvento.MaquinaEstados";

const AHORA = new Date(2026, 11, 10, 20, 0).getTime();
const HORA = 60 * 60 * 1000;

const datos = (estado: DatosPildora["estado"]): DatosPildora => ({
  estado,
  comienzo: new Date(AHORA + 2 * HORA),
});
const recibir = (estado: DatosPildora["estado"]) => ({
  datos: datos(estado),
  ahoraMs: AHORA,
});

beforeEach(() => {
  vi.useFakeTimers({ now: AHORA });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("transicionar", () => {
  it("cambia estado y propiedades a la vez, y avisa con la máquina nueva", () => {
    const alCambiar = vi.fn();
    const pildora = crearPildora(alCambiar);

    pildora.ejecutar(T.EMPEZAR, recibir("enJuego"));

    expect(pildora.estado).toBe(EstadoPildora.EN_JUEGO);
    expect(pildora.propiedades.comienzo).toEqual(new Date(AHORA + 2 * HORA));
    expect(alCambiar).toHaveBeenCalledWith({
      estado: EstadoPildora.EN_JUEGO,
      propiedades: pildora.propiedades,
    });
  });

  it("rechaza una transición desde un estado que no es su origen, y no cambia nada", () => {
    const pildora = crearPildora(vi.fn());
    pildora.ejecutar(T.EMPEZAR, recibir("enJuego"));
    const antes = pildora.propiedades;

    expect(() => {
      pildora.ejecutar(T.EMPEZAR, recibir("enJuego"));
    }).toThrow("empezar no se puede hacer desde EN_JUEGO");
    expect(pildora.estado).toBe(EstadoPildora.EN_JUEGO);
    expect(pildora.propiedades).toBe(antes);
  });

  it("una misma transición vale desde cualquiera de sus orígenes: EMPEZAR también reanuda", () => {
    const pildora = crearPildora(vi.fn());
    pildora.ejecutar(T.EMPEZAR, recibir("enJuego"));
    pildora.ejecutar(T.INTERRUMPIR, recibir("interrumpido"));

    pildora.ejecutar(T.EMPEZAR, recibir("enJuego"));

    expect(pildora.estado).toBe(EstadoPildora.EN_JUEGO);
  });

  it("rechaza una transición cuya guarda no la deja pasar", () => {
    const pildora = crearPildora(vi.fn());

    // Faltan 2 horas: el reloj dice «horas», no «minutos».
    expect(() => {
      pildora.ejecutar(T.CONTAR_MINUTOS, {
        fechaMs: AHORA + 2 * HORA,
        ahoraMs: AHORA,
        datos: datos("programado"),
      });
    }).toThrow("contarMinutos no se puede hacer desde SIN_DATOS");
  });

  it("después de un rechazo sigue funcionando", () => {
    const pildora = crearPildora(vi.fn());
    pildora.ejecutar(T.EMPEZAR, recibir("enJuego"));
    expect(() => {
      pildora.ejecutar(T.EMPEZAR, recibir("enJuego"));
    }).toThrow();

    pildora.ejecutar(T.CANCELAR, recibir("cancelado"));

    expect(pildora.estado).toBe(EstadoPildora.CANCELADO);
  });

  it("sePuede pregunta sin ejecutar nada", () => {
    const pildora = crearPildora(vi.fn());

    expect(pildora.sePuede(T.EMPEZAR, recibir("enJuego"))).toBe(true);
    expect(pildora.estado).toBe(EstadoPildora.SIN_DATOS);
    expect(pildora.propiedades.comienzo).toBeNull();
  });

  it("ejecutarSiSePuede ejecuta la que se puede; la que no, ni lanza ni cambia ni avisa", () => {
    const alCambiar = vi.fn();
    const pildora = crearPildora(alCambiar);

    pildora.ejecutarSiSePuede(T.EMPEZAR, recibir("enJuego"));
    expect(pildora.estado).toBe(EstadoPildora.EN_JUEGO);
    expect(alCambiar).toHaveBeenCalledTimes(1);
    const antes = pildora.propiedades;

    pildora.ejecutarSiSePuede(T.EMPEZAR, recibir("enJuego"));
    expect(pildora.estado).toBe(EstadoPildora.EN_JUEGO);
    expect(pildora.propiedades).toBe(antes);
    expect(alCambiar).toHaveBeenCalledTimes(1);
  });

  it("un estado final no deja salir: de CANCELADO no se empieza", () => {
    const pildora = crearPildora(vi.fn());
    pildora.ejecutar(T.CANCELAR, recibir("cancelado"));

    expect(pildora.sePuede(T.EMPEZAR, recibir("enJuego"))).toBe(false);
  });
});

describe("aplazar: con o sin fecha nueva, cada uno lo suyo", () => {
  const nuevoComienzo = new Date(AHORA + 24 * HORA);
  const conFecha = {
    datos: { ...datos("aplazado"), nuevoComienzo },
    ahoraMs: AHORA,
  };
  const sinFecha = recibir("aplazado");

  it("APLAZAR solo si no trae fecha nueva", () => {
    const pildora = crearPildora(vi.fn());

    expect(pildora.sePuede(T.APLAZAR, sinFecha)).toBe(true);
    expect(pildora.sePuede(T.APLAZAR, conFecha)).toBe(false);
  });

  it("los APLAZAR_A_… solo si la trae, y el del día que toca", () => {
    const pildora = crearPildora(vi.fn());
    const fecha = (d: { datos: DatosPildora }) => ({
      fechaMs: nuevoComienzo.getTime(),
      ahoraMs: AHORA,
      datos: d.datos,
    });

    expect(pildora.sePuede(T.APLAZAR_A_MANANA, fecha(conFecha))).toBe(true);
    expect(pildora.sePuede(T.APLAZAR_A_MANANA, fecha(sinFecha))).toBe(false);
    expect(pildora.sePuede(T.APLAZAR_A_HOY, fecha(conFecha))).toBe(false);
  });
});

describe("lo que se pinta: el texto y su fecha, en las propiedades", () => {
  it("antes de los datos no hay nada que pintar", () => {
    const pildora = crearPildora(vi.fn());

    expect(pildora.propiedades.texto).toBe("");
    expect(pildora.propiedades.fecha).toBeNull();
  });

  it("cada transición deja el texto de su destino; sin fecha si no habla de ninguna", () => {
    const pildora = crearPildora(vi.fn());

    pildora.ejecutar(T.EMPEZAR, recibir("enJuego"));
    expect(pildora.propiedades.texto).toBe("En juego");
    expect(pildora.propiedades.fecha).toBeNull();

    pildora.ejecutar(T.INTERRUMPIR, recibir("interrumpido"));
    expect(pildora.propiedades.texto).toBe("Interrumpido");
  });

  it("la cuenta atrás lleva la fecha de comienzo, y el temporizador cambia el texto sin datos nuevos", () => {
    const pildora = crearPildora(vi.fn());
    pildora.ejecutar(T.CONTAR_HORAS, {
      fechaMs: AHORA + 2 * HORA,
      ahoraMs: AHORA,
      datos: datos("programado"),
    });
    expect(pildora.propiedades.texto).toBe("Empieza en 2 horas");
    expect(pildora.propiedades.fecha).toEqual(new Date(AHORA + 2 * HORA));

    // A 1 h 59 min 30 s el redondeo todavía dice 2 horas; 1 ms después, ya no.
    vi.advanceTimersByTime(30 * 1000 + 1);

    expect(pildora.estado).toBe(EstadoPildora.CUENTA_ATRAS_HORAS);
    expect(pildora.propiedades.texto).toBe("Empieza en 1 h 59 min");
  });

  it("un aplazado con fecha habla de la fecha nueva, no de la de comienzo", () => {
    const pildora = crearPildora(vi.fn());
    const nuevoComienzo = new Date(AHORA + 22 * HORA);

    pildora.ejecutar(T.APLAZAR_A_MANANA, {
      fechaMs: nuevoComienzo.getTime(),
      ahoraMs: AHORA,
      datos: { ...datos("aplazado"), nuevoComienzo },
    });

    expect(pildora.propiedades.texto).toBe("Aplazado · mañana a las 18:00");
    expect(pildora.propiedades.fecha).toEqual(nuevoComienzo);
  });

  it("al perderse olvida los datos pero dice que no está", () => {
    const pildora = crearPildora(vi.fn());
    pildora.ejecutar(T.CONTAR_HORAS, {
      fechaMs: AHORA + 2 * HORA,
      ahoraMs: AHORA,
      datos: datos("programado"),
    });

    pildora.ejecutar(T.PERDER);

    expect(pildora.propiedades.texto).toBe("No disponible");
    expect(pildora.propiedades.fecha).toBeNull();
  });
});

describe("PERDER", () => {
  it("lleva a NO_ENCONTRADO y olvida los datos; otra vez no se puede", () => {
    const pildora = crearPildora(vi.fn());
    pildora.ejecutar(T.EMPEZAR, recibir("enJuego"));

    pildora.ejecutar(T.PERDER);

    expect(pildora.estado).toBe(EstadoPildora.NO_ENCONTRADO);
    expect(pildora.propiedades.comienzo).toBe(null);
    expect(pildora.sePuede(T.PERDER, undefined)).toBe(false);
  });

  it("una píldora destruida no se pierde: ya no está", () => {
    const pildora = crearPildora(vi.fn());
    pildora.ejecutar(T.DESTRUIR);

    expect(pildora.sePuede(T.PERDER, undefined)).toBe(false);
  });
});

describe("DESTRUIR", () => {
  it("para el temporizador: después no cambia nada", () => {
    const alCambiar = vi.fn();
    const pildora = crearPildora(alCambiar);
    pildora.ejecutar(T.CONTAR_HORAS, {
      fechaMs: AHORA + 2 * HORA,
      ahoraMs: AHORA,
      datos: datos("programado"),
    });

    pildora.ejecutar(T.DESTRUIR);
    alCambiar.mockClear();
    vi.advanceTimersByTime(3 * HORA);

    expect(alCambiar).not.toHaveBeenCalled();
    expect(pildora.estado).toBe(EstadoPildora.DESTRUIDO);
  });

  it("dos veces no se puede", () => {
    const pildora = crearPildora(vi.fn());
    pildora.ejecutar(T.DESTRUIR);

    expect(() => {
      pildora.ejecutar(T.DESTRUIR);
    }).toThrow("destruir no se puede hacer desde DESTRUIDO");
  });
});
